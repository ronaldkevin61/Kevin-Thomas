import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Mail,
  MessageSquare,
  MessageCircle,
  Edit,
  Trash2,
  UserPlus,
  UserMinus,
  X,
  Check,
  Sparkles,
  Crown,
  Send,
  Tags,
  ArrowRightLeft,
  Calendar,
  Clock,
  BookmarkPlus,
  CheckSquare,
  Square,
  ArrowLeft,
  ClipboardList,
  Wand2,
  Download,
  GripVertical,
  CalendarOff,
  ChevronDown,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  ChurchTeam,
  TeamRoleDefinition,
  TeamServiceSchedule,
  Member,
  MessageTemplate,
  ComposerAttachment,
  ChatConversation,
  ChurchTaskItem,
  ChurchAppointmentItem,
  ChurchForm,
  PrayerRequestItem,
} from '../types';
import {
  InAppChatHub,
  getSignedInMemberIds,
  toggleMemberSignedInAppStatus,
} from './InAppChatHub';
import {
  formatAppDate,
  formatAppTime,
  formatPhoneWithDialCode,
  formatWhatsAppDigits,
  getMemberInitials,
  getMemberAvatarColor,
} from '../constants';
import {
  loadBlackoutDatesFromStorage,
  getMemberBlackoutConflict,
} from './BlackoutDatesManager';
import {
  useBulkSelection,
  BulkCheckbox,
  BulkToolbarControls,
  BulkActionBar,
  PageTopActions,
  ConfirmArchiveRestoreModal,
  exportRowsToCsv,
} from './BulkActionSystem';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomTimePicker } from './CustomTimePicker';
import ActionMenu from './ActionMenu';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import { ComposerAttachmentsBar, formatAttachmentListForBody } from './ComposerAttachmentsBar';
import {
  RichEmailBodyEditor,
  VariableInsertDropdown,
  htmlToPlainText,
} from './EmailDesignerBuilder';
import { ClassicAvatarGroup } from './StandardUIControls';

export const DEFAULT_TEAM_CATEGORIES: string[] = [
  'Music & Worship',
  'Production & Tech',
  'Media & Creative',
  'Hospitality & Ushers',
  'Altar & Sanctuary',
  'Pastoral & Prayer',
  'Kids & Youth Serving',
  'Security & Parking',
  'Outreach & Care',
];

export const ROLE_SUGGESTIONS_BY_CATEGORY: Record<string, string[]> = {
  'Music & Worship': [
    'Worship Leader',
    'Lead Vocalist',
    'Backing Vocals',
    'Soprano / Choir',
    'Alto / Choir',
    'Tenor / Choir',
    'Bass / Choir',
    'Keys / Piano',
    'Synth / Pads',
    'Acoustic Guitar',
    'Electric Guitar',
    'Bass Guitar',
    'Drums / Percussion',
  ],
  'Production & Tech': [
    'FOH Sound Engineer',
    'Monitor / Broadcast Mix',
    'Stage Lighting Operator',
    'Lyrics / ProPresenter / LED Wall',
    'Stage Manager / Tech',
  ],
  'Media & Creative': [
    'Live Stream Director',
    'Camera Operator 1',
    'Camera Operator 2',
    'Photographer',
    'Social Media & Graphics',
    'Video Editor',
  ],
  'Pastoral & Prayer': [
    'Sermon Speaker / Preacher',
    'Service Host / MC',
    'Scripture Reader',
    'Intercessory Prayer Lead',
    'Altar Ministry & Prayer Team',
  ],
  'Hospitality & Ushers': [
    'Head Usher',
    'Sanctuary Usher',
    'Welcome & First Impressions',
    'Offering Collector',
    'Communion Steward',
    'Parking Coordinator',
  ],
};

export const DEFAULT_CHURCH_TEAMS: ChurchTeam[] = [
  {
    id: 'team_worship',
    name: 'Worship Team',
    category: 'Music & Worship',
    leaderName: 'Kevin Thomas',
    memberIds: [],
    memberRoles: {},
    roleDefinitions: [
      {
        id: 'role_choir',
        roleName: 'Choir',
        leaderName: 'Lois Pavithra',
        neededVolunteers: 4,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: false,
      },
      {
        id: 'role_keys',
        roleName: 'Keyboard Player',
        leaderName: 'Kevin Thomas',
        neededVolunteers: 1,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: true,
      },
      {
        id: 'role_guitar',
        roleName: 'Acoustic Guitar',
        leaderName: '',
        neededVolunteers: 1,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: true,
      },
      {
        id: 'role_drums',
        roleName: 'Drums / Percussion',
        leaderName: '',
        neededVolunteers: 1,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: true,
      },
    ],
    schedules: [],
  },
  {
    id: 'team_choir',
    name: 'Choir & Vocal Team',
    category: 'Music & Worship',
    leaderName: 'Sister Hannah Mathew',
    memberIds: [],
    memberRoles: {},
    roleDefinitions: [
      {
        id: 'role_choir_lead',
        roleName: 'Lead Vocalist',
        leaderName: 'Sister Hannah Mathew',
        neededVolunteers: 2,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: true,
      },
      {
        id: 'role_choir_alto',
        roleName: 'Backing Vocals / Choir',
        leaderName: '',
        neededVolunteers: 4,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: false,
      },
    ],
    schedules: [],
  },
  {
    id: 'team_tech',
    name: 'Production & Tech Team',
    category: 'Production & Tech',
    leaderName: 'Brother Reuben Philip',
    memberIds: [],
    memberRoles: {},
    roleDefinitions: [
      {
        id: 'role_foh',
        roleName: 'FOH Sound Engineer',
        leaderName: 'Brother Reuben Philip',
        neededVolunteers: 1,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: true,
      },
      {
        id: 'role_lyrics',
        roleName: 'Lyrics / ProPresenter',
        leaderName: '',
        neededVolunteers: 1,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: false,
      },
    ],
    schedules: [],
  },
  {
    id: 'team_media',
    name: 'Media & Camera Team',
    category: 'Media & Creative',
    leaderName: 'Brother Joel Varghese',
    memberIds: [],
    memberRoles: {},
    roleDefinitions: [
      {
        id: 'role_stream',
        roleName: 'Live Stream Director',
        leaderName: 'Brother Joel Varghese',
        neededVolunteers: 1,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: true,
      },
      {
        id: 'role_cam1',
        roleName: 'Camera Operator',
        leaderName: '',
        neededVolunteers: 2,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: false,
      },
    ],
    schedules: [],
  },
  {
    id: 'team_pulpit',
    name: 'Pulpit & Speakers Team',
    category: 'Pastoral & Prayer',
    leaderName: 'Pastor Kevin Thomas',
    memberIds: [],
    memberRoles: {},
    roleDefinitions: [
      {
        id: 'role_preacher',
        roleName: 'Sermon Speaker / Preacher',
        leaderName: 'Pastor Kevin Thomas',
        neededVolunteers: 1,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: true,
      },
      {
        id: 'role_host',
        roleName: 'Service Host / MC',
        leaderName: '',
        neededVolunteers: 1,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: false,
      },
    ],
    schedules: [],
  },
  {
    id: 'team_usher',
    name: 'Hospitality & Ushers Team',
    category: 'Hospitality & Ushers',
    leaderName: 'Brother Thomas George',
    memberIds: [],
    memberRoles: {},
    roleDefinitions: [
      {
        id: 'role_head_usher',
        roleName: 'Head Usher',
        leaderName: 'Brother Thomas George',
        neededVolunteers: 1,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: true,
      },
      {
        id: 'role_sanctuary_usher',
        roleName: 'Sanctuary Usher',
        leaderName: '',
        neededVolunteers: 4,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: false,
      },
    ],
    schedules: [],
  },
];

export function ensureTeamRoleDefinitions(
  team: ChurchTeam,
  allMembers: Member[] = []
): TeamRoleDefinition[] {
  const existing = team.roleDefinitions && team.roleDefinitions.length > 0
    ? team.roleDefinitions.map(r => ({
        ...r,
        usuallyServedByMemberIds: [...(r.usuallyServedByMemberIds || [])],
      }))
    : [];

  const suggestions = ROLE_SUGGESTIONS_BY_CATEGORY[team.category] || [
    'Team Lead',
    'Serving Member',
  ];

  const baseRoles: TeamRoleDefinition[] =
    existing.length > 0
      ? existing
      : suggestions.slice(0, 3).map((roleName, idx) => ({
          id: `role_${team.id}_${idx}`,
          roleName,
          leaderName: idx === 0 ? team.leaderName || '' : '',
          neededVolunteers: idx === 0 ? 1 : 2,
          usuallyServedByMemberIds: [],
          autoConfirmRegulars: idx === 0,
        }));

  // Ensure all team.memberIds are reflected in their matching role's usuallyServedByMemberIds
  (team.memberIds || []).forEach(memId => {
    const alreadyInSomeRole = baseRoles.some(r =>
      (r.usuallyServedByMemberIds || []).includes(memId)
    );
    if (!alreadyInSomeRole) {
      const assignedRoleName = team.memberRoles?.[memId] || baseRoles[0]?.roleName || 'Team Member';
      let targetRole = baseRoles.find(
        r => r.roleName.toLowerCase() === assignedRoleName.toLowerCase()
      );
      if (!targetRole) {
        targetRole = {
          id: `role_${team.id}_${baseRoles.length}`,
          roleName: assignedRoleName,
          leaderName: '',
          neededVolunteers: 1,
          usuallyServedByMemberIds: [],
          autoConfirmRegulars: false,
        };
        baseRoles.push(targetRole);
      }
      targetRole.usuallyServedByMemberIds.push(memId);
    }
  });

  // Also seed initial demo members if team_worship has empty Choir and members exist
  if (
    team.id === 'team_worship' &&
    allMembers.length >= 2 &&
    baseRoles.every(r => r.usuallyServedByMemberIds.length === 0)
  ) {
    baseRoles[0].usuallyServedByMemberIds = allMembers.slice(0, 2).map(m => m.id);
    if (baseRoles[1] && allMembers[2]) {
      baseRoles[1].usuallyServedByMemberIds = [allMembers[2].id];
    }
  }

  return baseRoles;
}

export const DEFAULT_TEAM_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tpl_team_rota_email',
    name: 'Sunday Duty Roster Reminder',
    channel: 'EMAIL',
    subject: '{TeamName} — Serving Schedule for {Date}',
    body: 'Dear {MemberName},\n\nThank you for serving on the {TeamName} at {ChurchName}! You are scheduled to serve on {Date} at {Time}.\n\nPlease arrive 30 minutes early for preparation and prayer.\n\nBlessings,\n{LeaderName}',
  },
  {
    id: 'tpl_team_rehearsal_email',
    name: 'Rehearsal & Soundcheck Notice',
    channel: 'EMAIL',
    subject: '{TeamName} — Rehearsal & Soundcheck on {Date}',
    body: 'Dear {MemberName},\n\nThis is a reminder for our {TeamName} rehearsal and setup on {Date} at {Time}. Please let us know if you need any adjustments.\n\nIn His Service,\n{LeaderName}',
  },
  {
    id: 'tpl_team_thanks_email',
    name: 'Thank You for Serving',
    channel: 'EMAIL',
    subject: 'Thank You for Serving with {TeamName}!',
    body: 'Dear {MemberName},\n\nThank you so much for faithfully serving with {TeamName} at {ChurchName}. Your dedication blessed the entire congregation!\n\nWarm regards,\n{LeaderName}',
  },
  {
    id: 'tpl_team_sms_rota',
    name: 'Sunday Call Time SMS',
    channel: 'SMS',
    body: 'Hi {MemberName}, you are scheduled with {TeamName} on {Date}. Call time: {Time}. Thank you for serving! — {LeaderName}',
  },
  {
    id: 'tpl_team_sms_rehearsal',
    name: 'Rehearsal Reminder SMS',
    channel: 'SMS',
    body: 'Hi {MemberName}, reminder for {TeamName} practice on {Date} at {Time}. See you there! — {ChurchName}',
  },
  {
    id: 'tpl_team_wa_rota',
    name: 'WhatsApp Sunday Serving Rota',
    channel: 'WHATSAPP',
    body: 'Hello *{MemberName}*! Thank you for serving on *{TeamName}* at *{ChurchName}*.\n\nDate: *{Date}*\nCall Time: *{Time}*\n\nLed by: {LeaderName}\nPlease confirm your availability!',
  },
  {
    id: 'tpl_team_wa_rehearsal',
    name: 'WhatsApp Rehearsal & Prep',
    channel: 'WHATSAPP',
    body: 'Blessings *{MemberName}*! Reminder for our *{TeamName}* rehearsal/prep on *{Date}* at *{Time}*.\n\nSee you there!\n— *{LeaderName}*',
  },
];

export interface ScheduledTeamMessage {
  id: string;
  teamId: string;
  teamName: string;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  subject?: string;
  body: string;
  recipientIds: string[];
  recipientCount: number;
  scheduledDate: string;
  scheduledTime: string;
  attachments?: ComposerAttachment[];
  createdAt: string;
}

interface TeamsManagerProps {
  teams: ChurchTeam[];
  members: Member[];
  churchName: string;
  customCategories?: string[];
  deletedDefaultCategories?: string[];
  onSaveCategories?: (customCategories: string[], deletedDefault: string[]) => void;
  messageTemplates?: MessageTemplate[];
  onSaveMessageTemplates?: (templates: MessageTemplate[]) => void;
  onSaveTeams: (nextTeams: ChurchTeam[]) => void;
  chatConversations?: ChatConversation[];
  onSaveChatConversations?: (next: ChatConversation[]) => void;
  tasks?: ChurchTaskItem[];
  onSaveTasks?: (next: ChurchTaskItem[]) => void;
  appointments?: ChurchAppointmentItem[];
  onSaveAppointments?: (next: ChurchAppointmentItem[]) => void;
  forms?: ChurchForm[];
  prayerRequests?: PrayerRequestItem[];
  onSavePrayerRequests?: (next: PrayerRequestItem[]) => void;
  currentUserName?: string;
  returnToMemberName?: string | null;
  onReturnToMemberProfile?: () => void;
}

export const TeamsManager: React.FC<TeamsManagerProps> = ({
  teams,
  members,
  churchName,
  customCategories = [],
  deletedDefaultCategories = [],
  onSaveCategories,
  messageTemplates = [],
  onSaveMessageTemplates,
  onSaveTeams,
  chatConversations,
  onSaveChatConversations,
  tasks,
  onSaveTasks,
  appointments,
  onSaveAppointments,
  forms,
  prayerRequests,
  onSavePrayerRequests,
  currentUserName,
  returnToMemberName,
  onReturnToMemberProfile,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [signedInMemberIds, setSignedInMemberIds] = useState<Set<string>>(() =>
    getSignedInMemberIds(members)
  );

  useEffect(() => {
    setSignedInMemberIds(getSignedInMemberIds(members));
  }, [members]);

  useEffect(() => {
    const refresh = () => setSignedInMemberIds(getSignedInMemberIds(members));
    window.addEventListener('cfb-signed-in-members-changed', refresh);
    return () =>
      window.removeEventListener('cfb-signed-in-members-changed', refresh);
  }, [members]);

  // Inline Create / Edit Team View State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<ChurchTeam | null>(null);
  const [teamName, setTeamName] = useState('');
  const [teamCategory, setTeamCategory] = useState('Music & Worship');
  const [teamLeaderId, setTeamLeaderId] = useState<string>('');
  const [teamLeaderName, setTeamLeaderName] = useState('');
  const [leaderSearchQuery, setLeaderSearchQuery] = useState('');
  const [isLeaderDropdownOpen, setIsLeaderDropdownOpen] = useState(false);
  const [roleDefinitionsDraft, setRoleDefinitionsDraft] = useState<TeamRoleDefinition[]>([]);
  const [openAddPeopleRoleId, setOpenAddPeopleRoleId] = useState<string | null>(null);
  const [addPeopleSearchQuery, setAddPeopleSearchQuery] = useState('');
  const [draggedRoleMember, setDraggedRoleMember] = useState<{
    fromRoleId: string;
    memberId: string;
  } | null>(null);
  const [dragOverRoleId, setDragOverRoleId] = useState<string | null>(null);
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
  const [openRoleLeaderComboId, setOpenRoleLeaderComboId] = useState<string | null>(null);
  const [roleLeaderComboQuery, setRoleLeaderComboQuery] = useState<string>('');
  const [availabilitySentRoles, setAvailabilitySentRoles] = useState<Record<string, boolean>>({});
  const blackoutEntries = useMemo(() => loadBlackoutDatesFromStorage(), [isFormOpen, selectedTeamId]);

  // Compact Anchored Category Popover State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCatOriginal, setEditingCatOriginal] = useState<string | null>(null);
  const [editingCatValue, setEditingCatValue] = useState('');
  const categoryPopoverRef = useRef<HTMLDivElement>(null);

  const CATEGORY_PILL_COLORS = [
    { id: 'emerald', label: 'Emerald', dot: 'bg-emerald-500', ring: 'border-emerald-300 dark:border-emerald-700' },
    { id: 'blue', label: 'Blue', dot: 'bg-blue-500', ring: 'border-blue-300 dark:border-blue-700' },
    { id: 'amber', label: 'Amber', dot: 'bg-amber-500', ring: 'border-amber-300 dark:border-amber-700' },
    { id: 'purple', label: 'Purple', dot: 'bg-purple-500', ring: 'border-purple-300 dark:border-purple-700' },
    { id: 'rose', label: 'Rose', dot: 'bg-rose-500', ring: 'border-rose-300 dark:border-rose-700' },
    { id: 'teal', label: 'Teal', dot: 'bg-teal-500', ring: 'border-teal-300 dark:border-teal-700' },
    { id: 'indigo', label: 'Indigo', dot: 'bg-indigo-500', ring: 'border-indigo-300 dark:border-indigo-700' },
    { id: 'slate', label: 'Slate', dot: 'bg-slate-500', ring: 'border-slate-300 dark:border-slate-700' },
  ];

  const [categoryColors, setCategoryColors] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem('cfb_team_cat_colors_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [isEditingCategoryPills, setIsEditingCategoryPills] = useState(false);
  const [colorPickerCat, setColorPickerCat] = useState<string | null>(null);

  const selectCategoryColor = (cat: string, colorId: string) => {
    const nextMap = { ...categoryColors, [cat]: colorId };
    setCategoryColors(nextMap);
    try {
      localStorage.setItem('cfb_team_cat_colors_v1', JSON.stringify(nextMap));
    } catch {
      // ignore
    }
    setColorPickerCat(null);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        categoryPopoverRef.current &&
        !categoryPopoverRef.current.contains(e.target as Node)
      ) {
        setIsCategoryModalOpen(false);
      }
    };
    if (isCategoryModalOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isCategoryModalOpen]);

  // Confirmation States
  const [pendingSaveTeam, setPendingSaveTeam] = useState<ChurchTeam | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChurchTeam | null>(null);
  const [pendingCategoryAction, setPendingCategoryAction] = useState<{
    type: 'ADD' | 'EDIT' | 'DELETE';
    categoryName: string;
    newName?: string;
  } | null>(null);
  const [pendingMemberTransfer, setPendingMemberTransfer] = useState<{
    member: Member;
    fromTeam: ChurchTeam;
    toTeam: ChurchTeam;
  } | null>(null);
  const [pendingMemberRemove, setPendingMemberRemove] = useState<{
    member: Member;
    team: ChurchTeam;
  } | null>(null);
  const [pendingTemplateSave, setPendingTemplateSave] = useState<MessageTemplate | null>(null);
  const [pendingTemplateDelete, setPendingTemplateDelete] = useState<MessageTemplate | null>(null);

  // View Mode State (Default: MEDIUM Card View)
  const [viewMode, setViewMode] = useState<PageViewMode>('MEDIUM');

  // Inside Team Workspace State (ROSTER | SCHEDULE | CHAT | EMAIL | MESSAGE)
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<
    'ROSTER' | 'SCHEDULE' | 'CHAT' | 'EMAIL' | 'MESSAGE'
  >('ROSTER');
  const [messageChannel, setMessageChannel] = useState<'SMS' | 'WHATSAPP'>('SMS');
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedRoleForNewMember, setSelectedRoleForNewMember] = useState('Team Member');
  const [transferringMemberId, setTransferringMemberId] = useState<string | null>(null);

  // Service Duty Roster (Rota) Builder State
  const getNextSundayIso = (weeksAhead = 0) => {
    const d = new Date();
    const diff = (7 - d.getDay()) % 7 || 7;
    d.setDate(d.getDate() + diff + weeksAhead * 7);
    return d.toISOString().slice(0, 10);
  };
  const [newServiceTitle, setNewServiceTitle] = useState('Sunday Morning Worship');
  const [newServiceDate, setNewServiceDate] = useState(() => getNextSundayIso(0));
  const [newServiceTime, setNewServiceTime] = useState('09:30');
  const [selectedScheduleMemberIds, setSelectedScheduleMemberIds] = useState<string[]>([]);
  const [scheduleRoleOverrides, setScheduleRoleOverrides] = useState<Record<string, string>>({});

  // Messaging & Scheduling State
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>([]);
  const [messageSubject, setMessageSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [commAttachments, setCommAttachments] = useState<ComposerAttachment[]>([]);
  const messageBodyRef = useRef<HTMLTextAreaElement | null>(null);
  const [quickDateVal, setQuickDateVal] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [quickTimeVal, setQuickTimeVal] = useState('09:00');
  const [isSavingTemplateMode, setIsSavingTemplateMode] = useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState('');
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const syncMessageBodyHeight = () => {
    const el = messageBodyRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxAllowed = typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.46) : 360;
    const minAllowed = 88;
    const nextHeight = Math.min(Math.max(el.scrollHeight, minAllowed), maxAllowed);
    el.style.height = `${nextHeight}px`;
  };

  useEffect(() => {
    if (activeWorkspaceTab === 'EMAIL' || activeWorkspaceTab === 'MESSAGE') {
      syncMessageBodyHeight();
    }
  }, [messageBody, activeWorkspaceTab, selectedTeamId]);

  const handleStartManualResize = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const el = messageBodyRef.current;
    if (!el) return;
    const startY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const startHeight = el.getBoundingClientRect().height;
    const maxAllowed = typeof window !== 'undefined' ? Math.round(window.innerHeight * 0.5) : 420;

    const onMove = (moveEvent: MouseEvent | TouchEvent) => {
      const currentY =
        'touches' in moveEvent
          ? moveEvent.touches[0]?.clientY ?? startY
          : (moveEvent as MouseEvent).clientY;
      const nextHeight = Math.min(Math.max(76, startHeight + (currentY - startY)), maxAllowed);
      el.style.height = `${nextHeight}px`;
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
  };

  // Schedule Delivery State
  const [isSchedulingMessage, setIsSchedulingMessage] = useState(false);
  const [scheduleDate, setScheduleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [scheduleTime, setScheduleTime] = useState('08:00');
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledTeamMessage[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_scheduled_team_messages');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const saveScheduledMessages = (next: ScheduledTeamMessage[]) => {
    setScheduledMessages(next);
    try {
      localStorage.setItem('cfb_scheduled_team_messages', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const allCategories = useMemo(() => {
    const base = DEFAULT_TEAM_CATEGORIES.filter(
      c => !deletedDefaultCategories.includes(c)
    );
    const merged = Array.from(new Set([...base, ...customCategories]));
    return merged.length > 0
      ? merged
      : ['Music & Worship', 'Production & Tech', 'Media & Creative', 'Hospitality & Ushers'];
  }, [customCategories, deletedDefaultCategories]);

  const allTemplates = useMemo(
    () => [...DEFAULT_TEAM_TEMPLATES, ...messageTemplates],
    [messageTemplates]
  );

  const filteredTeams = useMemo(() => {
    return teams.filter(t => {
      const matchesCat =
        categoryFilter === 'ALL' || t.category === categoryFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.leaderName || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [teams, categoryFilter, searchTerm]);

  const bulk = useBulkSelection(filteredTeams, t => t.id);
  const [isBulkCategoryModalOpen, setIsBulkCategoryModalOpen] = useState(false);
  const [bulkCategoryValue, setBulkCategoryValue] = useState('Music & Worship');

  const selectedTeam = useMemo(
    () => teams.find(t => t.id === selectedTeamId) || null,
    [teams, selectedTeamId]
  );

  const teamMembers = useMemo(() => {
    if (!selectedTeam) return [];
    const idSet = new Set(selectedTeam.memberIds || []);
    return activeMembers.filter(m => idSet.has(m.id));
  }, [selectedTeam, activeMembers]);

  const availableMembersToAdd = useMemo(() => {
    if (!selectedTeam) return [];
    const idSet = new Set(selectedTeam.memberIds || []);
    const q = memberSearch.trim().toLowerCase();
    return activeMembers.filter(m => {
      if (idSet.has(m.id)) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        (m.mobile || '').toLowerCase().includes(q) ||
        (m.familyName || '').toLowerCase().includes(q)
      );
    });
  }, [selectedTeam, activeMembers, memberSearch]);

  const matchingLeaderMembers = useMemo(() => {
    const q = leaderSearchQuery.trim().toLowerCase();
    if (!q) return activeMembers.slice(0, 8);
    return activeMembers
      .filter(
        m =>
          m.name.toLowerCase().includes(q) ||
          (m.familyName || '').toLowerCase().includes(q) ||
          (m.mobile || '').toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [activeMembers, leaderSearchQuery]);

  const roleSuggestions = useMemo(() => {
    if (!selectedTeam) return ['Team Member', 'Coordinator', 'Assistant'];
    return (
      ROLE_SUGGESTIONS_BY_CATEGORY[selectedTeam.category] || [
        'Team Lead',
        'Coordinator',
        'Serving Member',
        'Volunteer',
      ]
    );
  }, [selectedTeam]);

  const formatTimeLabel = (timeVal: string) => {
    return formatAppTime(timeVal || '09:30');
  };

  const activeChannel: 'EMAIL' | 'SMS' | 'WHATSAPP' =
    activeWorkspaceTab === 'EMAIL' ? 'EMAIL' : messageChannel;

  const openTeamWorkspace = (
    team: ChurchTeam,
    initialTab: 'ROSTER' | 'SCHEDULE' | 'CHAT' | 'EMAIL' | 'MESSAGE' = 'ROSTER',
    initialMsgChannel: 'SMS' | 'WHATSAPP' = 'SMS'
  ) => {
    setSelectedTeamId(team.id);
    setActiveWorkspaceTab(initialTab);
    setMessageChannel(initialMsgChannel);
    setMemberSearch('');
    setTransferringMemberId(null);
    const defaultRole =
      (ROLE_SUGGESTIONS_BY_CATEGORY[team.category] || [])[0] || 'Team Member';
    setSelectedRoleForNewMember(defaultRole);
    const tMemberIds = activeMembers
      .filter(m => (team.memberIds || []).includes(m.id))
      .map(m => m.id);
    setSelectedRecipientIds(tMemberIds);
    setSelectedScheduleMemberIds(tMemberIds);
    setScheduleRoleOverrides({ ...(team.memberRoles || {}) });
    if (initialTab === 'EMAIL') {
      const firstTpl = allTemplates.find(t => t.channel === 'EMAIL');
      if (firstTpl) {
        applyMessageTemplate(firstTpl, team);
      }
    } else if (initialTab === 'MESSAGE') {
      setMessageBody('');
    }
  };

  const handleSwitchWorkspaceTab = (
    tab: 'ROSTER' | 'SCHEDULE' | 'CHAT' | 'EMAIL' | 'MESSAGE',
    channelOverride?: 'SMS' | 'WHATSAPP'
  ) => {
    setActiveWorkspaceTab(tab);
    if (channelOverride) {
      setMessageChannel(channelOverride);
    }
    if (!selectedTeam) return;
    const tMemberIds = teamMembers.map(m => m.id);
    setSelectedRecipientIds(tMemberIds);
    if (tab === 'SCHEDULE') {
      setScheduleRoleOverrides({ ...(selectedTeam.memberRoles || {}) });
    }
    if (tab === 'EMAIL') {
      const firstTpl = allTemplates.find(t => t.channel === 'EMAIL');
      if (firstTpl) {
        applyMessageTemplate(firstTpl, selectedTeam);
      }
    } else if (tab === 'MESSAGE') {
      setMessageBody('');
    }
  };

  const applyMessageTemplate = (tpl: MessageTemplate, tm?: ChurchTeam | null) => {
    const targetTeam = tm || selectedTeam;
    if (!targetTeam) return;
    const formattedDate = formatAppDate(quickDateVal || new Date().toISOString().slice(0, 10));

    const replaceTokens = (str: string) =>
      str
        .replace(/\{TeamName\}/g, targetTeam.name)
        .replace(/\{GroupName\}/g, targetTeam.name)
        .replace(/\{ChurchName\}/g, churchName || 'Our Church')
        .replace(/\{LeaderName\}/g, targetTeam.leaderName || 'Team Leader')
        .replace(/\{Date\}/g, formattedDate)
        .replace(/\{Time\}/g, formatTimeLabel(quickTimeVal));

    setMessageSubject(replaceTokens(tpl.subject || `${targetTeam.name} Schedule`));
    setMessageBody(replaceTokens(tpl.body));
  };

  const insertTokenIntoBody = (token: string) => {
    setMessageBody(
      prev => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${token}`
    );
  };

  const openCreateModal = () => {
    setEditingTeam(null);
    setTeamName('');
    setTeamCategory(allCategories[0] || 'Music & Worship');
    setTeamLeaderId('');
    setTeamLeaderName('');
    setLeaderSearchQuery('');
    setIsLeaderDropdownOpen(false);
    setRoleDefinitionsDraft([
      {
        id: `role_new_${Date.now()}_1`,
        roleName: 'Choir',
        leaderName: '',
        neededVolunteers: 0,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: false,
      },
      {
        id: `role_new_${Date.now()}_2`,
        roleName: '',
        leaderName: '',
        neededVolunteers: 0,
        usuallyServedByMemberIds: [],
        autoConfirmRegulars: true,
      },
    ]);
    setOpenAddPeopleRoleId(null);
    setIsFormOpen(true);
  };

  const openEditModal = (team: ChurchTeam) => {
    setEditingTeam(team);
    setTeamName(team.name);
    setTeamCategory(team.category || allCategories[0] || 'Music & Worship');
    setTeamLeaderId(team.leaderId || '');
    setTeamLeaderName(team.leaderName || '');
    setLeaderSearchQuery(team.leaderName || '');
    setIsLeaderDropdownOpen(false);
    setRoleDefinitionsDraft(ensureTeamRoleDefinitions(team, activeMembers));
    setOpenAddPeopleRoleId(null);
    setIsFormOpen(true);
  };

  const syncTeamFromRoleDefinitions = (
    baseTeam: ChurchTeam,
    nextRoleDefs: TeamRoleDefinition[]
  ): ChurchTeam => {
    const cleanedRoles = nextRoleDefs.map((r, idx) => ({
      ...r,
      roleName: r.roleName.trim() || `Role ${idx + 1}`,
      usuallyServedByMemberIds: Array.from(new Set(r.usuallyServedByMemberIds || [])),
    }));
    const nextMemberIds = new Set<string>(baseTeam.memberIds || []);
    const nextMemberRoles: Record<string, string> = { ...(baseTeam.memberRoles || {}) };

    cleanedRoles.forEach(r => {
      r.usuallyServedByMemberIds.forEach(memId => {
        nextMemberIds.add(memId);
        nextMemberRoles[memId] = r.roleName;
      });
    });

    return {
      ...baseTeam,
      roleDefinitions: cleanedRoles,
      memberIds: Array.from(nextMemberIds),
      memberRoles: nextMemberRoles,
    };
  };

  // Non-destructive category-change role validation: preserve roles on category switch,
  // flag any role not valid for the selected category, and block Save until resolved.
  const getValidRolesForCategory = (cat: string, name: string) => {
    const isVocal =
      name.toLowerCase().includes('choir') ||
      name.toLowerCase().includes('vocal');
    const base = isVocal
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
      : ROLE_SUGGESTIONS_BY_CATEGORY[cat] || [
          'Team Lead',
          'Coordinator',
          'Serving Member',
          'Volunteer',
        ];
    const custom = customTeamRolesByCat[cat] || [];
    return Array.from(new Set([...base, ...custom]));
  };

  const invalidRoleIdsForCategory = useMemo(() => {
    const validLower = new Set(
      getValidRolesForCategory(teamCategory, teamName).map(r =>
        r.trim().toLowerCase()
      )
    );
    const bad = new Set<string>();
    roleDefinitionsDraft.forEach(r => {
      const clean = (r.roleName || '').trim().toLowerCase();
      if (!clean || !validLower.has(clean)) {
        bad.add(r.id);
      }
    });
    return bad;
  }, [roleDefinitionsDraft, teamCategory, teamName, customTeamRolesByCat]);

  const hasCategoryRoleMismatch = invalidRoleIdsForCategory.size > 0;

  const handleRequestSaveTeam = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = teamName.trim();
    if (!trimmed) return;
    if (hasCategoryRoleMismatch) {
      setToastNotice(
        `Please select a valid role for "${teamCategory}" on highlighted role cards before saving.`
      );
      setTimeout(() => setToastNotice(null), 4000);
      return;
    }
    const finalLeaderName = leaderSearchQuery.trim() || teamLeaderName.trim();
    const rawTeam: ChurchTeam = {
      id: editingTeam ? editingTeam.id : `team_${Date.now().toString(36)}`,
      name: trimmed,
      category: teamCategory,
      leaderId: teamLeaderId || undefined,
      leaderName: finalLeaderName || undefined,
      memberIds: editingTeam ? editingTeam.memberIds : [],
      memberRoles: editingTeam?.memberRoles || {},
      schedules: editingTeam?.schedules || [],
      createdAt: editingTeam?.createdAt || new Date().toISOString(),
    };
    const nextTeam = syncTeamFromRoleDefinitions(rawTeam, roleDefinitionsDraft);
    setPendingSaveTeam(nextTeam);
  };

  const handleConfirmSaveTeam = () => {
    if (!pendingSaveTeam) return;
    if (editingTeam) {
      onSaveTeams(
        teams.map(t => (t.id === editingTeam.id ? pendingSaveTeam : t))
      );
    } else {
      onSaveTeams([...teams, pendingSaveTeam]);
      setSelectedTeamId(pendingSaveTeam.id);
    }
    setPendingSaveTeam(null);
    setIsFormOpen(false);
  };

  const handleConfirmDeleteTeam = () => {
    if (!deleteTarget) return;
    onSaveTeams(teams.filter(t => t.id !== deleteTarget.id));
    if (selectedTeamId === deleteTarget.id) {
      setSelectedTeamId(null);
    }
    setDeleteTarget(null);
  };

  const handleAddMemberToTeam = (memberId: string, roleOverride?: string) => {
    if (!selectedTeam) return;
    if (selectedTeam.memberIds.includes(memberId)) return;
    const assignedRole = roleOverride || selectedRoleForNewMember || 'Team Member';
    const updated: ChurchTeam = {
      ...selectedTeam,
      memberIds: [...selectedTeam.memberIds, memberId],
      memberRoles: {
        ...(selectedTeam.memberRoles || {}),
        [memberId]: assignedRole,
      },
    };
    onSaveTeams(teams.map(t => (t.id === selectedTeam.id ? updated : t)));
    setSelectedRecipientIds(prev =>
      prev.includes(memberId) ? prev : [...prev, memberId]
    );
    setSelectedScheduleMemberIds(prev =>
      prev.includes(memberId) ? prev : [...prev, memberId]
    );
  };

  const handleUpdateMemberRole = (memberId: string, nextRole: string) => {
    if (!selectedTeam) return;
    const updated: ChurchTeam = {
      ...selectedTeam,
      memberRoles: {
        ...(selectedTeam.memberRoles || {}),
        [memberId]: nextRole,
      },
    };
    onSaveTeams(teams.map(t => (t.id === selectedTeam.id ? updated : t)));
  };

  const handleConfirmRemoveMember = () => {
    if (!pendingMemberRemove) return;
    const { member, team } = pendingMemberRemove;
    const nextRoles = { ...(team.memberRoles || {}) };
    delete nextRoles[member.id];
    const updated: ChurchTeam = {
      ...team,
      memberIds: team.memberIds.filter(id => id !== member.id),
      memberRoles: nextRoles,
    };
    onSaveTeams(teams.map(t => (t.id === team.id ? updated : t)));
    setSelectedRecipientIds(prev => prev.filter(id => id !== member.id));
    setPendingMemberRemove(null);
  };

  const handleConfirmTransferMember = () => {
    if (!pendingMemberTransfer) return;
    const { member, fromTeam, toTeam } = pendingMemberTransfer;
    const roleInOldTeam = fromTeam.memberRoles?.[member.id] || 'Team Member';
    const nextTeams = teams.map(t => {
      if (t.id === fromTeam.id) {
        const nextRoles = { ...(t.memberRoles || {}) };
        delete nextRoles[member.id];
        return {
          ...t,
          memberIds: t.memberIds.filter(id => id !== member.id),
          memberRoles: nextRoles,
        };
      }
      if (t.id === toTeam.id) {
        return {
          ...t,
          memberIds: t.memberIds.includes(member.id)
            ? t.memberIds
            : [...t.memberIds, member.id],
          memberRoles: {
            ...(t.memberRoles || {}),
            [member.id]: roleInOldTeam,
          },
        };
      }
      return t;
    });
    onSaveTeams(nextTeams);
    setTransferringMemberId(null);
    setPendingMemberTransfer(null);
  };

  // Auto-Assign Available Volunteers (Rotates based on least recent service & distinct serving roles)
  const handleAutoAssignVolunteers = () => {
    if (!selectedTeam || teamMembers.length === 0) return;
    const serviceCounts: Record<string, number> = {};
    teamMembers.forEach(m => {
      serviceCounts[m.id] = 0;
    });
    (selectedTeam.schedules || []).forEach(s => {
      s.assignments.forEach(a => {
        if (serviceCounts[a.memberId] !== undefined) {
          serviceCounts[a.memberId] += 1;
        }
      });
    });

    // Sort members by fewest past schedules so everyone rotates fairly
    const sorted = [...teamMembers].sort(
      (a, b) => (serviceCounts[a.id] || 0) - (serviceCounts[b.id] || 0)
    );

    const nextRoles: Record<string, string> = {};
    const chosenIds: string[] = [];
    const suggestions = roleSuggestions;

    sorted.forEach((m, idx) => {
      chosenIds.push(m.id);
      const existingRole = selectedTeam.memberRoles?.[m.id];
      nextRoles[m.id] =
        existingRole && existingRole !== 'Team Member'
          ? existingRole
          : suggestions[idx % suggestions.length] || 'Team Member';
    });

    setSelectedScheduleMemberIds(chosenIds);
    setScheduleRoleOverrides(nextRoles);
    setToastNotice(
      `Auto-assigned ${chosenIds.length} volunteer(s) with balanced serving roles!`
    );
    setTimeout(() => setToastNotice(null), 3000);
  };

  const handleCreateServiceSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || !newServiceTitle.trim() || !newServiceDate) return;
    const assignments = selectedScheduleMemberIds.map(id => ({
      memberId: id,
      role:
        scheduleRoleOverrides[id] ||
        selectedTeam.memberRoles?.[id] ||
        'Team Member',
    }));
    const newSched: TeamServiceSchedule = {
      id: `rota_${Date.now().toString(36)}`,
      serviceName: newServiceTitle.trim(),
      serviceDate: newServiceDate,
      serviceTime: formatTimeLabel(newServiceTime),
      assignments,
    };
    const updated: ChurchTeam = {
      ...selectedTeam,
      schedules: [newSched, ...(selectedTeam.schedules || [])],
    };
    onSaveTeams(teams.map(t => (t.id === selectedTeam.id ? updated : t)));
    setToastNotice(`Added "${newSched.serviceName}" duty roster!`);
    setTimeout(() => setToastNotice(null), 3500);
  };

  const handleDeleteServiceSchedule = (schedId: string) => {
    if (!selectedTeam) return;
    const updated: ChurchTeam = {
      ...selectedTeam,
      schedules: (selectedTeam.schedules || []).filter(s => s.id !== schedId),
    };
    onSaveTeams(teams.map(t => (t.id === selectedTeam.id ? updated : t)));
  };

  const handleNotifyScheduledVolunteers = (
    sched: TeamServiceSchedule,
    targetTab: 'EMAIL' | 'MESSAGE'
  ) => {
    if (!selectedTeam) return;
    const scheduledIds = sched.assignments.map(a => a.memberId);
    setSelectedRecipientIds(scheduledIds);
    setActiveWorkspaceTab(targetTab);
    const roleLines = sched.assignments
      .map(a => {
        const mem = activeMembers.find(m => m.id === a.memberId);
        return mem ? `• ${mem.name}: ${a.role}` : null;
      })
      .filter(Boolean)
      .join('\n');

    setMessageSubject(
      `${selectedTeam.name} — Duty Roster for ${sched.serviceName} (${formatAppDate(sched.serviceDate)})`
    );
    setMessageBody(
      `Hello {MemberName},\n\nYou are scheduled to serve with ${selectedTeam.name} for ${sched.serviceName} on ${formatAppDate(sched.serviceDate)} at ${sched.serviceTime || '09:30 AM'}.\n\nDuty Roster:\n${roleLines}\n\nThank you for serving!\n— ${selectedTeam.leaderName || churchName}`
    );
  };

  const handleConfirmCategoryAction = () => {
    if (!pendingCategoryAction) return;
    const { type, categoryName, newName } = pendingCategoryAction;

    if (type === 'ADD') {
      const nextCustom = Array.from(new Set([...customCategories, categoryName]));
      const nextDeleted = deletedDefaultCategories.filter(c => c !== categoryName);
      onSaveCategories?.(nextCustom, nextDeleted);
      setNewCategoryName('');
    } else if (type === 'EDIT' && newName) {
      const isDefault = DEFAULT_TEAM_CATEGORIES.includes(categoryName);
      const nextDeleted = isDefault
        ? Array.from(new Set([...deletedDefaultCategories, categoryName]))
        : deletedDefaultCategories;
      const nextCustom = Array.from(
        new Set([
          ...customCategories.filter(c => c !== categoryName),
          newName,
        ])
      );
      onSaveCategories?.(nextCustom, nextDeleted);
      onSaveTeams(
        teams.map(t =>
          t.category === categoryName ? { ...t, category: newName } : t
        )
      );
      setEditingCatOriginal(null);
      setEditingCatValue('');
    } else if (type === 'DELETE') {
      const isDefault = DEFAULT_TEAM_CATEGORIES.includes(categoryName);
      const nextDeleted = isDefault
        ? Array.from(new Set([...deletedDefaultCategories, categoryName]))
        : deletedDefaultCategories;
      const nextCustom = customCategories.filter(c => c !== categoryName);
      onSaveCategories?.(nextCustom, nextDeleted);
    }

    setPendingCategoryAction(null);
  };

  const handleConfirmSaveTemplate = () => {
    if (!pendingTemplateSave) return;
    onSaveMessageTemplates?.([...messageTemplates, pendingTemplateSave]);
    setPendingTemplateSave(null);
    setIsSavingTemplateMode(false);
    setNewTemplateTitle('');
  };

  const handleConfirmDeleteTemplate = () => {
    if (!pendingTemplateDelete) return;
    onSaveMessageTemplates?.(
      messageTemplates.filter(t => t.id !== pendingTemplateDelete.id)
    );
    setPendingTemplateDelete(null);
  };

  const triggerImmediateSend = (
    channel: 'EMAIL' | 'SMS' | 'WHATSAPP',
    subject: string,
    body: string,
    recipientIds: string[],
    attachmentsList: ComposerAttachment[] = commAttachments
  ) => {
    const chosenMembers = activeMembers.filter(m => recipientIds.includes(m.id));
    if (chosenMembers.length === 0) return;

    const personalizedSample =
      body.replace(
        /\{MemberName\}/g,
        chosenMembers.length === 1 ? chosenMembers[0].name : 'Team Member'
      ) +
      (channel === 'SMS' ? '' : formatAttachmentListForBody(attachmentsList));

    if (channel === 'EMAIL') {
      const emails = chosenMembers
        .map(m => m.email?.trim())
        .filter((em): em is string => Boolean(em));
      if (emails.length > 0) {
        const bcc = emails.join(',');
        window.location.href = `mailto:?bcc=${encodeURIComponent(
          bcc
        )}&subject=${encodeURIComponent(
          subject
        )}&body=${encodeURIComponent(personalizedSample)}`;
      }
      setToastNotice(`Prepared Email for ${chosenMembers.length} team member(s).`);
    } else if (channel === 'SMS') {
      const phones = chosenMembers
        .map(m => formatPhoneWithDialCode(m.mobile || ''))
        .filter(Boolean);
      if (phones.length > 0) {
        window.location.href = `sms:${phones.join(',')}?body=${encodeURIComponent(
          personalizedSample
        )}`;
      }
      setToastNotice(`Prepared SMS for ${chosenMembers.length} team member(s).`);
    } else if (channel === 'WHATSAPP') {
      const firstWithPhone = chosenMembers.find(m =>
        Boolean(formatWhatsAppDigits(m.mobile || ''))
      );
      if (firstWithPhone) {
        const cleanPhone = formatWhatsAppDigits(firstWithPhone.mobile || '');
        const text =
          body.replace(/\{MemberName\}/g, firstWithPhone.name) +
          formatAttachmentListForBody(attachmentsList);
        window.location.href = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
      }
      setToastNotice(`Prepared WhatsApp message for ${chosenMembers.length} team member(s).`);
    }
    setCommAttachments([]);
    setTimeout(() => setToastNotice(null), 4000);
  };

  const handleExecuteSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam) return;
    if (selectedRecipientIds.length === 0) return;

    if (isSchedulingMessage) {
      const newItem: ScheduledTeamMessage = {
        id: `sch_team_${Date.now().toString(36)}`,
        teamId: selectedTeam.id,
        teamName: selectedTeam.name,
        channel: activeChannel,
        subject: activeChannel === 'EMAIL' ? messageSubject : undefined,
        body: messageBody,
        recipientIds: selectedRecipientIds,
        recipientCount: selectedRecipientIds.length,
        scheduledDate: scheduleDate,
        scheduledTime: scheduleTime,
        attachments: commAttachments.length > 0 ? commAttachments : undefined,
        createdAt: new Date().toISOString(),
      };
      saveScheduledMessages([newItem, ...scheduledMessages]);
      setIsSchedulingMessage(false);
      setCommAttachments([]);
      setToastNotice(
        `Scheduled ${activeChannel} to ${selectedRecipientIds.length} member(s) for ${formatAppDate(scheduleDate)} at ${formatTimeLabel(scheduleTime)}.`
      );
      setTimeout(() => setToastNotice(null), 4000);
      return;
    }

    triggerImmediateSend(
      activeChannel,
      messageSubject,
      messageBody,
      selectedRecipientIds,
      commAttachments
    );
  };

  // Reusable Unified Category Pills (Compact Slim Pill + Filter + Edit Mode Toggle for Rename, Color Swatches & Delete)
  const renderCategoriesManagerContent = (includeFilter = true) => (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={newCategoryName}
          onChange={e => setNewCategoryName(e.target.value)}
          placeholder="New category..."
          className="flex-1 px-2.5 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none"
        />
        <button
          type="button"
          data-keep-menu-open="true"
          onClick={() => {
            const trimmed = newCategoryName.trim();
            if (!trimmed) return;
            setPendingCategoryAction({
              type: 'ADD',
              categoryName: trimmed,
            });
          }}
          className="px-2.5 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
        <button
          type="button"
          data-keep-menu-open="true"
          onClick={() => {
            setIsEditingCategoryPills(prev => !prev);
            setColorPickerCat(null);
          }}
          className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
            isEditingCategoryPills
              ? 'bg-emerald-600 border-emerald-600 text-white'
              : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
          }`}
        >
          <Edit className="w-3 h-3" />
          <span>{isEditingCategoryPills ? 'Done' : 'Edit'}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {includeFilter && (
          <button
            type="button"
            data-keep-menu-open="true"
            onClick={() => setCategoryFilter('ALL')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer inline-flex items-center gap-1 ${
              categoryFilter === 'ALL'
                ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-500 shadow-2xs'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <span>All</span>
            {categoryFilter === 'ALL' && <Check className="w-3 h-3" />}
          </button>
        )}

        {allCategories.map(cat => {
          const isSelected = includeFilter && categoryFilter === cat;
          const colorId = categoryColors[cat] || 'emerald';
          const colorSpec =
            CATEGORY_PILL_COLORS.find(c => c.id === colorId) ||
            CATEGORY_PILL_COLORS[0];

          if (editingCatOriginal === cat) {
            return (
              <div
                key={cat}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-400 dark:border-emerald-600 bg-white dark:bg-neutral-900"
              >
                <input
                  type="text"
                  value={editingCatValue}
                  onChange={e => setEditingCatValue(e.target.value)}
                  className="w-28 px-2 py-0.5 rounded-md bg-velaza-50 dark:bg-neutral-800 text-[11px] font-bold text-velaza-900 dark:text-white focus:outline-none"
                />
                <button
                  type="button"
                  data-keep-menu-open="true"
                  onClick={() => {
                    const trimmed = editingCatValue.trim();
                    if (!trimmed) return;
                    setPendingCategoryAction({
                      type: 'EDIT',
                      categoryName: cat,
                      newName: trimmed,
                    });
                  }}
                  className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  data-keep-menu-open="true"
                  onClick={() => setEditingCatOriginal(null)}
                  className="p-0.5 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          }

          return (
            <div
              key={cat}
              className={`inline-flex items-center rounded-full border text-[11px] font-bold transition-all ${
                isEditingCategoryPills ? 'pl-2.5 pr-1 py-0.5 gap-1' : 'px-2.5 py-1'
              } ${
                isSelected
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-500 shadow-2xs'
                  : `bg-white dark:bg-neutral-900 ${colorSpec.ring} text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800`
              }`}
            >
              <button
                type="button"
                data-keep-menu-open="true"
                onClick={() => {
                  if (includeFilter) {
                    setCategoryFilter(categoryFilter === cat ? 'ALL' : cat);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-left cursor-pointer min-w-0 py-0.5"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isSelected ? 'bg-white' : colorSpec.dot
                  }`}
                />
                <span className="truncate max-w-[130px] leading-none">{cat}</span>
                {isSelected && <Check className="w-3 h-3 shrink-0" />}
              </button>

              {isEditingCategoryPills && (
                <div
                  onClick={e => e.stopPropagation()}
                  className={`shrink-0 flex items-center ${
                    isSelected
                      ? '[&_button]:!text-white/90 [&_button:hover]:!bg-white/15'
                      : ''
                  }`}
                >
                  <ActionMenu
                    buttonClassName="!min-w-0 !min-h-0 !w-5 !h-5 !p-0 rounded-full [&_svg]:!w-3 [&_svg]:!h-3"
                    items={[
                      {
                        label: 'Rename Category',
                        icon: Edit,
                        onClick: () => {
                          setEditingCatOriginal(cat);
                          setEditingCatValue(cat);
                        },
                      },
                      {
                        label: 'Change Pill Color',
                        icon: Sparkles,
                        onClick: () =>
                          setColorPickerCat(prev => (prev === cat ? null : cat)),
                      },
                      {
                        label: 'Delete Category',
                        icon: Trash2,
                        variant: 'danger' as const,
                        skipConfirm: true,
                        onClick: () =>
                          setPendingCategoryAction({
                            type: 'DELETE',
                            categoryName: cat,
                          }),
                      },
                    ]}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Visual Color Swatch Picker when "Change Pill Color" is clicked */}
      {colorPickerCat && (
        <div
          data-keep-menu-open="true"
          className="p-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 space-y-2 animate-fade-in"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-velaza-800 dark:text-white truncate">
              Choose Color for &ldquo;{colorPickerCat}&rdquo;
            </span>
            <button
              type="button"
              data-keep-menu-open="true"
              onClick={() => setColorPickerCat(null)}
              className="p-0.5 text-velaza-400 hover:text-velaza-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_PILL_COLORS.map(c => {
              const active = (categoryColors[colorPickerCat] || 'emerald') === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  data-keep-menu-open="true"
                  onClick={() => selectCategoryColor(colorPickerCat, c.id)}
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                    active
                      ? 'bg-velaza-900 dark:bg-white text-white dark:text-neutral-900 border-velaza-900 dark:border-white'
                      : `bg-white dark:bg-neutral-900 ${c.ring} text-velaza-800 dark:text-neutral-200`
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${c.dot}`} />
                  <span>{c.label}</span>
                  {active && <Check className="w-3 h-3" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );

  // Reusable Category Manager Content (Anchored popover on desktop, embedded cleanly in mobile Page Options)
  const renderCategoriesPopover = (forceInline = false) => {
    if (!isCategoryModalOpen) return null;
    return (
      <div
        onClick={e => e.stopPropagation()}
        data-keep-menu-open="true"
        className={
          forceInline
            ? 'w-full mt-2 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-sm overflow-visible animate-fade-in'
            : 'relative sm:absolute sm:right-0 sm:top-full mt-2 w-full sm:w-80 z-[95] bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-lg sm:shadow-2xl overflow-visible animate-fade-in'
        }
      >
        <div className="px-3.5 py-2.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Tags className="w-3.5 h-3.5 text-emerald-600" />
            <h3 className="text-xs font-extrabold text-velaza-900 dark:text-white">
              Team Categories
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              data-keep-menu-open="true"
              onClick={() => setIsEditingCategoryPills(prev => !prev)}
              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                isEditingCategoryPills
                  ? 'bg-emerald-600 text-white'
                  : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
              }`}
            >
              {isEditingCategoryPills ? 'Done' : 'Edit'}
            </button>
            <button
              type="button"
              data-keep-menu-open="true"
              onClick={() => setIsCategoryModalOpen(false)}
              className="p-1 rounded-lg text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="p-3">
          {renderCategoriesManagerContent(true)}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {isFormOpen ? (
        /* APP-STYLED CHMEETINGS EDIT / CREATE TEAM & TEAM ROLES WORKSPACE */
        <div className="space-y-4 animate-fade-in pb-24">
          {/* Clean Outside Header Bar: Standard Back Button + Title (No Enclosing White Box, No Subtitles) */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate">
                {editingTeam ? 'Edit Team' : 'Create Team'}
              </h1>
            </div>
          </div>

          <div className="bg-velaza-50/60 dark:bg-neutral-950 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs overflow-visible">
            <form
              id="inline-team-form"
              onSubmit={handleRequestSaveTeam}
              data-skip-global-confirm="true"
              className="p-4 sm:p-6 space-y-5"
            >
              {/* TOP CARD: Team Name * + Searchable Leader Combobox + Category */}
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 shadow-2xs grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-5">
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                    Team Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={teamName}
                    onChange={e => setTeamName(e.target.value)}
                    placeholder="e.g. Worship Team"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>

                {/* Searchable Team Leader Combobox */}
                <div className="md:col-span-4 relative">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                      Leader
                    </label>
                    {(leaderSearchQuery || teamLeaderName) && (
                      <button
                        type="button"
                        onClick={() => {
                          setLeaderSearchQuery('');
                          setTeamLeaderName('');
                          setTeamLeaderId('');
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
                      value={leaderSearchQuery}
                      onFocus={() => setIsLeaderDropdownOpen(true)}
                      onChange={e => {
                        setLeaderSearchQuery(e.target.value);
                        setTeamLeaderName(e.target.value);
                        setIsLeaderDropdownOpen(true);
                      }}
                      placeholder="Type or search team leader..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                    {isLeaderDropdownOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-20"
                          onClick={() => setIsLeaderDropdownOpen(false)}
                        />
                        <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-30 p-1.5 divide-y divide-velaza-100 dark:divide-neutral-800">
                          {matchingLeaderMembers.map(m => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setTeamLeaderId(m.id);
                                setTeamLeaderName(m.name);
                                setLeaderSearchQuery(m.name);
                                setIsLeaderDropdownOpen(false);
                              }}
                              className="w-full px-3 py-2 text-left text-xs font-bold text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 rounded-xl flex items-center justify-between cursor-pointer"
                            >
                              <span>{m.name}</span>
                              {teamLeaderId === m.id && (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              )}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Category CustomSelect */}
                <div className="md:col-span-3 relative" ref={categoryPopoverRef}>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                      Category
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsCategoryModalOpen(prev => !prev)}
                      className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      + Category
                    </button>
                  </div>
                  <CustomSelect
                    value={teamCategory}
                    onChange={val => setTeamCategory(val)}
                    options={allCategories.map(cat => ({
                      value: cat,
                      label: cat,
                    }))}
                  />
                  {renderCategoriesPopover()}
                </div>
              </div>

              {/* BOTTOM CARD: Team Roles + Reset Order + Add Role */}
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-extrabold text-velaza-900 dark:text-white">
                    Team Roles ({roleDefinitionsDraft.length})
                  </h3>
                  <div className="flex items-center gap-2">
                    {roleDefinitionsDraft.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (editingTeam) {
                            setRoleDefinitionsDraft(
                              ensureTeamRoleDefinitions(editingTeam, activeMembers)
                            );
                          } else {
                            setRoleDefinitionsDraft(prev =>
                              [...prev].sort((a, b) =>
                                a.roleName.localeCompare(b.roleName)
                              )
                            );
                          }
                          setToastNotice('Reset role order');
                          setTimeout(() => setToastNotice(null), 2500);
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100 cursor-pointer"
                      >
                        Reset Order
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setRoleDefinitionsDraft(prev => [
                          ...prev,
                          {
                            id: `role_${Date.now()}_${prev.length}`,
                            roleName:
                              (ROLE_SUGGESTIONS_BY_CATEGORY[teamCategory] ||
                                roleSuggestions)[0] || 'Choir',
                            leaderName: '',
                            neededVolunteers: 1,
                            usuallyServedByMemberIds: [],
                            autoConfirmRegulars: false,
                          },
                        ])
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Role</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {roleDefinitionsDraft.map((roleDef, rIdx) => {
                    const isAddingPeopleHere = openAddPeopleRoleId === roleDef.id;
                    const isDropTarget =
                      dragOverRoleId === roleDef.id ||
                      dragOverRoleCardIdx === rIdx;
                    const isVocalTeam =
                      teamName.toLowerCase().includes('choir') ||
                      teamName.toLowerCase().includes('vocal');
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
                      : ROLE_SUGGESTIONS_BY_CATEGORY[teamCategory] ||
                        roleSuggestions;
                    const extraRoles = customTeamRolesByCat[teamCategory] || [];
                    const categoryRoleOptions = Array.from(
                      new Set([
                        ...(roleDef.roleName ? [roleDef.roleName] : []),
                        ...baseCatRoles,
                        ...extraRoles,
                      ])
                    );

                    const handleSaveNewRoleInTeams = () => {
                      const clean = newCustomRoleName.trim();
                      if (!clean) return;
                      const nextMap = {
                        ...customTeamRolesByCat,
                        [teamCategory]: Array.from(
                          new Set([
                            ...(customTeamRolesByCat[teamCategory] || []),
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
                      setRoleDefinitionsDraft(prev =>
                        prev.map((r, i) =>
                          i === rIdx ? { ...r, roleName: clean } : r
                        )
                      );
                      setNewCustomRoleName('');
                      setCreatingCustomRoleForId(null);
                    };

                    return (
                      <div
                        key={roleDef.id}
                        onDragOver={e => {
                          e.preventDefault();
                          if (draggedRoleCardIdx !== null) {
                            if (dragOverRoleCardIdx !== rIdx) {
                              setDragOverRoleCardIdx(rIdx);
                            }
                            return;
                          }
                          if (dragOverRoleId !== roleDef.id) {
                            setDragOverRoleId(roleDef.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverRoleCardIdx === rIdx) {
                            setDragOverRoleCardIdx(null);
                          }
                          if (dragOverRoleId === roleDef.id) {
                            setDragOverRoleId(null);
                          }
                        }}
                        onDrop={e => {
                          e.preventDefault();
                          setDragOverRoleCardIdx(null);
                          setDragOverRoleId(null);
                          if (
                            draggedRoleCardIdx !== null &&
                            draggedRoleCardIdx !== rIdx
                          ) {
                            setRoleDefinitionsDraft(prev => {
                              const copy = [...prev];
                              const [moved] = copy.splice(draggedRoleCardIdx, 1);
                              copy.splice(rIdx, 0, moved);
                              return copy;
                            });
                            setDraggedRoleCardIdx(null);
                            if (
                              typeof navigator !== 'undefined' &&
                              navigator.vibrate
                            ) {
                              navigator.vibrate(25);
                            }
                            return;
                          }
                          setDraggedRoleCardIdx(null);
                          if (!draggedRoleMember) return;
                          const { fromRoleId, memberId } = draggedRoleMember;
                          if (fromRoleId === roleDef.id) {
                            setDraggedRoleMember(null);
                            return;
                          }
                          setRoleDefinitionsDraft(prev =>
                            prev.map(r => {
                              if (r.id === fromRoleId) {
                                return {
                                  ...r,
                                  usuallyServedByMemberIds:
                                    r.usuallyServedByMemberIds.filter(
                                      id => id !== memberId
                                    ),
                                };
                              }
                              if (r.id === roleDef.id) {
                                return {
                                  ...r,
                                  usuallyServedByMemberIds: Array.from(
                                    new Set([
                                      ...r.usuallyServedByMemberIds,
                                      memberId,
                                    ])
                                  ),
                                };
                              }
                              return r;
                            })
                          );
                          setDraggedRoleMember(null);
                        }}
                        className={`p-4 sm:p-5 rounded-2xl border transition-colors shadow-2xs space-y-4 ${
                          isDropTarget
                            ? 'border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/20'
                            : 'border-velaza-200 dark:border-neutral-800 bg-velaza-50/30 dark:bg-neutral-900/90'
                        }`}
                      >
                        {/* Top Row: 6-Dot Drag Handle + Role + Leader + Needed Volunteers + Ask Availability + Trash */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 items-end">
                          <div className="md:col-span-4 flex items-end gap-2">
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
                              className="pb-2.5 text-velaza-400 hover:text-velaza-700 dark:hover:text-neutral-200 cursor-grab active:cursor-grabbing shrink-0"
                              title="Drag 6-dot handle to reorder role"
                            >
                              <GripVertical className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between mb-1.5">
                                  <label
                                    className={`block text-[11px] font-extrabold uppercase tracking-wider ${
                                      invalidRoleIdsForCategory.has(roleDef.id)
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-velaza-500 dark:text-neutral-400'
                                    }`}
                                  >
                                    Role <span className="text-rose-600">*</span>
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCreatingCustomRoleForId(prev =>
                                        prev === roleDef.id ? null : roleDef.id
                                      );
                                      setNewCustomRoleName('');
                                    }}
                                    className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                                  >
                                    {creatingCustomRoleForId === roleDef.id
                                      ? 'Cancel'
                                      : '+ New Role'}
                                  </button>
                                </div>
                                {creatingCustomRoleForId === roleDef.id ? (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      autoFocus
                                      value={newCustomRoleName}
                                      onChange={e =>
                                        setNewCustomRoleName(e.target.value)
                                      }
                                      placeholder="New role name..."
                                      className="flex-1 h-10 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold text-velaza-900 dark:text-white focus:outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={handleSaveNewRoleInTeams}
                                      className="h-10 px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                                    >
                                      Add
                                    </button>
                                  </div>
                                ) : (
                                  <div
                                    className={
                                      invalidRoleIdsForCategory.has(roleDef.id)
                                        ? 'rounded-xl ring-2 ring-rose-500/80 bg-rose-50/40 dark:bg-rose-950/20'
                                        : ''
                                    }
                                  >
                                    <CustomSelect
                                      value={
                                        invalidRoleIdsForCategory.has(roleDef.id)
                                          ? ''
                                          : roleDef.roleName || ''
                                      }
                                      placeholder={
                                        roleDef.roleName
                                          ? `${roleDef.roleName} (Select valid role for ${teamCategory})`
                                          : `Select role for ${teamCategory}...`
                                      }
                                      onChange={val => {
                                        if (val === '__CREATE_NEW_ROLE__') {
                                          setCreatingCustomRoleForId(roleDef.id);
                                          setNewCustomRoleName('');
                                          return;
                                        }
                                        setRoleDefinitionsDraft(prev =>
                                          prev.map((r, i) =>
                                            i === rIdx ? { ...r, roleName: val } : r
                                          )
                                        );
                                      }}
                                      options={[
                                        ...getValidRolesForCategory(
                                          teamCategory,
                                          teamName
                                        ).map(rName => ({
                                          value: rName,
                                          label: rName,
                                        })),
                                        {
                                          value: '__CREATE_NEW_ROLE__',
                                          label: '+ Create New Role...',
                                        },
                                      ]}
                                    />
                                  </div>
                                )}
                                {invalidRoleIdsForCategory.has(roleDef.id) && (
                                  <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                                    {roleDef.roleName
                                      ? `"${roleDef.roleName}" is not in ${teamCategory}. Choose a matching role or create one.`
                                      : `Please select a role for ${teamCategory}.`}
                                  </p>
                                )}
                              </div>
                            </div>

                          {/* Role Leader (Searchable Combobox) */}
                          <div className="md:col-span-3 relative">
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                                Leader
                              </label>
                              {roleDef.leaderName && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRoleDefinitionsDraft(prev =>
                                      prev.map((r, i) =>
                                        i === rIdx
                                          ? {
                                              ...r,
                                              leaderName: '',
                                              leaderId: undefined,
                                            }
                                          : r
                                      )
                                    )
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
                                  openRoleLeaderComboId === roleDef.id
                                    ? roleLeaderComboQuery
                                    : roleDef.leaderName || ''
                                }
                                onFocus={() => {
                                  setOpenRoleLeaderComboId(roleDef.id);
                                  setRoleLeaderComboQuery(
                                    roleDef.leaderName || ''
                                  );
                                }}
                                onChange={e => {
                                  const val = e.target.value;
                                  setOpenRoleLeaderComboId(roleDef.id);
                                  setRoleLeaderComboQuery(val);
                                  setRoleDefinitionsDraft(prev =>
                                    prev.map((r, i) =>
                                      i === rIdx
                                        ? { ...r, leaderName: val }
                                        : r
                                    )
                                  );
                                }}
                                placeholder="Type or search role leader..."
                                className="w-full h-10 px-3.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                              />
                              {openRoleLeaderComboId === roleDef.id && (
                                <>
                                  <div
                                    className="fixed inset-0 z-20"
                                    onClick={() => setOpenRoleLeaderComboId(null)}
                                  />
                                  <div className="absolute left-0 right-0 top-full mt-1 max-h-48 overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-30 p-1.5 divide-y divide-velaza-100 dark:divide-neutral-800">
                                    {activeMembers
                                      .filter(
                                        m =>
                                          !roleLeaderComboQuery.trim() ||
                                          m.name
                                            .toLowerCase()
                                            .includes(
                                              roleLeaderComboQuery
                                                .trim()
                                                .toLowerCase()
                                            )
                                      )
                                      .slice(0, 12)
                                      .map(m => (
                                        <button
                                          key={m.id}
                                          type="button"
                                          onClick={() => {
                                            setRoleDefinitionsDraft(prev =>
                                              prev.map((r, i) =>
                                                i === rIdx
                                                  ? {
                                                      ...r,
                                                      leaderName: m.name,
                                                      leaderId: m.id,
                                                    }
                                                  : r
                                              )
                                            );
                                            setOpenRoleLeaderComboId(null);
                                          }}
                                          className="w-full px-3 py-2 text-left text-xs font-bold text-velaza-900 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800 rounded-xl flex items-center justify-between cursor-pointer"
                                        >
                                          <span>{m.name}</span>
                                          {roleDef.leaderName === m.name && (
                                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                                          )}
                                        </button>
                                      ))}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Needed Volunteers + Ask Availability / Auto-Confirm Regulars + Delete */}
                          <div className="md:col-span-5 flex items-end justify-between gap-2">
                            <div className="w-24 sm:w-28 shrink-0">
                              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5 whitespace-nowrap">
                                Needed ({roleDef.usuallyServedByMemberIds.length}/{roleDef.neededVolunteers})
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={99}
                                value={roleDef.neededVolunteers}
                                onChange={e => {
                                  const val = Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  );
                                  setRoleDefinitionsDraft(prev =>
                                    prev.map((r, i) =>
                                      i === rIdx
                                        ? { ...r, neededVolunteers: val }
                                        : r
                                    )
                                  );
                                }}
                                className="w-full h-10 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white focus:outline-none"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  !roleDef.autoConfirmRegulars &&
                                  !availabilitySentRoles[roleDef.id]
                                ) {
                                  setAvailabilitySentRoles(prev => ({
                                    ...prev,
                                    [roleDef.id]: true,
                                  }));
                                  setToastNotice(
                                    `Requested availability for "${roleDef.roleName}"!`
                                  );
                                  setTimeout(() => setToastNotice(null), 2800);
                                  return;
                                }
                                setAvailabilitySentRoles(prev => ({
                                  ...prev,
                                  [roleDef.id]: false,
                                }));
                                setRoleDefinitionsDraft(prev =>
                                  prev.map((r, i) =>
                                    i === rIdx
                                      ? {
                                          ...r,
                                          autoConfirmRegulars:
                                            !r.autoConfirmRegulars,
                                        }
                                      : r
                                  )
                                );
                              }}
                              title="Click to request availability or toggle Auto-Confirm Regulars"
                              className={`flex-1 h-10 px-2.5 rounded-xl text-[11px] font-extrabold border transition-colors cursor-pointer truncate ${
                                roleDef.autoConfirmRegulars
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                                  : availabilitySentRoles[roleDef.id]
                                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                                    : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50'
                              }`}
                            >
                              {roleDef.autoConfirmRegulars
                                ? '✓ Auto-Confirm'
                                : availabilitySentRoles[roleDef.id]
                                  ? '✓ Availability Asked'
                                  : 'Ask Availability'}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setRoleDefinitionsDraft(prev =>
                                  prev.filter((_, i) => i !== rIdx)
                                )
                              }
                              className="w-10 h-10 flex items-center justify-center text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl border border-transparent hover:border-rose-200 cursor-pointer shrink-0"
                              title="Delete Role"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Bottom Row: Usually Served By + Member Chips + Add People */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 pl-6 relative">
                          <span className="text-xs font-extrabold text-velaza-500 dark:text-neutral-400 mr-1">
                            Usually Served By
                          </span>

                          {roleDef.usuallyServedByMemberIds.map(memId => {
                            const mem = activeMembers.find(m => m.id === memId);
                            if (!mem) return null;
                            return (
                              <div
                                key={mem.id}
                                draggable
                                onDragStart={() =>
                                  setDraggedRoleMember({
                                    fromRoleId: roleDef.id,
                                    memberId: mem.id,
                                  })
                                }
                                onDragEnd={() => {
                                  setDraggedRoleMember(null);
                                  setDragOverRoleId(null);
                                }}
                                title="Drag to move to another role"
                                className="inline-flex items-center gap-1.5 pl-1.5 pr-2.5 py-1 rounded-full bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-900 dark:text-white shadow-2xs cursor-grab active:cursor-grabbing"
                              >
                                <span
                                  className={`w-5 h-5 rounded-full text-[9px] font-bold flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                                    mem.name
                                  )}`}
                                >
                                  {getMemberInitials(mem.name)}
                                </span>
                                <span>{mem.name}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRoleDefinitionsDraft(prev =>
                                      prev.map((r, i) =>
                                        i === rIdx
                                          ? {
                                              ...r,
                                              usuallyServedByMemberIds:
                                                r.usuallyServedByMemberIds.filter(
                                                  id => id !== mem.id
                                                ),
                                            }
                                          : r
                                      )
                                    )
                                  }
                                  className="text-velaza-400 hover:text-rose-600 ml-0.5 cursor-pointer"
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
                                setOpenAddPeopleRoleId(
                                  isAddingPeopleHere ? null : roleDef.id
                                );
                                setAddPeopleSearchQuery('');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-400 hover:underline px-2.5 py-1 rounded-full bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add People</span>
                            </button>

                            {isAddingPeopleHere && (
                              <div className="absolute left-0 top-full mt-1.5 w-64 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl p-2.5 z-40 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <input
                                    type="text"
                                    autoFocus
                                    value={addPeopleSearchQuery}
                                    onChange={e =>
                                      setAddPeopleSearchQuery(e.target.value)
                                    }
                                    placeholder="Search member..."
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setOpenAddPeopleRoleId(null)}
                                    className="p-1 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <div className="max-h-44 overflow-y-auto divide-y divide-velaza-100 dark:divide-neutral-800">
                                  {activeMembers
                                    .filter(
                                      m =>
                                        !roleDef.usuallyServedByMemberIds.includes(
                                          m.id
                                        ) &&
                                        (!addPeopleSearchQuery.trim() ||
                                          m.name
                                            .toLowerCase()
                                            .includes(
                                              addPeopleSearchQuery
                                                .trim()
                                                .toLowerCase()
                                            ))
                                    )
                                    .slice(0, 12)
                                    .map(m => (
                                      <button
                                        key={m.id}
                                        type="button"
                                        onClick={() => {
                                          setRoleDefinitionsDraft(prev =>
                                            prev.map((r, i) =>
                                              i === rIdx
                                                ? {
                                                    ...r,
                                                    usuallyServedByMemberIds: [
                                                      ...r.usuallyServedByMemberIds,
                                                      m.id,
                                                    ],
                                                  }
                                                : r
                                            )
                                          );
                                        }}
                                        className="w-full py-1.5 px-2 text-left hover:bg-velaza-50 dark:hover:bg-neutral-800 rounded-lg flex items-center justify-between gap-2 cursor-pointer"
                                      >
                                        <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                          {m.name}
                                        </span>
                                        <Plus className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      </button>
                                    ))}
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

              {/* Bottom Action Bar: Cancel + Save (Blocked when Category Role Mismatch) */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {hasCategoryRoleMismatch ? (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    Select a valid role for &ldquo;{teamCategory}&rdquo; on highlighted cards before saving.
                  </p>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={hasCategoryRoleMismatch}
                    className="px-6 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                  >
                    Save Team
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : selectedTeam ? (
        /* OPEN TEAM WORKSPACE: Inline on both mobile & desktop */
        <div className="space-y-3 sm:space-y-3.5 animate-fade-in pb-24 sm:pb-8">
          {/* Top Bar Outside Above Card: Back Button */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setSelectedTeamId(null)}
              className="px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 inline-flex items-center gap-1.5 shadow-2xs"
              title="Back to Serving Teams"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Serving Teams</span>
            </button>
          </div>

          {/* Team Workspace Header Card: Team Info + Inline Tabs + Edit Action */}
          <div className="p-3.5 sm:px-5 sm:py-4 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-xs">
            {/* Left: Team Title & Meta */}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-xl font-extrabold text-velaza-900 dark:text-white truncate">
                  {selectedTeam.name}
                </h2>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  · {selectedTeam.category}
                </span>
                <span className="text-xs font-mono text-velaza-500 dark:text-neutral-400">
                  · {teamMembers.length} {teamMembers.length === 1 ? 'Member' : 'Members'}
                </span>
              </div>
              <p className="text-[11px] font-bold text-velaza-500 dark:text-neutral-400 flex items-center gap-1 mt-0.5 truncate">
                <Crown className="w-3 h-3 text-amber-500 shrink-0" />
                <span className="truncate">
                  Leader: <strong className="text-velaza-900 dark:text-white">{selectedTeam.leaderName || 'Unassigned'}</strong>
                </span>
              </p>
            </div>

            {/* Right / Inline Row: Member-Profile-Style Icon Tab Bar + Edit Button */}
            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
              <div className="flex items-center gap-2 bg-velaza-50/80 dark:bg-neutral-950/60 border border-velaza-200/80 dark:border-neutral-800 p-1.5 rounded-2xl">
                <div className="inline-flex items-center gap-1 bg-velaza-100/90 dark:bg-neutral-800 p-1 rounded-xl">
                  {(
                    [
                      {
                        id: 'ROSTER' as const,
                        label: `Members (${teamMembers.length})`,
                        icon: Users,
                      },
                      {
                        id: 'SCHEDULE' as const,
                        label: `Duty Roster (${(selectedTeam.schedules || []).length})`,
                        icon: ClipboardList,
                      },
                      {
                        id: 'CHAT' as const,
                        label: 'Team Chat',
                        icon: MessageCircle,
                      },
                      {
                        id: 'EMAIL' as const,
                        label: 'Email',
                        icon: Mail,
                      },
                      {
                        id: 'MESSAGE' as const,
                        label: 'Message',
                        icon: MessageSquare,
                      },
                    ]
                  ).map(tab => {
                    const TabIcon = tab.icon;
                    const active = activeWorkspaceTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleSwitchWorkspaceTab(tab.id)}
                        title={tab.label}
                        aria-label={tab.label}
                        className={`w-10 h-8 sm:w-11 sm:h-8 rounded-lg flex items-center justify-center transition-all touch-manipulation ${
                          active
                            ? 'bg-velaza-800 text-white dark:bg-emerald-600 shadow-xs'
                            : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-neutral-700/50'
                        }`}
                      >
                        <TabIcon className="w-4 h-4 shrink-0" />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-extrabold text-velaza-800 dark:text-emerald-400 px-2 whitespace-nowrap">
                  {activeWorkspaceTab === 'ROSTER'
                    ? `Members (${teamMembers.length})`
                    : activeWorkspaceTab === 'SCHEDULE'
                    ? `Duty Roster (${(selectedTeam.schedules || []).length})`
                    : activeWorkspaceTab === 'CHAT'
                    ? 'Team Chat'
                    : activeWorkspaceTab === 'EMAIL'
                    ? 'Email'
                    : 'Message'}
                </span>
              </div>

              {/* Unified 3-Dot ActionMenu for Edit Team & Delete Team across Mobile & Desktop */}
              <ActionMenu
                items={[
                  {
                    label: 'Edit Team',
                    icon: Edit,
                    onClick: () => openEditModal(selectedTeam),
                  },
                  {
                    label: 'Delete Team',
                    icon: Trash2,
                    variant: 'danger',
                    onClick: () => setDeleteTarget(selectedTeam),
                  },
                ]}
              />
            </div>
          </div>

          {toastNotice && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-between shadow-md">
              <span>{toastNotice}</span>
              <button type="button" onClick={() => setToastNotice(null)}>
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Team Workspace Body */}
          {activeWorkspaceTab === 'ROSTER' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Current Team Members (No phone number shown; 3-dot ActionMenu for Transfer & Remove) */}
              <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white">
                    Serving Team Members ({teamMembers.length})
                  </h3>
                </div>

                {teamMembers.length === 0 ? (
                  <div className="py-12 text-center text-xs text-velaza-400 dark:text-neutral-500">
                    No members assigned to this team yet. Select a serving role and assign members from the right panel.
                  </div>
                ) : (
                  <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {teamMembers.map(m => {
                      const otherTeams = teams.filter(
                        t => t.id !== selectedTeam.id
                      );
                      const isTransferring = transferringMemberId === m.id;
                      const assignedRole =
                        selectedTeam.memberRoles?.[m.id] || 'Team Member';
                      const isSignedIn = signedInMemberIds.has(m.id);
                      const teamConv = (chatConversations || []).find(
                        c => c.id === `conv_team_${selectedTeam.id}`
                      );
                      const hasMessaged = Boolean(
                        teamConv?.messages.some(
                          msg =>
                            msg.senderId === m.id ||
                            msg.senderName.toLowerCase() === m.name.toLowerCase()
                        )
                      );

                      return (
                        <div
                          key={m.id}
                          className="py-3 flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className={`w-9 h-9 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                                  m.name
                                )}`}
                              >
                                {getMemberInitials(m.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                                  {m.name}
                                  {(m.churchTitle || m.churchTitles?.[0]) && (
                                    <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                      {' · '}
                                      {m.churchTitle || m.churchTitles?.[0]}
                                    </span>
                                  )}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                  <div className="w-40">
                                    <CustomSelect
                                      value={assignedRole}
                                      onChange={val =>
                                        handleUpdateMemberRole(m.id, val)
                                      }
                                      options={Array.from(
                                        new Set([assignedRole, ...roleSuggestions, 'Team Member'])
                                      ).map(r => ({
                                        value: r,
                                        label: r,
                                      }))}
                                    />
                                  </div>
                                  <span
                                    className={`text-[10px] font-bold ${
                                      isSignedIn
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-velaza-400'
                                    }`}
                                  >
                                    · {isSignedIn ? 'Signed In' : 'Not Signed In'}
                                  </span>
                                  {hasMessaged && (
                                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                                      · Messaged
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0">
                              <ActionMenu
                                items={[
                                  {
                                    label: isSignedIn
                                      ? 'Unmark Signed-In App User'
                                      : 'Mark as Signed-In App User',
                                    icon: Check,
                                    skipConfirm: true,
                                    onClick: () => {
                                      const next = toggleMemberSignedInAppStatus(
                                        m.id,
                                        members
                                      );
                                      setSignedInMemberIds(next);
                                    },
                                  },
                                  ...(otherTeams.length > 0
                                    ? [
                                        {
                                          label: isTransferring
                                            ? 'Cancel Transfer'
                                            : 'Transfer to Another Team',
                                          icon: ArrowRightLeft,
                                          onClick: () =>
                                            setTransferringMemberId(
                                              isTransferring ? null : m.id
                                            ),
                                        },
                                      ]
                                    : []),
                                  {
                                    label: 'Remove from Team',
                                    icon: UserMinus,
                                    variant: 'danger' as const,
                                    skipConfirm: true,
                                    onClick: () =>
                                      setPendingMemberRemove({
                                        member: m,
                                        team: selectedTeam,
                                      }),
                                  },
                                ]}
                              />
                            </div>
                          </div>

                          {isTransferring && otherTeams.length > 0 && (
                            <div className="p-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-velaza-700 dark:text-neutral-300">
                                Transfer {m.name} to:
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {otherTeams.map(targetTeam => (
                                  <button
                                    key={targetTeam.id}
                                    type="button"
                                    onClick={() =>
                                      setPendingMemberTransfer({
                                        member: m,
                                        fromTeam: selectedTeam,
                                        toTeam: targetTeam,
                                      })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 hover:border-emerald-500 text-xs font-bold text-velaza-900 dark:text-white"
                                  >
                                    {targetTeam.name}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: Simplified One-Click Assign Member from Directory */}
              <div className="lg:col-span-5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white">
                    Assign Member from Directory
                  </h3>
                </div>

                {/* Compact Role Picker Pills */}
                <div className="flex flex-wrap gap-1">
                  {roleSuggestions.map(role => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRoleForNewMember(role)}
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all ${
                        selectedRoleForNewMember === role
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                          : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={e => setMemberSearch(e.target.value)}
                    placeholder="Search member name..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div className="divide-y divide-velaza-100 dark:divide-neutral-800 max-h-[48vh] overflow-y-auto pr-1">
                  {availableMembersToAdd.map(m => (
                    <div
                      key={m.id}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-full font-bold text-[10px] flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                            m.name
                          )}`}
                        >
                          {getMemberInitials(m.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                            {m.name}
                          </p>
                          <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold truncate">
                            Role: {selectedRoleForNewMember}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddMemberToTeam(m.id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                      >
                        <UserPlus className="w-3 h-3" />
                        <span>Assign</span>
                      </button>
                    </div>
                  ))}
                  {availableMembersToAdd.length === 0 && (
                    <p className="py-6 text-center text-xs text-velaza-400">
                      All matching church members are already in this team.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : activeWorkspaceTab === 'SCHEDULE' ? (
            /* ENHANCED SERVICE / SUNDAY DUTY ROSTER (ROTA) VIEW WITH ONE-CLICK ROLE PICKER & AUTO-ASSIGN */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-emerald-600" />
                    <span>Schedule Sunday Duty Roster</span>
                  </h3>

                  <button
                    type="button"
                    onClick={handleAutoAssignVolunteers}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                    title="Automatically assign available team members across serving roles"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Auto-Assign</span>
                  </button>
                </div>

                <form onSubmit={handleCreateServiceSchedule} data-skip-global-confirm="true" className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                      Service / Event Name
                    </label>
                    <div className="flex flex-wrap gap-1 mb-1.5">
                      {['Sunday Morning Worship', 'Sunday Evening Service', 'Youth & Special Service'].map(preset => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setNewServiceTitle(preset)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            newServiceTitle === preset
                              ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600'
                              : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-400 border-velaza-200 dark:border-neutral-700'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      required
                      value={newServiceTitle}
                      onChange={e => setNewServiceTitle(e.target.value)}
                      placeholder="e.g. Sunday Morning Service"
                      className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs font-bold text-velaza-900 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                          Service Date
                        </label>
                        <button
                          type="button"
                          onClick={() => setNewServiceDate(getNextSundayIso(0))}
                          className="text-[10px] font-bold text-emerald-600 hover:underline"
                        >
                          Next Sun
                        </button>
                      </div>
                      <CustomDatePicker
                        value={newServiceDate}
                        onChange={setNewServiceDate}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                        Call / Service Time
                      </label>
                      <CustomTimePicker
                        value={newServiceTime}
                        onChange={setNewServiceTime}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                        One-Click Volunteers &amp; Roles ({selectedScheduleMemberIds.length}/{teamMembers.length})
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedScheduleMemberIds.length === teamMembers.length) {
                            setSelectedScheduleMemberIds([]);
                          } else {
                            setSelectedScheduleMemberIds(teamMembers.map(m => m.id));
                          }
                        }}
                        className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400"
                      >
                        {selectedScheduleMemberIds.length === teamMembers.length
                          ? 'Clear All'
                          : 'Select All'}
                      </button>
                    </div>
                    {teamMembers.length === 0 ? (
                      <p className="text-xs text-velaza-400 py-2">
                        Assign members to this team first under the Members tab.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {teamMembers.map(m => {
                          const checked = selectedScheduleMemberIds.includes(m.id);
                          const currentRole =
                            scheduleRoleOverrides[m.id] ||
                            selectedTeam.memberRoles?.[m.id] ||
                            'Team Member';
                          const conflict = getMemberBlackoutConflict(
                            m.id,
                            m.name,
                            newServiceDate,
                            blackoutEntries
                          );
                          const isBlocked =
                            Boolean(conflict) ||
                            (m.blockoutDates || []).includes(newServiceDate);
                          return (
                            <div
                              key={m.id}
                              className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                                isBlocked
                                  ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
                                  : checked
                                    ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-700'
                                    : 'bg-velaza-50/40 dark:bg-neutral-800/40 border-velaza-200/70 dark:border-neutral-800 opacity-60'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedScheduleMemberIds(prev =>
                                    prev.includes(m.id)
                                      ? prev.filter(id => id !== m.id)
                                      : [...prev, m.id]
                                  )
                                }
                                className="flex items-center gap-2 text-left min-w-0 flex-1"
                              >
                                <span
                                  className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                    checked
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'border-velaza-300 dark:border-neutral-600'
                                  }`}
                                >
                                  {checked && <Check className="w-3 h-3" />}
                                </span>
                                <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                  {m.name}
                                </span>
                                {isBlocked && (
                                  <span
                                    title={
                                      conflict?.reason
                                        ? `Blockout: ${conflict.reason}`
                                        : 'Blockout Date on this service date'
                                    }
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-rose-500/20 text-rose-700 dark:text-rose-300 text-[9px] font-black uppercase shrink-0"
                                  >
                                    <CalendarOff className="w-2.5 h-2.5" />
                                    <span>Blockout</span>
                                  </span>
                                )}
                              </button>

                              {/* One-Click Role Picker per Scheduled Volunteer */}
                              <div className="w-40 shrink-0">
                                <CustomSelect
                                  value={currentRole}
                                  onChange={val =>
                                    setScheduleRoleOverrides(prev => ({
                                      ...prev,
                                      [m.id]: val,
                                    }))
                                  }
                                  options={Array.from(
                                    new Set([currentRole, ...roleSuggestions, 'Team Member'])
                                  ).map(r => ({
                                    value: r,
                                    label: r,
                                  }))}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={selectedScheduleMemberIds.length === 0}
                    className="w-full py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold"
                  >
                    + Save Service Duty Roster
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3">
                <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white">
                  Upcoming &amp; Past Duty Rosters ({(selectedTeam.schedules || []).length})
                </h3>

                {(selectedTeam.schedules || []).length === 0 ? (
                  <div className="py-12 text-center text-xs text-velaza-400">
                    No service rosters scheduled yet. Click "Auto-Assign" on the left to build a Sunday roster in one click.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(selectedTeam.schedules || []).map(sched => (
                      <div
                        key={sched.id}
                        className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/50 border border-velaza-200 dark:border-neutral-800 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h4 className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white">
                              {sched.serviceName}
                            </h4>
                            <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              {formatAppDate(sched.serviceDate)} · {sched.serviceTime || '09:30 AM'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleNotifyScheduledVolunteers(sched, 'MESSAGE')
                              }
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1 hover:border-emerald-500"
                            >
                              <MessageSquare className="w-3 h-3 text-blue-600" />
                              <span>Message Roster</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleNotifyScheduledVolunteers(sched, 'EMAIL')
                              }
                              className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1 hover:border-emerald-500"
                            >
                              <Mail className="w-3 h-3 text-emerald-600" />
                              <span>Email</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteServiceSchedule(sched.id)}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                              title="Delete Roster"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {sched.assignments.map(a => {
                            const mem = activeMembers.find(
                              m => m.id === a.memberId
                            );
                            if (!mem) return null;
                            return (
                              <span
                                key={a.memberId}
                                className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-900 dark:text-white"
                              >
                                {mem.name}{' '}
                                <span className="text-emerald-600 dark:text-emerald-400">
                                  ({a.role})
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : activeWorkspaceTab === 'CHAT' ? (
            <InAppChatHub
              members={members}
              groups={[]}
              teams={teams}
              conversations={chatConversations}
              onSaveConversations={onSaveChatConversations || (() => {})}
              tasks={tasks}
              onSaveTasks={onSaveTasks}
              appointments={appointments}
              onSaveAppointments={onSaveAppointments}
              forms={forms}
              prayerRequests={prayerRequests}
              onSavePrayerRequests={onSavePrayerRequests}
              currentUserName={currentUserName || selectedTeam.leaderName || 'Team Leader'}
              fixedConversationType="TEAM"
              fixedEntityId={selectedTeam.id}
              fixedEntityTitle={selectedTeam.name}
              fixedParticipantIds={selectedTeam.memberIds}
              fixedChatEnabled={Boolean(selectedTeam.chatEnabled)}
              onToggleFixedChatEnabled={enabled =>
                onSaveTeams(
                  teams.map(t =>
                    t.id === selectedTeam.id
                      ? { ...t, chatEnabled: enabled }
                      : t
                  )
                )
              }
            />
          ) : (
            /* EMAIL OR UNIFIED MESSAGE (SMS / WHATSAPP) WORKSPACE FOR TEAMS */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Ultra-Compact Recipient Name Micro-Pills */}
              <div className="lg:col-span-4 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3 self-start">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white">
                      Recipients ({selectedRecipientIds.length}/{teamMembers.length})
                    </h3>
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Tap a name pill to toggle recipient
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedRecipientIds.length === teamMembers.length) {
                        setSelectedRecipientIds([]);
                      } else {
                        setSelectedRecipientIds(teamMembers.map(m => m.id));
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[11px] font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1 shrink-0"
                  >
                    {selectedRecipientIds.length === teamMembers.length ? (
                      <>
                        <CheckSquare className="w-3 h-3 text-emerald-600" />
                        <span>Deselect All</span>
                      </>
                    ) : (
                      <>
                        <Square className="w-3 h-3" />
                        <span>Select All</span>
                      </>
                    )}
                  </button>
                </div>

                {teamMembers.length === 0 ? (
                  <p className="py-8 text-center text-xs text-velaza-400">
                    No members in this team yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-[55vh] overflow-y-auto pr-1 pt-1">
                    {teamMembers.map(m => {
                      const isChecked = selectedRecipientIds.includes(m.id);
                      const roleLabel =
                        selectedTeam.memberRoles?.[m.id] || 'MEMBER';
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setSelectedRecipientIds(prev =>
                              prev.includes(m.id)
                                ? prev.filter(id => id !== m.id)
                                : [...prev, m.id]
                            )
                          }
                          className={`px-2.5 py-1 rounded-full border text-[11px] font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                            isChecked
                              ? 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white shadow-2xs'
                              : 'bg-velaza-50/50 dark:bg-neutral-800/50 border-velaza-200/70 dark:border-neutral-800 text-velaza-400 dark:text-neutral-500 opacity-60'
                          }`}
                        >
                          <span className="truncate max-w-[130px]">{m.name}</span>
                          <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[9px] font-black uppercase tracking-wider shrink-0">
                            {roleLabel}
                          </span>
                          {isChecked ? (
                            <X className="w-3 h-3 text-velaza-400 hover:text-rose-500 shrink-0" />
                          ) : (
                            <Plus className="w-3 h-3 text-emerald-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: Templates, Date/Time Helper, Composer & Schedule Delivery */}
              <div className="lg:col-span-8 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {activeWorkspaceTab === 'EMAIL' ? (
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-emerald-600" />
                        <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                          Team Email Composer
                        </h3>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-2">
                          {messageChannel === 'SMS' ? (
                            <MessageSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <MessageCircle className="w-4 h-4 text-green-600" />
                          )}
                          <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                            Team Message Composer
                          </h3>
                        </div>

                        {/* Channel Toggle for SMS or WhatsApp at Top of Message Tab */}
                        <div className="inline-flex rounded-xl bg-velaza-100 dark:bg-neutral-800 p-0.5">
                          <button
                            type="button"
                            onClick={() => handleSwitchWorkspaceTab('MESSAGE', 'SMS')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
                              messageChannel === 'SMS'
                                ? 'bg-blue-600 text-white shadow-2xs'
                                : 'text-velaza-600 dark:text-neutral-400'
                            }`}
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>SMS</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSwitchWorkspaceTab('MESSAGE', 'WHATSAPP')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
                              messageChannel === 'WHATSAPP'
                                ? 'bg-green-600 text-white shadow-2xs'
                                : 'text-velaza-600 dark:text-neutral-400'
                            }`}
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsSavingTemplateMode(prev => !prev)}
                    className="px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>Save as Template</span>
                  </button>
                </div>

                {isSavingTemplateMode && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      value={newTemplateTitle}
                      onChange={e => setNewTemplateTitle(e.target.value)}
                      placeholder="Template name (e.g. Choir Practice Call)..."
                      className="flex-1 px-3 py-2 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-900 dark:text-white"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const title = newTemplateTitle.trim();
                          if (!title || !messageBody.trim()) return;
                          setPendingTemplateSave({
                            id: `tpl_team_custom_${Date.now().toString(36)}`,
                            name: title,
                            channel: activeChannel,
                            subject:
                              activeChannel === 'EMAIL'
                                ? messageSubject
                                : undefined,
                            body: messageBody,
                            createdAt: new Date().toISOString(),
                          });
                        }}
                        className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        Save Template
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsSavingTemplateMode(false)}
                        className="px-2.5 py-2 rounded-lg text-xs font-bold text-velaza-600 dark:text-neutral-400"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Quick Templates Dropdown */}
                <div className="w-full sm:w-80">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                    Quick Templates
                  </label>
                  <CustomSelect
                    value=""
                    placeholder="Select a quick template..."
                    onChange={val => {
                      const tpl = allTemplates
                        .filter(t => t.channel === activeChannel)
                        .find(t => t.id === val);
                      if (tpl) {
                        applyMessageTemplate(tpl, selectedTeam);
                      }
                    }}
                    options={allTemplates
                      .filter(t => t.channel === activeChannel)
                      .map(tpl => ({
                        value: tpl.id,
                        label: tpl.name,
                      }))}
                  />
                </div>

                {/* Quick Insert Date & Time */}
                <div className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-800 space-y-2">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    Quick Insert Date &amp; Time
                  </span>

                  <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
                    <div className="w-full sm:w-auto flex items-center justify-between gap-2 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-xl px-2.5 py-1.5 shadow-2xs">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <input
                          type="date"
                          value={quickDateVal}
                          onChange={e => setQuickDateVal(e.target.value)}
                          className="w-full text-xs font-bold text-velaza-900 dark:text-white bg-transparent focus:outline-none cursor-pointer"
                        />
                      </div>
                      <button
                        type="button"
                        title="Insert Date"
                        aria-label="Insert Date"
                        onClick={() => {
                          const formatted = formatAppDate(
                            quickDateVal || new Date().toISOString().slice(0, 10)
                          );
                          insertTokenIntoBody(formatted);
                        }}
                        className="w-6 h-6 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="w-full sm:w-auto flex items-center justify-between gap-2 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-xl px-2.5 py-1.5 shadow-2xs">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <input
                          type="time"
                          value={quickTimeVal}
                          onChange={e => setQuickTimeVal(e.target.value)}
                          className="w-full text-xs font-bold text-velaza-900 dark:text-white bg-transparent focus:outline-none cursor-pointer"
                        />
                      </div>
                      <button
                        type="button"
                        title="Insert Time"
                        aria-label="Insert Time"
                        onClick={() => insertTokenIntoBody(formatTimeLabel(quickTimeVal))}
                        className="w-6 h-6 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center transition-colors shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleExecuteSendMessage} data-skip-global-confirm="true" className="space-y-3">
                  {activeWorkspaceTab === 'EMAIL' && (
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                        Email Subject
                      </label>
                      <input
                        type="text"
                        required
                        value={messageSubject}
                        onChange={e => setMessageSubject(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                        Message Body
                      </label>
                      <VariableInsertDropdown
                        builtInVariables={[
                          { label: '+ Member Name', token: '{MemberName}' },
                          { label: '+ Team Name', token: selectedTeam.name },
                          {
                            label: '+ Leader Name',
                            token: selectedTeam.leaderName || 'Team Leader',
                          },
                          { label: '+ Church Name', token: churchName },
                        ]}
                        onInsert={token => insertTokenIntoBody(token)}
                      />
                    </div>
                    {activeWorkspaceTab === 'EMAIL' ? (
                      <RichEmailBodyEditor
                        value={messageBody}
                        onChange={setMessageBody}
                        placeholder="Write your team email here..."
                      />
                    ) : (
                      <div className="relative">
                        <textarea
                          ref={messageBodyRef}
                          rows={3}
                          required
                          value={messageBody}
                          onChange={e => setMessageBody(e.target.value)}
                          className="w-full min-h-[88px] max-h-[48vh] px-3.5 py-2.5 pb-6 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800 text-xs sm:text-sm text-velaza-900 dark:text-white resize-y overflow-y-auto focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                        />
                        <div
                          onMouseDown={handleStartManualResize}
                          onTouchStart={handleStartManualResize}
                          title="Drag to resize message box"
                          className="absolute right-1.5 bottom-2.5 w-6 h-6 rounded-lg bg-velaza-200/80 dark:bg-neutral-700/90 hover:bg-emerald-500/20 text-velaza-600 dark:text-neutral-300 flex items-center justify-center cursor-ns-resize select-none shadow-2xs"
                        >
                          <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <path d="M13 5L5 13M13 9L9 13M13 13L12.5 13" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Photo & PDF File Attachments (Hidden for SMS) */}
                  {activeChannel !== 'SMS' && (
                    <ComposerAttachmentsBar
                      attachments={commAttachments}
                      onChange={setCommAttachments}
                    />
                  )}

                  {/* Schedule Delivery Toggle & Date/Time Picker */}
                  <div className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/50 border border-velaza-200/80 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSchedulingMessage}
                        onChange={e => setIsSchedulingMessage(e.target.checked)}
                        className="rounded border-velaza-300 text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-xs font-bold text-velaza-800 dark:text-white flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        Schedule Message Delivery
                      </span>
                    </label>

                    {isSchedulingMessage && (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-1.5 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-xl px-2.5 py-1">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                          <input
                            type="date"
                            value={scheduleDate}
                            onChange={e => setScheduleDate(e.target.value)}
                            className="text-xs font-bold text-velaza-900 dark:text-white bg-transparent focus:outline-none"
                          />
                        </div>
                        <div className="inline-flex items-center gap-1.5 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-xl px-2.5 py-1">
                          <Clock className="w-3.5 h-3.5 text-emerald-600" />
                          <input
                            type="time"
                            value={scheduleTime}
                            onChange={e => setScheduleTime(e.target.value)}
                            className="text-xs font-bold text-velaza-900 dark:text-white bg-transparent focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-1 flex items-center justify-end gap-2">
                    <button
                      type="submit"
                      disabled={selectedRecipientIds.length === 0}
                      className="px-4 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                    >
                      {isSchedulingMessage ? (
                        <Clock className="w-3.5 h-3.5" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isSchedulingMessage ? 'Schedule' : 'Send'} {activeChannel} to{' '}
                        {selectedRecipientIds.length}{' '}
                        {selectedRecipientIds.length === 1 ? 'Member' : 'Members'}
                      </span>
                    </button>
                  </div>
                </form>

                {/* Scheduled Messages Queue for This Team */}
                {scheduledMessages.filter(s => s.teamId === selectedTeam.id).length > 0 && (
                  <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
                    <h4 className="text-xs font-extrabold text-velaza-800 dark:text-white flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      Scheduled Messages ({scheduledMessages.filter(s => s.teamId === selectedTeam.id).length})
                    </h4>
                    <div className="space-y-2">
                      {scheduledMessages
                        .filter(s => s.teamId === selectedTeam.id)
                        .map(item => (
                          <div
                            key={item.id}
                            className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200 dark:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold">
                                  {item.channel}
                                </span>
                                <span className="text-xs font-bold text-velaza-900 dark:text-white">
                                  {formatAppDate(item.scheduledDate)} at {formatTimeLabel(item.scheduledTime)}
                                </span>
                                <span className="text-[11px] text-velaza-500">
                                  · {item.recipientCount} recipients
                                </span>
                              </div>
                              <p className="text-xs text-velaza-600 dark:text-neutral-300 truncate mt-1">
                                {item.subject ? `${item.subject} — ` : ''}
                                {item.body}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  triggerImmediateSend(
                                    item.channel,
                                    item.subject || '',
                                    item.body,
                                    item.recipientIds,
                                    item.attachments || []
                                  );
                                  saveScheduledMessages(
                                    scheduledMessages.filter(s => s.id !== item.id)
                                  );
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                              >
                                Send Now
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  saveScheduledMessages(
                                    scheduledMessages.filter(s => s.id !== item.id)
                                  )
                                }
                                className="px-2 py-1 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 text-[11px] font-bold"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* DEFAULT TEAMS LIST VIEW */
        <>
          {/* Single-Row Top Header on Desktop (hidden on mobile & tablet where App.tsx renders top header) */}
          <div className="hidden xl:flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {returnToMemberName && onReturnToMemberProfile && (
                <button
                  type="button"
                  onClick={onReturnToMemberProfile}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to {returnToMemberName}</span>
                </button>
              )}
              <h2 className="text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate shrink-0">
                Teams
              </h2>
            </div>

            <PageTopActions
              includeThreeDotMenu
              mobileSections={[
                {
                  id: 'team-categories',
                  title: 'Team Categories',
                  icon: Tags,
                  badge: categoryFilter === 'ALL' ? allCategories.length : categoryFilter,
                  content: renderCategoriesManagerContent(true),
                },
              ]}
            >
              <button
                type="button"
                onClick={() => setIsSearchExpanded(prev => !prev)}
                title="Search Teams"
                aria-label="Search Teams"
                className={`p-2 sm:p-2.5 rounded-xl border transition-colors ${
                  isSearchExpanded || searchTerm
                    ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600'
                    : 'border-velaza-200 dark:border-neutral-700 bg-white hover:bg-velaza-50 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-200'
                }`}
              >
                <Search className="w-4 h-4" />
              </button>

              {/* Single Unified Icon Button for Desktop Team Categories & Filtering */}
              <div
                className="relative hidden sm:inline-block"
                ref={categoryPopoverRef}
                data-mobile-skip-overflow="true"
                data-keep-menu-open="true"
              >
                <button
                  type="button"
                  data-keep-menu-open="true"
                  onClick={() => setIsCategoryModalOpen(prev => !prev)}
                  title={
                    categoryFilter === 'ALL'
                      ? 'Team Categories & Filter'
                      : `Category: ${categoryFilter}`
                  }
                  aria-label="Team Categories & Filter"
                  className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                    categoryFilter !== 'ALL' || isCategoryModalOpen
                      ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-500 shadow-2xs'
                      : 'border-velaza-200 dark:border-neutral-700 bg-white hover:bg-velaza-50 dark:bg-neutral-900 dark:hover:bg-neutral-800 text-velaza-700 dark:text-neutral-200'
                  }`}
                >
                  <Tags
                    className={`w-4 h-4 ${
                      categoryFilter !== 'ALL' || isCategoryModalOpen
                        ? 'text-white'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  />
                  {categoryFilter !== 'ALL' && !isCategoryModalOpen && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-neutral-900" />
                  )}
                </button>
                {renderCategoriesPopover()}
              </div>

              {/* View Switcher (Default: MEDIUM Card View) */}
              <ViewSwitcher
                viewMode={viewMode}
                onChange={setViewMode}
                layoutId="teamsViewMode"
              />

              {/* Bulk Selection Controls */}
              <BulkToolbarControls
                totalCount={filteredTeams.length}
                selectedCount={bulk.selectedCount}
                isAllSelected={bulk.isAllSelected}
                isSelectionMode={bulk.isSelectionMode}
                onSelectAll={bulk.selectAll}
                onClearSelection={bulk.clearSelection}
              />

              <button
                type="button"
                onClick={openCreateModal}
                className="hidden sm:inline-flex px-2.5 sm:px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold items-center gap-1.5 shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Team</span>
              </button>
            </PageTopActions>
          </div>

          {(isSearchExpanded || searchTerm) && (
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                autoFocus
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search teams by name, category, or leader..."
                className="w-full pl-9 pr-9 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setIsSearchExpanded(false);
                }}
                className="absolute right-3 text-velaza-400 hover:text-velaza-700 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Serving Teams Views: TITLE (List/Table View), SMALL (Compact Grid View), or MEDIUM (Default Card View) */}
          {viewMode === 'TITLE' ? (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 overflow-hidden shadow-xs divide-y divide-velaza-100 dark:divide-neutral-800">
              {filteredTeams.map(team => {
                const validMemberCount = activeMembers.filter(m =>
                  (team.memberIds || []).includes(m.id)
                ).length;
                const isSelected = bulk.isSelected(team.id);

                return (
                  <div
                    key={team.id}
                    onClick={() => openTeamWorkspace(team, 'ROSTER')}
                    className={`px-4 py-3 transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-emerald-50/60 dark:bg-emerald-950/30'
                        : 'hover:bg-velaza-50/70 dark:hover:bg-neutral-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div onClick={e => e.stopPropagation()}>
                        <BulkCheckbox
                          checked={isSelected}
                          onChange={() => bulk.toggleItem(team.id)}
                        />
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                        {team.category}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                          {team.name}
                        </h3>
                        <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                          Leader: {team.leaderName || 'Not Assigned'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-velaza-800 dark:text-emerald-400">
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        {validMemberCount}
                      </span>
                      <div onClick={e => e.stopPropagation()}>
                        <ActionMenu
                          items={[
                            {
                              label: 'Open Team',
                              icon: Users,
                              onClick: () => openTeamWorkspace(team, 'ROSTER'),
                            },
                            {
                              label: 'Duty Roster / Rota',
                              icon: ClipboardList,
                              onClick: () => openTeamWorkspace(team, 'SCHEDULE'),
                            },
                            {
                              label: 'Edit Team',
                              icon: Edit,
                              onClick: () => openEditModal(team),
                            },
                            {
                              label: 'Delete Team',
                              icon: Trash2,
                              variant: 'danger' as const,
                              skipConfirm: true,
                              onClick: () => setDeleteTarget(team),
                            },
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'SMALL' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {filteredTeams.map(team => {
                const validMemberCount = activeMembers.filter(m =>
                  (team.memberIds || []).includes(m.id)
                ).length;
                const isSelected = bulk.isSelected(team.id);

                return (
                  <div
                    key={team.id}
                    onClick={() => openTeamWorkspace(team, 'ROSTER')}
                    className={`bg-white dark:bg-neutral-900 rounded-xl border p-3 shadow-2xs transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                      isSelected
                        ? 'border-emerald-500 ring-1 ring-emerald-500/30'
                        : 'border-velaza-200 dark:border-neutral-800 hover:border-emerald-500/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        {bulk.isSelectionMode && (
                          <div
                            className="pt-0.5"
                            onClick={e => e.stopPropagation()}
                          >
                            <BulkCheckbox
                              checked={isSelected}
                              onChange={() => bulk.toggleItem(team.id)}
                            />
                          </div>
                        )}
                        <div className="min-w-0">
                          <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[9px] font-extrabold uppercase tracking-wider">
                            {team.category}
                          </span>
                          <h3 className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white mt-1 truncate">
                            {team.name}
                          </h3>
                        </div>
                      </div>
                      <div onClick={e => e.stopPropagation()}>
                        <ActionMenu
                          items={[
                            {
                              label: 'Open Team',
                              icon: Users,
                              onClick: () => openTeamWorkspace(team, 'ROSTER'),
                            },
                            {
                              label: 'Duty Roster / Rota',
                              icon: ClipboardList,
                              onClick: () => openTeamWorkspace(team, 'SCHEDULE'),
                            },
                            {
                              label: 'Edit Team',
                              icon: Edit,
                              onClick: () => openEditModal(team),
                            },
                            {
                              label: 'Delete Team',
                              icon: Trash2,
                              variant: 'danger' as const,
                              skipConfirm: true,
                              onClick: () => setDeleteTarget(team),
                            },
                          ]}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-velaza-100 dark:border-neutral-800">
                      <span className="text-velaza-500 dark:text-neutral-400 truncate">
                        {team.leaderName || 'No Leader'}
                      </span>
                      <span className="font-extrabold text-velaza-800 dark:text-emerald-400 shrink-0">
                        {validMemberCount} mbrs
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredTeams.map(team => {
                const validMembers = activeMembers.filter(m =>
                  (team.memberIds || []).includes(m.id)
                );
                const validMemberCount = validMembers.length;
                const isSelected = bulk.isSelected(team.id);

                return (
                  <div
                    key={team.id}
                    onClick={() => openTeamWorkspace(team, 'ROSTER')}
                    className={`cfb-hover-card bg-white dark:bg-neutral-900 rounded-2xl border p-4 shadow-card transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                        : 'border-transparent dark:border-neutral-800 hover:border-velaza-200 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {bulk.isSelectionMode && (
                            <div
                              className="pt-0.5"
                              onClick={e => e.stopPropagation()}
                            >
                              <BulkCheckbox
                                checked={isSelected}
                                onChange={() => bulk.toggleItem(team.id)}
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider">
                              {team.category}
                            </span>
                            <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white mt-1 truncate">
                              {team.name}
                            </h3>
                          </div>
                        </div>

                        <div onClick={e => e.stopPropagation()}>
                          <ActionMenu
                            items={[
                              {
                                label: 'Open Team',
                                icon: Users,
                                onClick: () => openTeamWorkspace(team, 'ROSTER'),
                              },
                              {
                                label: 'Duty Roster / Rota',
                                icon: ClipboardList,
                                onClick: () => openTeamWorkspace(team, 'SCHEDULE'),
                              },
                              {
                                label: 'Edit Team',
                                icon: Edit,
                                onClick: () => openEditModal(team),
                              },
                              {
                                label: 'Delete Team',
                                icon: Trash2,
                                variant: 'danger' as const,
                                skipConfirm: true,
                                onClick: () => setDeleteTarget(team),
                              },
                            ]}
                          />
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-1.5 text-xs text-velaza-600 dark:text-neutral-300">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-velaza-400 dark:text-neutral-500 font-semibold flex items-center gap-1.5">
                            <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            Team Leader
                          </span>
                          <span className="font-bold text-velaza-900 dark:text-white truncate">
                            {team.leaderName || 'Not Assigned'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-velaza-800 dark:text-emerald-400 tabular-nums">
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        {validMemberCount} {validMemberCount === 1 ? 'Member' : 'Members'}
                      </span>
                      {validMembers.length > 0 && (
                        <ClassicAvatarGroup
                          members={validMembers.slice(0, 4).map(m => ({ name: m.name }))}
                          overflowCount={Math.max(0, validMembers.length - 4)}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Floating Bulk Action Bar for Serving Teams */}
          <BulkActionBar
            selectedCount={bulk.selectedCount}
            entitySingular="team"
            entityPlural="teams"
            onClearSelection={bulk.clearSelection}
            actions={[
              {
                id: 'change-category',
                label: 'Change Category',
                icon: Tags,
                onClick: () => {
                  setBulkCategoryValue(allCategories[0] || 'Music & Worship');
                  setIsBulkCategoryModalOpen(true);
                },
              },
              {
                id: 'export-csv',
                label: 'Export CSV',
                icon: Download,
                onClick: () => {
                  const rows = bulk.selectedItems.map(t => ({
                    TeamName: t.name,
                    Category: t.category,
                    Leader: t.leaderName || 'Not Assigned',
                    VolunteersCount: activeMembers.filter(m =>
                      (t.memberIds || []).includes(m.id)
                    ).length,
                    SchedulesCount: (t.schedules || []).length,
                  }));
                  exportRowsToCsv('serving-teams.csv', rows);
                },
              },
              {
                id: 'bulk-delete',
                label: 'Delete',
                icon: Trash2,
                variant: 'danger',
                confirmMessage:
                  'Are you sure you want to delete the selected serving teams?',
                onClick: () => {
                  const ids = new Set(bulk.selectedItems.map(t => t.id));
                  onSaveTeams(teams.filter(t => !ids.has(t.id)));
                  bulk.clearSelection();
                },
              },
            ]}
          />

          {isBulkCategoryModalOpen &&
            typeof document !== 'undefined' &&
            createPortal(
              <div
                className="fixed inset-0 z-[220] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
                onClick={() => setIsBulkCategoryModalOpen(false)}
              >
                <div
                  className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-2xl w-full max-w-md p-5 space-y-4 animate-fade-in"
                  onClick={e => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-3">
                    <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                      Bulk Change Team Category ({bulk.selectedCount})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsBulkCategoryModalOpen(false)}
                      className="p-1.5 rounded-lg text-velaza-500 hover:bg-velaza-100 dark:hover:bg-neutral-800"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-velaza-600 dark:text-neutral-300 mb-1.5">
                      New Category
                    </label>
                    <CustomSelect
                      value={bulkCategoryValue}
                      onChange={setBulkCategoryValue}
                      options={allCategories.map(c => ({
                        value: c,
                        label: c,
                      }))}
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsBulkCategoryModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ids = new Set(bulk.selectedItems.map(t => t.id));
                        onSaveTeams(
                          teams.map(t =>
                            ids.has(t.id)
                              ? { ...t, category: bulkCategoryValue }
                              : t
                          )
                        );
                        setIsBulkCategoryModalOpen(false);
                        bulk.clearSelection();
                      }}
                      className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold"
                    >
                      Apply to {bulk.selectedCount} Team(s)
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )}

          {/* Standardized Mobile Floating + Button for Teams */}
          {typeof document !== 'undefined' &&
            createPortal(
              <button
                type="button"
                onClick={openCreateModal}
                aria-label="Create Team"
                title="Create Team"
                className="sm:hidden fixed bottom-20 right-4 z-40 w-14 h-14 rounded-full bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white border-2 border-white dark:border-neutral-900 shadow-xl flex items-center justify-center transition-transform active:scale-95"
              >
                <Plus className="w-6 h-6" />
              </button>,
              document.body
            )}
        </>
      )}

      {/* CONFIRMATION MODALS */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingSaveTeam)}
        onCancel={() => setPendingSaveTeam(null)}
        onConfirm={handleConfirmSaveTeam}
        mode={editingTeam ? 'EDIT' : 'SAVE'}
        customTitle={
          editingTeam
            ? 'Are you sure you want to save changes?'
            : 'Are you sure you want to create this team?'
        }
        customMessage={
          pendingSaveTeam
            ? `Save "${pendingSaveTeam.name}" under ${pendingSaveTeam.category}?`
            : undefined
        }
      />

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteTeam}
        mode="DELETE"
        customTitle="Are you sure you want to delete this team?"
        customMessage={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"?`
            : undefined
        }
      />

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingCategoryAction)}
        onCancel={() => setPendingCategoryAction(null)}
        onConfirm={handleConfirmCategoryAction}
        mode={
          pendingCategoryAction?.type === 'DELETE'
            ? 'DELETE'
            : pendingCategoryAction?.type === 'EDIT'
            ? 'EDIT'
            : 'SAVE'
        }
        customTitle="Are you sure?"
        customMessage={
          pendingCategoryAction
            ? pendingCategoryAction.type === 'ADD'
              ? `Are you sure you want to create the category "${pendingCategoryAction.categoryName}"?`
              : pendingCategoryAction.type === 'EDIT'
              ? `Are you sure you want to rename "${pendingCategoryAction.categoryName}" to "${pendingCategoryAction.newName}"?`
              : `Are you sure you want to delete the category "${pendingCategoryAction.categoryName}"?`
            : undefined
        }
      />

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingMemberTransfer)}
        onCancel={() => setPendingMemberTransfer(null)}
        onConfirm={handleConfirmTransferMember}
        mode="EDIT"
        customTitle="Are you sure you want to transfer this member?"
        customMessage={
          pendingMemberTransfer
            ? `Transfer "${pendingMemberTransfer.member.name}" from "${pendingMemberTransfer.fromTeam.name}" to "${pendingMemberTransfer.toTeam.name}"?`
            : undefined
        }
      />

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingMemberRemove)}
        onCancel={() => setPendingMemberRemove(null)}
        onConfirm={handleConfirmRemoveMember}
        mode="DELETE"
        customTitle="Are you sure you want to remove this member?"
        customMessage={
          pendingMemberRemove
            ? `Remove "${pendingMemberRemove.member.name}" from "${pendingMemberRemove.team.name}"?`
            : undefined
        }
      />

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingTemplateSave)}
        onCancel={() => setPendingTemplateSave(null)}
        onConfirm={handleConfirmSaveTemplate}
        mode="SAVE"
        customTitle="Are you sure you want to save this template?"
        customMessage={
          pendingTemplateSave
            ? `Save "${pendingTemplateSave.name}" to your ${pendingTemplateSave.channel} templates?`
            : undefined
        }
      />

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingTemplateDelete)}
        onCancel={() => setPendingTemplateDelete(null)}
        onConfirm={handleConfirmDeleteTemplate}
        mode="DELETE"
        customTitle="Are you sure you want to delete this template?"
        customMessage={
          pendingTemplateDelete
            ? `Delete custom template "${pendingTemplateDelete.name}"?`
            : undefined
        }
      />
    </div>
  );
};
