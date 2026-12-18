import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getMemberResolvedTitles } from '../utils/memberTitles';
import {
  Mail,
  MessageSquare,
  MessageCircle,
  Send,
  Users,
  Clock,
  Check,
  Search,
  X,
  Trash2,
  BookmarkPlus,
  CheckSquare,
  Square,
  History,
  Plus,
  ChevronDown,
  ChevronUp,
  Braces,
  ExternalLink,
  Paperclip,
  Copy,
  Eye,
  Monitor,
  Smartphone,
  LayoutTemplate,
  MoreHorizontal,
  MoreVertical,
  BookOpen,
  Compass,
} from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import {
  Member,
  ChurchGroup,
  ChurchTeam,
  NewcomerFollowUp,
  MessageTemplate,
  ComposerAttachment,
  ChurchCommunicationLogItem,
  CommunicationDraftPayload,
  ChatConversation,
  ChurchTaskItem,
  ChurchAppointmentItem,
  ChurchFormItem,
  PrayerRequestItem,
  resolveMemberContact,
} from '../types';
import {
  formatAppDate,
  formatAppTime,
  formatPhoneWithDialCode,
  formatWhatsAppDigits,
  getGlobalPhoneCountryCode,
} from '../constants';
import {
  ComposerAttachmentsBar,
  formatAttachmentListForBody,
} from './ComposerAttachmentsBar';
import {
  ConfirmArchiveRestoreModal,
  PageTopActions,
} from './BulkActionSystem';
import {
  EmailDesignerBuilder,
  EmailDesignerTemplate,
  SAVED_DESIGNER_TEMPLATES_KEY,
  STARTER_DESIGNER_TEMPLATES,
  RichEmailHeaderControls,
  htmlToPlainText,
  EmailHeaderConfig,
} from './EmailDesignerBuilder';
import { InAppChatHub } from './InAppChatHub';
import { ChurchEvent, SundaySchoolClass } from '../types';
import {
  ClassicAvatar,
  ClassicSwitch,
  ClassicColorBadge,
  ClassicCoreButton,
  ClassicEndSlotBadge,
  ClassicIconButton,
  ClassicSelect,
  ClassicStatusBadge,
  ClassicUnderlineTabList,
  ClassicValidatedInput,
  ClassicDateInput,
  ClassicTimeInput,
  ClassicDropdownMenu,
  ClassicTagPill,
  ClassicTooltip,
} from './ClassicControls';
import { ClassicRichTextEditor } from './ClassicRichTextEditor';

interface CommunicationHubProps {
  members: Member[];
  groups: ChurchGroup[];
  teams: ChurchTeam[];
  sundaySchoolClasses?: SundaySchoolClass[];
  events?: ChurchEvent[];
  newcomerFollowUps: NewcomerFollowUp[];
  churchName: string;
  replyToEmail?: string;
  messageTemplates?: MessageTemplate[];
  onSaveMessageTemplates?: (templates: MessageTemplate[]) => void;
  communicationLogs?: ChurchCommunicationLogItem[];
  onSaveCommunicationLogs?: (logs: ChurchCommunicationLogItem[]) => void;
  initialDraft?: CommunicationDraftPayload | null;
  onClearInitialDraft?: () => void;
  chatConversations?: ChatConversation[];
  onSaveChatConversations?: (conversations: ChatConversation[]) => void;
  churchTasks?: ChurchTaskItem[];
  onSaveChurchTasks?: (tasks: ChurchTaskItem[]) => void;
  tasks?: ChurchTaskItem[];
  onSaveTasks?: (tasks: ChurchTaskItem[]) => void;
  churchAppointments?: ChurchAppointmentItem[];
  onSaveChurchAppointments?: (appointments: ChurchAppointmentItem[]) => void;
  appointments?: ChurchAppointmentItem[];
  onSaveAppointments?: (appointments: ChurchAppointmentItem[]) => void;
  churchForms?: ChurchFormItem[];
  forms?: ChurchFormItem[];
  prayerRequests?: PrayerRequestItem[];
  onSavePrayerRequests?: (requests: PrayerRequestItem[]) => void;
  currentUserName?: string;
  onReturnToSundaySchool?: () => void;
  hideInAppChat?: boolean;
  returnToMemberName?: string | null;
  onReturnToMemberProfile?: () => void;
  returnToMembersBulkCount?: number;
  onReturnToMembersBulkSelection?: () => void;
  standaloneEmailBuilderMode?: boolean;
  initialDirectMemberId?: string | null;
  onClearInitialDirectMemberId?: () => void;
}

function htmlToWhatsAppText(raw: string): string {
  if (!raw) return '';
  if (!/<[a-z][\s\S]*>/i.test(raw)) return raw;
  return raw
    .replace(/<(b|strong)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _t, inner) => {
      const clean = inner.replace(/<[^>]+>/g, '').trim();
      return clean ? `*${clean}*` : '';
    })
    .replace(/<(i|em)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _t, inner) => {
      const clean = inner.replace(/<[^>]+>/g, '').trim();
      return clean ? `_${clean}_` : '';
    })
    .replace(/<(s|del|strike)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_, _t, inner) => {
      const clean = inner.replace(/<[^>]+>/g, '').trim();
      return clean ? `~${clean}~` : '';
    })
    .replace(/<code\b[^>]*>([\s\S]*?)<\/code>/gi, (_, inner) => {
      const clean = inner.replace(/<[^>]+>/g, '').trim();
      return clean ? `\`${clean}\`` : '';
    })
    .replace(/<blockquote\b[^>]*>/gi, '> ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h1|h2|h3|h4|blockquote|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<hr\s*\/?>/gi, '\n────────────────────────\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const DEFAULT_COMM_TEMPLATES: MessageTemplate[] = [
  {
    id: 'comm_tpl_sunday_email',
    name: 'Sunday Worship Service Invitation',
    channel: 'EMAIL',
    subject: 'Join Us This Sunday at {ChurchName}!',
    body: 'Dear {RecipientName},\n\nWarm greetings from {ChurchName}! We look forward to welcoming you and your family for our worship service on {Date} at {Time}.\n\nGrace and peace,\n{ChurchName}',
  },
  {
    id: 'comm_tpl_announcement_email',
    name: 'Church-Wide Ministry Announcement',
    channel: 'EMAIL',
    subject: 'Important Announcement — {ChurchName}',
    body: 'Dear {RecipientName},\n\nWe are excited to share an upcoming ministry update with our {AudienceName} family for {Date} at {Time}.\n\nBlessings,\n{ChurchName}',
  },
  {
    id: 'comm_tpl_wa_sunday',
    name: 'WhatsApp Sunday Reminder',
    channel: 'WHATSAPP',
    body: 'Hello *{RecipientName}*! Warm greetings from *{ChurchName}*.\n\nJoin us on *{Date}* at *{Time}* for worship and fellowship.\n\nSee you there!',
  },
  {
    id: 'comm_tpl_wa_prayer',
    name: 'WhatsApp Midweek Prayer & Check-In',
    channel: 'WHATSAPP',
    body: 'Grace and peace *{RecipientName}*!\n\nOur *{ChurchName}* pastoral team is praying for you this week. Reply with any prayer requests for *{Date}* at *{Time}*.',
  },
  {
    id: 'comm_tpl_sms_reminder',
    name: 'Quick SMS Service Reminder',
    channel: 'SMS',
    body: 'Hi {RecipientName}, reminder from {ChurchName} for {Date} at {Time}. We look forward to seeing you!',
  },
  {
    id: 'comm_tpl_sms_alert',
    name: 'Urgent Church SMS Update',
    channel: 'SMS',
    body: 'Update from {ChurchName}: Please note our schedule for {AudienceName} on {Date} at {Time}.',
  },
];

const DEFAULT_VARIABLES = [
  '{RecipientName}',
  '{MemberTitle}',
  '{ChurchName}',
  '{AudienceName}',
  '{Date}',
  '{Time}',
];

interface RecipientPerson {
  id: string;
  name: string;
  title?: string;
  mobile: string;
  email: string;
  badge: string;
}

export const CommunicationHub: React.FC<CommunicationHubProps> = ({
  members,
  groups,
  teams,
  sundaySchoolClasses = [],
  events = [],
  newcomerFollowUps,
  churchName,
  replyToEmail,
  messageTemplates = [],
  onSaveMessageTemplates,
  communicationLogs,
  onSaveCommunicationLogs,
  initialDraft,
  onClearInitialDraft,
  chatConversations,
  onSaveChatConversations,
  churchTasks,
  onSaveChurchTasks,
  tasks,
  onSaveTasks,
  churchAppointments,
  onSaveChurchAppointments,
  appointments,
  onSaveAppointments,
  churchForms,
  forms,
  prayerRequests,
  onSavePrayerRequests,
  currentUserName,
  onReturnToSundaySchool,
  hideInAppChat = false,
  returnToMemberName,
  onReturnToMemberProfile,
  returnToMembersBulkCount,
  onReturnToMembersBulkSelection,
  standaloneEmailBuilderMode = false,
  initialDirectMemberId,
  onClearInitialDirectMemberId,
}) => {
  const [returnToSundaySchool, setReturnToSundaySchool] = useState<boolean>(() =>
    initialDraft?.returnToView === 'SUNDAY_SCHOOL'
  );
  const [channel, setChannel] = useState<'EMAIL' | 'WHATSAPP' | 'SMS'>('EMAIL');
  const [emailSubTab, setEmailSubTab] = useState<'COMPOSE' | 'DESIGNER'>(() =>
    standaloneEmailBuilderMode ? 'DESIGNER' : 'COMPOSE'
  );

  useEffect(() => {
    if (standaloneEmailBuilderMode) {
      setChannel('EMAIL');
      setEmailSubTab('DESIGNER');
    } else {
      setEmailSubTab('COMPOSE');
    }
  }, [standaloneEmailBuilderMode]);
  const [designerPreviewDevice, setDesignerPreviewDevice] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');
  const [emailHeaderConfig, setEmailHeaderConfig] = useState<EmailHeaderConfig>({
    fromEmail: replyToEmail || 'office@gracefellowship.org',
    deliveryMode: 'BCC',
    extraToEmails: '',
    extraBccEmails: '',
  });
  const [emailTextAlign, setEmailTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [audienceType, setAudienceType] = useState<
    'ALL_MEMBERS' | 'GROUPS' | 'TEAMS' | 'SUNDAY_SCHOOL' | 'FOLLOW_UPS'
  >('ALL_MEMBERS');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('ALL');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('ALL');
  const [selectedSundaySchoolClass, setSelectedSundaySchoolClass] = useState<string>('ALL');
  // Multi-selected whole Groups, Teams & Sunday School classes shown in the bottom recipient box
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [selectedSundaySchoolClasses, setSelectedSundaySchoolClasses] = useState<string[]>([]);
  const [confirmClearRecipients, setConfirmClearRecipients] = useState(false);
  const [isDesignPresetsOpen, setIsDesignPresetsOpen] = useState(false);
  const [designPresetCategory, setDesignPresetCategory] = useState<string>('ALL');
  const [recipientSearch, setRecipientSearch] = useState('');
  const [isRecipientDropdownOpen, setIsRecipientDropdownOpen] = useState(false);
  const recipientSearchRef = useRef<HTMLDivElement>(null);

  // Composer State
  const [subject, setSubject] = useState(
    `Greetings from ${churchName || 'Our Church'}`
  );
  const [body, setBody] = useState(
    `Dear {RecipientName},\n\nWarm greetings from ${
      churchName || 'Our Church'
    }! We are grateful to have you in our church family.\n\nBlessings,\n${
      churchName || 'Our Church'
    }`
  );
  const [attachments, setAttachments] = useState<ComposerAttachment[]>([]);
  const [quickDate, setQuickDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [quickTime, setQuickTime] = useState('09:30');

  // Variables Dropdown & Custom Variables State
  const [isVarDropdownOpen, setIsVarDropdownOpen] = useState(false);
  const [newCustomVar, setNewCustomVar] = useState('');
  const [customVariables, setCustomVariables] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_custom_comm_vars_v1');
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return ['{MinistryTeam}', '{Location}'];
  });
  const varDropdownRef = useRef<HTMLDivElement>(null);

  // Schedule vs Immediate
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduleDate, setScheduleDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [scheduleTime, setScheduleTime] = useState('09:00');

  // Save Custom Template
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [toastBanner, setToastBanner] = useState<string | null>(null);
  const [isDesignerAudienceExpanded, setIsDesignerAudienceExpanded] =
    useState(false);
  const [deleteLogTarget, setDeleteLogTarget] =
    useState<ChurchCommunicationLogItem | null>(null);
  const [expandedLogIds, setExpandedLogIds] = useState<string[]>([]);
  const [isLogsExpanded, setIsLogsExpanded] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        recipientSearchRef.current &&
        !recipientSearchRef.current.contains(target)
      ) {
        setIsRecipientDropdownOpen(false);
      }
      if (varDropdownRef.current && !varDropdownRef.current.contains(target)) {
        setIsVarDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Sent & Scheduled Logs
  const [localLogs, setLocalLogs] = useState<ChurchCommunicationLogItem[]>(
    () => {
      if (communicationLogs) return communicationLogs;
      try {
        const raw = localStorage.getItem('cfb_communication_logs_v1');
        if (raw) return JSON.parse(raw);
      } catch {
        // ignore
      }
      return [];
    }
  );

  const logs = communicationLogs ?? localLogs;

  const saveLogs = (next: ChurchCommunicationLogItem[]) => {
    setLocalLogs(next);
    try {
      localStorage.setItem('cfb_communication_logs_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    onSaveCommunicationLogs?.(next);
  };

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const sundaySchoolClassMap = useMemo(() => {
    const classMap = new Map<string, Member[]>();
    const activeClasses = (sundaySchoolClasses || []).filter(c => !c.isArchived);
    activeClasses.forEach(cls => {
      const enrolledIds = new Set<string>([
        ...(cls.studentIds || []),
        ...(cls.studentMemberIds || []),
      ]);
      const students = activeMembers.filter(
        m =>
          enrolledIds.has(m.id) ||
          ((m as any).sundaySchoolClass &&
            String((m as any).sundaySchoolClass).trim().toLowerCase() ===
              cls.name.trim().toLowerCase())
      );
      classMap.set(cls.name, students);
    });
    return classMap;
  }, [activeMembers, sundaySchoolClasses]);

  const sundaySchoolClassNames = useMemo(
    () => Array.from(sundaySchoolClassMap.keys()),
    [sundaySchoolClassMap]
  );

  const mapStudentToGuardianRecipient = (
    student: Member,
    className: string
  ): RecipientPerson => {
    const contact = resolveMemberContact(student, activeMembers);
    const guardianName =
      contact.parentName ||
      student.fatherName ||
      student.motherName ||
      `Parent of ${student.name}`;
    const guardianPhone =
      contact.phone ||
      student.fatherPhone ||
      student.motherPhone ||
      student.mobile ||
      (student as any).phone ||
      '';
    const guardianEmail =
      contact.email ||
      (student as any).fatherEmail ||
      (student as any).motherEmail ||
      student.email ||
      '';
    const studentFull = `${student.name} ${student.lastName || ''}`.trim();
    return {
      id: `ss_parent_${student.id}`,
      name:
        guardianName.toLowerCase().includes('parent of')
          ? guardianName
          : `${guardianName} (Parent of ${studentFull})`,
      mobile: guardianPhone,
      email: guardianEmail,
      badge: `${className} · Guardian`,
    };
  };

  // Build audience pool based on audienceType + group/team/Sunday School filter (auto-resolves Father/Mother phone & email for kids/teens)
  const audiencePool = useMemo<RecipientPerson[]>(() => {
    const mapMemberToRecipient = (m: Member, baseBadge: string): RecipientPerson => {
      const contact = resolveMemberContact(m, activeMembers);
      const parentSuffix =
        contact.viaParent && contact.parentName
          ? ` · ${contact.parentRelationLabel || 'Parent'}: ${contact.parentName}`
          : contact.viaParent
          ? ` · via ${contact.parentRelationLabel || 'Parent'}`
          : '';
      const resolvedTitles = getMemberResolvedTitles(m, {
        customGroups: groups,
        customTeams: teams,
      } as any);
      const titlePrefix = resolvedTitles.primaryTitle
        ? `${resolvedTitles.primaryTitle} · `
        : '';
      return {
        id: m.id,
        name: `${m.name} ${m.lastName || ''}`.trim(),
        title: resolvedTitles.primaryTitle || undefined,
        mobile: contact.phone || (m as any).phone || '',
        email: contact.email || '',
        badge: `${titlePrefix}${baseBadge}${parentSuffix}`,
      };
    };

    if (audienceType === 'ALL_MEMBERS') {
      return activeMembers.map(m =>
        mapMemberToRecipient(m, m.membershipStatus || 'Member')
      );
    }
    if (audienceType === 'GROUPS') {
      const targetGroups =
        selectedGroupId === 'ALL'
          ? groups.filter(g => !(g as any).isArchived)
          : groups.filter(g => g.id === selectedGroupId);
      const memberGroupMap = new Map<string, string>();
      targetGroups.forEach(g => {
        (g.memberIds || []).forEach(mId => {
          if (!memberGroupMap.has(mId)) {
            memberGroupMap.set(mId, g.name);
          }
        });
      });
      const poolMembers =
        memberGroupMap.size > 0
          ? activeMembers.filter(m => memberGroupMap.has(m.id))
          : activeMembers;
      return poolMembers.map(m =>
        mapMemberToRecipient(m, memberGroupMap.get(m.id) || 'Group Member')
      );
    }
    if (audienceType === 'TEAMS') {
      const targetTeams =
        selectedTeamId === 'ALL'
          ? teams.filter(t => !(t as any).isArchived)
          : teams.filter(t => t.id === selectedTeamId);
      const memberTeamMap = new Map<string, string>();
      targetTeams.forEach(t => {
        (t.memberIds || []).forEach(mId => {
          if (!memberTeamMap.has(mId)) {
            memberTeamMap.set(mId, t.name);
          }
        });
      });
      const poolMembers =
        memberTeamMap.size > 0
          ? activeMembers.filter(m => memberTeamMap.has(m.id))
          : activeMembers;
      return poolMembers.map(m =>
        mapMemberToRecipient(m, memberTeamMap.get(m.id) || 'Team Member')
      );
    }
    if (audienceType === 'SUNDAY_SCHOOL') {
      const targetClasses =
        selectedSundaySchoolClass === 'ALL'
          ? sundaySchoolClassNames
          : [selectedSundaySchoolClass];
      const out: RecipientPerson[] = [];
      const seen = new Set<string>();
      targetClasses.forEach(cls => {
        (sundaySchoolClassMap.get(cls) || []).forEach(student => {
          const rec = mapStudentToGuardianRecipient(student, cls);
          if (!seen.has(rec.id)) {
            seen.add(rec.id);
            out.push(rec);
          }
        });
      });
      return out;
    }
    // FOLLOW_UPS
    return newcomerFollowUps
      .filter(f => !(f as any).isArchived)
      .map(f => ({
        id: f.id,
        name: f.name,
        mobile: f.phone || (f as any).mobile || '',
        email: f.email || '',
        badge: 'Follow-Up',
      }));
  }, [
    audienceType,
    activeMembers,
    groups,
    selectedGroupId,
    teams,
    selectedTeamId,
    selectedSundaySchoolClass,
    sundaySchoolClassMap,
    sundaySchoolClassNames,
    newcomerFollowUps,
  ]);

  // Start with empty individual selection so searching and clicking a person selects only that person
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<string[]>([]);

  // Populate draft when navigated from Calendar celebration / event preview / Sunday School
  useEffect(() => {
    if (!initialDraft) return;
    if (initialDraft.channel === 'CHAT') {
      setHubMode('CHAT');
      if (initialDraft.returnToView === 'SUNDAY_SCHOOL') {
        setReturnToSundaySchool(true);
      }
      onClearInitialDraft?.();
      return;
    }
    setHubMode('OUTREACH');
    setAudienceType('ALL_MEMBERS');
    setSelectedGroupIds([]);
    setSelectedTeamIds([]);
    if (initialDraft.returnToView === 'SUNDAY_SCHOOL') {
      setReturnToSundaySchool(true);
    }
    if (initialDraft.recipientIds && initialDraft.recipientIds.length > 0) {
      setSelectedRecipientIds(initialDraft.recipientIds);
    } else if (initialDraft.recipientId) {
      setSelectedRecipientIds([initialDraft.recipientId]);
    }
    if (initialDraft.channel) {
      setChannel(initialDraft.channel);
    }
    if (initialDraft.subject !== undefined) {
      setSubject(initialDraft.subject);
    }
    if (initialDraft.body !== undefined) {
      setBody(initialDraft.body);
    }
    if (initialDraft.attachments && initialDraft.attachments.length > 0) {
      setAttachments(initialDraft.attachments);
    }
    setToastBanner(
      `Draft prepared for ${initialDraft.recipientName || 'recipient'}${
        initialDraft.attachments && initialDraft.attachments.length > 0
          ? ` with ${initialDraft.attachments.length} attachment(s)`
          : ''
      } — review and send via WhatsApp, SMS, or Email.`
    );
    onClearInitialDraft?.();
  }, [initialDraft, onClearInitialDraft]);

  // Reset search when switching audience tab
  useEffect(() => {
    setRecipientSearch('');
    setIsRecipientDropdownOpen(false);
  }, [audienceType]);

  // Strict person search: match ONLY the person's own name, phone, or email (never familyName/badge)
  const filteredRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return audiencePool;
    return audiencePool.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        p.mobile.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
    );
  }, [audiencePool, recipientSearch]);

  // Effective recipients list combining selected Group pills, Team pills, and individually selected people
  const selectedRecipientsList = useMemo<RecipientPerson[]>(() => {
    const map = new Map<string, RecipientPerson>();

    if (audienceType === 'GROUPS') {
      selectedGroupIds.forEach(gId => {
        const grp = groups.find(g => g.id === gId);
        if (!grp) return;
        (grp.memberIds || []).forEach(mId => {
          const m = activeMembers.find(mem => mem.id === mId);
          if (m && !map.has(m.id)) {
            const contact = resolveMemberContact(m, activeMembers);
            map.set(m.id, {
              id: m.id,
              name: `${m.name} ${m.lastName || ''}`.trim(),
              mobile: contact.phone || (m as any).phone || '',
              email: contact.email || '',
              badge: contact.viaParent
                ? `${grp.name} · ${contact.parentRelationLabel || 'Parent'}: ${contact.parentName || ''}`.trim()
                : grp.name,
            });
          }
        });
      });
    } else if (audienceType === 'TEAMS') {
      selectedTeamIds.forEach(tId => {
        const tm = teams.find(t => t.id === tId);
        if (!tm) return;
        (tm.memberIds || []).forEach(mId => {
          const m = activeMembers.find(mem => mem.id === mId);
          if (m && !map.has(m.id)) {
            const contact = resolveMemberContact(m, activeMembers);
            map.set(m.id, {
              id: m.id,
              name: `${m.name} ${m.lastName || ''}`.trim(),
              mobile: contact.phone || (m as any).phone || '',
              email: contact.email || '',
              badge: contact.viaParent
                ? `${tm.name} · ${contact.parentRelationLabel || 'Parent'}: ${contact.parentName || ''}`.trim()
                : tm.name,
            });
          }
        });
      });
    } else if (audienceType === 'SUNDAY_SCHOOL') {
      selectedSundaySchoolClasses.forEach(cls => {
        (sundaySchoolClassMap.get(cls) || []).forEach(student => {
          const rec = mapStudentToGuardianRecipient(student, cls);
          if (!map.has(rec.id)) {
            map.set(rec.id, rec);
          }
        });
      });
    }

    // Add individually selected people
    selectedRecipientIds.forEach(id => {
      const foundInPool = audiencePool.find(p => p.id === id);
      if (foundInPool && !map.has(foundInPool.id)) {
        map.set(foundInPool.id, foundInPool);
      } else if (!map.has(id)) {
        const m = activeMembers.find(mem => mem.id === id);
        if (m) {
          const contact = resolveMemberContact(m, activeMembers);
          map.set(m.id, {
            id: m.id,
            name: `${m.name} ${m.lastName || ''}`.trim(),
            mobile: contact.phone || (m as any).phone || '',
            email: contact.email || '',
            badge: contact.viaParent
              ? `${contact.parentRelationLabel || 'Parent'}: ${contact.parentName || 'Linked'}`
              : 'Member',
          });
        }
      }
    });

    // If user selected Group/Team pills that don't have members assigned yet, create a placeholder recipient entry per group/team so sending/logging still works
    if (
      audienceType === 'GROUPS' &&
      map.size === 0 &&
      selectedGroupIds.length > 0
    ) {
      selectedGroupIds.forEach(gId => {
        const grp = groups.find(g => g.id === gId);
        if (grp) {
          map.set(grp.id, {
            id: grp.id,
            name: grp.name,
            mobile: '',
            email: '',
            badge: 'Group',
          });
        }
      });
    }
    if (
      audienceType === 'TEAMS' &&
      map.size === 0 &&
      selectedTeamIds.length > 0
    ) {
      selectedTeamIds.forEach(tId => {
        const tm = teams.find(t => t.id === tId);
        if (tm) {
          map.set(tm.id, {
            id: tm.id,
            name: tm.name,
            mobile: '',
            email: '',
            badge: 'Team',
          });
        }
      });
    }

    return Array.from(map.values());
  }, [
    audienceType,
    selectedGroupIds,
    selectedTeamIds,
    selectedSundaySchoolClasses,
    selectedRecipientIds,
    groups,
    teams,
    sundaySchoolClassMap,
    activeMembers,
    audiencePool,
  ]);

  const audienceLabel = useMemo(() => {
    if (audienceType === 'ALL_MEMBERS') return 'Members';
    if (audienceType === 'GROUPS') {
      if (selectedGroupIds.length > 0) {
        return groups
          .filter(g => selectedGroupIds.includes(g.id))
          .map(g => g.name)
          .join(', ');
      }
      if (selectedGroupId === 'ALL') return 'Groups';
      return (
        groups.find(g => g.id === selectedGroupId)?.name || 'Selected Group'
      );
    }
    if (audienceType === 'TEAMS') {
      if (selectedTeamIds.length > 0) {
        return teams
          .filter(t => selectedTeamIds.includes(t.id))
          .map(t => t.name)
          .join(', ');
      }
      if (selectedTeamId === 'ALL') return 'Teams';
      return teams.find(t => t.id === selectedTeamId)?.name || 'Selected Team';
    }
    if (audienceType === 'SUNDAY_SCHOOL') {
      if (selectedSundaySchoolClasses.length > 0) {
        return `Sunday School Parents (${selectedSundaySchoolClasses.join(', ')})`;
      }
      if (selectedSundaySchoolClass === 'ALL') return 'Sunday School Parents';
      return `${selectedSundaySchoolClass} Parents`;
    }
    return 'Follow-Ups';
  }, [
    audienceType,
    selectedGroupId,
    selectedTeamId,
    selectedSundaySchoolClass,
    selectedGroupIds,
    selectedTeamIds,
    selectedSundaySchoolClasses,
    groups,
    teams,
  ]);

  const savedEmailDesignPresets = useMemo<EmailDesignerTemplate[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_DESIGNER_TEMPLATES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((t: EmailDesignerTemplate) => t.id));
          return [
            ...parsed,
            ...STARTER_DESIGNER_TEMPLATES.filter(t => !existingIds.has(t.id)),
          ];
        }
      }
    } catch {
      // ignore
    }
    return STARTER_DESIGNER_TEMPLATES;
  }, [isDesignPresetsOpen]);

  const designPresetCategories = useMemo(() => {
    const cats = new Set<string>();
    savedEmailDesignPresets.forEach(p => cats.add(p.category || 'General'));
    return ['ALL', ...Array.from(cats)];
  }, [savedEmailDesignPresets]);

  const applyDesignPresetToCompose = (preset: EmailDesignerTemplate) => {
    setSubject(
      preset.subject
        .replace(/\{ChurchName\}/g, churchName || 'Our Church')
        .replace(/\{AudienceName\}/g, audienceLabel || 'Church Family')
    );
    const extracted = preset.blocks
      .map(b => {
        if (b.type === 'HEADING') return b.headingText || '';
        if (b.type === 'PARAGRAPH') return b.bodyText || '';
        if (b.type === 'BUTTON') return b.buttonLabel ? `${b.buttonLabel}: ${b.buttonUrl || ''}`.trim() : '';
        if (b.type === 'COLUMNS' && b.columnsData?.length) {
          return b.columnsData.map(c => `${c.title}\n${c.text}`.trim()).join('\n\n');
        }
        return '';
      })
      .filter(Boolean)
      .join('\n\n')
      .replace(/\{ChurchName\}/g, churchName || 'Our Church')
      .replace(/\{AudienceName\}/g, audienceLabel || 'Church Family')
      .replace(/\{MemberName\}/g, '{RecipientName}');
    if (extracted.trim()) {
      setBody(extracted);
    }
    setIsDesignPresetsOpen(false);
    setToastBanner(`Applied Email Design Preset: "${preset.name}"`);
  };

  const allTemplates = useMemo(
    () => [
      ...DEFAULT_COMM_TEMPLATES.filter(t => t.channel === channel),
      ...messageTemplates.filter(t => t.channel === channel),
    ],
    [messageTemplates, channel]
  );

  const insertIntoBody = (snippet: string) => {
    setBody(prev => {
      if (!prev) return snippet;
      if (/<[a-z][\s\S]*>/i.test(prev)) {
        const match = prev.match(/([\s\S]*)(<\/(?:p|div)>)(\s*)$/i);
        if (match) {
          const inner = match[1];
          const sep = inner.endsWith(' ') || inner.endsWith('>') ? '' : ' ';
          return `${inner}${sep}${snippet}${match[2]}${match[3]}`;
        }
        return `${prev}<p>${snippet}</p>`;
      }
      return `${prev}${prev.endsWith(' ') ? '' : ' '}${snippet}`;
    });
  };

  const handleAddCustomVariable = () => {
    const raw = newCustomVar.trim().replace(/^\{+|\}+$/g, '');
    if (!raw) return;
    const token = `{${raw}}`;
    if (!DEFAULT_VARIABLES.includes(token) && !customVariables.includes(token)) {
      const updated = [...customVariables, token];
      setCustomVariables(updated);
      try {
        localStorage.setItem('cfb_custom_comm_vars_v1', JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
    insertIntoBody(token);
    setNewCustomVar('');
  };

  const handleDeleteCustomVariable = (token: string) => {
    const updated = customVariables.filter(v => v !== token);
    setCustomVariables(updated);
    try {
      localStorage.setItem('cfb_custom_comm_vars_v1', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const applyTemplate = (tpl: MessageTemplate) => {
    const replaceVars = (str: string) =>
      str
        .replace(/\{ChurchName\}/g, churchName || 'Our Church')
        .replace(/\{AudienceName\}/g, audienceLabel)
        .replace(/\{GroupName\}/g, audienceLabel)
        .replace(/\{TeamName\}/g, audienceLabel)
        .replace(/\{MemberName\}/g, '{RecipientName}')
        .replace(/\{Date\}/g, formatAppDate(quickDate))
        .replace(/\{Time\}/g, formatAppTime(quickTime));

    if (tpl.subject) setSubject(replaceVars(tpl.subject));
    setBody(replaceVars(tpl.body));
  };

  const handleSaveCustomTemplate = () => {
    const clean = newTemplateName.trim();
    if (!clean || !body.trim()) return;
    const created: MessageTemplate = {
      id: `comm_custom_${Date.now().toString(36)}`,
      name: clean,
      channel,
      subject: channel === 'EMAIL' ? subject : undefined,
      body,
    };
    onSaveMessageTemplates?.([...messageTemplates, created]);
    setNewTemplateName('');
    setIsSavingTemplate(false);
    setToastBanner(`Saved "${clean}" template`);
    window.setTimeout(() => setToastBanner(null), 2800);
  };

  const executeSendWithChannel = (targetChannel: 'EMAIL' | 'WHATSAPP' | 'SMS') => {
    const chosen = selectedRecipientsList;
    if (chosen.length === 0) return;

    const sampleName = chosen.length === 1 ? chosen[0].name : 'Friend';
    const sampleTitle = chosen.length === 1 && chosen[0].title ? chosen[0].title : 'Member';
    const rawBody =
      targetChannel === 'WHATSAPP'
        ? htmlToWhatsAppText(body)
        : targetChannel === 'SMS'
        ? htmlToPlainText(body)
        : body;
    const baseBody = rawBody
      .replace(/\{RecipientName\}/g, sampleName)
      .replace(/\{MemberName\}/g, sampleName)
      .replace(/\{MemberTitle\}/g, sampleTitle)
      .replace(/\{ChurchName\}/g, churchName || 'Our Church')
      .replace(/\{AudienceName\}/g, audienceLabel)
      .replace(/\{Date\}/g, formatAppDate(quickDate))
      .replace(/\{Time\}/g, formatAppTime(quickTime));
    const resolvedBody =
      targetChannel === 'SMS'
        ? baseBody
        : formatAttachmentListForBody(baseBody, attachments);

    const newLog: ChurchCommunicationLogItem = {
      id: `clog_${Date.now().toString(36)}`,
      channel: targetChannel,
      audienceType,
      audienceLabel,
      recipientCount: chosen.length,
      recipientNames: chosen.map(c => c.name),
      subject: targetChannel === 'EMAIL' ? subject : undefined,
      body: resolvedBody,
      status: isScheduled ? 'SCHEDULED' : 'SENT',
      scheduledDate: isScheduled ? scheduleDate : undefined,
      scheduledTime: isScheduled ? scheduleTime : undefined,
      attachments:
        targetChannel !== 'SMS' && attachments.length > 0 ? attachments : undefined,
      createdAt: new Date().toISOString(),
    };

    saveLogs([newLog, ...logs]);

    if (!isScheduled) {
      if (targetChannel === 'EMAIL') {
        const emails = chosen.map(p => p.email.trim()).filter(Boolean);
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
          const params: string[] = [];
          if (bccList.length > 0) {
            params.push(`bcc=${encodeURIComponent(bccList.join(','))}`);
          }
          params.push(`subject=${encodeURIComponent(subject)}`);
          params.push(
            `body=${encodeURIComponent(
              `[From: ${emailHeaderConfig.fromEmail}]\n\n${htmlToPlainText(resolvedBody)}`
            )}`
          );
          window.location.href = `mailto:${encodeURIComponent(
            toList.join(',')
          )}?${params.join('&')}`;
        }
      } else if (targetChannel === 'SMS') {
        const phones = chosen
          .map(p => formatPhoneWithDialCode(p.mobile))
          .filter(Boolean);
        if (phones.length > 0) {
          window.location.href = `sms:${phones.join(
            ','
          )}?body=${encodeURIComponent(resolvedBody)}`;
        }
      } else if (targetChannel === 'WHATSAPP') {
        const firstWithPhone = chosen.find(p =>
          Boolean(formatWhatsAppDigits(p.mobile))
        );
        if (firstWithPhone) {
          const waDigits = formatWhatsAppDigits(firstWithPhone.mobile);
          const personalWa = formatAttachmentListForBody(
            htmlToWhatsAppText(body)
              .replace(/\{RecipientName\}/g, firstWithPhone.name)
              .replace(/\{MemberName\}/g, firstWithPhone.name)
              .replace(/\{MemberTitle\}/g, firstWithPhone.title || 'Member')
              .replace(/\{ChurchName\}/g, churchName || 'Our Church')
              .replace(/\{AudienceName\}/g, audienceLabel)
              .replace(/\{Date\}/g, formatAppDate(quickDate))
              .replace(/\{Time\}/g, formatAppTime(quickTime)),
            attachments
          );
          try {
            const a = document.createElement('a');
            a.href = `https://wa.me/${waDigits}?text=${encodeURIComponent(
              personalWa
            )}`;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          } catch {
            // Safe fallback in restricted iframe environments
          }
        }
      }
    }

    setAttachments([]);
    setIsScheduled(false);
    setToastBanner(
      isScheduled
        ? `Scheduled ${targetChannel} to ${chosen.length} recipient(s) for ${formatAppDate(
            scheduleDate
          )} at ${formatAppTime(scheduleTime)}`
        : `Sent ${targetChannel} message to ${chosen.length} recipient(s) (${getGlobalPhoneCountryCode()})`
    );
    window.setTimeout(() => setToastBanner(null), 3500);
  };

  const handleSendOrSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    executeSendWithChannel(channel);
  };

  const [hubMode, setHubMode] = useState<'CHAT' | 'OUTREACH'>(() =>
    standaloneEmailBuilderMode ||
    hideInAppChat ||
    (initialDraft && !initialDirectMemberId) ||
    Boolean(returnToMembersBulkCount && returnToMembersBulkCount > 0)
      ? 'OUTREACH'
      : 'CHAT'
  );

  useEffect(() => {
    if (standaloneEmailBuilderMode) {
      setHubMode('OUTREACH');
      setChannel('EMAIL');
      setEmailSubTab('DESIGNER');
    }
  }, [standaloneEmailBuilderMode]);

  useEffect(() => {
    if (initialDirectMemberId && !hideInAppChat && !standaloneEmailBuilderMode) {
      setHubMode('CHAT');
    }
  }, [initialDirectMemberId, hideInAppChat, standaloneEmailBuilderMode]);

  const [localConversations, setLocalConversations] = useState<ChatConversation[]>(
    () => {
      try {
        const raw = localStorage.getItem('cfb_chat_conversations_v1');
        return raw ? JSON.parse(raw) : [];
      } catch {
        return [];
      }
    }
  );

  const effectiveConversations = chatConversations || localConversations;
  const saveChatConversations = (next: ChatConversation[]) => {
    setLocalConversations(next);
    try {
      localStorage.setItem('cfb_chat_conversations_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    if (onSaveChatConversations) {
      onSaveChatConversations(next);
    }
  };

  const [inspectedRecipient, setInspectedRecipient] = useState<{
    name: string;
    email: string;
    mobile: string;
    badge?: string;
    subject?: string;
    body?: string;
  } | null>(null);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setIsMobileViewport(window.innerWidth < 640);
    onResize();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const [isCommPageOptionsOpen, setIsCommPageOptionsOpen] = useState(false);
  const [isCommSheetExpanded, setIsCommSheetExpanded] = useState(false);
  const commOptionsDragControls = useDragControls();

  useEffect(() => {
    if (!isCommPageOptionsOpen) {
      setIsCommSheetExpanded(false);
    }
  }, [isCommPageOptionsOpen]);

  return (
    <div className="space-y-2.5 sm:space-y-4">
      {returnToSundaySchool && onReturnToSundaySchool && (
        <div className="flex items-center justify-start">
          <ClassicCoreButton
            type="button"
            variant="surface"
            size="sm"
            onClick={() => {
              setReturnToSundaySchool(false);
              onReturnToSundaySchool();
            }}
          >
            ← Back to Sunday School
          </ClassicCoreButton>
        </div>
      )}

      {returnToMemberName && onReturnToMemberProfile && (
        <div className="flex items-center justify-start">
          <ClassicCoreButton
            type="button"
            variant="primary"
            size="sm"
            onClick={onReturnToMemberProfile}
          >
            ← Back to {returnToMemberName}&apos;s Profile
          </ClassicCoreButton>
        </div>
      )}

      {onReturnToMembersBulkSelection && (
        <div className="flex items-center justify-start">
          <ClassicCoreButton
            type="button"
            variant="primary"
            size="sm"
            onClick={onReturnToMembersBulkSelection}
          >
            ← Back to Members
            {returnToMembersBulkCount && returnToMembersBulkCount > 0
              ? ` (${returnToMembersBulkCount} Selected)`
              : ''}
          </ClassicCoreButton>
        </div>
      )}

      {/* Classic Top Header — Single Shell Title on < xl, Visible Title on Desktop + Mode & Channel Controls + Page Options */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2
            className={`${
              !standaloneEmailBuilderMode && !hideInAppChat ? 'hidden xl:block ' : ''
            }text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate`}
          >
            {standaloneEmailBuilderMode
              ? 'Email designer'
              : hideInAppChat
                ? 'Registry messages & broadcast'
                : 'Communication'}
          </h2>

          <div className="flex items-center gap-2 ml-auto flex-wrap justify-end">
            {/* Email / WhatsApp / SMS Channel Switcher */}
            {hubMode === 'OUTREACH' && !standaloneEmailBuilderMode && (
              <div
                
                className="bg-velaza-100/80 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-800 inline-flex items-center p-0.5 rounded-xl border shrink-0"
              >
                {(
                  [
                    { id: 'EMAIL' as const, label: 'Email', icon: Mail },
                    {
                      id: 'WHATSAPP' as const,
                      label: 'WhatsApp',
                      icon: MessageCircle,
                    },
                    { id: 'SMS' as const, label: 'SMS', icon: MessageSquare },
                  ] as const
                ).map(ch => {
                  const Icon = ch.icon;
                  const active = channel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setChannel(ch.id)}
                      title={ch.label}
                      aria-label={ch.label}
                      className={`${active ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white' : 'text-velaza-500 dark:text-neutral-400'} h-9 sm:h-8 px-2.5 rounded-[10px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors touch-manipulation cursor-pointer ${
                        active ? 'shadow-2xs font-semibold' : ''
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden sm:inline">{ch.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* In-App Chat | Broadcast Mode Switcher */}
            {!hideInAppChat && !standaloneEmailBuilderMode && (
              <div
                
                className="bg-velaza-100/80 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-800 inline-flex items-center p-0.5 rounded-xl border shrink-0"
              >
                <button
                  type="button"
                  onClick={() => setHubMode('CHAT')}
                  className={`h-9 sm:h-8 px-3 sm:px-2.5 rounded-[10px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    hubMode === 'CHAT'
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs font-semibold'
                      : 'text-velaza-500 dark:text-neutral-400'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                  <span>Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHubMode('OUTREACH')}
                  className={`h-9 sm:h-8 px-3 sm:px-2.5 rounded-[10px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    hubMode === 'OUTREACH'
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs font-semibold'
                      : 'text-velaza-500 dark:text-neutral-400'
                  }`}
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>Broadcast</span>
                </button>
              </div>
            )}

            {standaloneEmailBuilderMode ? (
              <PageTopActions includeThreeDotMenu>
                <ClassicCoreButton
                  type="button"
                  variant="surface"
                  size="sm"
                  iconLeft={<Copy className="w-3.5 h-3.5 text-[var(--app-cta)]" />}
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent('cfb:email-designer-action', {
                        detail: { action: 'CLONE' },
                      })
                    )
                  }
                  data-mobile-label="Clone"
                >
                  Clone
                </ClassicCoreButton>

                <ClassicCoreButton
                  type="button"
                  variant="surface"
                  size="sm"
                  iconLeft={<LayoutTemplate className="w-3.5 h-3.5 text-[var(--app-cta)]" />}
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent('cfb:email-designer-action', {
                        detail: { action: 'SAVE_TEMPLATE' },
                      })
                    )
                  }
                  data-mobile-label="Save as Template"
                >
                  Save as Template
                </ClassicCoreButton>

                <ClassicCoreButton
                  type="button"
                  variant="primary"
                  size="sm"
                  iconLeft={<Eye className="w-3.5 h-3.5" />}
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent('cfb:email-designer-action', {
                        detail: { action: 'PREVIEW' },
                      })
                    )
                  }
                  data-mobile-label="Preview"
                >
                  Preview
                </ClassicCoreButton>

                {/* Clean Desktop | Mobile Preview Switch */}
                <div
                  
                  className="bg-velaza-100/80 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-800 inline-flex items-center p-0.5 rounded-xl border shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setDesignerPreviewDevice('DESKTOP');
                      window.dispatchEvent(
                        new CustomEvent('cfb:email-designer-action', {
                          detail: { action: 'PREVIEW_DESKTOP' },
                        })
                      );
                    }}
                    title="Desktop Preview"
                    className={`h-7 px-2.5 rounded-[9px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      designerPreviewDevice === 'DESKTOP'
                        ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs font-semibold'
                        : 'text-velaza-500 dark:text-neutral-400'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5 shrink-0" />
                    <span>Desktop</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDesignerPreviewDevice('MOBILE');
                      window.dispatchEvent(
                        new CustomEvent('cfb:email-designer-action', {
                          detail: { action: 'PREVIEW_MOBILE' },
                        })
                      );
                    }}
                    title="Mobile Preview"
                    className={`h-7 px-2.5 rounded-[9px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                      designerPreviewDevice === 'MOBILE'
                        ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs font-semibold'
                        : 'text-velaza-500 dark:text-neutral-400'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5 shrink-0" />
                    <span>Mobile</span>
                  </button>
                </div>
              </PageTopActions>
            ) : (
              <PageTopActions includeThreeDotMenu={false}>
                <div
                  className="relative inline-flex shrink-0"
                  data-mobile-header-menu="true"
                >
                  <ClassicTooltip content="Page options">
                    <ClassicIconButton
                      variant={isCommPageOptionsOpen ? 'primary' : 'surface'}
                      size="md"
                      aria-label="Page options"
                      title=""
                      icon={<MoreVertical className="w-3.5 h-3.5" />}
                      onClick={() => setIsCommPageOptionsOpen(true)}
                    />
                  </ClassicTooltip>
                </div>
              </PageTopActions>
            )}
          </div>
        </div>
      </div>

      {/* Classic Velaza Communication Page Options Drawer (Desktop) & Smooth Swipeable Sheet (Mobile) */}
      {!standaloneEmailBuilderMode &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isCommPageOptionsOpen &&
              (() => {
                const commMenuBody = (
                  <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar overscroll-contain touch-pan-y">
                    {/* 1. Quick Actions */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                        Quick actions
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {!hideInAppChat && (
                          <ClassicCoreButton
                            variant={hubMode === 'CHAT' ? 'primary' : 'surface'}
                            size="md"
                            fullWidth
                            iconLeft={<MessageSquare className="w-3.5 h-3.5" />}
                            onClick={() => {
                              setHubMode('CHAT');
                              setIsCommPageOptionsOpen(false);
                            }}
                          >
                            In-App Chat
                          </ClassicCoreButton>
                        )}
                        <ClassicCoreButton
                          variant={
                            hubMode === 'OUTREACH' && channel === 'EMAIL'
                              ? 'primary'
                              : 'surface'
                          }
                          size="md"
                          fullWidth
                          iconLeft={<Mail className="w-3.5 h-3.5" />}
                          onClick={() => {
                            setHubMode('OUTREACH');
                            setChannel('EMAIL');
                            setIsCommPageOptionsOpen(false);
                          }}
                        >
                          Email
                        </ClassicCoreButton>
                        <ClassicCoreButton
                          variant={
                            hubMode === 'OUTREACH' && channel === 'WHATSAPP'
                              ? 'primary'
                              : 'surface'
                          }
                          size="md"
                          fullWidth
                          iconLeft={<MessageCircle className="w-3.5 h-3.5" />}
                          onClick={() => {
                            setHubMode('OUTREACH');
                            setChannel('WHATSAPP');
                            setIsCommPageOptionsOpen(false);
                          }}
                        >
                          WhatsApp
                        </ClassicCoreButton>
                        <ClassicCoreButton
                          variant={
                            hubMode === 'OUTREACH' && channel === 'SMS'
                              ? 'primary'
                              : 'surface'
                          }
                          size="md"
                          fullWidth
                          iconLeft={<Send className="w-3.5 h-3.5" />}
                          onClick={() => {
                            setHubMode('OUTREACH');
                            setChannel('SMS');
                            setIsCommPageOptionsOpen(false);
                          }}
                        >
                          SMS
                        </ClassicCoreButton>
                      </div>
                    </div>
                  </div>
                );

                return isMobileViewport ? (
                  <div
                    className="fixed inset-0 z-[240] flex items-end justify-center no-print"
                    onClick={() => setIsCommPageOptionsOpen(false)}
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
                      dragControls={commOptionsDragControls}
                      dragListener={false}
                      dragConstraints={{ top: isCommSheetExpanded ? 0 : -44, bottom: 0 }}
                      dragElastic={{ top: isCommSheetExpanded ? 0.04 : 0.16, bottom: 0.34 }}
                      onDragEnd={(_, info) => {
                        if (info.offset.y < -36 || info.velocity.y < -260) {
                          setIsCommSheetExpanded(true);
                          return;
                        }
                        if (info.offset.y > 140 || info.velocity.y > 540) {
                          setIsCommPageOptionsOpen(false);
                          return;
                        }
                        if (info.offset.y > 58 || info.velocity.y > 280) {
                          if (isCommSheetExpanded) setIsCommSheetExpanded(false);
                          else setIsCommPageOptionsOpen(false);
                        }
                      }}
                      initial={{ y: '100%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '100%' }}
                      transition={{ type: 'spring', damping: 34, stiffness: 380, mass: 0.82 }}
                      onClick={e => e.stopPropagation()}
                      style={{ maxHeight: isCommSheetExpanded ? '92dvh' : '78dvh' }} className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white relative z-10 w-full ${
                        isCommSheetExpanded ? 'min-h-[78dvh]' : ''
                      } rounded-t-3xl border-t shadow-2xl flex flex-col overflow-hidden will-change-transform transition-[max-height] duration-200 ease-out pb-[max(12px,env(safe-area-inset-bottom))]`}
                    >
                      <div
                        onPointerDown={e => commOptionsDragControls.start(e)}
                        onClick={() => setIsCommSheetExpanded(prev => !prev)}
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
                      {commMenuBody}
                    </motion.div>
                  </div>
                ) : (
                  <div className="fixed inset-0 z-[240] flex justify-end no-print">
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      onClick={() => setIsCommPageOptionsOpen(false)}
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
                          onClick={() => setIsCommPageOptionsOpen(false)}
                        />
                      </div>
                      {commMenuBody}
                    </motion.aside>
                  </div>
                );
              })()}
          </AnimatePresence>,
          document.body
        )}

      {hubMode === 'CHAT' ? (
        <InAppChatHub
          conversations={effectiveConversations}
          onSaveConversations={saveChatConversations}
          members={members}
          groups={groups}
          teams={teams}
          tasks={churchTasks || tasks}
          onSaveTasks={onSaveChurchTasks || onSaveTasks}
          appointments={churchAppointments || appointments}
          onSaveAppointments={onSaveChurchAppointments || onSaveAppointments}
          forms={churchForms || forms}
          prayerRequests={prayerRequests}
          onSavePrayerRequests={onSavePrayerRequests}
          currentUserName={currentUserName || 'Administrator'}
          initialDirectMemberId={initialDirectMemberId}
          onClearInitialDirectMemberId={onClearInitialDirectMemberId}
        />
      ) : (
        <>

      {toastBanner && (
        <div
          
          className="bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 px-4 py-3 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-3 shadow-xs animate-fade-in"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Check className="w-4 h-4 shrink-0" />
            <span className="truncate">{toastBanner}</span>
          </span>
          <ClassicIconButton
            variant="ghost"
            size="sm"
            aria-label="Dismiss notification"
            icon={<X className="w-3.5 h-3.5" />}
            onClick={() => setToastBanner(null)}
          />
        </div>
      )}

      {/* Main 2-Column Workspace: Left Audience & Recipients, Right Composer */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {/* LEFT COLUMN: Audience Selector & Compact Pill Recipients */}
        <div
          
          className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 ${
            channel === 'EMAIL' && emailSubTab === 'DESIGNER'
              ? 'lg:col-span-12 px-3 py-2.5 sm:px-3.5 sm:py-3 space-y-2.5'
              : 'lg:col-span-5 p-4 sm:p-5 space-y-4'
          } rounded-2xl border`}
        >
          <div className="flex items-center justify-between gap-1.5 sm:gap-2 flex-nowrap">
            <div className="flex items-center gap-2 min-w-0">
              <span
                
                className="bg-velaza-100/80 dark:bg-neutral-800 text-[var(--app-cta)] w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
              >
                <Users className="w-3.5 h-3.5" />
              </span>
              <h3 className="text-sm sm:text-base font-semibold tracking-tight text-velaza-900 dark:text-white truncate">
                1. Audience &amp; Recipients
              </h3>
              <ClassicEndSlotBadge
                value={`${selectedRecipientsList.length}/${audiencePool.length}`}
                tone={selectedRecipientsList.length > 0 ? 'emerald' : 'neutral'}
              />
            </div>

            {channel === 'EMAIL' && emailSubTab === 'DESIGNER' && (
              <ClassicCoreButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setIsDesignerAudienceExpanded(prev => !prev)}
                iconRight={
                  <ChevronDown
                    className={`w-3 h-3 transition-transform shrink-0 ${
                      isDesignerAudienceExpanded ? 'rotate-180' : ''
                    }`}
                  />
                }
                className="ml-auto shrink-0"
              >
                {isDesignerAudienceExpanded ? 'Hide Recipients' : 'Filter / Pick'}
              </ClassicCoreButton>
            )}
          </div>

          {(channel !== 'EMAIL' ||
            emailSubTab !== 'DESIGNER' ||
            isDesignerAudienceExpanded) && (
            <>
              {/* 5 Audience Segment Underline Tabs */}
              <ClassicUnderlineTabList
                ariaLabel="Audience segment"
                layout="auto"
                layoutId="comm-audience-tabs"
                activeTabId={audienceType}
                onSelect={id =>
                  setAudienceType(
                    id as
                      | 'ALL_MEMBERS'
                      | 'GROUPS'
                      | 'TEAMS'
                      | 'SUNDAY_SCHOOL'
                      | 'FOLLOW_UPS'
                  )
                }
                tabs={[
                  { id: 'ALL_MEMBERS', label: 'All Members' },
                  { id: 'GROUPS', label: 'Groups' },
                  { id: 'TEAMS', label: 'Teams' },
                  { id: 'SUNDAY_SCHOOL', label: 'Sunday School' },
                  { id: 'FOLLOW_UPS', label: 'Follow-Ups' },
                ]}
              />

              <div className="space-y-3.5 pt-1">
              {audienceType === 'ALL_MEMBERS' && (
                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-2 px-3 py-2 rounded-xl border"
                >
                  <span className="text-xs font-medium text-velaza-700 dark:text-neutral-300 tabular-nums">
                    Church Directory ({audiencePool.length} members)
                  </span>
                  <ClassicCoreButton
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      const allIds = audiencePool.map(p => p.id);
                      const allSelected =
                        allIds.length > 0 &&
                        allIds.every(id => selectedRecipientIds.includes(id));
                      setSelectedRecipientIds(allSelected ? [] : allIds);
                    }}
                  >
                    {audiencePool.length > 0 &&
                    audiencePool.every(p => selectedRecipientIds.includes(p.id))
                      ? 'Clear All'
                      : `Select All (${audiencePool.length})`}
                  </ClassicCoreButton>
                </div>
              )}
              {/* Multi-Select Group or Team Chips + Optional Sub-Filter for Picking Individuals */}
              {audienceType === 'GROUPS' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                  Click groups to add to recipients
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const allGrpIds = groups
                      .filter(g => !(g as any).isArchived)
                      .map(g => g.id);
                    setSelectedGroupIds(
                      selectedGroupIds.length === allGrpIds.length
                        ? []
                        : allGrpIds
                    );
                  }}
                  className="text-[11px] font-semibold text-[var(--app-cta)] hover:underline cursor-pointer"
                >
                  {selectedGroupIds.length ===
                  groups.filter(g => !(g as any).isArchived).length
                    ? 'Clear Groups'
                    : 'All Groups'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {groups
                  .filter(g => !(g as any).isArchived)
                  .map(g => {
                    const isGrpSelected = selectedGroupIds.includes(g.id);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setSelectedGroupIds(prev =>
                            prev.includes(g.id)
                              ? prev.filter(id => id !== g.id)
                              : [...prev, g.id]
                          );
                          setSelectedGroupId(g.id);
                        }}
                        className={`h-7 px-2.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${isGrpSelected ? 'bg-velaza-800/10 dark:bg-emerald-950/40 border-velaza-800/30 dark:border-emerald-700/50 text-velaza-800 dark:text-emerald-300' : 'bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300 hover:border-velaza-300 dark:hover:border-neutral-700'}`}
                      >
                        <span className="truncate max-w-[160px]">{g.name}</span>
                        <span className="text-[10.5px] font-mono tabular-nums opacity-75">
                          ({(g.memberIds || []).length})
                        </span>
                        {isGrpSelected && (
                          <Check className="w-3 h-3 text-[var(--app-cta)] shrink-0" />
                        )}
                      </button>
                    );
                  })}
              </div>
              <ClassicSelect
                value={selectedGroupId}
                onChange={val => {
                  setSelectedGroupId(val);
                  if (val !== 'ALL' && !selectedGroupIds.includes(val)) {
                    setSelectedGroupIds(prev => [...prev, val]);
                  }
                }}
                options={[
                  { value: 'ALL', label: 'Filter Members: All Groups' },
                  ...groups
                    .filter(g => !(g as any).isArchived)
                    .map(g => ({
                      value: g.id,
                      label: g.name,
                      description: `${(g.memberIds || []).length} members`,
                    })),
                ]}
              />
            </div>
          )}

          {audienceType === 'TEAMS' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                  Click teams to add to recipients
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const allTmIds = teams
                      .filter(t => !(t as any).isArchived)
                      .map(t => t.id);
                    setSelectedTeamIds(
                      selectedTeamIds.length === allTmIds.length
                        ? []
                        : allTmIds
                    );
                  }}
                  className="text-[11px] font-semibold text-[var(--app-cta)] hover:underline cursor-pointer"
                >
                  {selectedTeamIds.length ===
                  teams.filter(t => !(t as any).isArchived).length
                    ? 'Clear Teams'
                    : 'All Teams'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {teams
                  .filter(t => !(t as any).isArchived)
                  .map(t => {
                    const isTmSelected = selectedTeamIds.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSelectedTeamIds(prev =>
                            prev.includes(t.id)
                              ? prev.filter(id => id !== t.id)
                              : [...prev, t.id]
                          );
                          setSelectedTeamId(t.id);
                        }}
                        className={`h-7 px-2.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${isTmSelected ? 'bg-velaza-800/10 dark:bg-emerald-950/40 border-velaza-800/30 dark:border-emerald-700/50 text-velaza-800 dark:text-emerald-300' : 'bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300 hover:border-velaza-300 dark:hover:border-neutral-700'}`}
                      >
                        <span className="truncate max-w-[160px]">{t.name}</span>
                        <span className="text-[10.5px] font-mono tabular-nums opacity-75">
                          ({(t.memberIds || []).length})
                        </span>
                        {isTmSelected && (
                          <Check className="w-3 h-3 text-[var(--app-cta)] shrink-0" />
                        )}
                      </button>
                    );
                  })}
              </div>
              <ClassicSelect
                value={selectedTeamId}
                onChange={val => {
                  setSelectedTeamId(val);
                  if (val !== 'ALL' && !selectedTeamIds.includes(val)) {
                    setSelectedTeamIds(prev => [...prev, val]);
                  }
                }}
                options={[
                  { value: 'ALL', label: 'Filter Members: All Teams' },
                  ...teams
                    .filter(t => !(t as any).isArchived)
                    .map(t => ({
                      value: t.id,
                      label: t.name,
                      description: `${(t.memberIds || []).length} volunteers`,
                    })),
                ]}
              />
            </div>
          )}

          {audienceType === 'SUNDAY_SCHOOL' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                  Sunday school classes (routed to guardians)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedSundaySchoolClasses(
                      selectedSundaySchoolClasses.length === sundaySchoolClassNames.length
                        ? []
                        : [...sundaySchoolClassNames]
                    )
                  }
                  className="text-[11px] font-semibold text-[var(--app-cta)] hover:underline cursor-pointer shrink-0"
                >
                  {selectedSundaySchoolClasses.length === sundaySchoolClassNames.length &&
                  sundaySchoolClassNames.length > 0
                    ? 'Clear Classes'
                    : 'All Classes'}
                </button>
              </div>
              {sundaySchoolClassNames.length === 0 ? (
                <p className="text-xs text-velaza-500 dark:text-neutral-400">
                  No Sunday School students found yet. Add under-18 students or assign a Sunday School class in Members.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-1.5">
                    {sundaySchoolClassNames.map(cls => {
                      const activeCls = selectedSundaySchoolClasses.includes(cls);
                      const count = (sundaySchoolClassMap.get(cls) || []).length;
                      return (
                        <button
                          key={cls}
                          type="button"
                          onClick={() => {
                            setSelectedSundaySchoolClasses(prev =>
                              prev.includes(cls)
                                ? prev.filter(c => c !== cls)
                                : [...prev, cls]
                            );
                            setSelectedSundaySchoolClass(cls);
                          }}
                          className={`h-7 px-2.5 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${activeCls ? 'bg-velaza-800/10 dark:bg-emerald-950/40 border-velaza-800/30 dark:border-emerald-700/50 text-velaza-800 dark:text-emerald-300' : 'bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300 hover:border-velaza-300 dark:hover:border-neutral-700'}`}
                        >
                          <span>{cls}</span>
                          <span className="text-[10.5px] font-mono tabular-nums opacity-75">
                            ({count})
                          </span>
                          {activeCls && (
                            <Check className="w-3 h-3 text-[var(--app-cta)] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <ClassicSelect
                    value={selectedSundaySchoolClass}
                    onChange={val => {
                      setSelectedSundaySchoolClass(val);
                      if (
                        val !== 'ALL' &&
                        !selectedSundaySchoolClasses.includes(val)
                      ) {
                        setSelectedSundaySchoolClasses(prev => [...prev, val]);
                      }
                    }}
                    options={[
                      { value: 'ALL', label: 'Filter Guardians: All Sunday School Classes' },
                      ...sundaySchoolClassNames.map(cls => ({
                        value: cls,
                        label: cls,
                        description: `${(sundaySchoolClassMap.get(cls) || []).length} student guardians`,
                      })),
                    ]}
                  />
                </>
              )}
            </div>
          )}

          {/* Typeahead Search with Dropdown Menu */}
          <div className="space-y-2" ref={recipientSearchRef}>
            <div className="relative">
              <ClassicValidatedInput
                value={recipientSearch}
                onFocus={() => setIsRecipientDropdownOpen(true)}
                onChange={e => {
                  setRecipientSearch(e.target.value);
                  setIsRecipientDropdownOpen(true);
                }}
                onClear={() => setRecipientSearch('')}
                iconLeft={<Search className="w-3.5 h-3.5" />}
                placeholder={
                  audienceType === 'GROUPS' || audienceType === 'TEAMS'
                    ? 'Or search specific person from group/team...'
                    : 'Search person to select...'
                }
              />

              {/* Floating Dropdown Menu when typing */}
              {isRecipientDropdownOpen && recipientSearch.trim().length > 0 && (
                <div
                  
                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl border shadow-2xl max-h-56 overflow-y-auto divide-y divide-velaza-100 dark:divide-neutral-800 p-1 custom-scrollbar"
                >
                  {filteredRecipients.length === 0 ? (
                    <div className="p-3 text-center text-xs text-velaza-500 dark:text-neutral-400">
                      No matching people found
                    </div>
                  ) : (
                    filteredRecipients.map(person => {
                      const isSelected = selectedRecipientIds.includes(
                        person.id
                      );
                      return (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() => {
                            setSelectedRecipientIds(prev =>
                              prev.includes(person.id)
                                ? prev.filter(id => id !== person.id)
                                : [...prev, person.id]
                            );
                            setRecipientSearch('');
                            setIsRecipientDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 text-xs text-velaza-900 dark:text-white transition-colors cursor-pointer ${isSelected ? 'bg-velaza-800/10 dark:bg-emerald-950/40' : 'hover:bg-velaza-100/70 dark:hover:bg-neutral-800'}`}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{person.name}</p>
                            <p className="text-[10.5px] text-velaza-500 dark:text-neutral-400 font-mono truncate">
                              {channel === 'EMAIL'
                                ? person.email || 'No email'
                                : person.mobile
                                ? formatPhoneWithDialCode(person.mobile)
                                : 'No phone'}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 shrink-0">
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-[var(--app-cta)]" />
                            )}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-xs pt-0.5">
              <button
                type="button"
                onClick={() =>
                  setSelectedRecipientIds(audiencePool.map(p => p.id))
                }
                className="font-semibold text-[var(--app-cta)] hover:underline inline-flex items-center gap-1 cursor-pointer tabular-nums"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Select All ({audiencePool.length})</span>
              </button>
              {confirmClearRecipients ? (
                <div className="inline-flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    Are you sure?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRecipientIds([]);
                      setSelectedGroupIds([]);
                      setSelectedTeamIds([]);
                      setSelectedSundaySchoolClasses([]);
                      setConfirmClearRecipients(false);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10.5px] font-semibold cursor-pointer"
                  >
                    Yes, Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearRecipients(false)}
                    className="px-2 py-0.5 rounded-lg bg-velaza-100/80 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 text-[10.5px] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (
                      selectedRecipientIds.length > 0 ||
                      selectedGroupIds.length > 0 ||
                      selectedTeamIds.length > 0 ||
                      selectedSundaySchoolClasses.length > 0
                    ) {
                      setConfirmClearRecipients(true);
                    }
                  }}
                  className="font-semibold text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>

          {/* Selected Groups, Teams, Classes & People as Classic Velaza Recipient Pills */}
          <div
            
            className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 max-h-56 overflow-y-auto p-2.5 rounded-xl border custom-scrollbar"
          >
            {selectedGroupIds.length === 0 &&
            selectedTeamIds.length === 0 &&
            selectedSundaySchoolClasses.length === 0 &&
            selectedRecipientIds.length === 0 ? (
              <div className="py-4 text-center text-xs text-velaza-500 dark:text-neutral-400">
                No recipients selected. Search above or click Select All.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {/* Selected Group Pills */}
                {audienceType === 'GROUPS' &&
                  selectedGroupIds.map(gId => {
                    const grp = groups.find(g => g.id === gId);
                    if (!grp) return null;
                    return (
                      <span
                        key={`grp_pill_${grp.id}`}
                        
                        className="bg-velaza-800/10 dark:bg-emerald-950/40 border-velaza-800/25 dark:border-emerald-700/40 text-velaza-800 dark:text-emerald-300 h-7 inline-flex items-center gap-1.5 pl-2.5 pr-1.5 rounded-full border text-xs font-medium"
                      >
                        <Users className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[150px]">
                          {grp.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedGroupIds(prev =>
                              prev.filter(id => id !== grp.id)
                            )
                          }
                          title={`Remove ${grp.name}`}
                          className="w-4 h-4 rounded-full opacity-75 hover:opacity-100 hover:text-rose-500 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}

                {/* Selected Team Pills */}
                {audienceType === 'TEAMS' &&
                  selectedTeamIds.map(tId => {
                    const tm = teams.find(t => t.id === tId);
                    if (!tm) return null;
                    return (
                      <span
                        key={`tm_pill_${tm.id}`}
                        
                        className="bg-velaza-800/10 dark:bg-emerald-950/40 border-velaza-800/25 dark:border-emerald-700/40 text-velaza-800 dark:text-emerald-300 h-7 inline-flex items-center gap-1.5 pl-2.5 pr-1.5 rounded-full border text-xs font-medium"
                      >
                        <Users className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[150px]">
                          {tm.name}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTeamIds(prev =>
                              prev.filter(id => id !== tm.id)
                            )
                          }
                          title={`Remove ${tm.name}`}
                          className="w-4 h-4 rounded-full opacity-75 hover:opacity-100 hover:text-rose-500 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}

                {/* Selected Sunday School Class Pills */}
                {audienceType === 'SUNDAY_SCHOOL' &&
                  selectedSundaySchoolClasses.map(cls => (
                    <span
                      key={`ss_pill_${cls}`}
                      
                      className="bg-velaza-800/10 dark:bg-emerald-950/40 border-velaza-800/25 dark:border-emerald-700/40 text-velaza-800 dark:text-emerald-300 h-7 inline-flex items-center gap-1.5 pl-2.5 pr-1.5 rounded-full border text-xs font-medium"
                    >
                      <Users className="w-3 h-3 shrink-0" />
                      <span className="truncate max-w-[150px]">{cls}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedSundaySchoolClasses(prev =>
                            prev.filter(c => c !== cls)
                          )
                        }
                        title={`Remove ${cls}`}
                        className="w-4 h-4 rounded-full opacity-75 hover:opacity-100 hover:text-rose-500 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}

                {/* Individually Selected Person Pills (Classic Velaza pill with avatar + inspect + remove) */}
                {selectedRecipientIds.map(pId => {
                  const matchedMember = activeMembers.find(m => m.id === pId);
                  const person =
                    audiencePool.find(p => p.id === pId) ||
                    (matchedMember
                      ? {
                          id: matchedMember.id,
                          name: `${matchedMember.name} ${matchedMember.lastName || ''}`.trim(),
                          email: matchedMember.email || '',
                          mobile: matchedMember.mobile || '',
                          badge: 'Member',
                        }
                      : undefined);
                  if (!person) return null;
                  return (
                    <span
                      key={person.id}
                      
                      className="bg-velaza-800/10 dark:bg-emerald-950/40 border-velaza-800/25 dark:border-emerald-700/40 text-velaza-800 dark:text-emerald-300 h-7 inline-flex items-center gap-1.5 pl-1.5 pr-1.5 rounded-full border text-xs font-medium transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setInspectedRecipient({
                            name: person.name,
                            email: 'email' in person ? person.email : '',
                            mobile: 'mobile' in person ? person.mobile : '',
                            badge: 'badge' in person ? person.badge : 'Member',
                            subject,
                            body,
                          })
                        }
                        title="Click to view recipient email & contact details"
                        className="inline-flex items-center gap-1.5 text-left hover:underline cursor-pointer"
                      >
                        <ClassicAvatar
                          src={matchedMember?.photoUrl}
                          name={person.name}
                          size="xs"
                          className="!w-4 !h-4 !text-[9px]"
                        />
                        <span className="truncate max-w-[130px]">
                          {person.name}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedRecipientIds(prev =>
                            prev.filter(id => id !== person.id)
                          )
                        }
                        title={`Remove ${person.name}`}
                        className="w-4 h-4 rounded-full opacity-70 hover:opacity-100 hover:text-rose-500 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
          </div>
          </>
          )}
        </div>

        {/* RIGHT COLUMN: Message Composer OR ChMeetings-Style Visual Email Designer */}
        {channel === 'EMAIL' && emailSubTab === 'DESIGNER' ? (
          <div className="lg:col-span-12">
            <EmailDesignerBuilder
              churchName={churchName}
              replyToEmail={replyToEmail}
              events={events}
              recipientCount={selectedRecipientsList.length}
              recipientEmails={selectedRecipientsList.map(r => r.email).filter(Boolean)}
              recipientNames={selectedRecipientsList.map(r => r.name)}
              audienceLabel={audienceLabel}
              onSendDesignedEmail={payload => {
                const isScheduledSend = Boolean(payload.scheduledDate);
                const newLog: ChurchCommunicationLogItem = {
                  id: `clog_${Date.now().toString(36)}`,
                  channel: 'EMAIL',
                  audienceType,
                  audienceLabel,
                  recipientCount: Math.max(1, selectedRecipientsList.length),
                  recipientNames:
                    selectedRecipientsList.length > 0
                      ? selectedRecipientsList.map(c => c.name)
                      : ['Selected Recipients'],
                  subject: payload.subject,
                  body: payload.plainBody,
                  status: isScheduledSend ? 'SCHEDULED' : 'SENT',
                  scheduledDate: payload.scheduledDate,
                  scheduledTime: payload.scheduledTime,
                  createdAt: new Date().toISOString(),
                };
                saveLogs([newLog, ...logs]);
                setToastBanner(
                  isScheduledSend
                    ? `Scheduled designed email "${payload.subject}" for ${formatAppDate(
                        payload.scheduledDate || ''
                      )} at ${formatAppTime(payload.scheduledTime || '09:00')}`
                    : `Prepared designed email "${payload.subject}"`
                );
                window.setTimeout(() => setToastBanner(null), 3500);
              }}
            />
          </div>
        ) : (
        <form
          onSubmit={handleSendOrSchedule}
          data-skip-global-confirm="true"
          
          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 lg:col-span-7 rounded-2xl border p-4 sm:p-6 space-y-4"
        >
          <div
            
            className="border-velaza-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 border-b pb-3"
          >
            <div className="flex items-center gap-2">
              <span
                
                className="bg-velaza-100/80 dark:bg-neutral-800 text-[var(--app-cta)] w-8 h-8 rounded-xl flex items-center justify-center"
              >
                {channel === 'EMAIL' ? (
                  <Mail className="w-4 h-4" />
                ) : channel === 'WHATSAPP' ? (
                  <MessageCircle className="w-4 h-4" />
                ) : (
                  <MessageSquare className="w-4 h-4" />
                )}
              </span>
              <h3 className="text-base font-semibold tracking-tight text-velaza-900 dark:text-white">
                2. Compose{' '}
                {channel === 'EMAIL'
                  ? 'email'
                  : channel === 'WHATSAPP'
                  ? 'WhatsApp message'
                  : 'SMS message'}
              </h3>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <ClassicCoreButton
                type="button"
                variant="surface"
                size="sm"
                iconLeft={<BookmarkPlus className="w-3.5 h-3.5" />}
                onClick={() => setIsSavingTemplate(prev => !prev)}
              >
                Save as Template
              </ClassicCoreButton>
            </div>
          </div>

          {/* Save Current Message as Reusable Template Panel (Classic Velaza) */}
          {isSavingTemplate && (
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
                  onClick={() => setIsSavingTemplate(false)}
                  aria-label="Cancel template save"
                  className="text-xs text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2">
                <div className="flex-1 min-w-0">
                  <ClassicValidatedInput
                    value={newTemplateName}
                    onChange={e => setNewTemplateName(e.target.value)}
                    onClear={() => setNewTemplateName('')}
                    placeholder="Template name (e.g. Easter Service Invite)..."
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <ClassicCoreButton
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={handleSaveCustomTemplate}
                  >
                    Save Template
                  </ClassicCoreButton>
                </div>
              </div>
            </div>
          )}

          {/* Quick Templates Dropdown */}
          <div className="max-w-sm">
            <ClassicSelect
              label={`Quick Templates (${allTemplates.length})`}
              value=""
              placeholder="Select a quick template..."
              onChange={val => {
                const tpl = allTemplates.find(t => t.id === val);
                if (tpl) applyTemplate(tpl);
              }}
              options={allTemplates.map(tpl => ({
                value: tpl.id,
                label: tpl.name,
                description: tpl.subject || tpl.channel,
              }))}
            />
          </div>

          {/* Quick Insert Date & Time Row (Classic Velaza Hairline Bar) */}
          <div
            
            className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border space-y-2"
          >
              <span className="block text-xs font-semibold text-velaza-900 dark:text-white">
                Quick Insert Date &amp; Time
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 min-w-0">
                    <ClassicDateInput
                      value={quickDate}
                      onChange={setQuickDate}
                      placeholder="Pick date"
                    />
                  </div>
                  <ClassicCoreButton
                    type="button"
                    variant="primary"
                    size="md"
                    iconLeft={<Plus className="w-3.5 h-3.5" />}
                    onClick={() => insertIntoBody(formatAppDate(quickDate))}
                  >
                    Date
                  </ClassicCoreButton>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex-1 min-w-0">
                    <ClassicTimeInput
                      value={quickTime}
                      onChange={setQuickTime}
                    />
                  </div>
                  <ClassicCoreButton
                    type="button"
                    variant="primary"
                    size="md"
                    iconLeft={<Plus className="w-3.5 h-3.5" />}
                    onClick={() => insertIntoBody(formatAppTime(quickTime))}
                  >
                    Time
                  </ClassicCoreButton>
                </div>
              </div>
            </div>

          {channel === 'EMAIL' && (
            <div className="space-y-3">
              <RichEmailHeaderControls
                defaultReplyToEmail={replyToEmail}
                churchName={churchName}
                recipientCount={selectedRecipientsList.length}
                recipientPreviewNames={selectedRecipientsList.map(r => r.name)}
                value={emailHeaderConfig}
                onChange={setEmailHeaderConfig}
              />

              <ClassicValidatedInput
                label="Email Subject"
                required
                value={subject}
                onChange={e => setSubject(e.target.value)}
                onClear={() => setSubject('')}
                placeholder="Enter email subject..."
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between pb-1 mb-1.5">
              <label className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug">
                Message Body <span className="text-red-500">*</span>
              </label>

              {/* Variables Dropdown Menu with Custom Variable Builder */}
              <div className="relative" ref={varDropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsVarDropdownOpen(prev => !prev)}
                  
                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white h-8 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer hover:border-[var(--app-cta)]"
                >
                  <Braces className="w-3.5 h-3.5 text-[var(--app-cta)]" />
                  <span>Insert Variable</span>
                  <ChevronDown
                    className={`w-3 h-3 text-velaza-500 dark:text-neutral-400 transition-transform ${
                      isVarDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isVarDropdownOpen && (
                  <div
                    
                    className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute right-0 top-full mt-1.5 w-64 z-50 rounded-2xl border shadow-2xl p-2.5 space-y-2.5 animate-fade-in"
                  >
                    <div className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar">
                      {DEFAULT_VARIABLES.map(tok => (
                        <button
                          key={tok}
                          type="button"
                          onClick={() => {
                            insertIntoBody(tok);
                            setIsVarDropdownOpen(false);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-xl text-left text-xs font-mono font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 flex items-center justify-between cursor-pointer"
                        >
                          <span>{tok}</span>
                          <Plus className="w-3 h-3 text-[var(--app-cta)]" />
                        </button>
                      ))}

                      {customVariables.map(tok => (
                        <div
                          key={tok}
                          className="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl hover:bg-velaza-100/70 dark:hover:bg-neutral-800"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              insertIntoBody(tok);
                              setIsVarDropdownOpen(false);
                            }}
                            className="flex-1 text-left text-xs font-mono font-semibold text-[var(--app-cta)] truncate cursor-pointer"
                          >
                            {tok}
                          </button>
                          <ClassicIconButton
                            variant="ghost"
                            size="sm"
                            aria-label={`Remove ${tok}`}
                            icon={<X className="w-3 h-3" />}
                            onClick={() => handleDeleteCustomVariable(tok)}
                            className="!w-6 !h-6 text-velaza-500 dark:text-neutral-400 hover:text-rose-500"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Create / Add More Custom Variable */}
                    <div
                      
                      className="border-velaza-200 dark:border-neutral-800 pt-2 border-t space-y-1.5"
                    >
                      <p className="text-xs font-semibold text-velaza-900 dark:text-white">
                        Add Custom Variable
                      </p>
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 min-w-0">
                          <ClassicValidatedInput
                            value={newCustomVar}
                            onChange={e => setNewCustomVar(e.target.value)}
                            onClear={() => setNewCustomVar('')}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddCustomVariable();
                              }
                            }}
                            placeholder="e.g. TeamName"
                          />
                        </div>
                        <ClassicCoreButton
                          type="button"
                          variant="primary"
                          size="sm"
                          iconLeft={<Plus className="w-3 h-3" />}
                          onClick={handleAddCustomVariable}
                        >
                          Add
                        </ClassicCoreButton>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <ClassicRichTextEditor
              value={body}
              onChange={setBody}
              textAlign={emailTextAlign}
              onChangeTextAlign={setEmailTextAlign}
              placeholder={
                channel === 'EMAIL'
                  ? 'Write your email message here...'
                  : channel === 'WHATSAPP'
                  ? 'Write your WhatsApp message here (bold, italic & lists auto-format on send)...'
                  : 'Write your SMS message here...'
              }
              minHeightClass="min-h-[200px] sm:min-h-[240px]"
            />
          </div>

          {/* Photo & PDF File Attachments */}
          {(channel !== 'SMS' || attachments.length > 0) && (
            <ComposerAttachmentsBar
              attachments={attachments}
              onChange={setAttachments}
            />
          )}

          {/* Schedule Delivery Option (ClassicSwitch) */}
          <div
            
            className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3.5 rounded-xl border space-y-3"
          >
            <ClassicSwitch
              checked={isScheduled}
              onChange={setIsScheduled}
              label="Schedule Delivery"
              description="Send automatically on a future date and time"
            />

            {isScheduled && (
              <div
                
                className="border-velaza-200 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5 border-t"
              >
                <ClassicDateInput
                  label="Delivery Date"
                  value={scheduleDate}
                  onChange={setScheduleDate}
                />
                <ClassicTimeInput
                  label="Delivery Time"
                  value={scheduleTime}
                  onChange={setScheduleTime}
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {channel !== 'SMS' && (
                <ClassicCoreButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={selectedRecipientsList.length === 0}
                  iconLeft={<MessageSquare className="w-3.5 h-3.5 text-sky-500" />}
                  onClick={() => {
                    setChannel('SMS');
                    executeSendWithChannel('SMS');
                  }}
                >
                  Send as SMS
                </ClassicCoreButton>
              )}
              {channel !== 'WHATSAPP' && (
                <ClassicCoreButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={selectedRecipientsList.length === 0}
                  iconLeft={<MessageCircle className="w-3.5 h-3.5 text-emerald-500" />}
                  onClick={() => {
                    setChannel('WHATSAPP');
                    executeSendWithChannel('WHATSAPP');
                  }}
                >
                  Send via WhatsApp
                </ClassicCoreButton>
              )}
              {channel !== 'EMAIL' && (
                <ClassicCoreButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={selectedRecipientsList.length === 0}
                  iconLeft={<Mail className="w-3.5 h-3.5 text-amber-500" />}
                  onClick={() => {
                    setChannel('EMAIL');
                    executeSendWithChannel('EMAIL');
                  }}
                >
                  Send as Email
                </ClassicCoreButton>
              )}
            </div>

            <ClassicCoreButton
              type="submit"
              variant="primary"
              size="md"
              disabled={selectedRecipientsList.length === 0}
              iconLeft={<Send className="w-4 h-4" />}
              className="ml-auto"
            >
              {isScheduled
                ? `Schedule ${channel} (${selectedRecipientsList.length})`
                : `Send ${channel} Now (${selectedRecipientsList.length})`}
            </ClassicCoreButton>
          </div>
        </form>
        )}
      </div>

      {/* Sent & Scheduled Communication History Log (Collapsed by Default) */}
      <div
        
        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setIsLogsExpanded(prev => !prev)}
          aria-expanded={isLogsExpanded}
          className={`w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors hover:bg-velaza-100/70 dark:hover:bg-neutral-800 cursor-pointer ${
            isLogsExpanded ? 'border-b border-velaza-200 dark:border-neutral-800' : ''
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              
              className="bg-velaza-100/80 dark:bg-neutral-800 text-[var(--app-cta)] w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            >
              <History className="w-3.5 h-3.5" />
            </span>
            <h3 className="text-sm font-semibold text-velaza-900 dark:text-white truncate">
              Sent &amp; Scheduled Communication Log
            </h3>
            <ClassicEndSlotBadge value={logs.length} tone="neutral" />
          </div>
          <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 inline-flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline">
              {isLogsExpanded ? 'Hide log' : 'Show log'}
            </span>
            {isLogsExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {isLogsExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              className="overflow-hidden"
            >
              <div className="px-4 sm:px-5 py-2">
                {logs.length === 0 ? (
                  <p className="text-xs text-velaza-500 dark:text-neutral-400 py-6 text-center">
                    No sent or scheduled messages yet.
                  </p>
                ) : (
                  <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {logs.map(item => {
                      const cleanAudience = (item.audienceLabel || 'Recipients')
                        .replace(/\s*\(Email Designer\)/gi, '')
                        .trim();
                      const recipientList =
                        item.recipientNames && item.recipientNames.length > 0
                          ? item.recipientNames
                          : [cleanAudience];
                      const isExpanded = expandedLogIds.includes(item.id);
                      const channelTone =
                        item.channel === 'EMAIL'
                          ? 'orange'
                          : item.channel === 'WHATSAPP'
                          ? 'green'
                          : 'blue';
                      return (
                        <div key={item.id} className="py-3 flex flex-col gap-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1.5 min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <ClassicColorBadge tone={channelTone}>
                                  {item.channel}
                                </ClassicColorBadge>
                                <ClassicStatusBadge
                                  label={
                                    item.status === 'SCHEDULED'
                                      ? `Scheduled: ${formatAppDate(
                                          item.scheduledDate || ''
                                        )} · ${formatAppTime(item.scheduledTime || '09:00')}`
                                      : `Sent: ${formatAppDate(
                                          item.createdAt.split('T')[0]
                                        )}`
                                  }
                                  tone={item.status === 'SCHEDULED' ? 'youth' : 'draft'}
                                />
                                {item.subject && (
                                  <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                                    {item.subject}
                                  </span>
                                )}
                              </div>

                              {/* Clickable Recipient Pills with Email/Phone lookup */}
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400">
                                  To:
                                </span>
                                {recipientList.slice(0, 8).map((rName, idx) => {
                                  const matchedPerson =
                                    audiencePool.find(
                                      p => p.name.toLowerCase() === rName.toLowerCase()
                                    ) ||
                                    activeMembers
                                      .filter(
                                        m =>
                                          `${m.name} ${m.lastName || ''}`
                                            .trim()
                                            .toLowerCase() === rName.toLowerCase() ||
                                          m.name.toLowerCase() === rName.toLowerCase()
                                      )
                                      .map(m => ({
                                        id: m.id,
                                        name: `${m.name} ${m.lastName || ''}`.trim(),
                                        email: m.email || '',
                                        mobile: m.mobile || '',
                                        badge: 'Member',
                                      }))[0];

                                  return (
                                    <button
                                      key={`${item.id}_rec_${idx}`}
                                      type="button"
                                      onClick={() =>
                                        setInspectedRecipient({
                                          name: matchedPerson?.name || rName,
                                          email: matchedPerson?.email || '',
                                          mobile: matchedPerson?.mobile || '',
                                          badge: matchedPerson?.badge || cleanAudience,
                                          subject: item.subject,
                                          body: item.body,
                                        })
                                      }
                                      title="Click to view recipient email & message details"
                                      
                                      className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 text-velaza-900 dark:text-white h-6 px-2 rounded-full border hover:border-[var(--app-cta)] text-[11px] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer"
                                    >
                                      <span>{rName}</span>
                                      {matchedPerson?.email && (
                                        <span className="text-[10px] font-mono text-[var(--app-cta)]">
                                          ({matchedPerson.email})
                                        </span>
                                      )}
                                      <ExternalLink className="w-2.5 h-2.5 text-velaza-500 dark:text-neutral-400" />
                                    </button>
                                  );
                                })}
                                {recipientList.length > 8 && (
                                  <span className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 tabular-nums">
                                    +{recipientList.length - 8} more
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Right Actions: Expand Arrow + 3-Dot Menu with Delete Log Entry */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <ClassicIconButton
                                variant="surface"
                                size="sm"
                                aria-label={isExpanded ? 'Hide message details' : 'Expand message details'}
                                title={isExpanded ? 'Hide message details' : 'Expand message details'}
                                icon={
                                  isExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )
                                }
                                onClick={() =>
                                  setExpandedLogIds(prev =>
                                    prev.includes(item.id)
                                      ? prev.filter(id => id !== item.id)
                                      : [...prev, item.id]
                                  )
                                }
                              />

                              <ClassicDropdownMenu
                                mobileTitle="Log Entry Actions"
                                trigger={({ toggle }) => (
                                  <ClassicIconButton
                                    variant="surface"
                                    size="sm"
                                    aria-label="Log entry actions"
                                    icon={<MoreHorizontal className="w-3.5 h-3.5" />}
                                    onClick={toggle}
                                  />
                                )}
                                sections={[
                                  {
                                    id: 'log-ops',
                                    items: [
                                      {
                                        id: 'toggle-details',
                                        label: isExpanded
                                          ? 'Collapse Details'
                                          : 'Expand Details',
                                        icon: isExpanded ? (
                                          <ChevronUp className="w-4 h-4" />
                                        ) : (
                                          <ChevronDown className="w-4 h-4" />
                                        ),
                                        onClick: () =>
                                          setExpandedLogIds(prev =>
                                            prev.includes(item.id)
                                              ? prev.filter(id => id !== item.id)
                                              : [...prev, item.id]
                                          ),
                                      },
                                      {
                                        id: 'delete-log',
                                        label: 'Delete Log Entry',
                                        icon: <Trash2 className="w-4 h-4" />,
                                        destructive: true,
                                        onClick: () => setDeleteLogTarget(item),
                                      },
                                    ],
                                  },
                                ]}
                              />
                            </div>
                          </div>

                          {isExpanded && (
                            <div
                              
                              className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border space-y-2 animate-fade-in"
                            >
                              <p className="text-xs text-velaza-700 dark:text-neutral-300 whitespace-pre-line leading-relaxed">
                                {htmlToPlainText(item.body)}
                              </p>
                              {item.attachments && item.attachments.length > 0 && (
                                <div
                                  
                                  className="border-velaza-200 dark:border-neutral-800 flex flex-wrap items-center gap-1.5 pt-1.5 border-t"
                                >
                                  {item.attachments.map(att => (
                                    <ClassicTagPill
                                      key={att.id}
                                      label={att.name}
                                      icon={<Paperclip className="w-3 h-3" />}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Inspected Recipient Email & Contact Modal */}
      {inspectedRecipient &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setInspectedRecipient(null)}
            className="fixed inset-0 z-[240] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 w-full max-w-md border rounded-2xl shadow-2xl p-5 space-y-4 animate-fade-in"
            >
              <div
                
                className="border-velaza-200 dark:border-neutral-800 flex items-center justify-between border-b pb-3"
              >
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-[var(--app-cta)]">
                    {inspectedRecipient.badge || 'Recipient'}
                  </span>
                  <h4 className="text-base font-semibold text-velaza-900 dark:text-white truncate">
                    {inspectedRecipient.name}
                  </h4>
                </div>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close recipient details"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setInspectedRecipient(null)}
                />
              </div>

              <div className="space-y-2.5 text-sm">
                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                      Email address
                    </span>
                    <span className="font-mono text-sm font-medium text-velaza-900 dark:text-white break-all">
                      {inspectedRecipient.email || 'No email on file'}
                    </span>
                  </div>
                  {inspectedRecipient.email && (
                    <a
                      href={`mailto:${inspectedRecipient.email}?subject=${encodeURIComponent(
                        inspectedRecipient.subject || subject || ''
                      )}&body=${encodeURIComponent(
                        htmlToPlainText(
                          inspectedRecipient.body || body || ''
                        )
                      )}`}
                      style={{
                        backgroundColor: 'var(--app-cta)',
                        color: 'var(--app-cta-fg)',
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:opacity-90 transition-opacity"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Open email</span>
                    </a>
                  )}
                </div>

                {inspectedRecipient.mobile && (
                  <div
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                        Mobile / WhatsApp
                      </span>
                      <span className="font-mono text-sm font-medium text-velaza-900 dark:text-white">
                        {formatPhoneWithDialCode(inspectedRecipient.mobile)}
                      </span>
                    </div>
                    <a
                      href={`https://wa.me/${formatWhatsAppDigits(
                        inspectedRecipient.mobile
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-emerald-500 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                )}

                {inspectedRecipient.subject && (
                  <div
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border space-y-1"
                  >
                    <p className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                      Message preview
                    </p>
                    <p className="font-semibold text-velaza-900 dark:text-white">
                      {inspectedRecipient.subject}
                    </p>
                    {inspectedRecipient.body && (
                      <p className="text-velaza-700 dark:text-neutral-300 whitespace-pre-line max-h-36 overflow-y-auto custom-scrollbar">
                        {htmlToPlainText(inspectedRecipient.body)}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <ClassicCoreButton
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setInspectedRecipient(null)}
                >
                  Done
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Categorized Visual Email Design Presets Picker Modal */}
      {isDesignPresetsOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[330] bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setIsDesignPresetsOpen(false)}
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 w-full max-w-3xl max-h-[84vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden"
            >
              <div
                
                className="border-velaza-200 dark:border-neutral-800 px-5 py-4 border-b flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
                    Email Design Presets
                  </h3>
                  <p className="text-xs text-velaza-500 dark:text-neutral-400">
                    Choose a visual design saved from Email Designer to load into your email
                  </p>
                </div>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close presets"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setIsDesignPresetsOpen(false)}
                />
              </div>

              {/* Category Filter Tabs */}
              <div
                
                className="border-velaza-200 dark:border-neutral-800 px-5 py-3 border-b flex items-center gap-1.5 overflow-x-auto"
              >
                {designPresetCategories.map(cat => {
                  const activeCat = designPresetCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setDesignPresetCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        activeCat
                          ? 'bg-[var(--app-cta)] text-[var(--app-cta-fg)]'
                          : 'bg-velaza-100/80 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                      }`}
                    >
                      {cat === 'ALL' ? 'All Categories' : cat}
                    </button>
                  );
                })}
              </div>

              {/* Visual 2-Column Preview Cards */}
              <div className="flex-1 overflow-y-auto custom-scrollbar p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {savedEmailDesignPresets
                  .filter(p =>
                    designPresetCategory === 'ALL'
                      ? true
                      : (p.category || 'General') === designPresetCategory
                  )
                  .map(preset => {
                    const headingBlk = preset.blocks.find(b => b.type === 'HEADING');
                    const paraBlk = preset.blocks.find(b => b.type === 'PARAGRAPH');
                    const btnBlk = preset.blocks.find(b => b.type === 'BUTTON');
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyDesignPresetToCompose(preset)}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 group text-left rounded-2xl border hover:border-[var(--app-cta)] overflow-hidden transition-all cursor-pointer flex flex-col"
                      >
                        {/* Live Miniature Visual Email Preview */}
                        <div
                          
                          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 p-3 border-b space-y-2"
                        >
                          <div
                            className="rounded-xl p-3 text-white"
                            style={{
                              background: '#065f46',
                            }}
                          >
                            <p className="text-[11px] font-bold truncate">
                              {headingBlk?.headingText || preset.name}
                            </p>
                            {preset.description && (
                              <p className="text-[9px] text-white/80 truncate mt-0.5">
                                {preset.description}
                              </p>
                            )}
                          </div>
                          {paraBlk?.bodyText && (
                            <p className="text-[10px] text-velaza-700 dark:text-neutral-300 line-clamp-2 leading-relaxed">
                              {paraBlk.bodyText}
                            </p>
                          )}
                          {btnBlk?.buttonLabel && (
                            <span
                              className="inline-block px-2.5 py-1 rounded-md text-[9px] font-semibold text-white"
                              style={{
                                backgroundColor: '#059669',
                              }}
                            >
                              {btnBlk.buttonLabel}
                            </span>
                          )}
                        </div>
                        <div className="p-3 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                              {preset.name}
                            </p>
                            <p className="text-[10.5px] text-velaza-500 dark:text-neutral-400 truncate tabular-nums">
                              {preset.category || 'General'} · {preset.blocks.length} blocks
                            </p>
                          </div>
                          <span className="text-[11px] font-semibold text-[var(--app-cta)] shrink-0 group-hover:underline">
                            Use Preset
                          </span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>,
          document.body
        )}

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(deleteLogTarget)}
        onClose={() => setDeleteLogTarget(null)}
        onConfirm={() => {
          if (!deleteLogTarget) return;
          saveLogs(logs.filter(l => l.id !== deleteLogTarget.id));
          setDeleteLogTarget(null);
        }}
        mode="DELETE"
        count={1}
        entityLabel="communication log"
        customTitle="Are you sure you want to delete this log entry?"
      />
        </>
      )}
    </div>
  );
};

export default CommunicationHub;
