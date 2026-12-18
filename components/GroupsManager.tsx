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
  Clock,
  BookmarkPlus,
  CheckSquare,
  Square,
  ArrowLeft,
  Download,
  Filter,
  MoreHorizontal,
  MoreVertical,
  Info,
  List,
  LayoutGrid,
  Columns3,
  BookOpen,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Camera,
  Compass,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  GripVertical,
  RotateCcw,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import {
  ChurchGroup,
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
} from '../constants';
import {
  useBulkSelection,
  BulkCheckbox,
  BulkToolbarControls,
  BulkActionBar,
  PageTopActions,
  ConfirmArchiveRestoreModal,
  exportRowsToCsv,
} from './BulkActionSystem';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import { ComposerAttachmentsBar, formatAttachmentListForBody } from './ComposerAttachmentsBar';
import {
  VariableInsertDropdown,
  EmailHeaderConfig,
} from './EmailDesignerBuilder';
import { ClassicRichTextEditor } from './ClassicRichTextEditor';
import {
  CLASSIC_EASE,
  ClassicAvatar,
  ClassicAvatarGroup,
  ClassicEmptyState,
  ClassicMobileFab,
  ClassicSwitch,
  ClassicTooltip,
  ClassicCoreButton,
  ClassicIconButton,
  ClassicValidatedInput,
  ClassicSelect,
  ClassicColorBadge,
  ClassicDateInput,
  ClassicTimeInput,
  ClassicDropdownMenu,
  ClassicUnderlineTabList,
  ClassicToggleGroup,
  ClassicToggleButton,
  ClassicCountBadge,
  ClassicEndSlotBadge,
  ClassicPagination,
  getClassicColorToneForText,
} from './ClassicControls';
import {
  MOBILE_COLLAPSED_HEADER_HEIGHT,
  useMobileProfileCollapse,
} from '../utils/useMobileProfileCollapse';
import { usePageHelp } from './PageHelpGuide';
import {
  ColumnOption,
  ColumnOrderConstraints,
  enforceColumnConstraints,
  loadPersistedVisibleColumns,
  savePersistedVisibleColumns,
  reorderColumnIds,
} from './ColumnSelector';
import {
  ClassicRowCheckbox,
  MembersColumnsList,
  MembersColumnsSettingsButton,
} from './MembersTable';
import { MemberPhotoCropModal } from './MemberPhotoCropModal';

export const GROUP_COLUMNS: ColumnOption[] = [
  { id: 'name', label: 'Group', required: true },
  { id: 'category', label: 'Category' },
  { id: 'leader', label: 'Leader' },
  { id: 'members', label: 'Members' },
  { id: 'description', label: 'Description' },
  { id: 'createdAt', label: 'Created' },
  { id: 'options', label: 'Actions', required: true },
];

export const DEFAULT_GROUP_VISIBLE_COLUMNS = [
  'name',
  'category',
  'leader',
  'members',
  'options',
];

export const GROUPS_COLUMN_CONSTRAINTS: ColumnOrderConstraints = {
  pinnedFirst: ['name'],
  pinnedLast: ['options'],
  requiredIds: ['name', 'options'],
};

const GROUP_COLUMN_HEADER_LABELS: Record<string, string> = {
  name: 'GROUP',
  category: 'CATEGORY',
  leader: 'LEADER',
  members: 'MEMBERS',
  description: 'DESCRIPTION',
  createdAt: 'CREATED',
  options: 'ACTIONS',
};

export const DEFAULT_GROUP_CATEGORIES: string[] = [
  'Youth',
  'Children',
  'Fellowship',
  "Men's Ministry",
  "Women's Ministry",
  'Young Adults',
  'Senior Citizens',
  'Bible Study',
  'Home Cell / Care Group',
  'Prayer Group',
  'Outreach & Missions',
  'Discipleship',
  'Couples & Family',
  'New Believers',
];

export const DEFAULT_CHURCH_GROUPS: ChurchGroup[] = [
  {
    id: 'grp_youth',
    name: 'Youth Group',
    category: 'Youth',
    leaderName: 'Pastor Kevin Thomas',
    memberIds: [],
  },
  {
    id: 'grp_kids',
    name: 'Kids Sunday School',
    category: 'Children',
    leaderName: 'Sister Grace Mathew',
    memberIds: [],
  },
  {
    id: 'grp_womens',
    name: "Women's Fellowship",
    category: "Women's Ministry",
    leaderName: 'Sister Sarah Abraham',
    memberIds: [],
  },
  {
    id: 'grp_mens',
    name: "Men's Prayer Fellowship",
    category: "Men's Ministry",
    leaderName: 'Brother Daniel Varghese',
    memberIds: [],
  },
  {
    id: 'grp_young_adults',
    name: 'Young Adults Connect',
    category: 'Young Adults',
    leaderName: 'Brother Samuel John',
    memberIds: [],
  },
  {
    id: 'grp_seniors',
    name: 'Senior Citizens Fellowship',
    category: 'Senior Citizens',
    leaderName: 'Elder Jacob Philip',
    memberIds: [],
  },
];

export const DEFAULT_GROUP_TEMPLATES: MessageTemplate[] = [
  {
    id: 'tpl_grp_gathering',
    name: 'Fellowship Gathering Reminder',
    channel: 'EMAIL',
    subject: '{GroupName} — Upcoming Fellowship Gathering',
    body: 'Dear {MemberName},\n\nWarm greetings from {ChurchName}! This is a friendly reminder for our upcoming {GroupName} gathering on {Date} at {Time}.\n\nWe look forward to seeing you there!\n\nBlessings,\n{LeaderName}',
  },
  {
    id: 'tpl_grp_prayer',
    name: 'Prayer & Pastoral Check-In',
    channel: 'EMAIL',
    subject: 'Checking in & Prayer Requests — {GroupName}',
    body: 'Dear {MemberName},\n\nWe are praying for you and your family this week! Please let us know if you have any prayer requests for our {GroupName} prayer time on {Date}.\n\nIn Christ,\n{LeaderName}',
  },
  {
    id: 'tpl_grp_event',
    name: 'Special Event Invitation',
    channel: 'EMAIL',
    subject: 'Special Invitation — {GroupName}',
    body: 'Dear {MemberName},\n\nYou are warmly invited to a special {GroupName} event on {Date} at {Time}. Feel free to invite a friend or family member!\n\nWarm regards,\n{LeaderName}',
  },
  {
    id: 'tpl_grp_welcome',
    name: 'Welcome to the Group',
    channel: 'EMAIL',
    subject: 'Welcome to {GroupName}!',
    body: 'Dear {MemberName},\n\nWelcome to {GroupName} at {ChurchName}! We are overjoyed to have you part of our fellowship family.\n\nBlessings,\n{LeaderName}',
  },
  {
    id: 'tpl_sms_reminder',
    name: 'Quick Meeting Reminder',
    channel: 'SMS',
    body: 'Hi {MemberName}, reminder for {GroupName} on {Date} at {Time}. See you there! — {ChurchName}',
  },
  {
    id: 'tpl_sms_prayer',
    name: 'Midweek Prayer Check-In',
    channel: 'SMS',
    body: 'Blessings {MemberName}! Our {GroupName} team is praying for you this week. Reply with any prayer requests. — {LeaderName}',
  },
  {
    id: 'tpl_sms_urgent',
    name: 'Schedule Update Notice',
    channel: 'SMS',
    body: 'Hi {MemberName}, important update for {GroupName} scheduled on {Date} at {Time}. Please check with {LeaderName}. — {ChurchName}',
  },
  {
    id: 'tpl_wa_fellowship',
    name: 'WhatsApp Fellowship Invite',
    channel: 'WHATSAPP',
    body: 'Hello *{MemberName}*! Warm greetings from *{ChurchName}*.\n\nThis is a reminder for our *{GroupName}* gathering on *{Date}* at *{Time}*.\n\nLed by: {LeaderName}\nSee you soon!',
  },
  {
    id: 'tpl_wa_prayer',
    name: 'WhatsApp Prayer Request Call',
    channel: 'WHATSAPP',
    body: 'Grace and peace *{MemberName}*!\n\nAs we prepare for *{GroupName}* on *{Date}*, please share any prayer points or testimonies you would like us to pray over.\n\n— *{LeaderName}*',
  },
  {
    id: 'tpl_wa_celebration',
    name: 'WhatsApp Thanksgiving & Praise',
    channel: 'WHATSAPP',
    body: 'Praise the Lord *{MemberName}*!\n\nThank you for being a cherished part of *{GroupName}*. Join us next on *{Date}* at *{Time}*!\n\nBlessings,\n*{ChurchName}*',
  },
];

export interface ScheduledGroupMessage {
  id: string;
  groupId: string;
  groupName: string;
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

interface GroupsManagerProps {
  groups: ChurchGroup[];
  members: Member[];
  churchName: string;
  customCategories?: string[];
  deletedDefaultCategories?: string[];
  onSaveCategories?: (customCategories: string[], deletedDefault: string[]) => void;
  messageTemplates?: MessageTemplate[];
  onSaveMessageTemplates?: (templates: MessageTemplate[]) => void;
  onSaveGroups: (nextGroups: ChurchGroup[]) => void;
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
}

export const GroupsManager: React.FC<GroupsManagerProps> = ({
  groups,
  members,
  churchName,
  customCategories = [],
  deletedDefaultCategories = [],
  onSaveCategories,
  messageTemplates = [],
  onSaveMessageTemplates,
  onSaveGroups,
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
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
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

  // Inline Create / Edit Group View State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<ChurchGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupCategory, setGroupCategory] = useState('Youth');
  const [groupLeaderId, setGroupLeaderId] = useState<string>('');
  const [groupLeaderName, setGroupLeaderName] = useState('');
  const [leaderSearchQuery, setLeaderSearchQuery] = useState('');
  const [isLeaderDropdownOpen, setIsLeaderDropdownOpen] = useState(false);

  // Compact Anchored Category Popover State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCatOriginal, setEditingCatOriginal] = useState<string | null>(null);
  const [editingCatValue, setEditingCatValue] = useState('');
  const categoryPopoverRef = useRef<HTMLDivElement>(null);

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
  const [pendingSaveGroup, setPendingSaveGroup] = useState<ChurchGroup | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChurchGroup | null>(null);
  const [pendingCategoryAction, setPendingCategoryAction] = useState<{
    type: 'ADD' | 'EDIT' | 'DELETE';
    categoryName: string;
    newName?: string;
  } | null>(null);
  const [pendingMemberTransfer, setPendingMemberTransfer] = useState<{
    member: Member;
    fromGroup: ChurchGroup;
    toGroup: ChurchGroup;
  } | null>(null);
  const [pendingMemberRemove, setPendingMemberRemove] = useState<{
    member: Member;
    group: ChurchGroup;
  } | null>(null);
  const [pendingTemplateSave, setPendingTemplateSave] = useState<MessageTemplate | null>(null);
  const [pendingTemplateDelete, setPendingTemplateDelete] = useState<MessageTemplate | null>(null);

  const {
    mobileHeaderPortalEl,
    mobileHeaderLeadingPortalEl,
    setHasPortaledMobileActions,
    setHideMobilePageTitle,
    openPageHelp,
  } = usePageHelp();

  const [isCompactMobileHeader, setIsCompactMobileHeader] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 1279px)').matches : false
  );
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 1279px)');
    const onResize = () => {
      setIsCompactMobileHeader(mq.matches);
      setIsMobileViewport(window.innerWidth < 640);
    };
    onResize();
    mq.addEventListener('change', onResize);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      mq.removeEventListener('change', onResize);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const [isGroupsPageOptionsOpen, setIsGroupsPageOptionsOpen] = useState(false);
  const [isGroupsPageOptionsCategoriesOpen, setIsGroupsPageOptionsCategoriesOpen] = useState(false);
  const [isGroupsSheetExpanded, setIsGroupsSheetExpanded] = useState(false);
  const groupsOptionsDragControls = useDragControls();
  const groupSearchInputRef = useRef<HTMLInputElement | null>(null);
  const {
    heroRef: groupHeroCardRef,
    tabDockSentinelRef: groupTabDockSentinelRef,
    collapsedHeaderRef: groupCollapsedHeaderRef,
    collapseProgress: groupCollapseProgress,
    headerProgress: groupHeaderProgress,
    isCollapsed: isMobileGroupHeaderCollapsed,
    isTabPinned: isGroupTabPinned,
    scrollToTabDock: scrollToGroupTabDock,
  } = useMobileProfileCollapse(Boolean(selectedGroupId) && !isFormOpen);
  const [isGroupQuickContactOpen, setIsGroupQuickContactOpen] = useState(false);
  const groupQuickContactRef = useRef<HTMLDivElement | null>(null);
  const [groupCropPhotoSource, setGroupCropPhotoSource] = useState<string | null>(null);
  const [isGroupPhotoMenuOpen, setIsGroupPhotoMenuOpen] = useState(false);
  const groupHeroPhotoMenuRef = useRef<HTMLDivElement | null>(null);
  const groupHeroPhotoFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isMobileGroupHeaderCollapsed) {
      setIsGroupQuickContactOpen(false);
    }
  }, [isMobileGroupHeaderCollapsed]);

  useEffect(() => {
    if (!isGroupQuickContactOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        groupQuickContactRef.current &&
        groupQuickContactRef.current.contains(e.target as Node)
      ) {
        return;
      }
      setIsGroupQuickContactOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsGroupQuickContactOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    window.addEventListener('keydown', handleEsc, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isGroupQuickContactOpen]);

  useEffect(() => {
    if (!isGroupPhotoMenuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (
        groupHeroPhotoMenuRef.current &&
        groupHeroPhotoMenuRef.current.contains(e.target as Node)
      ) {
        return;
      }
      setIsGroupPhotoMenuOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsGroupPhotoMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    window.addEventListener('keydown', handleEsc, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isGroupPhotoMenuOpen]);

  const handleGroupHeroPhotoFileSelected = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setGroupCropPhotoSource(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const renderGroupAvatarBadge = (
    group: ChurchGroup,
    sizeClass = 'w-9 h-9',
    iconClass = 'w-4 h-4'
  ) => {
    if (group.photoUrl) {
      return (
        <div
          
          className={`border-velaza-200 dark:border-neutral-800 ${sizeClass} rounded-full border overflow-hidden shrink-0`}
        >
          <img
            src={group.photoUrl}
            alt={group.name}
            className="w-full h-full object-cover"
          />
        </div>
      );
    }
    return (
      <div
        
        className={`bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 ${sizeClass} rounded-full border flex items-center justify-center text-[var(--app-cta)] shrink-0`}
      >
        <Users className={iconClass} />
      </div>
    );
  };

  // View Mode State (Persisted across sessions, Default: TITLE Table View)
  const [viewMode, setViewMode] = useState<PageViewMode>(() => {
    try {
      const saved =
        localStorage.getItem('cfb_groups_view_mode_v1') ||
        localStorage.getItem('cfb_view_groupsViewMode');
      if (saved === 'TITLE' || saved === 'SMALL' || saved === 'MEDIUM') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'TITLE';
  });

  const handleChangeViewMode = (nextMode: PageViewMode) => {
    setViewMode(nextMode);
    try {
      localStorage.setItem('cfb_groups_view_mode_v1', nextMode);
      localStorage.setItem('cfb_view_groupsViewMode', nextMode);
    } catch {
      // Ignore storage errors
    }
  };

  // Groups Table Columns, Sorting, & Pagination
  const [groupVisibleColumns, setGroupVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(
      GROUP_COLUMNS,
      'groups_v1',
      DEFAULT_GROUP_VISIBLE_COLUMNS,
      GROUPS_COLUMN_CONSTRAINTS
    )
  );
  const [groupSortConfig, setGroupSortConfig] = useState<{
    key: string;
    direction: 'asc' | 'desc';
  } | null>({ key: 'name', direction: 'asc' });
  const [groupPage, setGroupPage] = useState(1);
  const [groupPageSize, setGroupPageSize] = useState(10);
  const [isGroupsPageOptionsColumnsOpen, setIsGroupsPageOptionsColumnsOpen] = useState(false);

  // Drag-and-drop state for Groups Table Headers (strictly armed via 6-dot handle ONLY)
  const [armedGroupHeaderColId, setArmedGroupHeaderColId] = useState<string | null>(null);
  const [groupHeaderDragId, setGroupHeaderDragId] = useState<string | null>(null);
  const [groupHeaderDragOverId, setGroupHeaderDragOverId] = useState<string | null>(null);
  const allowGroupHeaderDragRef = useRef(false);

  useEffect(() => {
    const syncCols = () => {
      setGroupVisibleColumns(
        loadPersistedVisibleColumns(
          GROUP_COLUMNS,
          'groups_v1',
          DEFAULT_GROUP_VISIBLE_COLUMNS,
          GROUPS_COLUMN_CONSTRAINTS
        )
      );
    };
    window.addEventListener('cfb-user-columns-hydrated', syncCols);
    return () => window.removeEventListener('cfb-user-columns-hydrated', syncCols);
  }, []);

  useEffect(() => {
    if (!armedGroupHeaderColId) return;
    const clearArm = () => {
      if (!groupHeaderDragId) {
        allowGroupHeaderDragRef.current = false;
        setArmedGroupHeaderColId(null);
      }
    };
    window.addEventListener('pointerup', clearArm);
    window.addEventListener('mouseup', clearArm);
    window.addEventListener('touchend', clearArm);
    return () => {
      window.removeEventListener('pointerup', clearArm);
      window.removeEventListener('mouseup', clearArm);
      window.removeEventListener('touchend', clearArm);
    };
  }, [armedGroupHeaderColId, groupHeaderDragId]);

  const normalizedGroupVisibleColumns = useMemo(
    () =>
      enforceColumnConstraints(
        groupVisibleColumns,
        GROUPS_COLUMN_CONSTRAINTS,
        GROUP_COLUMNS
      ),
    [groupVisibleColumns]
  );

  // Inside Group Profile Tabs (OVERVIEW | CHAT | BROADCAST)
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<'OVERVIEW' | 'CHAT' | 'BROADCAST'>('OVERVIEW');
  const [broadcastChannel, setBroadcastChannel] = useState<'EMAIL' | 'SMS' | 'WHATSAPP'>('EMAIL');
  const [memberSearch, setMemberSearch] = useState('');
  const [transferringMemberId, setTransferringMemberId] = useState<string | null>(null);

  // Messaging & Scheduling State
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>([]);
  const [messageSubject, setMessageSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [commAttachments, setCommAttachments] = useState<ComposerAttachment[]>([]);
  const messageBodyRef = useRef<HTMLTextAreaElement | null>(null);
  const [quickDateVal, setQuickDateVal] = useState(() => new Date().toISOString().slice(0, 10));
  const [quickTimeVal, setQuickTimeVal] = useState('10:00');
  const [isSavingTemplateMode, setIsSavingTemplateMode] = useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState('');
  const [toastNotice, setToastNotice] = useState<string | null>(null);
  const [emailHeaderConfig, setEmailHeaderConfig] = useState<EmailHeaderConfig>({
    fromEmail: 'office@gracefellowship.org',
    deliveryMode: 'BCC',
    extraToEmails: '',
    extraBccEmails: '',
  });
  const [emailTextAlign, setEmailTextAlign] = useState<'left' | 'center' | 'right'>('left');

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
    if (activeWorkspaceTab === 'BROADCAST') {
      syncMessageBodyHeight();
    }
  }, [messageBody, activeWorkspaceTab, broadcastChannel, selectedGroupId]);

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
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledGroupMessage[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_scheduled_group_messages');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const saveScheduledMessages = (next: ScheduledGroupMessage[]) => {
    setScheduledMessages(next);
    try {
      localStorage.setItem('cfb_scheduled_group_messages', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const allCategories = useMemo(() => {
    const base = DEFAULT_GROUP_CATEGORIES.filter(
      c => !deletedDefaultCategories.includes(c)
    );
    const merged = Array.from(new Set([...base, ...customCategories]));
    return merged.length > 0 ? merged : ['Fellowship', 'Youth', 'Children'];
  }, [customCategories, deletedDefaultCategories]);

  const allTemplates = useMemo(
    () => [...DEFAULT_GROUP_TEMPLATES, ...messageTemplates],
    [messageTemplates]
  );

  const filteredGroups = useMemo(() => {
    return groups.filter(g => {
      const matchesCat =
        categoryFilter === 'ALL' || g.category === categoryFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        (g.leaderName || '').toLowerCase().includes(q) ||
        (g.description || '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [groups, categoryFilter, searchTerm]);

  const sortedGroups = useMemo(() => {
    const list = [...filteredGroups];
    if (!groupSortConfig) return list;
    const { key, direction } = groupSortConfig;
    const factor = direction === 'asc' ? 1 : -1;
    const activeIds = new Set(activeMembers.map(m => m.id));
    list.sort((a, b) => {
      switch (key) {
        case 'category':
          return (a.category || '').localeCompare(b.category || '') * factor;
        case 'leader':
          return (a.leaderName || 'ZZZ').localeCompare(b.leaderName || 'ZZZ') * factor;
        case 'members': {
          const aCount = (a.memberIds || []).filter(id => activeIds.has(id)).length;
          const bCount = (b.memberIds || []).filter(id => activeIds.has(id)).length;
          return (aCount - bCount) * factor;
        }
        case 'description':
          return (a.description || '').localeCompare(b.description || '') * factor;
        case 'createdAt':
          return (a.createdAt || '').localeCompare(b.createdAt || '') * factor;
        case 'name':
        default:
          return (a.name || '').localeCompare(b.name || '') * factor;
      }
    });
    return list;
  }, [filteredGroups, groupSortConfig, activeMembers]);

  const totalGroupPages = Math.max(1, Math.ceil(sortedGroups.length / groupPageSize));
  const safeGroupPage = Math.min(groupPage, totalGroupPages);
  const paginatedGroups = useMemo(() => {
    const start = (safeGroupPage - 1) * groupPageSize;
    return sortedGroups.slice(start, start + groupPageSize);
  }, [sortedGroups, safeGroupPage, groupPageSize]);

  useEffect(() => {
    setGroupPage(1);
  }, [searchTerm, categoryFilter, groupPageSize, groupSortConfig?.key, groupSortConfig?.direction]);

  const handleGroupSortChange = (colId: string) => {
    setGroupSortConfig(prev => {
      if (prev && prev.key === colId) {
        return { key: colId, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { key: colId, direction: 'asc' };
    });
  };

  const resetGroupDefaultColumns = () => {
    const normalized = enforceColumnConstraints(
      DEFAULT_GROUP_VISIBLE_COLUMNS,
      GROUPS_COLUMN_CONSTRAINTS,
      GROUP_COLUMNS
    );
    savePersistedVisibleColumns(
      GROUP_COLUMNS,
      normalized,
      'groups_v1',
      GROUPS_COLUMN_CONSTRAINTS
    );
    setGroupVisibleColumns(normalized);
  };

  const bulk = useBulkSelection(sortedGroups, g => g.id);
  const [isBulkCategoryModalOpen, setIsBulkCategoryModalOpen] = useState(false);
  const [bulkCategoryValue, setBulkCategoryValue] = useState('Youth');

  const selectedGroup = useMemo(
    () => groups.find(g => g.id === selectedGroupId) || null,
    [groups, selectedGroupId]
  );

  // Override mobile shell header when Group Profile or Create/Edit Group is open on < xl
  const didOverrideShellHeaderRef = useRef(false);
  useEffect(() => {
    if ((selectedGroup || isFormOpen) && isCompactMobileHeader && mobileHeaderPortalEl) {
      didOverrideShellHeaderRef.current = true;
      setHideMobilePageTitle(true);
      setHasPortaledMobileActions(true);
      return () => {
        if (didOverrideShellHeaderRef.current) {
          didOverrideShellHeaderRef.current = false;
          setHideMobilePageTitle(false);
          setHasPortaledMobileActions(false);
        }
      };
    }
    if (didOverrideShellHeaderRef.current) {
      didOverrideShellHeaderRef.current = false;
      setHideMobilePageTitle(false);
      setHasPortaledMobileActions(false);
    }
  }, [
    selectedGroup,
    isFormOpen,
    isCompactMobileHeader,
    mobileHeaderPortalEl,
    setHideMobilePageTitle,
    setHasPortaledMobileActions,
  ]);

  // Scroll-linked mobile collapse & snap handled by useMobileProfileCollapse(Boolean(selectedGroupId) && !isFormOpen)

  useEffect(() => {
    if (!isGroupsPageOptionsOpen) {
      setIsGroupsSheetExpanded(false);
    }
  }, [isGroupsPageOptionsOpen]);

  const groupMembers = useMemo(() => {
    if (!selectedGroup) return [];
    const idSet = new Set(selectedGroup.memberIds || []);
    return activeMembers.filter(m => idSet.has(m.id));
  }, [selectedGroup, activeMembers]);

  const availableMembersToAdd = useMemo(() => {
    if (!selectedGroup) return [];
    const idSet = new Set(selectedGroup.memberIds || []);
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
  }, [selectedGroup, activeMembers, memberSearch]);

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

  const formatTimeLabel = (timeVal: string) => {
    return formatAppTime(timeVal || '10:00');
  };

  const activeChannel: 'EMAIL' | 'SMS' | 'WHATSAPP' = broadcastChannel;

  const openGroupWorkspace = (
    group: ChurchGroup,
    initialTab: 'OVERVIEW' | 'ROSTER' | 'CHAT' | 'BROADCAST' | 'EMAIL' | 'MESSAGE' = 'OVERVIEW',
    initialMsgChannel: 'EMAIL' | 'SMS' | 'WHATSAPP' = 'EMAIL'
  ) => {
    const normalizedTab: 'OVERVIEW' | 'CHAT' | 'BROADCAST' =
      initialTab === 'CHAT'
        ? 'CHAT'
        : initialTab === 'BROADCAST' || initialTab === 'EMAIL' || initialTab === 'MESSAGE'
        ? 'BROADCAST'
        : 'OVERVIEW';
    const normalizedChannel: 'EMAIL' | 'SMS' | 'WHATSAPP' =
      initialTab === 'MESSAGE'
        ? initialMsgChannel === 'WHATSAPP'
          ? 'WHATSAPP'
          : 'SMS'
        : initialMsgChannel;

    setSelectedGroupId(group.id);
    setActiveWorkspaceTab(normalizedTab);
    setBroadcastChannel(normalizedChannel);
    setMemberSearch('');
    setTransferringMemberId(null);
    const grpMemberIds = activeMembers
      .filter(m => (group.memberIds || []).includes(m.id))
      .map(m => m.id);
    setSelectedRecipientIds(grpMemberIds);
    if (normalizedTab === 'BROADCAST' && normalizedChannel === 'EMAIL') {
      const firstTpl = allTemplates.find(t => t.channel === 'EMAIL');
      if (firstTpl) {
        applyMessageTemplate(firstTpl, group);
      }
    } else if (normalizedTab === 'BROADCAST') {
      setMessageBody('');
    }
  };

  const handleSwitchCommunicationTab = (
    tab: 'OVERVIEW' | 'ROSTER' | 'CHAT' | 'BROADCAST' | 'EMAIL' | 'MESSAGE',
    channelOverride?: 'EMAIL' | 'SMS' | 'WHATSAPP'
  ) => {
    const normalizedTab: 'OVERVIEW' | 'CHAT' | 'BROADCAST' =
      tab === 'CHAT'
        ? 'CHAT'
        : tab === 'BROADCAST' || tab === 'EMAIL' || tab === 'MESSAGE'
        ? 'BROADCAST'
        : 'OVERVIEW';
    const nextChannel: 'EMAIL' | 'SMS' | 'WHATSAPP' =
      channelOverride ||
      (tab === 'EMAIL'
        ? 'EMAIL'
        : tab === 'MESSAGE'
        ? broadcastChannel === 'EMAIL'
          ? 'WHATSAPP'
          : broadcastChannel
        : broadcastChannel);

    setActiveWorkspaceTab(normalizedTab);
    if (normalizedTab === 'BROADCAST') {
      setBroadcastChannel(nextChannel);
    }
    if (!selectedGroup) return;
    const grpMemberIds = groupMembers.map(m => m.id);
    setSelectedRecipientIds(grpMemberIds);
    if (normalizedTab === 'BROADCAST' && nextChannel === 'EMAIL') {
      const firstTpl = allTemplates.find(t => t.channel === 'EMAIL');
      if (firstTpl) {
        applyMessageTemplate(firstTpl, selectedGroup);
      }
    } else if (normalizedTab === 'BROADCAST' && channelOverride && channelOverride !== 'EMAIL') {
      setMessageBody('');
    }
  };

  const applyMessageTemplate = (tpl: MessageTemplate, grp?: ChurchGroup | null) => {
    const targetGrp = grp || selectedGroup;
    if (!targetGrp) return;
    const formattedDate = formatAppDate(quickDateVal || new Date().toISOString().slice(0, 10));

    const replaceTokens = (str: string) =>
      str
        .replace(/\{GroupName\}/g, targetGrp.name)
        .replace(/\{ChurchName\}/g, churchName || 'Our Church')
        .replace(/\{LeaderName\}/g, targetGrp.leaderName || 'Group Leader')
        .replace(/\{Date\}/g, formattedDate)
        .replace(/\{Time\}/g, formatTimeLabel(quickTimeVal));

    setMessageSubject(replaceTokens(tpl.subject || `${targetGrp.name} Update`));
    setMessageBody(replaceTokens(tpl.body));
  };

  const insertTokenIntoBody = (token: string) => {
    setMessageBody(prev => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${token}`);
  };

  const openCreateModal = () => {
    setEditingGroup(null);
    setGroupName('');
    setGroupCategory(allCategories[0] || 'Youth');
    setGroupLeaderId('');
    setGroupLeaderName('');
    setLeaderSearchQuery('');
    setIsLeaderDropdownOpen(false);
    setIsFormOpen(true);
  };

  const openEditModal = (group: ChurchGroup) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setGroupCategory(group.category || allCategories[0] || 'Youth');
    setGroupLeaderId(group.leaderId || '');
    setGroupLeaderName(group.leaderName || '');
    setLeaderSearchQuery(group.leaderName || '');
    setIsLeaderDropdownOpen(false);
    setIsFormOpen(true);
  };

  const handleRequestSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = groupName.trim();
    if (!trimmed) return;
    const finalLeaderName = leaderSearchQuery.trim() || groupLeaderName.trim();
    const nextGroup: ChurchGroup = {
      ...(editingGroup || {}),
      id: editingGroup ? editingGroup.id : `grp_${Date.now().toString(36)}`,
      name: trimmed,
      category: groupCategory,
      leaderId: groupLeaderId || undefined,
      leaderName: finalLeaderName || undefined,
      photoUrl: editingGroup?.photoUrl,
      chatEnabled: editingGroup?.chatEnabled,
      memberIds: editingGroup ? editingGroup.memberIds : [],
      createdAt: editingGroup?.createdAt || new Date().toISOString(),
    };
    setPendingSaveGroup(nextGroup);
  };

  const handleConfirmSaveGroup = () => {
    if (!pendingSaveGroup) return;
    if (editingGroup) {
      onSaveGroups(
        groups.map(g => (g.id === editingGroup.id ? pendingSaveGroup : g))
      );
    } else {
      onSaveGroups([...groups, pendingSaveGroup]);
      setSelectedGroupId(pendingSaveGroup.id);
    }
    setPendingSaveGroup(null);
    setIsFormOpen(false);
  };

  const handleConfirmDeleteGroup = () => {
    if (!deleteTarget) return;
    const next = groups.filter(g => g.id !== deleteTarget.id);
    onSaveGroups(next);
    if (selectedGroupId === deleteTarget.id) {
      setSelectedGroupId(null);
    }
    setDeleteTarget(null);
  };

  const handleAddMemberToGroup = (memberId: string) => {
    if (!selectedGroup) return;
    if (selectedGroup.memberIds.includes(memberId)) return;
    const updated: ChurchGroup = {
      ...selectedGroup,
      memberIds: [...selectedGroup.memberIds, memberId],
    };
    onSaveGroups(groups.map(g => (g.id === selectedGroup.id ? updated : g)));
    setSelectedRecipientIds(prev =>
      prev.includes(memberId) ? prev : [...prev, memberId]
    );
  };

  const handleConfirmRemoveMember = () => {
    if (!pendingMemberRemove) return;
    const { member, group } = pendingMemberRemove;
    const updated: ChurchGroup = {
      ...group,
      memberIds: group.memberIds.filter(id => id !== member.id),
    };
    onSaveGroups(groups.map(g => (g.id === group.id ? updated : g)));
    setSelectedRecipientIds(prev => prev.filter(id => id !== member.id));
    setPendingMemberRemove(null);
  };

  const handleConfirmTransferMember = () => {
    if (!pendingMemberTransfer) return;
    const { member, fromGroup, toGroup } = pendingMemberTransfer;
    const nextGroups = groups.map(g => {
      if (g.id === fromGroup.id) {
        return {
          ...g,
          memberIds: g.memberIds.filter(id => id !== member.id),
        };
      }
      if (g.id === toGroup.id) {
        return {
          ...g,
          memberIds: g.memberIds.includes(member.id)
            ? g.memberIds
            : [...g.memberIds, member.id],
        };
      }
      return g;
    });
    onSaveGroups(nextGroups);
    setTransferringMemberId(null);
    setPendingMemberTransfer(null);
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
      const isDefault = DEFAULT_GROUP_CATEGORIES.includes(categoryName);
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
      onSaveGroups(
        groups.map(g =>
          g.category === categoryName ? { ...g, category: newName } : g
        )
      );
      setEditingCatOriginal(null);
      setEditingCatValue('');
    } else if (type === 'DELETE') {
      const isDefault = DEFAULT_GROUP_CATEGORIES.includes(categoryName);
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
    const next = [...messageTemplates, pendingTemplateSave];
    onSaveMessageTemplates?.(next);
    setPendingTemplateSave(null);
    setIsSavingTemplateMode(false);
    setNewTemplateTitle('');
  };

  const handleConfirmDeleteTemplate = () => {
    if (!pendingTemplateDelete) return;
    const next = messageTemplates.filter(t => t.id !== pendingTemplateDelete.id);
    onSaveMessageTemplates?.(next);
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
        chosenMembers.length === 1 ? chosenMembers[0].name : 'Member'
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
      setToastNotice(`Prepared Email for ${chosenMembers.length} selected member(s).`);
    } else if (channel === 'SMS') {
      const phones = chosenMembers
        .map(m => formatPhoneWithDialCode(m.mobile || ''))
        .filter(Boolean);
      if (phones.length > 0) {
        window.location.href = `sms:${phones.join(',')}?body=${encodeURIComponent(
          personalizedSample
        )}`;
      }
      setToastNotice(`Prepared SMS for ${chosenMembers.length} selected member(s).`);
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
      setToastNotice(`Prepared WhatsApp message for ${chosenMembers.length} selected member(s).`);
    }
    setCommAttachments([]);
    setTimeout(() => setToastNotice(null), 4000);
  };

  const handleExecuteSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup) return;
    if (selectedRecipientIds.length === 0) return;

    if (isSchedulingMessage) {
      const newItem: ScheduledGroupMessage = {
        id: `sch_grp_${Date.now().toString(36)}`,
        groupId: selectedGroup.id,
        groupName: selectedGroup.name,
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
      const raw = localStorage.getItem('cfb_group_category_colors_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [isCategoryEditMode, setIsCategoryEditMode] = useState(false);
  const [colorPickerCategory, setColorPickerCategory] = useState<string | null>(null);

  const setCategoryColor = (cat: string, colorId: string) => {
    const nextMap = { ...categoryColors, [cat]: colorId };
    setCategoryColors(nextMap);
    setColorPickerCategory(null);
    try {
      localStorage.setItem('cfb_group_category_colors_v1', JSON.stringify(nextMap));
    } catch {
      // ignore
    }
  };

  // Reusable Unified Category Pills (Filter on Click + Edit Mode Toggle for 3-Dot Menu + Color Swatch Picker)
  const renderCategoriesManagerContent = (
    includeFilter = true,
    showInlineEditToggle = false
  ) => (
    <div className="space-y-3">
      {/* Top Row: Quick Add Category + Optional Edit Toggle */}
      <div className="flex items-center gap-1.5 min-w-0">
        <div
          
          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 flex-1 min-w-0 h-[38px] sm:h-[34px] px-2.5 rounded-[10px] border flex items-center transition-colors focus-within:border-[var(--app-cta)]"
        >
          <input
            type="text"
            value={newCategoryName}
            onChange={e => setNewCategoryName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const trimmed = newCategoryName.trim();
                if (!trimmed) return;
                setPendingCategoryAction({
                  type: 'ADD',
                  categoryName: trimmed,
                });
              }
            }}
            placeholder="New category..."
            className="bg-transparent outline-none w-full bg-transparent border-0 outline-none text-[13px] sm:text-xs font-medium text-velaza-900 dark:text-white placeholder:text-velaza-500 dark:text-neutral-400"
          />
        </div>
        <ClassicCoreButton
          type="button"
          variant="primary"
          size="md"
          iconLeft={<Plus className="w-3.5 h-3.5" />}
          data-keep-menu-open="true"
          onClick={() => {
            const trimmed = newCategoryName.trim();
            if (!trimmed) return;
            setPendingCategoryAction({
              type: 'ADD',
              categoryName: trimmed,
            });
          }}
        >
          Add
        </ClassicCoreButton>
        {showInlineEditToggle && (
          <ClassicTooltip
            content={
              isCategoryEditMode ? 'Done editing categories' : 'Edit categories'
            }
          >
            <ClassicIconButton
              type="button"
              variant={isCategoryEditMode ? 'primary' : 'surface'}
              size="md"
              data-keep-menu-open="true"
              aria-label={
                isCategoryEditMode ? 'Done editing categories' : 'Edit categories'
              }
              title=""
              icon={
                isCategoryEditMode ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Edit className="w-3.5 h-3.5" />
                )
              }
              onClick={() => {
                setIsCategoryEditMode(prev => !prev);
                setColorPickerCategory(null);
              }}
            />
          </ClassicTooltip>
        )}
      </div>

      {/* Visual Color Swatch Picker Banner */}
      {colorPickerCategory && (
        <div
          data-keep-menu-open="true"
          
          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-700 p-2.5 rounded-xl border space-y-2 animate-fade-in"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-velaza-900 dark:text-white">
              Select Color for &ldquo;{colorPickerCategory}&rdquo;
            </span>
            <ClassicIconButton
              variant="ghost"
              size="sm"
              aria-label="Close color picker"
              data-keep-menu-open="true"
              icon={<X className="w-3.5 h-3.5" />}
              onClick={() => setColorPickerCategory(null)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_PILL_COLORS.map(swatch => {
              const isCurrent = (categoryColors[colorPickerCategory] || 'emerald') === swatch.id;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  data-keep-menu-open="true"
                  onClick={() => setCategoryColor(colorPickerCategory, swatch.id)}
                  title={swatch.label}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10.5px] font-medium border transition-colors cursor-pointer ${isCurrent ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] border-[var(--app-cta)]' : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-800'}`}
                >
                  <span className={`w-2 h-2 rounded-full ${swatch.dot}`} />
                  <span>{swatch.label}</span>
                  {isCurrent && <Check className="w-2.5 h-2.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Single Unified Set of Category Pills */}
      <div className="flex flex-wrap gap-1.5">
        {includeFilter && (
          <button
            type="button"
            data-keep-menu-open="true"
            onClick={() => setCategoryFilter('ALL')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1 ${categoryFilter === 'ALL' ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] border-[var(--app-cta)]' : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-800'}`}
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
                
                className="bg-white dark:bg-neutral-900 border-[var(--app-cta)] inline-flex items-center gap-1 px-2 py-0.5 rounded-full border"
              >
                <input
                  type="text"
                  value={editingCatValue}
                  onChange={e => setEditingCatValue(e.target.value)}
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 text-velaza-900 dark:text-white w-28 px-2 py-0.5 rounded-md text-[11px] font-semibold focus:outline-none"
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
                  style={{
                    backgroundColor: 'var(--app-cta)',
                    color: 'var(--app-cta-fg)',
                  }}
                  className="px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  data-keep-menu-open="true"
                  onClick={() => setEditingCatOriginal(null)}
                  className="p-0.5 text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          }

          return (
            <div
              key={cat}
              className={`inline-flex items-center rounded-full border text-[11px] font-semibold transition-all ${isCategoryEditMode ? 'pl-2.5 pr-1 py-0.5 gap-1' : 'px-2.5 py-1'} ${isSelected ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] border-[var(--app-cta)]' : 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white border-velaza-200 dark:border-neutral-800 hover:bg-velaza-100/70 dark:hover:bg-neutral-800'}`}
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
                    isSelected ? 'bg-current opacity-80' : colorSpec.dot
                  }`}
                />
                <span className="truncate max-w-[130px] leading-none">{cat}</span>
                {isSelected && <Check className="w-3 h-3 shrink-0" />}
              </button>

              {isCategoryEditMode && (
                <div
                  onClick={e => e.stopPropagation()}
                  className="shrink-0 flex items-center"
                >
                  <ClassicDropdownMenu
                    mobileTitle={cat}
                    trigger={({ toggle }) => (
                      <button
                        type="button"
                        data-keep-menu-open="true"
                        onClick={e => {
                          e.stopPropagation();
                          toggle();
                        }}
                        aria-label={`Category actions for ${cat}`}
                        className="w-5 h-5 rounded-full inline-flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer"
                      >
                        <MoreHorizontal className="w-3 h-3" />
                      </button>
                    )}
                    sections={[
                      {
                        id: 'cat-actions',
                        items: [
                          {
                            id: 'rename',
                            label: 'Rename Category',
                            icon: <Edit className="w-3.5 h-3.5" />,
                            onClick: () => {
                              setEditingCatOriginal(cat);
                              setEditingCatValue(cat);
                            },
                          },
                          {
                            id: 'color',
                            label: 'Choose Pill Color',
                            icon: <Sparkles className="w-3.5 h-3.5" />,
                            onClick: () => setColorPickerCategory(cat),
                          },
                          {
                            id: 'delete',
                            label: 'Delete Category',
                            icon: <Trash2 className="w-3.5 h-3.5" />,
                            destructive: true,
                            onClick: () =>
                              setPendingCategoryAction({
                                type: 'DELETE',
                                categoryName: cat,
                              }),
                          },
                        ],
                      },
                    ]}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  // Reusable Compact Anchored Category Dropdown Popover Content
  const renderCategoriesPopover = (includeFilter = true) => {
    if (!isCategoryModalOpen) return null;
    return (
      <div
        onClick={e => e.stopPropagation()}
        
        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] max-w-80 sm:w-80 z-[95] rounded-2xl border shadow-2xl overflow-visible animate-fade-in"
      >
        <div className="px-3.5 py-2.5 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Tags className="w-3.5 h-3.5 text-velaza-700 dark:text-neutral-300" />
            <h3 className="text-xs font-bold text-velaza-900 dark:text-white">
              Group Categories
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <ClassicIconButton
              type="button"
              variant={isCategoryEditMode ? 'primary' : 'ghost'}
              size="sm"
              data-keep-menu-open="true"
              aria-label={isCategoryEditMode ? 'Done editing categories' : 'Edit categories'}
              title={isCategoryEditMode ? 'Done editing categories' : 'Edit categories'}
              icon={
                isCategoryEditMode ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Edit className="w-3.5 h-3.5" />
                )
              }
              onClick={() => {
                setIsCategoryEditMode(prev => !prev);
                setColorPickerCategory(null);
              }}
            />
            <ClassicIconButton
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Close categories"
              title="Close"
              icon={<X className="w-3.5 h-3.5" />}
              onClick={() => setIsCategoryModalOpen(false)}
            />
          </div>
        </div>

        <div className="p-3">{renderCategoriesManagerContent(includeFilter)}</div>
      </div>
    );
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {isFormOpen ? (
        /* META CLASSIC CREATE / EDIT GROUP VIEW WITH VERTICAL NUMBERED STEPS */
        (() => {
          const createGroupLeadingHeader = (
            <div className="flex items-center gap-2.5 min-w-0">
              <ClassicCoreButton
                type="button"
                variant="surface"
                size="md"
                iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
                onClick={() => setIsFormOpen(false)}
                title="Back to groups"
              >
                Back
              </ClassicCoreButton>
              <h2 className="text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                {editingGroup ? 'Edit group' : 'Create group'}
              </h2>
            </div>
          );

          return (
            <div className="space-y-4 animate-fade-in">
              {isCompactMobileHeader &&
                mobileHeaderLeadingPortalEl &&
                createPortal(createGroupLeadingHeader, mobileHeaderLeadingPortalEl)}

              <div className="hidden xl:flex items-center justify-between gap-3">
                {createGroupLeadingHeader}
              </div>

              <form
                id="inline-group-form"
                onSubmit={handleRequestSaveGroup}
                data-skip-global-confirm="true"
                
                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 max-w-2xl rounded-2xl border p-4 sm:p-6 space-y-5 sm:space-y-6 overflow-visible"
              >
                {/* Step 1: Group Basics */}
                <div className="flex gap-3.5">
                  <div className="flex flex-col items-center shrink-0">
                    <span
                      style={{
                        backgroundColor: 'var(--app-cta)',
                        color: 'var(--app-cta-fg)',
                      }}
                      className="w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center tabular-nums"
                    >
                      1
                    </span>
                    <span
                      aria-hidden="true"
                      
                      className="bg-velaza-200 dark:bg-neutral-800 w-px flex-1 mt-2"
                    />
                  </div>

                  <div
                    className="flex-1 min-w-0 pb-2 space-y-3"
                  >
                    <h3 className="text-base font-semibold text-velaza-900 dark:text-white pt-0.5">
                      Group basics
                    </h3>

                    <ClassicValidatedInput
                      id="group-name-input"
                      label="Group name"
                      required
                      value={groupName}
                      onChange={e => setGroupName(e.target.value)}
                      placeholder="e.g. Youth group, Kids Sunday school"
                    />
                  </div>
                </div>

                {/* Step 2: Category & Leadership */}
                <div className="flex gap-3.5">
                  <div className="flex flex-col items-center shrink-0">
                    <span
                      
                      className="bg-velaza-100/80 dark:bg-neutral-800 text-velaza-900 dark:text-white border-velaza-200 dark:border-neutral-700 w-6 h-6 rounded-full border text-xs font-semibold flex items-center justify-center tabular-nums"
                    >
                      2
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 space-y-3">
                    <h3 className="text-base font-semibold text-velaza-900 dark:text-white pt-0.5">
                      Category &amp; leadership
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <div
                        className="relative"
                        ref={categoryPopoverRef}
                      >
                        <div className="flex items-center justify-between mb-1 min-h-[18px]">
                          <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                            Category
                          </label>
                          <button
                            type="button"
                            onClick={() => setIsCategoryModalOpen(prev => !prev)}
                            className="text-xs font-medium text-velaza-700 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Tags className="w-3 h-3" />
                            <span>Manage</span>
                          </button>
                        </div>
                        <ClassicSelect
                          value={groupCategory}
                          onChange={val => setGroupCategory(val)}
                          options={allCategories.map(cat => ({
                            value: cat,
                            label: cat,
                          }))}
                        />
                        {renderCategoriesPopover(false)}
                      </div>

                      {/* Searchable Group Leader with Floating Overlay Dropdown */}
                      <div
                        className="relative"
                      >
                        <div className="flex items-center justify-between mb-1 min-h-[18px]">
                          <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                            Group leader
                          </label>
                          {leaderSearchQuery && (
                            <button
                              type="button"
                              onClick={() => {
                                setLeaderSearchQuery('');
                                setGroupLeaderName('');
                                setGroupLeaderId('');
                              }}
                              className="text-xs font-medium text-velaza-500 dark:text-neutral-400 hover:text-red-500 cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <div
                            
                            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 h-[38px] sm:h-[34px] rounded-[10px] border px-2.5 flex items-center gap-2 transition-colors focus-within:border-[var(--app-cta)]"
                          >
                            <Search className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                            <input
                              type="text"
                              value={leaderSearchQuery}
                              onFocus={() => setIsLeaderDropdownOpen(true)}
                              onChange={e => {
                                setLeaderSearchQuery(e.target.value);
                                setGroupLeaderName(e.target.value);
                                setIsLeaderDropdownOpen(true);
                              }}
                              placeholder="Search church members..."
                              className="bg-transparent outline-none flex-1 min-w-0 bg-transparent border-0 outline-none text-sm text-velaza-900 dark:text-white placeholder:text-velaza-500 dark:text-neutral-400"
                            />
                          </div>
                          {isLeaderDropdownOpen && matchingLeaderMembers.length > 0 && (
                            <>
                              <div
                                className="fixed inset-0 z-30"
                                onClick={() => setIsLeaderDropdownOpen(false)}
                              />
                              <div
                                
                                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute left-0 right-0 top-full mt-1.5 p-1.5 rounded-xl border shadow-2xl max-h-56 overflow-y-auto space-y-0.5 z-40 custom-scrollbar"
                              >
                                {matchingLeaderMembers.map(member => (
                                  <button
                                    key={member.id}
                                    type="button"
                                    onClick={() => {
                                      setGroupLeaderId(member.id);
                                      setGroupLeaderName(member.name);
                                      setLeaderSearchQuery(member.name);
                                      setIsLeaderDropdownOpen(false);
                                    }}
                                    className="w-full px-2.5 py-2 rounded-lg hover:bg-velaza-100/70 dark:hover:bg-neutral-800 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <ClassicAvatar src={member.photoUrl} name={member.name} size="xs" />
                                      <div className="min-w-0">
                                        <p className="text-sm font-medium text-velaza-900 dark:text-white truncate">
                                          {member.name}
                                        </p>
                                        <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                                          {member.familyName
                                            ? `${member.familyName} family`
                                            : member.membershipStatus || 'Member'}
                                        </p>
                                      </div>
                                    </div>
                                    <span className="text-xs font-medium text-velaza-700 dark:text-neutral-300 shrink-0">
                                      Select
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Anchored Card Footer Actions */}
                <div
                  
                  className="border-velaza-200 dark:border-neutral-800 pt-4 border-t flex items-center justify-end gap-2"
                >
                  <ClassicCoreButton
                    type="button"
                    variant="surface"
                    size="md"
                    onClick={() => setIsFormOpen(false)}
                  >
                    Cancel
                  </ClassicCoreButton>
                  <ClassicCoreButton
                    type="submit"
                    variant="primary"
                    size="md"
                  >
                    {editingGroup ? 'Save changes' : 'Create group'}
                  </ClassicCoreButton>
                </div>
              </form>
            </div>
          );
        })()
      ) : selectedGroup ? (
        /* OPEN GROUP PROFILE: 2-Column Classic Velaza Layout (mirrors Member Profile) */
        (() => {
          const signedInCount = groupMembers.filter(m => signedInMemberIds.has(m.id)).length;
          const groupBackButton = (
            <ClassicCoreButton
              type="button"
              variant="surface"
              size="md"
              iconLeft={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={() => setSelectedGroupId(null)}
            >
              Back to Groups
            </ClassicCoreButton>
          );

          const groupOptionsMenu = (
            <ClassicDropdownMenu
              align="right"
              width={200}
              mobileTitle={selectedGroup.name}
              sections={[
                {
                  id: 'group-edit',
                  title: 'Page Options',
                  items: [
                    {
                      id: 'edit-group',
                      label: 'Edit Group',
                      icon: <Edit className="w-3.5 h-3.5" />,
                      onClick: () => openEditModal(selectedGroup),
                    },
                  ],
                },
                {
                  id: 'group-danger',
                  items: [
                    {
                      id: 'delete-group',
                      label: 'Delete Group',
                      icon: <Trash2 className="w-3.5 h-3.5" />,
                      destructive: true,
                      onClick: () => setDeleteTarget(selectedGroup),
                    },
                  ],
                },
              ]}
              trigger={({ open, toggle }) => (
                <ClassicTooltip content="Page options" disabled={open}>
                  <button
                    type="button"
                    aria-label="Group options"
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

          const renderGroupDetailsCard = (visibilityClass = '') => (
            <div
              
              className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card ${visibilityClass} rounded-2xl border divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden text-xs`}
            >
              <div className="px-4 py-2.5 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                <h4 className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                  Group details
                </h4>
              </div>
              <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                  Category
                </span>
                <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-words">
                  <ClassicColorBadge tone={getClassicColorToneForText(selectedGroup.category)}>
                    {selectedGroup.category}
                  </ClassicColorBadge>
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                  Leader
                </span>
                <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-words">
                  {selectedGroup.leaderName || 'Unassigned'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                  Members
                </span>
                <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white font-mono tabular-nums">
                  {groupMembers.length}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                  App users
                </span>
                <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white tabular-nums">
                  {signedInCount} signed in
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center">
                <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                  Group chat
                </span>
                <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white">
                  {selectedGroup.chatEnabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          );

          return (
            <div className="space-y-4 animate-fade-in">
              {toastNotice && (
                <div
                  style={{
                    backgroundColor: 'var(--app-cta)',
                    color: 'var(--app-cta-fg)',
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between shadow-sm"
                >
                  <span>{toastNotice}</span>
                  <button
                    type="button"
                    onClick={() => setToastNotice(null)}
                    className="p-1 opacity-80 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Mobile / Tablet Single Header Portals (Top-Left Back + Top-Right Single Page Options) */}
              {isCompactMobileHeader &&
                mobileHeaderLeadingPortalEl &&
                createPortal(groupBackButton, mobileHeaderLeadingPortalEl)}
              {isCompactMobileHeader &&
                mobileHeaderPortalEl &&
                createPortal(groupOptionsMenu, mobileHeaderPortalEl)}

              {/* Desktop Top Back & Actions Bar (>= xl) */}
              <div className="hidden xl:flex items-center justify-between gap-2.5">
                {groupBackButton}

                <div className="flex items-center gap-2">
                  <ClassicCoreButton
                    type="button"
                    variant="primary"
                    size="md"
                    iconLeft={<Edit className="w-3.5 h-3.5" />}
                    onClick={() => openEditModal(selectedGroup)}
                  >
                    Edit group
                  </ClassicCoreButton>

                  {groupOptionsMenu}
                </div>
              </div>

              {/* Smooth Scroll-Linked Mobile Collapsing Sticky Group Header (< lg) */}
              {typeof document !== 'undefined' &&
                createPortal(
                  <div
                    ref={groupCollapsedHeaderRef}
                    aria-hidden={!isMobileGroupHeaderCollapsed}
                    style={{
                        paddingTop: 'env(safe-area-inset-top, 0px)',
                      opacity: groupHeaderProgress,
                      transform: `translate3d(0, ${((groupHeaderProgress - 1) * 14).toFixed(2)}px, 0)`,
                      pointerEvents: groupHeaderProgress > 0.55 ? 'auto' : 'none',
                      visibility: groupHeaderProgress > 0.01 ? 'visible' : 'hidden',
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
                          aria-label="Back to Groups"
                          onClick={() => setSelectedGroupId(null)}
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-velaza-700 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 shrink-0 cursor-pointer"
                        >
                          <ArrowLeft className="w-4 h-4" />
                        </button>
                        {renderGroupAvatarBadge(selectedGroup, 'w-8 h-8', 'w-4 h-4')}
                        <div className="min-w-0 flex items-center gap-1.5">
                          <span className="text-[13.5px] font-bold text-velaza-900 dark:text-white truncate">
                            {selectedGroup.name}
                          </span>
                          <ClassicColorBadge
                            tone={getClassicColorToneForText(selectedGroup.category)}
                            className="shrink-0"
                          >
                            {selectedGroup.category}
                          </ClassicColorBadge>
                        </div>
                      </div>

                      {/* Single Quick Contact Icon Dropdown */}
                      <div ref={groupQuickContactRef} className="relative shrink-0">
                        <button
                          type="button"
                          aria-label="Quick Contact"
                          title="Quick Contact"
                          aria-expanded={isGroupQuickContactOpen}
                          aria-haspopup="menu"
                          onClick={() => setIsGroupQuickContactOpen(prev => !prev)}
                          style={{ borderColor: isGroupQuickContactOpen ? 'var(--app-cta)' : undefined }} className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 h-9 px-2.5 rounded-xl border flex items-center justify-center gap-1 text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[var(--app-cta)]" />
                          <ChevronDown
                            className={`w-3 h-3 text-velaza-500 dark:text-neutral-400 transition-transform duration-150 ${
                              isGroupQuickContactOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>

                        <AnimatePresence>
                          {isGroupQuickContactOpen && (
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
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setIsGroupQuickContactOpen(false);
                                  handleSwitchCommunicationTab('CHAT');
                                  scrollToGroupTabDock();
                                }}
                                className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                                <span>Group Chat</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setIsGroupQuickContactOpen(false);
                                  handleSwitchCommunicationTab('BROADCAST', 'EMAIL');
                                  scrollToGroupTabDock();
                                }}
                                className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                              >
                                <Mail className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                                <span>Group Email</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setIsGroupQuickContactOpen(false);
                                  handleSwitchCommunicationTab('BROADCAST', 'WHATSAPP');
                                  scrollToGroupTabDock();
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
                                <span>Group WhatsApp</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setIsGroupQuickContactOpen(false);
                                  handleSwitchCommunicationTab('BROADCAST', 'SMS');
                                  scrollToGroupTabDock();
                                }}
                                className="w-full min-h-[40px] flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer text-left"
                              >
                                <MessageSquare className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                                <span>Group SMS</span>
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>,
                  document.body
                )}

              {/* Persistent 2-Column Split (Mirrors Member Profile 1:1) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT COLUMN: Group Profile Identity Card + Desktop Group Details Card */}
                <div className="lg:col-span-4 space-y-4 min-w-0 lg:sticky lg:top-4">
                  <div
                    ref={groupHeroCardRef}
                    style={groupCollapseProgress > 0 ? { opacity: Math.max(0.18, 1 - groupCollapseProgress * 0.82), transform: `scale(${(1 - groupCollapseProgress * 0.035).toFixed(4)}) translate3d(0, ${(-groupCollapseProgress * 10).toFixed(2)}px, 0)`, willChange: 'transform, opacity' } : undefined} className="rounded-2xl border bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden origin-top"
                  >
                    {/* Identity & Core Summary */}
                    <div className="px-5 pt-6 pb-4 sm:pt-7 sm:pb-5 flex flex-col items-center text-center gap-2.5">
                      <div ref={groupHeroPhotoMenuRef} className="relative">
                        <input
                          ref={groupHeroPhotoFileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleGroupHeroPhotoFileSelected}
                        />
                        {renderGroupAvatarBadge(selectedGroup, 'w-20 h-20 shadow-2xs', 'w-9 h-9')}

                        <button
                          type="button"
                          aria-label={
                            selectedGroup.photoUrl
                              ? 'Change or remove group photo'
                              : 'Upload group photo'
                          }
                          title={
                            selectedGroup.photoUrl
                              ? 'Change or remove group photo'
                              : 'Upload group photo'
                          }
                          onClick={() => {
                            if (selectedGroup.photoUrl) {
                              setIsGroupPhotoMenuOpen(prev => !prev);
                            } else {
                              groupHeroPhotoFileInputRef.current?.click();
                            }
                          }}
                          
                          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full border shadow-sm inline-flex items-center justify-center hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                        </button>

                        <AnimatePresence>
                          {isGroupPhotoMenuOpen && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95, y: 4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: 4 }}
                              transition={{ duration: 0.14, ease: CLASSIC_EASE }}
                              role="menu"
                              
                              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute left-1/2 -translate-x-1/2 top-full mt-2 w-44 rounded-xl border shadow-xl p-1.5 z-40 text-left"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setIsGroupPhotoMenuOpen(false);
                                  groupHeroPhotoFileInputRef.current?.click();
                                }}
                                className="w-full min-h-[38px] flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                              >
                                <Camera className="w-3.5 h-3.5 text-velaza-700 dark:text-neutral-300 shrink-0" />
                                <span>Upload photo</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setIsGroupPhotoMenuOpen(false);
                                  onSaveGroups(
                                    groups.map(g =>
                                      g.id === selectedGroup.id
                                        ? { ...g, photoUrl: undefined }
                                        : g
                                    )
                                  );
                                }}
                                className="w-full min-h-[38px] flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Remove photo</span>
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                      <div className="min-w-0 w-full flex flex-col items-center text-center gap-1">
                        <h2 className="text-lg font-bold text-velaza-900 dark:text-white tracking-tight break-words">
                          {selectedGroup.name}
                        </h2>
                        <div className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-velaza-500 dark:text-neutral-400">
                          <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>{selectedGroup.leaderName || 'Leader unassigned'}</span>
                        </div>
                        <div className="pt-0.5 flex flex-wrap items-center justify-center gap-1.5">
                          <ClassicColorBadge tone={getClassicColorToneForText(selectedGroup.category)}>
                            {selectedGroup.category}
                          </ClassicColorBadge>
                          <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 tabular-nums">
                            · {groupMembers.length}{' '}
                            {groupMembers.length === 1 ? 'member' : 'members'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Centered Quick Communication Icon Row */}
                    <div className="px-4 py-3 flex items-center justify-center">
                      <div className="grid grid-cols-4 gap-2 w-full max-w-[224px]">
                        <ClassicIconButton
                          variant="surface"
                          size="md"
                          aria-label="Open Group Chat"
                          title="Group Chat"
                          icon={<MessageCircle className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />}
                          onClick={() => handleSwitchCommunicationTab('CHAT')}
                          className="!w-full"
                        />
                        <ClassicIconButton
                          variant="surface"
                          size="md"
                          aria-label="Send Group Email"
                          title="Send Group Email"
                          icon={<Mail className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                          onClick={() => handleSwitchCommunicationTab('BROADCAST', 'EMAIL')}
                          className="!w-full"
                        />
                        <ClassicIconButton
                          variant="surface"
                          size="md"
                          aria-label="Send Group WhatsApp"
                          title="Send Group WhatsApp"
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
                          onClick={() => handleSwitchCommunicationTab('BROADCAST', 'WHATSAPP')}
                          className="!w-full"
                        />
                        <ClassicIconButton
                          variant="surface"
                          size="md"
                          aria-label="Send Group SMS"
                          title="Send Group SMS"
                          icon={<MessageSquare className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                          onClick={() => handleSwitchCommunicationTab('BROADCAST', 'SMS')}
                          className="!w-full"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Left sidebar holds Group Identity & Quick Communication Card */}
                </div>

                {/* RIGHT COLUMN: 3 Tabs (Overview & Members, Group Chat, Group Broadcast) */}
                <div className="lg:col-span-8 space-y-4 min-w-0">
                  <div
                    ref={groupTabDockSentinelRef}
                    className="h-0 lg:hidden"
                    aria-hidden="true"
                  />
                  <div
                    className={`!mt-0 sticky top-[calc(52px+env(safe-area-inset-top,0px))] lg:static z-[45] lg:z-auto transition-colors duration-150 ${ isGroupTabPinned ? '-mx-3.5 px-3.5 sm:-mx-5 sm:px-5 lg:mx-0 lg:px-0 bg-white/95 dark:bg-neutral-900/95 border-b border-velaza-200 dark:border-neutral-800 backdrop-blur-md shadow-2xs'
                        : ''
                    }`}
                  >
                    <ClassicUnderlineTabList
                      layout="fill"
                      layoutId="groupsProfileTabs"
                      ariaLabel="Group profile sections"
                      activeTabId={activeWorkspaceTab}
                      onSelect={id => {
                        handleSwitchCommunicationTab(id as 'OVERVIEW' | 'CHAT' | 'BROADCAST');
                        scrollToGroupTabDock();
                      }}
                      tabs={[
                        {
                          id: 'OVERVIEW',
                          label: 'Overview & members',
                          icon: <Users className="w-3.5 h-3.5" />,
                          badge: groupMembers.length,
                          badgeTone: 'neutral',
                        },
                        {
                          id: 'CHAT',
                          label: 'Group chat',
                          icon: <MessageCircle className="w-3.5 h-3.5" />,
                        },
                        {
                          id: 'BROADCAST',
                          label: 'Group broadcast',
                          icon: <Send className="w-3.5 h-3.5" />,
                        },
                      ]}
                    />
                  </div>

                  <div className="min-h-[calc(100dvh-100px)] lg:min-h-0 flex flex-col gap-4">
                  {activeWorkspaceTab === 'OVERVIEW' ? (
                    <div className="space-y-4">
                      {/* Two-Column Overview Top Row: Group Details + Add from Directory */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                        {renderGroupDetailsCard('h-full')}

                        {/* Add from Directory Hairline Card */}
                        <div
                          
                          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border overflow-hidden h-full flex flex-col"
                        >
                          <div className="px-4 py-2.5 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <UserPlus className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                              <h4 className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                                Add from directory
                              </h4>
                            </div>
                            <span className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
                              {availableMembersToAdd.length} available
                            </span>
                          </div>
                          <div className="p-3.5 space-y-2.5 flex-1 flex flex-col">
                            <ClassicValidatedInput
                              iconLeft={<Search className="w-3.5 h-3.5" />}
                              value={memberSearch}
                              onChange={e => setMemberSearch(e.target.value)}
                              onClear={() => setMemberSearch('')}
                              placeholder="Search church members to add..."
                            />
                            {availableMembersToAdd.length > 0 ? (
                              <div className="divide-y divide-velaza-100 dark:divide-neutral-800 max-h-52 overflow-y-auto custom-scrollbar">
                                {availableMembersToAdd.slice(0, 12).map(m => (
                                  <div
                                    key={m.id}
                                    className="py-2 flex items-center justify-between gap-2"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <ClassicAvatar src={m.photoUrl} name={m.name} size="xs" />
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                                          {m.name}
                                        </p>
                                        <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                                          {m.familyName ? `${m.familyName} Family` : 'Member'}
                                        </p>
                                      </div>
                                    </div>
                                    <ClassicCoreButton
                                      type="button"
                                      variant="surface"
                                      size="sm"
                                      iconLeft={<UserPlus className="w-3 h-3" />}
                                      onClick={() => handleAddMemberToGroup(m.id)}
                                    >
                                      Add
                                    </ClassicCoreButton>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="py-3 text-center text-xs text-velaza-500 dark:text-neutral-400">
                                {memberSearch
                                  ? 'No matching members found.'
                                  : 'All active church members are already in this group.'}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Group Roster Hairline Card */}
                      <div
                        
                        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border overflow-hidden"
                      >
                        <div className="px-4 py-2.5 border-b border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400 shrink-0" />
                            <h4 className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                              Group roster
                            </h4>
                          </div>
                          <ClassicCountBadge
                            count={groupMembers.length}
                            tone="neutral"
                          />
                        </div>

                        {groupMembers.length === 0 ? (
                          <ClassicEmptyState
                            icon={<Users className="w-6 h-6" />}
                            title="No members in this group yet"
                            description="Search the church directory above to add members to this group."
                          />
                        ) : (
                          <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                            {groupMembers.map(m => {
                              const otherGroups = groups.filter(
                                g => g.id !== selectedGroup.id
                              );
                              const isTransferring = transferringMemberId === m.id;
                              const isSignedIn = signedInMemberIds.has(m.id);
                              const groupConv = (chatConversations || []).find(
                                c => c.id === `conv_group_${selectedGroup.id}`
                              );
                              const hasMessaged = Boolean(
                                groupConv?.messages.some(
                                  msg =>
                                    msg.senderId === m.id ||
                                    msg.senderName.toLowerCase() === m.name.toLowerCase()
                                )
                              );
                              return (
                                <div
                                  key={m.id}
                                  className="px-4 py-2.5 flex flex-col gap-2 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors"
                                >
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <ClassicAvatar src={m.photoUrl} name={m.name} size="sm" />
                                      <div className="min-w-0">
                                        <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                                          {m.name}
                                          {(m.churchTitle || m.churchTitles?.[0]) && (
                                            <span className="text-xs font-normal text-velaza-500 dark:text-neutral-400">
                                              {' · '}
                                              {m.churchTitle || m.churchTitles?.[0]}
                                            </span>
                                          )}
                                        </p>
                                        <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                                          {m.familyRole || 'Member'}
                                          <span aria-hidden="true"> · </span>
                                          <span
                                            className={
                                              isSignedIn
                                                ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                                : 'text-red-600 dark:text-red-400 font-medium'
                                            }
                                          >
                                            {isSignedIn ? 'App signed in' : 'Not signed in'}
                                          </span>
                                          {hasMessaged && (
                                            <>
                                              <span aria-hidden="true"> · </span>
                                              <span className="text-velaza-700 dark:text-neutral-300 font-medium">
                                                Active in chat
                                              </span>
                                            </>
                                          )}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="shrink-0">
                                      <ClassicDropdownMenu
                                        mobileTitle={m.name}
                                        trigger={({ toggle }) => (
                                          <ClassicIconButton
                                            variant="ghost"
                                            size="sm"
                                            aria-label={`Actions for ${m.name}`}
                                            icon={<MoreHorizontal className="w-4 h-4" />}
                                            onClick={toggle}
                                          />
                                        )}
                                        sections={[
                                          {
                                            id: 'member-ops',
                                            items: [
                                              {
                                                id: 'signed-in',
                                                label: isSignedIn
                                                  ? 'Unmark Signed-In App User'
                                                  : 'Mark as Signed-In App User',
                                                icon: <Check className="w-4 h-4" />,
                                                onClick: () => {
                                                  const next = toggleMemberSignedInAppStatus(
                                                    m.id,
                                                    members
                                                  );
                                                  setSignedInMemberIds(next);
                                                },
                                              },
                                              ...(otherGroups.length > 0
                                                ? [
                                                    {
                                                      id: 'transfer',
                                                      label: isTransferring
                                                        ? 'Cancel Transfer'
                                                        : 'Transfer to Another Group',
                                                      icon: <ArrowRightLeft className="w-4 h-4" />,
                                                      onClick: () =>
                                                        setTransferringMemberId(
                                                          isTransferring ? null : m.id
                                                        ),
                                                    },
                                                  ]
                                                : []),
                                              {
                                                id: 'remove',
                                                label: 'Remove from Group',
                                                icon: <UserMinus className="w-4 h-4" />,
                                                destructive: true,
                                                onClick: () =>
                                                  setPendingMemberRemove({
                                                    member: m,
                                                    group: selectedGroup,
                                                  }),
                                              },
                                            ],
                                          },
                                        ]}
                                      />
                                    </div>
                                  </div>

                                  {isTransferring && otherGroups.length > 0 && (
                                    <div
                                      
                                      className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2"
                                    >
                                      <span className="text-xs font-medium text-velaza-700 dark:text-neutral-300">
                                        Transfer {m.name} to:
                                      </span>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {otherGroups.map(targetGrp => (
                                          <button
                                            key={targetGrp.id}
                                            type="button"
                                            onClick={() =>
                                              setPendingMemberTransfer({
                                                member: m,
                                                fromGroup: selectedGroup,
                                                toGroup: targetGrp,
                                              })
                                            }
                                            
                                            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white px-2.5 py-1 rounded-lg border hover:bg-velaza-100/70 dark:hover:bg-neutral-800 text-xs font-semibold cursor-pointer transition-colors"
                                          >
                                            {targetGrp.name}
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
                    </div>
                  ) : activeWorkspaceTab === 'CHAT' ? (
                    <InAppChatHub
                      members={members}
                      groups={groups}
                      teams={[]}
                      conversations={chatConversations}
                      onSaveConversations={onSaveChatConversations || (() => {})}
                      tasks={tasks}
                      onSaveTasks={onSaveTasks}
                      appointments={appointments}
                      onSaveAppointments={onSaveAppointments}
                      forms={forms}
                      prayerRequests={prayerRequests}
                      onSavePrayerRequests={onSavePrayerRequests}
                      currentUserName={currentUserName || selectedGroup.leaderName || 'Group Leader'}
                      fixedConversationType="GROUP"
                      fixedEntityId={selectedGroup.id}
                      fixedEntityTitle={selectedGroup.name}
                      fixedParticipantIds={selectedGroup.memberIds}
                      fixedChatEnabled={Boolean(selectedGroup.chatEnabled)}
                      onToggleFixedChatEnabled={enabled =>
                        onSaveGroups(
                          groups.map(g =>
                            g.id === selectedGroup.id
                              ? { ...g, chatEnabled: enabled }
                              : g
                          )
                        )
                      }
                    />
                  ) : (
                    /* GROUP BROADCAST WORKSPACE (Email / WhatsApp / SMS) — Classic Velaza */
                    <div className="space-y-4">
                      {/* Channel Selector + Recipients Card */}
                      <div
                        
                        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border p-4 sm:p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <ClassicToggleGroup
                            ariaLabel="Broadcast channel"
                            size="sm"
                            tone="accent"
                            value={broadcastChannel}
                            onChange={val =>
                              handleSwitchCommunicationTab(
                                'BROADCAST',
                                val as 'EMAIL' | 'WHATSAPP' | 'SMS'
                              )
                            }
                            options={[
                              {
                                id: 'EMAIL',
                                label: 'Email',
                                icon: <Mail className="w-3.5 h-3.5" />,
                              },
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
                            ]}
                          />

                          <ClassicCoreButton
                            type="button"
                            variant="surface"
                            size="sm"
                            iconLeft={<BookmarkPlus className="w-3.5 h-3.5" />}
                            onClick={() => setIsSavingTemplateMode(prev => !prev)}
                          >
                            Save as template
                          </ClassicCoreButton>
                        </div>

                        {/* Recipients Pill Selector */}
                        <div
                          
                          className="border-velaza-200 dark:border-neutral-800 pt-3 border-t space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <h3 className="text-xs font-semibold text-velaza-700 dark:text-neutral-300 tabular-nums">
                                Recipients ({selectedRecipientIds.length}/{groupMembers.length})
                              </h3>
                              <p className="text-xs text-velaza-500 dark:text-neutral-400">
                                Tap any member pill to include or exclude
                              </p>
                            </div>
                            <ClassicCoreButton
                              type="button"
                              variant="surface"
                              size="sm"
                              iconLeft={
                                selectedRecipientIds.length === groupMembers.length ? (
                                  <CheckSquare className="w-3.5 h-3.5 text-[var(--app-cta)]" />
                                ) : (
                                  <Square className="w-3.5 h-3.5" />
                                )
                              }
                              onClick={() => {
                                if (selectedRecipientIds.length === groupMembers.length) {
                                  setSelectedRecipientIds([]);
                                } else {
                                  setSelectedRecipientIds(groupMembers.map(m => m.id));
                                }
                              }}
                            >
                              {selectedRecipientIds.length === groupMembers.length
                                ? 'Deselect all'
                                : 'Select all'}
                            </ClassicCoreButton>
                          </div>

                          {groupMembers.length === 0 ? (
                            <p className="py-4 text-center text-xs text-velaza-500 dark:text-neutral-400">
                              No members in this group yet.
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                              {groupMembers.map(m => {
                                const isChecked = selectedRecipientIds.includes(m.id);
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
                                    className={`h-7 px-2.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                      isChecked
                                        ? 'bg-velaza-800/10 dark:bg-emerald-950/40 border-velaza-800/30 dark:border-emerald-700/50 text-velaza-800 dark:text-emerald-300'
                                        : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-500 dark:text-neutral-400 hover:border-velaza-300 dark:hover:border-neutral-700'
                                    }`}
                                  >
                                    <ClassicAvatar src={m.photoUrl} name={m.name} size="xs" className="!w-4 !h-4 !text-[9px]" />
                                    <span className="truncate max-w-[140px]">{m.name}</span>
                                    {isChecked ? (
                                      <X className="w-3 h-3 opacity-70 hover:text-rose-500 shrink-0" />
                                    ) : (
                                      <Plus className="w-3 h-3 text-[var(--app-cta)] shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Composer Card */}
                      <div
                        
                        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border p-4 sm:p-5 space-y-4"
                      >
                        {/* Save Current Message as Custom Template Panel (Classic Velaza) */}
                        {isSavingTemplateMode && (
                          <div
                            
                            className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border space-y-2.5 animate-fade-in"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300 inline-flex items-center gap-1.5">
                                <BookmarkPlus className="w-3.5 h-3.5 text-[var(--app-cta)]" />
                                <span>Save as reusable template</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setIsSavingTemplateMode(false)}
                                className="text-xs text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
                              <div className="flex-1 min-w-0">
                                <ClassicValidatedInput
                                  value={newTemplateTitle}
                                  onChange={e => setNewTemplateTitle(e.target.value)}
                                  onClear={() => setNewTemplateTitle('')}
                                  placeholder="Template name (e.g. Monthly Youth Night)..."
                                />
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <ClassicCoreButton
                                  type="button"
                                  variant="primary"
                                  size="md"
                                  onClick={() => {
                                    const title = newTemplateTitle.trim();
                                    if (!title || !messageBody.trim()) return;
                                    setPendingTemplateSave({
                                      id: `tpl_custom_${Date.now().toString(36)}`,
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
                                >
                                  Save template
                                </ClassicCoreButton>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Quick Templates Classic Dropdown */}
                        <div className="max-w-sm">
                          <ClassicSelect
                            label="Quick templates"
                            value=""
                            placeholder="Select a quick template..."
                            options={allTemplates
                              .filter(t => t.channel === activeChannel)
                              .map(tpl => ({ value: tpl.id, label: tpl.name }))}
                            onChange={val => {
                              const tpl = allTemplates
                                .filter(t => t.channel === activeChannel)
                                .find(t => t.id === val);
                              if (tpl) applyMessageTemplate(tpl, selectedGroup);
                            }}
                          />
                        </div>

                        {/* Quick Insert Date & Time Row (Classic Velaza Hairline Bar) */}
                        <div
                          
                          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border space-y-2"
                        >
                          <span className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                            Quick insert date &amp; time
                          </span>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div className="flex items-center gap-1.5">
                              <div className="flex-1 min-w-0">
                                <ClassicDateInput
                                  value={quickDateVal}
                                  onChange={setQuickDateVal}
                                  placeholder="Pick date"
                                />
                              </div>
                              <ClassicCoreButton
                                type="button"
                                variant="surface"
                                size="md"
                                iconLeft={<Plus className="w-3.5 h-3.5 text-[var(--app-cta)]" />}
                                onClick={() => {
                                  const formatted = formatAppDate(
                                    quickDateVal || new Date().toISOString().slice(0, 10)
                                  );
                                  insertTokenIntoBody(formatted);
                                }}
                              >
                                Date
                              </ClassicCoreButton>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <div className="flex-1 min-w-0">
                                <ClassicTimeInput
                                  value={quickTimeVal}
                                  onChange={setQuickTimeVal}
                                />
                              </div>
                              <ClassicCoreButton
                                type="button"
                                variant="surface"
                                size="md"
                                iconLeft={<Plus className="w-3.5 h-3.5 text-[var(--app-cta)]" />}
                                onClick={() => insertTokenIntoBody(formatTimeLabel(quickTimeVal))}
                              >
                                Time
                              </ClassicCoreButton>
                            </div>
                          </div>
                        </div>

                        <form
                          onSubmit={handleExecuteSendMessage}
                          data-skip-global-confirm="true"
                          className="space-y-3.5"
                        >
                          {activeChannel === 'EMAIL' && (
                            <ClassicValidatedInput
                              label="Email Subject"
                              required
                              value={messageSubject}
                              onChange={e => setMessageSubject(e.target.value)}
                              onClear={() => setMessageSubject('')}
                              placeholder="Enter subject line..."
                            />
                          )}

                          <div className="space-y-1.5">
                            <div
                              
                              className="border-velaza-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 pb-1"
                            >
                              <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                                Message body
                              </label>
                              <VariableInsertDropdown
                                builtInVariables={[
                                  { label: '+ Member Name', token: '{MemberName}' },
                                  { label: '+ Group Name', token: selectedGroup.name },
                                  {
                                    label: '+ Leader Name',
                                    token: selectedGroup.leaderName || 'Group Leader',
                                  },
                                  { label: '+ Church Name', token: churchName },
                                ]}
                                onInsert={token => insertTokenIntoBody(token)}
                              />
                            </div>
                            {activeChannel === 'EMAIL' ? (
                              <ClassicRichTextEditor
                                value={messageBody}
                                onChange={setMessageBody}
                                textAlign={emailTextAlign}
                                onChangeTextAlign={setEmailTextAlign}
                                placeholder="Write your group email here..."
                              />
                            ) : (
                              <div className="relative">
                                <textarea
                                  ref={messageBodyRef}
                                  rows={3}
                                  required
                                  value={messageBody}
                                  onChange={e => setMessageBody(e.target.value)}
                                  placeholder={`Write your ${activeChannel === 'WHATSAPP' ? 'WhatsApp message' : 'SMS'} here...`}
                                  
                                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white w-full min-h-[92px] max-h-[48vh] px-3.5 py-2.5 pb-6 rounded-xl border text-xs sm:text-sm resize-y overflow-y-auto focus:outline-none focus:border-[var(--app-cta)] transition-colors"
                                />
                                <div
                                  onMouseDown={handleStartManualResize}
                                  onTouchStart={handleStartManualResize}
                                  title="Drag to resize message box"
                                  
                                  className="bg-velaza-100/80 dark:bg-neutral-800 text-velaza-500 dark:text-neutral-400 absolute right-1.5 bottom-2.5 w-6 h-6 rounded-lg flex items-center justify-center cursor-ns-resize select-none"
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

                          {/* Schedule Delivery Toggle & Classic Date/Time Picker */}
                          <div
                            
                            className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border space-y-3"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-semibold text-velaza-900 dark:text-white flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[var(--app-cta)]" />
                                <span>Schedule Message Delivery</span>
                              </span>
                              <ClassicSwitch
                                checked={isSchedulingMessage}
                                onChange={setIsSchedulingMessage}
                                label="Schedule Message Delivery"
                              />
                            </div>

                            {isSchedulingMessage && (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <ClassicDateInput
                                  value={scheduleDate}
                                  onChange={setScheduleDate}
                                  placeholder="Schedule date"
                                />
                                <ClassicTimeInput
                                  value={scheduleTime}
                                  onChange={setScheduleTime}
                                />
                              </div>
                            )}
                          </div>

                          <div className="pt-1 flex items-center justify-end gap-2">
                            <ClassicCoreButton
                              type="submit"
                              variant="primary"
                              size="md"
                              disabled={selectedRecipientIds.length === 0}
                              iconLeft={
                                isSchedulingMessage ? (
                                  <Clock className="w-3.5 h-3.5" />
                                ) : (
                                  <Send className="w-3.5 h-3.5" />
                                )
                              }
                            >
                              {isSchedulingMessage ? 'Schedule' : 'Send'} {activeChannel} to{' '}
                              {selectedRecipientIds.length}{' '}
                              {selectedRecipientIds.length === 1 ? 'Member' : 'Members'}
                            </ClassicCoreButton>
                          </div>
                        </form>

                        {/* Scheduled Messages Queue for This Group */}
                        {scheduledMessages.filter(s => s.groupId === selectedGroup.id).length > 0 && (
                          <div className="pt-3 border-t border-velaza-200 dark:border-neutral-800 space-y-2">
                            <h4 className="text-xs font-bold text-velaza-900 dark:text-white flex items-center gap-1.5 tabular-nums">
                              <Clock className="w-3.5 h-3.5 text-velaza-700 dark:text-neutral-300" />
                              Scheduled Messages ({scheduledMessages.filter(s => s.groupId === selectedGroup.id).length})
                            </h4>
                            <div className="space-y-2">
                              {scheduledMessages
                                .filter(s => s.groupId === selectedGroup.id)
                                .map(item => (
                                  <div
                                    key={item.id}
                                    
                                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span
                                          
                                          className="bg-velaza-100/80 dark:bg-neutral-800 text-velaza-900 dark:text-white px-2 py-0.5 rounded-md text-xs font-medium"
                                        >
                                          {item.channel}
                                        </span>
                                        <span className="text-xs font-semibold text-velaza-900 dark:text-white tabular-nums">
                                          {formatAppDate(item.scheduledDate)} at {formatTimeLabel(item.scheduledTime)}
                                        </span>
                                        <span className="text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums">
                                          · {item.recipientCount} recipients
                                        </span>
                                      </div>
                                      <p className="text-xs text-velaza-700 dark:text-neutral-300 truncate mt-1">
                                        {item.subject ? `${item.subject} — ` : ''}
                                        {item.body}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <ClassicCoreButton
                                        type="button"
                                        variant="primary"
                                        size="sm"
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
                                      >
                                        Send Now
                                      </ClassicCoreButton>
                                      <ClassicCoreButton
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        onClick={() =>
                                          saveScheduledMessages(
                                            scheduledMessages.filter(s => s.id !== item.id)
                                          )
                                        }
                                      >
                                        Cancel
                                      </ClassicCoreButton>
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
                </div>
              </div>
            </div>
          );
        })()
      ) : (
        /* CLASSIC GROUPS CATALOG VIEW */
        <div className="space-y-2.5 sm:space-y-3.5">
          {/* Register Display View inside unified Page Options drawer (renders null, kept outside flex gap row) */}
          <ViewSwitcher
            viewMode={viewMode}
            onChange={handleChangeViewMode}
            layoutId="groupsViewMode"
          />

          {/* Classic Velaza Groups Header */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="hidden xl:flex items-center gap-2.5 min-w-0">
              <h2 className="text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                Groups
              </h2>
              <ClassicEndSlotBadge
                value={sortedGroups.length}
                tone="neutral"
                shape="chip"
              />
            </div>

            <PageTopActions includeThreeDotMenu={false}>
              <div className="flex flex-wrap items-center justify-end gap-2">
                {/* Search IconButton */}
                <ClassicTooltip
                  content={
                    isSearchExpanded || Boolean(searchTerm)
                      ? 'Collapse search'
                      : 'Search groups'
                  }
                >
                  <ClassicIconButton
                    data-mobile-top-keep="true"
                    variant={isSearchExpanded || Boolean(searchTerm) ? 'primary' : 'surface'}
                    size="md"
                    aria-label="Search Groups"
                    title=""
                    icon={<Search className="w-3.5 h-3.5" />}
                    onClick={() =>
                      setIsSearchExpanded(prev => {
                        if (prev) setSearchTerm('');
                        return !prev;
                      })
                    }
                  />
                </ClassicTooltip>

                {/* Desktop Icon-Only Filter Trigger (On phones, Filter lives inside Page Options) */}
                <div
                  className="relative hidden sm:inline-flex items-center"
                  ref={categoryPopoverRef}
                >
                  <ClassicTooltip
                    content={
                      categoryFilter !== 'ALL'
                        ? `Filter: ${categoryFilter}`
                        : 'Filter by category'
                    }
                    disabled={isCategoryModalOpen}
                  >
                    <ClassicToggleButton
                      pressed={isCategoryModalOpen || categoryFilter !== 'ALL'}
                      onPressedChange={() => setIsCategoryModalOpen(prev => !prev)}
                      tone="accent"
                      size="md"
                      aria-label="Filter by category"
                      title=""
                      icon={<Filter className="w-3.5 h-3.5" />}
                      badge={categoryFilter !== 'ALL' ? 1 : undefined}
                      badgeTone="neutral"
                      className={
                        categoryFilter !== 'ALL'
                          ? 'px-2.5'
                          : 'w-[38px] sm:w-[34px] px-0'
                      }
                    />
                  </ClassicTooltip>
                  {renderCategoriesPopover(true)}
                </div>

                {/* Desktop Bulk Selection Controls (Mounted ONLY when selection active so gap stays uniform) */}
                {bulk.selectedCount > 0 && (
                  <div className="hidden md:inline-flex items-center">
                    <BulkToolbarControls
                      totalCount={sortedGroups.length}
                      selectedCount={bulk.selectedCount}
                      isAllSelected={bulk.isAllSelected}
                      isSelectionMode={bulk.isSelectionMode}
                      onSelectAll={bulk.selectAll}
                      onClearSelection={bulk.clearSelection}
                    />
                  </div>
                )}

                {/* Desktop Columns Button (Table View) */}
                {viewMode === 'TITLE' && (
                  <MembersColumnsSettingsButton
                    columns={GROUP_COLUMNS}
                    visibleColumns={groupVisibleColumns}
                    onChangeColumns={setGroupVisibleColumns}
                    storageKey="groups_v1"
                    constraints={GROUPS_COLUMN_CONSTRAINTS}
                    className="hidden md:inline-flex"
                  />
                )}

                {/* Desktop Primary CTA */}
                <div
                  className="hidden md:inline-flex items-center"
                  data-mobile-skip-overflow="true"
                >
                  <ClassicCoreButton
                    variant="primary"
                    size="md"
                    iconLeft={<Plus className="w-3.5 h-3.5" />}
                    onClick={openCreateModal}
                  >
                    Create Group
                  </ClassicCoreButton>
                </div>

                {/* Unified Groups Page Options Button (Matches Members Page Options 1:1) */}
                <div
                  className="relative inline-flex items-center shrink-0"
                  data-mobile-header-menu="true"
                >
                  <ClassicTooltip content="Page options">
                    <ClassicIconButton
                      variant={isGroupsPageOptionsOpen ? 'primary' : 'surface'}
                      size="md"
                      aria-label="Page options"
                      title=""
                      icon={<MoreVertical className="w-3.5 h-3.5" />}
                      onClick={() => setIsGroupsPageOptionsOpen(true)}
                    />
                  </ClassicTooltip>
                  {categoryFilter !== 'ALL' && !isGroupsPageOptionsOpen && (
                    <span
                      
                      className="border-white dark:border-neutral-900 pointer-events-none absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-500 border-2"
                    />
                  )}
                </div>
              </div>
            </PageTopActions>
          </div>

          {/* Groups Page Options Drawer (Desktop) & Smooth Swipeable Sheet (Mobile) */}
          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {isGroupsPageOptionsOpen &&
                  (() => {
                    const groupsMenuBody = (
                      <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar overscroll-contain touch-pan-y">
                        {/* 1. Quick Actions (Mobile multi-select uses long-press; Clear Select appears only while active) */}
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                            Quick actions
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <ClassicCoreButton
                              variant="primary"
                              size="md"
                              fullWidth
                              iconLeft={<Plus className="w-3.5 h-3.5" />}
                              onClick={() => {
                                setIsGroupsPageOptionsOpen(false);
                                openCreateModal();
                              }}
                              className={
                                isMobileViewport && !bulk.isSelectionMode
                                  ? 'col-span-2'
                                  : ''
                              }
                            >
                              Create Group
                            </ClassicCoreButton>

                            {(!isMobileViewport || bulk.isSelectionMode) && (
                              <ClassicCoreButton
                                variant={bulk.isSelectionMode ? 'primary' : 'surface'}
                                size="md"
                                fullWidth
                                iconLeft={<CheckSquare className="w-3.5 h-3.5" />}
                                badge={bulk.selectedCount > 0 ? bulk.selectedCount : undefined}
                                badgeTone="neutral"
                                onClick={() => {
                                  if (bulk.isSelectionMode) bulk.clearSelection();
                                  else bulk.selectAll();
                                  setIsGroupsPageOptionsOpen(false);
                                }}
                              >
                                {bulk.isSelectionMode ? 'Clear Selection' : 'Select'}
                              </ClassicCoreButton>
                            )}
                          </div>
                        </div>

                        {/* 2. Category Filter & Manage (Expanded inside Page Options with Inline Edit Toggle) */}
                        <div
                          
                          className="border-velaza-200 dark:border-neutral-800 pt-3.5 border-t space-y-2"
                        >
                          <button
                            type="button"
                            onClick={() => setIsGroupsPageOptionsCategoriesOpen(v => !v)}
                            className="w-full h-9 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/80 dark:bg-neutral-800 transition-colors cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2">
                              <SlidersHorizontal className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                              <span>Category Filter</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <ClassicEndSlotBadge
                                value={categoryFilter === 'ALL' ? 'All' : categoryFilter}
                                tone="neutral"
                                shape="chip"
                              />
                              {isGroupsPageOptionsCategoriesOpen ? (
                                <ChevronUp className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                              )}
                            </span>
                          </button>

                          <AnimatePresence initial={false}>
                            {isGroupsPageOptionsCategoriesOpen && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.16 }}
                                className="overflow-hidden"
                              >
                                <div className="pt-2">
                                  {renderCategoriesManagerContent(true, true)}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* 3. Layout View Selector */}
                        <div
                          
                          className="border-velaza-200 dark:border-neutral-800 pt-3.5 border-t space-y-2"
                        >
                          <p className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                            Layout view
                          </p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[
                              { id: 'MEDIUM' as PageViewMode, label: 'Cards', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
                              { id: 'SMALL' as PageViewMode, label: 'Compact', icon: <Columns3 className="w-3.5 h-3.5" /> },
                              { id: 'TITLE' as PageViewMode, label: 'Table', icon: <List className="w-3.5 h-3.5" /> },
                            ].map(opt => (
                              <ClassicCoreButton
                                key={opt.id}
                                variant={viewMode === opt.id ? 'primary' : 'surface'}
                                size="sm"
                                fullWidth
                                iconLeft={opt.icon}
                                onClick={() => {
                                  handleChangeViewMode(opt.id);
                                  setIsGroupsPageOptionsOpen(false);
                                }}
                              >
                                {opt.label}
                              </ClassicCoreButton>
                            ))}
                          </div>
                        </div>

                        {/* 3b. Visible Columns (Table mode with 6-dot drag handles) */}
                        {viewMode === 'TITLE' && (
                          <div
                            
                            className="border-velaza-200 dark:border-neutral-800 pt-3.5 border-t space-y-2"
                          >
                            <button
                              type="button"
                              onClick={() => setIsGroupsPageOptionsColumnsOpen(v => !v)}
                              className="w-full h-9 px-2.5 rounded-lg flex items-center justify-between gap-2 text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/80 dark:bg-neutral-800 transition-colors cursor-pointer"
                            >
                              <span className="inline-flex items-center gap-2">
                                <SlidersHorizontal className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                                <span>Visible Columns</span>
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <ClassicEndSlotBadge
                                  value={`${normalizedGroupVisibleColumns.length}/${GROUP_COLUMNS.length}`}
                                  tone="neutral"
                                  shape="chip"
                                />
                                {isGroupsPageOptionsColumnsOpen ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-velaza-500 dark:text-neutral-400" />
                                )}
                              </span>
                            </button>

                            <AnimatePresence initial={false}>
                              {isGroupsPageOptionsColumnsOpen && (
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
                                        onClick={resetGroupDefaultColumns}
                                        className="h-6 px-2 rounded-md text-[11px] font-semibold text-velaza-700 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <RotateCcw className="w-3 h-3" />
                                        <span>Reset</span>
                                      </button>
                                    </div>
                                    <MembersColumnsList
                                      columns={GROUP_COLUMNS}
                                      visibleColumns={groupVisibleColumns}
                                      onChangeColumns={setGroupVisibleColumns}
                                      storageKey="groups_v1"
                                      constraints={GROUPS_COLUMN_CONSTRAINTS}
                                      maxHeightClassName="max-h-72"
                                    />
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}

                      </div>
                    );

                    return isMobileViewport ? (
                      <div
                        className="fixed inset-0 z-[240] flex items-end justify-center no-print"
                        onClick={() => setIsGroupsPageOptionsOpen(false)}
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
                          dragControls={groupsOptionsDragControls}
                          dragListener={false}
                          dragConstraints={{ top: isGroupsSheetExpanded ? 0 : -44, bottom: 0 }}
                          dragElastic={{ top: isGroupsSheetExpanded ? 0.04 : 0.16, bottom: 0.34 }}
                          onDragEnd={(_, info) => {
                            if (info.offset.y < -36 || info.velocity.y < -260) {
                              setIsGroupsSheetExpanded(true);
                              return;
                            }
                            if (info.offset.y > 140 || info.velocity.y > 540) {
                              setIsGroupsPageOptionsOpen(false);
                              return;
                            }
                            if (info.offset.y > 58 || info.velocity.y > 280) {
                              if (isGroupsSheetExpanded) setIsGroupsSheetExpanded(false);
                              else setIsGroupsPageOptionsOpen(false);
                            }
                          }}
                          initial={{ y: '100%' }}
                          animate={{ y: 0 }}
                          exit={{ y: '100%' }}
                          transition={{ type: 'spring', damping: 34, stiffness: 380, mass: 0.82 }}
                          onClick={e => e.stopPropagation()}
                          style={{ maxHeight: isGroupsSheetExpanded ? '92dvh' : '78dvh' }} className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white relative z-10 w-full ${
                            isGroupsSheetExpanded ? 'min-h-[78dvh]' : ''
                          } rounded-t-3xl border-t shadow-2xl flex flex-col overflow-hidden will-change-transform transition-[max-height] duration-200 ease-out pb-[max(12px,env(safe-area-inset-bottom))]`}
                        >
                          <div
                            onPointerDown={e => groupsOptionsDragControls.start(e)}
                            onClick={() => setIsGroupsSheetExpanded(prev => !prev)}
                            className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
                          >
                            <div className="flex justify-center pt-2.5 pb-1.5">
                              <span className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25" />
                            </div>
                            <div
                              
                              className="border-velaza-200 dark:border-neutral-800 px-4 pb-2.5 pt-0.5 border-b flex items-center justify-between gap-2"
                            >
                              <h3 className="text-[13.5px] font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                                Page Options
                              </h3>
                            </div>
                          </div>
                          {groupsMenuBody}
                        </motion.div>
                      </div>
                    ) : (
                      <div className="fixed inset-0 z-[240] flex justify-end no-print">
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          onClick={() => setIsGroupsPageOptionsOpen(false)}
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
                            <h3 className="text-[13.5px] font-bold tracking-tight text-velaza-900 dark:text-white truncate">
                              Page Options
                            </h3>
                            <ClassicIconButton
                              variant="ghost"
                              size="sm"
                              aria-label="Close Page Options"
                              icon={<X className="w-3.5 h-3.5" />}
                              onClick={() => setIsGroupsPageOptionsOpen(false)}
                            />
                          </div>
                          {groupsMenuBody}
                        </motion.aside>
                      </div>
                    );
                  })()}
              </AnimatePresence>,
              document.body
            )}

          {/* Mobile Floating + Action Button for Groups */}
          <div>
            <ClassicMobileFab
              onClick={openCreateModal}
              label="Create Group"
            />
          </div>

          {/* Direct Inline Search Bar matching Members page */}
          {(isSearchExpanded || Boolean(searchTerm)) && (
            <div className="flex items-center gap-2 animate-fade-in">
              <div className="flex-1 min-w-0">
                <ClassicValidatedInput
                  ref={groupSearchInputRef}
                  autoFocus
                  iconLeft={<Search className="w-3.5 h-3.5" />}
                  placeholder="Search groups by name, category, or leader..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Escape') {
                      setSearchTerm('');
                      setIsSearchExpanded(false);
                    }
                  }}
                  onClear={() => {
                    setSearchTerm('');
                    groupSearchInputRef.current?.focus();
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
                      setIsSearchExpanded(false);
                    }}
                  />
                </ClassicTooltip>
              </div>
            </div>
          )}

          {/* Empty State */}
          {filteredGroups.length === 0 ? (
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border"
            >
              <ClassicEmptyState
                icon={<Users className="w-6 h-6" />}
                title="No matching groups"
                description={
                  searchTerm || categoryFilter !== 'ALL'
                    ? 'Try clearing your search or category filter.'
                    : 'Create your first fellowship or ministry group to organize members.'
                }
                action={
                  searchTerm || categoryFilter !== 'ALL' ? (
                    <ClassicCoreButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSearchTerm('');
                        setCategoryFilter('ALL');
                      }}
                    >
                      Reset Filters
                    </ClassicCoreButton>
                  ) : (
                    <ClassicCoreButton
                      variant="primary"
                      size="sm"
                      iconLeft={<Plus className="w-3.5 h-3.5" />}
                      onClick={openCreateModal}
                    >
                      Create Group
                    </ClassicCoreButton>
                  )
                }
              />
            </div>
          ) : viewMode === 'TITLE' ? (
            /* META CLASSIC DATA TABLE VIEW (Selectable, Sortable, 6-Dot Reorderable Columns, Colored Category Pills, & Detached Pagination) */
            <div className="space-y-3 animate-fade-in">
              <div
                
                className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card rounded-2xl border overflow-hidden"
              >
                {/* Mobile Table List (< sm): Left group avatar + name/meta, Right stacked 3 member avatars + +N + 3-dot */}
                <div className="sm:hidden divide-y divide-velaza-100 dark:divide-neutral-800">
                  {paginatedGroups.map((group, idx) => {
                    const validMembers = activeMembers.filter(m =>
                      (group.memberIds || []).includes(m.id)
                    );
                    const isSelected = bulk.isSelected(group.id);

                    return (
                      <div
                        key={group.id}
                        {...bulk.getItemSelectionProps(group.id, () =>
                          openGroupWorkspace(group)
                        )}
                        className={`px-3.5 py-3 flex items-center justify-between gap-2.5 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer select-none ${
                          isSelected ? 'bg-velaza-800/5 dark:bg-emerald-950/25' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {bulk.isSelectionMode && (
                            <div
                              className="shrink-0"
                              onClick={e => e.stopPropagation()}
                            >
                              <ClassicRowCheckbox
                                checked={isSelected}
                                onChange={() => bulk.toggleItem(group.id)}
                                ariaLabel={`Select ${group.name}`}
                              />
                            </div>
                          )}
                          {renderGroupAvatarBadge(group, 'w-9 h-9', 'w-4 h-4')}
                          <div className="min-w-0 flex-1">
                            <div className="text-[13.5px] font-semibold text-velaza-900 dark:text-white truncate">
                              {group.name}
                            </div>
                            <div className="text-[11.5px] text-velaza-500 dark:text-neutral-400 truncate mt-0.5 tabular-nums flex items-center gap-1.5">
                              <span>{group.category}</span>
                              <span>·</span>
                              <span>
                                {validMembers.length}{' '}
                                {validMembers.length === 1 ? 'member' : 'members'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {validMembers.length > 0 && (
                            <div className="scale-[0.86] origin-right">
                              <ClassicAvatarGroup
                                members={validMembers
                                  .slice(0, 3)
                                  .map(m => ({ name: m.name, src: m.photoUrl }))}
                                overflowCount={Math.max(0, validMembers.length - 3)}
                              />
                            </div>
                          )}
                          <div onClick={e => e.stopPropagation()}>
                            <ClassicDropdownMenu
                              mobileTitle={group.name}
                              trigger={({ toggle }) => (
                                <ClassicIconButton
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Actions for ${group.name}`}
                                  icon={<MoreHorizontal className="w-4 h-4" />}
                                  onClick={toggle}
                                />
                              )}
                              sections={[
                                {
                                  id: 'mobile-row-ops',
                                  items: [
                                    {
                                      id: 'open',
                                      label: 'Open Group',
                                      icon: <Users className="w-4 h-4" />,
                                      onClick: () => openGroupWorkspace(group, 'ROSTER'),
                                    },
                                    {
                                      id: 'edit',
                                      label: 'Edit Group',
                                      icon: <Edit className="w-4 h-4" />,
                                      onClick: () => openEditModal(group),
                                    },
                                    {
                                      id: 'delete',
                                      label: 'Delete Group',
                                      icon: <Trash2 className="w-4 h-4" />,
                                      destructive: true,
                                      onClick: () => setDeleteTarget(group),
                                    },
                                  ],
                                },
                              ]}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop / Tablet Classic Velaza Table (>= sm) */}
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
                                : 'Select all filtered groups'
                            }
                          >
                            <span className="inline-flex items-center justify-center">
                              <ClassicRowCheckbox
                                checked={bulk.isAllSelected}
                                indeterminate={bulk.isPartiallySelected}
                                onChange={bulk.toggleSelectAll}
                                ariaLabel="Select all groups"
                              />
                            </span>
                          </ClassicTooltip>
                        </th>

                        {normalizedGroupVisibleColumns.map(colId => {
                          const isFirstPinned = colId === 'name';
                          const isActions = colId === 'options';
                          const isLocked = isFirstPinned || isActions;
                          const isSorted = !isActions && groupSortConfig?.key === colId;
                          const isDragTarget =
                            !isLocked &&
                            groupHeaderDragOverId === colId &&
                            groupHeaderDragId !== colId;
                          const label =
                            GROUP_COLUMN_HEADER_LABELS[colId] ||
                            GROUP_COLUMNS.find(c => c.id === colId)?.label ||
                            colId;

                          return (
                            <th
                              key={colId}
                              draggable={!isLocked}
                              onDragStart={e => {
                                if (isLocked || !allowGroupHeaderDragRef.current) {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  return;
                                }
                                setGroupHeaderDragId(colId);
                                e.dataTransfer.effectAllowed = 'move';
                                e.dataTransfer.setData('text/plain', colId);
                              }}
                              onDragOver={e => {
                                if (isLocked || !groupHeaderDragId || groupHeaderDragId === colId) {
                                  return;
                                }
                                e.preventDefault();
                                setGroupHeaderDragOverId(colId);
                              }}
                              onDragLeave={() => {
                                if (groupHeaderDragOverId === colId) setGroupHeaderDragOverId(null);
                              }}
                              onDrop={e => {
                                if (isLocked) return;
                                e.preventDefault();
                                const src =
                                  groupHeaderDragId || e.dataTransfer.getData('text/plain');
                                if (
                                  src &&
                                  src !== colId &&
                                  src !== 'name' &&
                                  src !== 'options'
                                ) {
                                  const next = reorderColumnIds(
                                    normalizedGroupVisibleColumns,
                                    src,
                                    colId,
                                    'groups_v1',
                                    GROUPS_COLUMN_CONSTRAINTS
                                  );
                                  setGroupVisibleColumns(next);
                                }
                                allowGroupHeaderDragRef.current = false;
                                setArmedGroupHeaderColId(null);
                                setGroupHeaderDragId(null);
                                setGroupHeaderDragOverId(null);
                              }}
                              onDragEnd={() => {
                                allowGroupHeaderDragRef.current = false;
                                setArmedGroupHeaderColId(null);
                                setGroupHeaderDragId(null);
                                setGroupHeaderDragOverId(null);
                              }}
                              className={`group px-3 py-2.5 whitespace-nowrap select-none align-middle transition-colors ${
                                isActions ? 'text-right w-px' : ''
                              } ${
                                isDragTarget
                                  ? 'bg-[var(--app-cta)]/10 border-l-2 border-[var(--app-cta)]'
                                  : ''
                              } ${groupHeaderDragId === colId ? 'opacity-50' : ''}`}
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
                                      allowGroupHeaderDragRef.current = true;
                                      setArmedGroupHeaderColId(colId);
                                    }}
                                    onMouseDown={e => {
                                      e.stopPropagation();
                                      allowGroupHeaderDragRef.current = true;
                                      setArmedGroupHeaderColId(colId);
                                    }}
                                    onTouchStart={e => {
                                      e.stopPropagation();
                                      allowGroupHeaderDragRef.current = true;
                                      setArmedGroupHeaderColId(colId);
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
                                      allowGroupHeaderDragRef.current = false;
                                      setArmedGroupHeaderColId(null);
                                    }}
                                    onMouseDown={() => {
                                      allowGroupHeaderDragRef.current = false;
                                      setArmedGroupHeaderColId(null);
                                    }}
                                    onClick={() => handleGroupSortChange(colId)}
                                    className={`inline-flex items-center gap-1 rounded-md px-1 py-0.5 -mx-1 cursor-pointer transition-colors ${
                                      isSorted
                                        ? 'text-[var(--app-cta)] font-bold'
                                        : 'hover:text-velaza-900 dark:hover:text-white'
                                    }`}
                                  >
                                    <span>{label}</span>
                                    {isSorted ? (
                                      groupSortConfig?.direction === 'asc' ? (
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
                      {paginatedGroups.map((group, idx) => {
                        const validMembers = activeMembers.filter(m =>
                          (group.memberIds || []).includes(m.id)
                        );
                        const isSelected = bulk.isSelected(group.id);

                        return (
                          <tr
                            key={group.id}
                            onClick={() => openGroupWorkspace(group)}
                            className={`hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer ${
                              isSelected ? 'bg-velaza-800/5 dark:bg-emerald-950/25' : ''
                            }`}
                          >
                            <td
                              className="w-10 px-3.5 py-2.5 align-middle text-center"
                              onClick={e => e.stopPropagation()}
                            >
                              <ClassicRowCheckbox
                                checked={isSelected}
                                onChange={() => bulk.toggleItem(group.id)}
                                ariaLabel={`Select ${group.name}`}
                              />
                            </td>

                            {normalizedGroupVisibleColumns.map(colId => {
                              switch (colId) {
                                case 'name':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap"
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        {renderGroupAvatarBadge(group, 'w-8 h-8', 'w-3.5 h-3.5')}
                                        <span className="font-semibold text-[13px] text-velaza-900 dark:text-white truncate max-w-[240px]">
                                          {group.name}
                                        </span>
                                      </div>
                                    </td>
                                  );

                                case 'category':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap"
                                    >
                                      <ClassicColorBadge
                                        tone={getClassicColorToneForText(group.category || 'Group')}
                                      >
                                        {group.category || 'General'}
                                      </ClassicColorBadge>
                                    </td>
                                  );

                                case 'leader':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle text-xs whitespace-nowrap"
                                    >
                                      {group.leaderName ? (
                                        <span className="font-medium text-velaza-700 dark:text-neutral-300">
                                          {group.leaderName}
                                        </span>
                                      ) : (
                                        <span className="text-velaza-500 dark:text-neutral-400">
                                          Unassigned
                                        </span>
                                      )}
                                    </td>
                                  );

                                case 'members':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle whitespace-nowrap"
                                    >
                                      <div className="inline-flex items-center gap-2">
                                        {validMembers.length > 0 && (
                                          <ClassicAvatarGroup
                                            members={validMembers
                                              .slice(0, 3)
                                              .map(m => ({ name: m.name, src: m.photoUrl }))}
                                            overflowCount={Math.max(0, validMembers.length - 3)}
                                          />
                                        )}
                                        <span className="tabular-nums text-xs font-semibold text-velaza-900 dark:text-white">
                                          {validMembers.length}
                                        </span>
                                      </div>
                                    </td>
                                  );

                                case 'description':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle text-xs text-velaza-700 dark:text-neutral-300 max-w-[240px] truncate"
                                    >
                                      {group.description ? (
                                        group.description
                                      ) : (
                                        <span className="text-velaza-500 dark:text-neutral-400">—</span>
                                      )}
                                    </td>
                                  );

                                case 'createdAt':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle text-xs text-velaza-700 dark:text-neutral-300 whitespace-nowrap tabular-nums"
                                    >
                                      {group.createdAt ? (
                                        formatAppDate(group.createdAt)
                                      ) : (
                                        <span className="text-velaza-500 dark:text-neutral-400">—</span>
                                      )}
                                    </td>
                                  );

                                case 'options':
                                  return (
                                    <td
                                      key={colId}
                                      className="px-3 py-2.5 align-middle text-right whitespace-nowrap"
                                      onClick={e => e.stopPropagation()}
                                    >
                                      <ClassicDropdownMenu
                                        mobileTitle={group.name}
                                        trigger={({ open, toggle }) => (
                                          <ClassicTooltip content="Group actions" disabled={open}>
                                            <button
                                              type="button"
                                              aria-label={`Actions for ${group.name}`}
                                              aria-expanded={open}
                                              onClick={toggle}
                                              className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer ${
                                                open
                                                  ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)] border-[var(--app-cta)]'
                                                  : 'border-transparent text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:border-velaza-200 dark:hover:border-neutral-700'
                                              }`}
                                            >
                                              <MoreHorizontal className="w-4 h-4" />
                                            </button>
                                          </ClassicTooltip>
                                        )}
                                        sections={[
                                          {
                                            id: 'row-ops',
                                            items: [
                                              {
                                                id: 'open',
                                                label: 'Open Group',
                                                icon: <Users className="w-4 h-4" />,
                                                onClick: () => openGroupWorkspace(group, 'ROSTER'),
                                              },
                                              {
                                                id: 'edit',
                                                label: 'Edit Group',
                                                icon: <Edit className="w-4 h-4" />,
                                                onClick: () => openEditModal(group),
                                              },
                                              {
                                                id: 'delete',
                                                label: 'Delete Group',
                                                icon: <Trash2 className="w-4 h-4" />,
                                                destructive: true,
                                                onClick: () => setDeleteTarget(group),
                                              },
                                            ],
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
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <ClassicPagination
                totalItems={sortedGroups.length}
                currentPage={safeGroupPage}
                pageSize={groupPageSize}
                onPageChange={setGroupPage}
                onPageSizeChange={setGroupPageSize}
                borderless
                itemLabel={sortedGroups.length === 1 ? 'group' : 'groups'}
              />
            </div>
          ) : viewMode === 'SMALL' ? (
            /* CLASSIC COMPACT GRID VIEW (Category Pill + Mini Stacked Avatars) */
            <div className="space-y-3 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {paginatedGroups.map((group, idx) => {
                  const validMembers = activeMembers.filter(m =>
                    (group.memberIds || []).includes(m.id)
                  );
                  const validMemberCount = validMembers.length;
                  const isSelected = bulk.isSelected(group.id);

                  return (
                    <div
                      key={group.id}
                      {...bulk.getItemSelectionProps(group.id, () =>
                        openGroupWorkspace(group)
                      )}
                      className={`rounded-2xl border p-3.5 bg-white dark:bg-neutral-900 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 transition-colors cursor-pointer flex flex-col justify-between gap-2.5 select-none ${
                        isSelected
                          ? 'border-[var(--app-cta)] ring-1 ring-[var(--app-cta)]/25'
                          : 'border-velaza-200 dark:border-neutral-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          {bulk.isSelectionMode && (
                            <div className="shrink-0" onClick={e => e.stopPropagation()}>
                              <BulkCheckbox
                                checked={isSelected}
                                onChange={() => bulk.toggleItem(group.id)}
                              />
                            </div>
                          )}
                          {renderGroupAvatarBadge(group, 'w-11 h-11 shrink-0', 'w-5 h-5')}
                          <div className="min-w-0 space-y-1">
                            <ClassicColorBadge
                              tone={getClassicColorToneForText(group.category)}
                            >
                              {group.category}
                            </ClassicColorBadge>
                            <h3 className="text-[13.5px] leading-snug font-semibold text-velaza-900 dark:text-white truncate">
                              {group.name}
                            </h3>
                          </div>
                        </div>
                        <div className="shrink-0 self-start" onClick={e => e.stopPropagation()}>
                          <ClassicDropdownMenu
                            mobileTitle={group.name}
                            trigger={({ toggle }) => (
                              <ClassicIconButton
                                variant="ghost"
                                size="sm"
                                aria-label={`Actions for ${group.name}`}
                                icon={<MoreHorizontal className="w-4 h-4" />}
                                onClick={toggle}
                              />
                            )}
                            sections={[
                              {
                                id: 'compact-ops',
                                items: [
                                  {
                                    id: 'open',
                                    label: 'Open Group',
                                    icon: <Users className="w-4 h-4" />,
                                    onClick: () => openGroupWorkspace(group, 'ROSTER'),
                                  },
                                  {
                                    id: 'edit',
                                    label: 'Edit Group',
                                    icon: <Edit className="w-4 h-4" />,
                                    onClick: () => openEditModal(group),
                                  },
                                  {
                                    id: 'delete',
                                    label: 'Delete Group',
                                    icon: <Trash2 className="w-4 h-4" />,
                                    destructive: true,
                                    onClick: () => setDeleteTarget(group),
                                  },
                                ],
                              },
                            ]}
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2 text-xs">
                        <span className="text-velaza-500 dark:text-neutral-400 truncate min-w-0">
                          {group.leaderName || 'Unassigned'}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {validMemberCount > 0 && (
                            <div className="scale-[0.8] origin-right">
                              <ClassicAvatarGroup
                                members={validMembers
                                  .slice(0, 3)
                                  .map(m => ({ name: m.name, src: m.photoUrl }))}
                                overflowCount={Math.max(0, validMemberCount - 3)}
                              />
                            </div>
                          )}
                          <span className="tabular-nums font-semibold text-velaza-900 dark:text-white">
                            {validMemberCount}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <ClassicPagination
                totalItems={sortedGroups.length}
                currentPage={safeGroupPage}
                pageSize={groupPageSize}
                onPageChange={setGroupPage}
                onPageSizeChange={setGroupPageSize}
                borderless
                itemLabel={sortedGroups.length === 1 ? 'group' : 'groups'}
              />
            </div>
          ) : (
            /* META CLASSIC CLEAN MINIMAL GROUP CARDS WITH ALIGNED AVATAR ROW */
            <div className="space-y-3 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
                {paginatedGroups.map((group, idx) => {
                  const validMembers = activeMembers.filter(m =>
                    (group.memberIds || []).includes(m.id)
                  );
                  const isSelected = bulk.isSelected(group.id);

                  return (
                    <div
                      key={group.id}
                      {...bulk.getItemSelectionProps(group.id, () =>
                        openGroupWorkspace(group)
                      )}
                      className={`group rounded-2xl p-4 sm:p-5 bg-white dark:bg-neutral-900 shadow-card flex flex-col justify-between gap-4 cursor-pointer border hover:border-velaza-300 dark:hover:border-neutral-700 transition-colors select-none ${
                        isSelected
                          ? 'border-[var(--app-cta)] ring-1 ring-[var(--app-cta)]/25'
                          : 'border-velaza-200 dark:border-neutral-800'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-2.5 min-w-0">
                            {bulk.isSelectionMode && (
                              <div className="pt-0.5" onClick={e => e.stopPropagation()}>
                                <BulkCheckbox
                                  checked={isSelected}
                                  onChange={() => bulk.toggleItem(group.id)}
                                />
                              </div>
                            )}
                            {renderGroupAvatarBadge(group, 'w-10 h-10 mt-0.5', 'w-4 h-4')}
                            <div className="min-w-0 space-y-1.5">
                              <ClassicColorBadge tone={getClassicColorToneForText(group.category)}>
                                {group.category}
                              </ClassicColorBadge>
                              <h3 className="text-[15px] font-semibold tracking-tight text-velaza-900 dark:text-white truncate">
                                {group.name}
                              </h3>
                            </div>
                          </div>

                          <div onClick={e => e.stopPropagation()}>
                            <ClassicDropdownMenu
                              mobileTitle={group.name}
                              trigger={({ toggle }) => (
                                <ClassicIconButton
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Actions for ${group.name}`}
                                  icon={<MoreHorizontal className="w-4 h-4" />}
                                  onClick={toggle}
                                />
                              )}
                              sections={[
                                {
                                  id: 'card-ops',
                                  items: [
                                    {
                                      id: 'open',
                                      label: 'Open Group',
                                      icon: <Users className="w-4 h-4" />,
                                      onClick: () => openGroupWorkspace(group, 'ROSTER'),
                                    },
                                    {
                                      id: 'edit',
                                      label: 'Edit Group',
                                      icon: <Edit className="w-4 h-4" />,
                                      onClick: () => openEditModal(group),
                                    },
                                    {
                                      id: 'delete',
                                      label: 'Delete Group',
                                      icon: <Trash2 className="w-4 h-4" />,
                                      destructive: true,
                                      onClick: () => setDeleteTarget(group),
                                    },
                                  ],
                                },
                              ]}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 text-velaza-500 dark:text-neutral-400 truncate">
                            <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>Leader</span>
                          </span>
                          <span className="font-medium text-velaza-900 dark:text-white truncate max-w-[65%]">
                            {group.leaderName || 'Unassigned'}
                          </span>
                        </div>
                      </div>

                      <div
                        
                        className="border-velaza-200 dark:border-neutral-800 pt-3 border-t flex items-center justify-between gap-3 min-h-[44px]"
                      >
                        <div className="flex items-center min-w-0">
                          {validMembers.length > 0 ? (
                            <ClassicAvatarGroup
                              members={validMembers
                                .slice(0, 4)
                                .map(m => ({ name: m.name, src: m.photoUrl }))}
                              overflowCount={Math.max(0, validMembers.length - 4)}
                            />
                          ) : (
                            <span className="text-xs text-velaza-500 dark:text-neutral-400">
                              No members yet
                            </span>
                          )}
                        </div>
                        <span className="tabular-nums text-xs font-medium text-velaza-700 dark:text-neutral-300 shrink-0">
                          {validMembers.length}{' '}
                          {validMembers.length === 1 ? 'member' : 'members'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <ClassicPagination
                totalItems={sortedGroups.length}
                currentPage={safeGroupPage}
                pageSize={groupPageSize}
                onPageChange={setGroupPage}
                onPageSizeChange={setGroupPageSize}
                borderless
                itemLabel={sortedGroups.length === 1 ? 'group' : 'groups'}
              />
            </div>
          )}

          {/* Floating Bulk Action Bar for Church Groups */}
          <BulkActionBar
            selectedCount={bulk.selectedCount}
            entitySingular="group"
            entityPlural="groups"
            onClearSelection={bulk.clearSelection}
            actions={[
              {
                id: 'change-category',
                label: 'Change Category',
                icon: Tags,
                onClick: () => {
                  setBulkCategoryValue(allCategories[0] || 'Youth');
                  setIsBulkCategoryModalOpen(true);
                },
              },
              {
                id: 'export-csv',
                label: 'Export CSV',
                icon: Download,
                onClick: () => {
                  const rows = bulk.selectedItems.map(g => ({
                    GroupName: g.name,
                    Category: g.category,
                    Leader: g.leaderName || 'Not Assigned',
                    MembersCount: activeMembers.filter(m =>
                      (g.memberIds || []).includes(m.id)
                    ).length,
                  }));
                  exportRowsToCsv('church-groups.csv', rows);
                },
              },
              {
                id: 'bulk-delete',
                label: 'Delete',
                icon: Trash2,
                variant: 'danger',
                confirmMessage:
                  'Are you sure you want to delete the selected church groups?',
                onClick: () => {
                  const ids = new Set(bulk.selectedItems.map(g => g.id));
                  onSaveGroups(groups.filter(g => !ids.has(g.id)));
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
                  
                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border shadow-2xl w-full max-w-md p-5 space-y-4 animate-fade-in"
                  onClick={e => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-velaza-200 dark:border-neutral-800 pb-3">
                    <h3 className="text-sm sm:text-base font-semibold tracking-tight text-velaza-900 dark:text-white tabular-nums">
                      Change Category ({bulk.selectedCount})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setIsBulkCategoryModalOpen(false)}
                      className="p-1.5 rounded-lg text-velaza-500 dark:text-neutral-400 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div>
                    <ClassicSelect
                      label="New Category"
                      value={bulkCategoryValue}
                      onChange={setBulkCategoryValue}
                      options={allCategories.map(c => ({
                        value: c,
                        label: c,
                      }))}
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <ClassicCoreButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setIsBulkCategoryModalOpen(false)}
                    >
                      Cancel
                    </ClassicCoreButton>
                    <ClassicCoreButton
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        const ids = new Set(bulk.selectedItems.map(g => g.id));
                        onSaveGroups(
                          groups.map(g =>
                            ids.has(g.id)
                              ? { ...g, category: bulkCategoryValue }
                              : g
                          )
                        );
                        setIsBulkCategoryModalOpen(false);
                        bulk.clearSelection();
                      }}
                    >
                      Apply to {bulk.selectedCount} Group(s)
                    </ClassicCoreButton>
                  </div>
                </div>
              </div>,
              document.body
            )}
        </div>
      )}

      {/* CONFIRMATION MODALS */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingSaveGroup)}
        onCancel={() => setPendingSaveGroup(null)}
        onConfirm={handleConfirmSaveGroup}
        mode={editingGroup ? 'EDIT' : 'SAVE'}
        customTitle={
          editingGroup
            ? 'Are you sure you want to save changes?'
            : 'Are you sure you want to create this group?'
        }
        customMessage={
          pendingSaveGroup
            ? `Save "${pendingSaveGroup.name}" under ${pendingSaveGroup.category}?`
            : undefined
        }
      />

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteGroup}
        mode="DELETE"
        customTitle="Are you sure you want to delete this group?"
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
            ? `Transfer "${pendingMemberTransfer.member.name}" from "${pendingMemberTransfer.fromGroup.name}" to "${pendingMemberTransfer.toGroup.name}"?`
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
            ? `Remove "${pendingMemberRemove.member.name}" from "${pendingMemberRemove.group.name}"?`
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

      <MemberPhotoCropModal
        isOpen={Boolean(groupCropPhotoSource)}
        imageSrc={groupCropPhotoSource}
        onCancel={() => setGroupCropPhotoSource(null)}
        onApply={cropped => {
          if (selectedGroup) {
            onSaveGroups(
              groups.map(g =>
                g.id === selectedGroup.id ? { ...g, photoUrl: cropped } : g
              )
            );
          }
          setGroupCropPhotoSource(null);
        }}
      />
    </div>
  );
};
