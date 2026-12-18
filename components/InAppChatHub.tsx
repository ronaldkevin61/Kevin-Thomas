import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  MessageSquare,
  Plus,
  Paperclip,
  Search,
  Users,
  Crown,
  User,
  Lock,
  Unlock,
  Reply,
  Trash2,
  X,
  FileText,
  CheckSquare,
  Calendar,
  Heart,
  Boxes,
  UploadCloud,
  HardDrive,
  ExternalLink,
  ArrowLeft,
  Maximize2,
  Minimize2,
  UserCheck,
  Check,
  Pin,
  Share2,
  MoreHorizontal,
} from 'lucide-react';
import {
  Member,
  ChurchGroup,
  ChurchTeam,
  ChurchTaskItem,
  ChurchAppointmentItem,
  ChurchFormItem,
  PrayerRequestItem,
  ChatConversation,
  ChatMessage,
  ChatAttachment,
  ChatEmbeddedCard,
} from '../types';
import {
  ClassicCoreButton,
  ClassicIconButton,
  ClassicDropdownMenu,
  ClassicUnderlineTabList,
  ClassicValidatedInput,
  ClassicTextArea,
  ClassicColorBadge,
  ClassicStatusBadge,
  ClassicAvatar,
  ClassicEmptyState,
} from './ClassicControls';
import {
  ClassicChatMessageList,
  ClassicChatComposer,
  ClassicChatScrollButton,
  ClassicChatBubbleMessage,
  ClassicChatAttachmentItem,
  ClassicChatMentionOption,
} from './ClassicChat';
import {
  formatGlobalTime,
  formatGlobalDate,
  formatPhoneWithDialCode,
} from '../constants';
import {
  connectPersonalGoogleDrive,
  uploadFileToPersonalDrive,
  listPersonalDriveFiles,
  syncChatMessageToPersonalDrive,
  DriveFileRecord,
} from '../services/googleDriveService';

const SIGNED_IN_MEMBERS_STORAGE_KEY = 'cfb_signed_in_member_ids_v1';

export const getSignedInMemberIds = (members: Member[]): Set<string> => {
  const set = new Set<string>();
  try {
    const raw = localStorage.getItem(SIGNED_IN_MEMBERS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach(id => set.add(String(id)));
      }
    }
  } catch {
    // ignore
  }
  members.forEach(m => {
    if (m.hasSignedInApp) {
      set.add(m.id);
    }
  });
  return set;
};

export const toggleMemberSignedInAppStatus = (
  memberId: string,
  members: Member[],
  onUpdateMember?: (updated: Member) => void
): Set<string> => {
  const current = getSignedInMemberIds(members);
  const nextVal = !current.has(memberId);
  if (nextVal) {
    current.add(memberId);
  } else {
    current.delete(memberId);
  }
  try {
    localStorage.setItem(
      SIGNED_IN_MEMBERS_STORAGE_KEY,
      JSON.stringify(Array.from(current))
    );
  } catch {
    // ignore
  }
  const target = members.find(m => m.id === memberId);
  if (target && onUpdateMember) {
    onUpdateMember({
      ...target,
      hasSignedInApp: nextVal,
    });
  }
  window.dispatchEvent(new CustomEvent('cfb-signed-in-members-changed'));
  return new Set(current);
};

interface InAppChatHubProps {
  conversations?: ChatConversation[];
  onSaveConversations: (next: ChatConversation[]) => void;
  members: Member[];
  onUpdateMember?: (member: Member) => void;
  groups?: ChurchGroup[];
  onSaveGroups?: (next: ChurchGroup[]) => void;
  teams?: ChurchTeam[];
  onSaveTeams?: (next: ChurchTeam[]) => void;
  tasks?: ChurchTaskItem[];
  onSaveTasks?: (next: ChurchTaskItem[]) => void;
  appointments?: ChurchAppointmentItem[];
  onSaveAppointments?: (next: ChurchAppointmentItem[]) => void;
  forms?: ChurchFormItem[];
  prayerRequests?: PrayerRequestItem[];
  onSavePrayerRequests?: (next: PrayerRequestItem[]) => void;
  currentUserName?: string;
  currentUserId?: string;
  currentUserRole?: 'ADMIN' | 'LEADER' | 'MEMBER';
  fixedConversationType?: 'GROUP' | 'TEAM';
  fixedEntityId?: string;
  fixedEntityTitle?: string;
  fixedParticipantIds?: string[];
  fixedLeaderIds?: string[];
  fixedChatEnabled?: boolean;
  onToggleFixedChatEnabled?: (enabled: boolean) => void;
  initialDirectMemberId?: string | null;
  onClearInitialDirectMemberId?: () => void;
}

export const InAppChatHub: React.FC<InAppChatHubProps> = ({
  conversations = [],
  onSaveConversations,
  members = [],
  onUpdateMember,
  groups = [],
  onSaveGroups,
  teams = [],
  onSaveTeams,
  tasks = [],
  appointments = [],
  forms = [],
  prayerRequests = [],
  onSavePrayerRequests,
  currentUserName = 'Administrator',
  currentUserId = 'admin_user',
  currentUserRole = 'ADMIN',
  fixedConversationType,
  fixedEntityId,
  fixedEntityTitle,
  fixedParticipantIds = [],
  fixedLeaderIds = [],
  fixedChatEnabled,
  onToggleFixedChatEnabled,
  initialDirectMemberId,
  onClearInitialDirectMemberId,
}) => {
  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  // Track which members have signed in to the church app
  const [signedInIds, setSignedInIds] = useState<Set<string>>(() =>
    getSignedInMemberIds(members)
  );

  useEffect(() => {
    setSignedInIds(getSignedInMemberIds(members));
  }, [members]);

  useEffect(() => {
    const refresh = () => setSignedInIds(getSignedInMemberIds(members));
    window.addEventListener('cfb-signed-in-members-changed', refresh);
    return () =>
      window.removeEventListener('cfb-signed-in-members-changed', refresh);
  }, [members]);

  // Only members who have signed in to the church app
  const signedInMembers = useMemo(
    () => activeMembers.filter(m => signedInIds.has(m.id)),
    [activeMembers, signedInIds]
  );

  // Keep outer page at top when switching to In-App Chat without locking body scroll
  useEffect(() => {
    if (fixedConversationType) return;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    const mainEl = document.querySelector('main');
    if (mainEl) {
      mainEl.scrollTop = 0;
    }
  }, [fixedConversationType]);

  // Merge stored conversations with enabled Groups and Teams (#21)
  const mergedConversations = useMemo<ChatConversation[]>(() => {
    const map = new Map<string, ChatConversation>();
    conversations.forEach(c => {
      // For group/team conversations in the main hub, only include if chatEnabled is true
      if (c.type === 'GROUP' && c.linkedEntityId) {
        const grp = groups.find(g => g.id === c.linkedEntityId);
        if (grp && !grp.chatEnabled && fixedEntityId !== grp.id) return;
      }
      if (c.type === 'TEAM' && c.linkedEntityId) {
        const tm = teams.find(t => t.id === c.linkedEntityId);
        if (tm && !tm.chatEnabled && fixedEntityId !== tm.id) return;
      }
      map.set(c.id, c);
    });

    groups.forEach(g => {
      if (!g.chatEnabled && fixedEntityId !== g.id) return;
      const convId = `conv_group_${g.id}`;
      const existing = map.get(convId);
      const participantNames = g.memberIds
        .map(id => activeMembers.find(m => m.id === id)?.name)
        .filter(Boolean) as string[];
      if (existing) {
        map.set(convId, {
          ...existing,
          title: g.name,
          participantIds: g.memberIds,
          participantNames,
          leaderIds: g.leaderId ? [g.leaderId] : [],
        });
      } else {
        map.set(convId, {
          id: convId,
          type: 'GROUP',
          title: g.name,
          linkedEntityId: g.id,
          participantIds: g.memberIds,
          participantNames,
          leaderIds: g.leaderId ? [g.leaderId] : [],
          leadersOnlyMessaging: false,
          messages: [],
        });
      }
    });

    teams.forEach(t => {
      if (!t.chatEnabled && fixedEntityId !== t.id) return;
      const convId = `conv_team_${t.id}`;
      const existing = map.get(convId);
      const participantNames = t.memberIds
        .map(id => activeMembers.find(m => m.id === id)?.name)
        .filter(Boolean) as string[];
      if (existing) {
        map.set(convId, {
          ...existing,
          title: t.name,
          participantIds: t.memberIds,
          participantNames,
          leaderIds: t.leaderId ? [t.leaderId] : [],
        });
      } else {
        map.set(convId, {
          id: convId,
          type: 'TEAM',
          title: t.name,
          linkedEntityId: t.id,
          participantIds: t.memberIds,
          participantNames,
          leaderIds: t.leaderId ? [t.leaderId] : [],
          leadersOnlyMessaging: false,
          messages: [],
        });
      }
    });

    if (fixedConversationType && fixedEntityId) {
      const fixedId =
        fixedConversationType === 'GROUP'
          ? `conv_group_${fixedEntityId}`
          : `conv_team_${fixedEntityId}`;
      if (!map.has(fixedId)) {
        map.set(fixedId, {
          id: fixedId,
          type: fixedConversationType,
          title: fixedEntityTitle || 'Ministry Chat',
          linkedEntityId: fixedEntityId,
          participantIds: fixedParticipantIds,
          participantNames: fixedParticipantIds
            .map(id => activeMembers.find(m => m.id === id)?.name)
            .filter(Boolean) as string[],
          leaderIds: fixedLeaderIds,
          leadersOnlyMessaging: false,
          messages: [],
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
        return a.isPinned ? -1 : 1;
      }
      return (b.lastMessageAt || '').localeCompare(a.lastMessageAt || '');
    });
  }, [
    conversations,
    groups,
    teams,
    activeMembers,
    fixedConversationType,
    fixedEntityId,
    fixedEntityTitle,
    fixedParticipantIds,
    fixedLeaderIds,
  ]);

  const initialConvId = useMemo(() => {
    if (fixedConversationType && fixedEntityId) {
      return fixedConversationType === 'GROUP'
        ? `conv_group_${fixedEntityId}`
        : `conv_team_${fixedEntityId}`;
    }
    return mergedConversations[0]?.id || null;
  }, [fixedConversationType, fixedEntityId, mergedConversations]);

  const [selectedConvId, setSelectedConvId] = useState<string | null>(
    initialConvId
  );
  const [mobileShowThread, setMobileShowThread] = useState(
    Boolean(fixedConversationType && fixedEntityId)
  );
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Resizable Center Divider State (Desktop & Full-Screen)
  const [leftPaneWidthPercent, setLeftPaneWidthPercent] = useState<number>(34);
  const [isResizingPanes, setIsResizingPanes] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isResizingPanes) return;
    const handlePointerMove = (e: MouseEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.max(22, Math.min(62, rawPct));
      setLeftPaneWidthPercent(clamped);
    };
    const handlePointerUp = () => {
      setIsResizingPanes(false);
    };
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
    };
  }, [isResizingPanes]);

  // Search & Filter Tabs (#3, #4, #5, #6, #7)
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [chatFilterType, setChatFilterType] = useState<
    'RECENT' | 'PEOPLE' | 'GROUPS_TEAMS'
  >('RECENT');
  const [showFilterBar, setFilterBarVisible] = useState(true);
  const lastScrollTopRef = useRef(0);

  const handleScrollReactiveFilter = (e: React.UIEvent<HTMLDivElement>) => {
    const currentTop = e.currentTarget.scrollTop;
    const delta = currentTop - lastScrollTopRef.current;
    if (currentTop <= 10) {
      setFilterBarVisible(true);
    } else if (delta > 5) {
      // Scrolling down the list -> hide filter bar for more room
      setFilterBarVisible(false);
    } else if (delta < -5) {
      // Scrolling back up -> show filter bar
      setFilterBarVisible(true);
    }
    lastScrollTopRef.current = currentTop;
  };

  // New Direct Chat Modal (#2)
  const [showNewDirectModal, setShowNewDirectModal] = useState(false);
  const [directMemberSearch, setDirectMemberSearch] = useState('');
  const [showManageSignedInInModal, setShowManageSignedInInModal] =
    useState(false);

  // Group / Team Member Signed-In & Messaged Inspector Modal (#22)
  const [showParticipantsModal, setShowParticipantsModal] = useState(false);

  // Composer State
  const [messageInput, setMessageInput] = useState('');
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<ChatAttachment[]>(
    []
  );
  const [pendingCard, setPendingCard] = useState<ChatEmbeddedCard | null>(null);
  const [previewAttachment, setPreviewAttachment] =
    useState<ClassicChatAttachmentItem | null>(null);

  // `+` Church Action Card Picker Modal (#9, #10, #11)
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const [activeCardModal, setActiveCardModal] = useState<
    'TASK' | 'APPOINTMENT' | 'FORM' | 'GROUP' | 'TEAM' | 'PRAYER_REQUEST' | 'MEMBER' | null
  >(null);
  const [quickPrayerText, setQuickPrayerText] = useState('');

  // Attachments Modal: Upload from Phone/PC, PC Folder, or Google Drive (#15, #16)
  const [showAttachmentSourceModal, setShowAttachmentSourceModal] =
    useState(false);
  const [showDrivePickerModal, setShowDrivePickerModal] = useState(false);
  const [driveFiles, setDriveFiles] = useState<DriveFileRecord[]>([]);
  const [driveSearch, setDriveSearch] = useState('');
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [pendingUploadFiles, setPendingUploadFiles] = useState<File[]>([]);
  const [showDriveUploadConfirm, setShowDriveUploadConfirm] = useState(false);
  const [isUploadingDrive, setIsUploadingDrive] = useState(false);

  // Delete / Reaction / Scroll state
  const [composerValidation, setComposerValidation] = useState<{
    type: 'error' | 'warning';
    message: string;
  } | null>(null);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollContainerRef = useRef<HTMLDivElement>(null);

  const [selectedActionMsgId, setSelectedActionMsgId] = useState<string | null>(
    null
  );
  const [shareModalMsg, setShareModalMsg] = useState<ChatMessage | null>(null);
  const [fileSizeError, setFileSizeError] = useState<string | null>(null);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  const groupPhotoMap = useMemo(() => {
    const map = new Map<string, string>();
    groups.forEach(g => {
      if (g.photoUrl) map.set(g.id, g.photoUrl);
    });
    return map;
  }, [groups]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const updateOffset = () => {
      if (window.innerWidth >= 768) {
        setKeyboardOffset(0);
        return;
      }
      const nextOffset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(nextOffset > 48 ? Math.round(nextOffset) : 0);
    };
    vv.addEventListener('resize', updateOffset);
    vv.addEventListener('scroll', updateOffset);
    window.addEventListener('resize', updateOffset);
    return () => {
      vv.removeEventListener('resize', updateOffset);
      vv.removeEventListener('scroll', updateOffset);
      window.removeEventListener('resize', updateOffset);
    };
  }, []);

  useEffect(() => {
    if (keyboardOffset > 0 && messagesScrollContainerRef.current) {
      const el = messagesScrollContainerRef.current;
      window.requestAnimationFrame(() => {
        el.scrollTop = el.scrollHeight;
      });
    }
  }, [keyboardOffset]);

  // Close `+` Share Church Item dropdown and Attach File modal on outside click or Escape
  useEffect(() => {
    if (!showPlusMenu && !showAttachmentSourceModal && !activeCardModal) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        showPlusMenu &&
        plusMenuRef.current &&
        e.target instanceof Node &&
        !plusMenuRef.current.contains(e.target)
      ) {
        setShowPlusMenu(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showPlusMenu) setShowPlusMenu(false);
        if (showAttachmentSourceModal) {
          setShowAttachmentSourceModal(false);
          setFileSizeError(null);
        }
        if (activeCardModal) setActiveCardModal(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showPlusMenu, showAttachmentSourceModal, activeCardModal]);

  // Timed Pinning Modal (1 Hour, 24 Hours, 7 Days, 30 Days)
  const [pinTargetModal, setPinTargetModal] = useState<
    | { kind: 'MESSAGE'; msg: ChatMessage }
    | { kind: 'CONVERSATION'; conv: ChatConversation }
    | null
  >(null);

  // Click Shared Card Overview Modal
  const [viewingEmbeddedCard, setViewingEmbeddedCard] =
    useState<ChatEmbeddedCard | null>(null);

  // Delete Message Confirmation
  const [confirmDeleteMsg, setConfirmDeleteMsg] = useState<ChatMessage | null>(
    null
  );

  const activeConversation = useMemo(() => {
    if (fixedConversationType && fixedEntityId) {
      const fixedId =
        fixedConversationType === 'GROUP'
          ? `conv_group_${fixedEntityId}`
          : `conv_team_${fixedEntityId}`;
      return mergedConversations.find(c => c.id === fixedId) || null;
    }
    return mergedConversations.find(c => c.id === selectedConvId) || null;
  }, [
    mergedConversations,
    selectedConvId,
    fixedConversationType,
    fixedEntityId,
  ]);

  useEffect(() => {
    const el = messagesScrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [activeConversation?.id, activeConversation?.messages.length]);

  const filteredConversations = useMemo(() => {
    return mergedConversations.filter(c => {
      if (chatFilterType === 'PEOPLE' && c.type !== 'DIRECT') return false;
      if (
        chatFilterType === 'GROUPS_TEAMS' &&
        c.type !== 'GROUP' &&
        c.type !== 'TEAM'
      ) {
        return false;
      }
      if (chatFilterType === 'RECENT') {
        // Show conversations with messages, or all enabled conversations if none have messages yet
        const anyHasMessages = mergedConversations.some(
          conv => conv.messages.length > 0
        );
        if (anyHasMessages && c.messages.length === 0 && c.id !== selectedConvId) {
          return false;
        }
      }
      if (chatSearch.trim()) {
        const q = chatSearch.toLowerCase();
        const titleMatch = c.title.toLowerCase().includes(q);
        const msgMatch = c.messages.some(m =>
          m.text.toLowerCase().includes(q)
        );
        return titleMatch || msgMatch;
      }
      return true;
    });
  }, [mergedConversations, chatFilterType, chatSearch, selectedConvId]);

  const persistConversationUpdate = (updatedConv: ChatConversation) => {
    const exists = conversations.some(c => c.id === updatedConv.id);
    const next = exists
      ? conversations.map(c => (c.id === updatedConv.id ? updatedConv : c))
      : [updatedConv, ...conversations];
    onSaveConversations(next);
  };

  // Check if current user can send messages in this conversation
  const canSendMessage = useMemo(() => {
    if (!activeConversation) return false;
    if (activeConversation.type === 'DIRECT') return true;
    if (!activeConversation.leadersOnlyMessaging) return true;
    if (currentUserRole === 'ADMIN' || currentUserRole === 'LEADER') return true;
    return (activeConversation.leaderIds || []).includes(currentUserId);
  }, [activeConversation, currentUserRole, currentUserId]);

  const handleToggleLeadersOnly = () => {
    if (!activeConversation) return;
    const updated: ChatConversation = {
      ...activeConversation,
      leadersOnlyMessaging: !activeConversation.leadersOnlyMessaging,
    };
    persistConversationUpdate(updated);
  };

  const handleStartDirectChat = (member: Member) => {
    const convId = `conv_direct_${member.id}`;
    const existing = mergedConversations.find(c => c.id === convId);
    if (!existing) {
      const created: ChatConversation = {
        id: convId,
        type: 'DIRECT',
        title: member.name,
        linkedEntityId: member.id,
        participantIds: [currentUserId, member.id],
        participantNames: [currentUserName, member.name],
        messages: [],
        lastMessageAt: new Date().toISOString(),
      };
      persistConversationUpdate(created);
    }
    setSelectedConvId(convId);
    setMobileShowThread(true);
    setShowNewDirectModal(false);
    setDirectMemberSearch('');
  };

  useEffect(() => {
    if (!initialDirectMemberId) return;
    const targetMember = members.find(m => m.id === initialDirectMemberId);
    if (targetMember) {
      handleStartDirectChat(targetMember);
    }
    onClearInitialDirectMemberId?.();
  }, [initialDirectMemberId, members]);

  const handleSendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeConversation || !canSendMessage) return;
    if (
      !messageInput.trim() &&
      pendingAttachments.length === 0 &&
      !pendingCard
    ) {
      return;
    }

    const nowIso = new Date().toISOString();
    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: currentUserRole,
      text: messageInput.trim(),
      createdAt: nowIso,
      replyToMessageId: replyingTo?.id,
      replyToSenderName: replyingTo?.senderName,
      replyToSnippet:
        replyingTo?.text?.slice(0, 80) ||
        replyingTo?.embeddedCard?.title ||
        undefined,
      attachments:
        pendingAttachments.length > 0 ? [...pendingAttachments] : undefined,
      embeddedCard: pendingCard || undefined,
      deliveryStatus: 'read',
    };

    const previewText =
      newMsg.text ||
      (newMsg.embeddedCard
        ? `[${newMsg.embeddedCard.kind}] ${newMsg.embeddedCard.title}`
        : newMsg.attachments && newMsg.attachments.length > 0
        ? `📎 ${newMsg.attachments[0].name}`
        : '');

    const updatedConv: ChatConversation = {
      ...activeConversation,
      lastMessageText: previewText,
      lastMessageAt: nowIso,
      messages: [...activeConversation.messages, newMsg],
    };

    persistConversationUpdate(updatedConv);

    // Background sync message & attachments to user's personal Google Drive (#16)
    syncChatMessageToPersonalDrive(activeConversation.title, newMsg).catch(
      () => {}
    );

    setMessageInput('');
    setReplyingTo(null);
    setPendingAttachments([]);
    setPendingCard(null);
    setComposerValidation(null);
  };

  const handleToggleReaction = (messageId: string, emoji: string) => {
    if (!activeConversation) return;
    const nextMessages = activeConversation.messages.map(m => {
      if (m.id !== messageId) return m;
      const current = m.reactions ? [...m.reactions] : [];
      const idx = current.findIndex(r => r.emoji === emoji);
      if (idx === -1) {
        current.push({ emoji, count: 1, userIds: [currentUserId] });
      } else {
        const entry = current[idx];
        const hasMine = entry.userIds.includes(currentUserId);
        const nextUsers = hasMine
          ? entry.userIds.filter(id => id !== currentUserId)
          : [...entry.userIds, currentUserId];
        if (nextUsers.length === 0) {
          current.splice(idx, 1);
        } else {
          current[idx] = { emoji, count: nextUsers.length, userIds: nextUsers };
        }
      }
      return { ...m, reactions: current };
    });
    persistConversationUpdate({ ...activeConversation, messages: nextMessages });
  };

  const handleDirectAttachFiles = (fileList: FileList) => {
    const rawArray = Array.from(fileList).slice(0, 10);
    const oversized = rawArray.filter(f => f.size > MAX_FILE_SIZE_BYTES);
    if (oversized.length > 0) {
      setComposerValidation({
        type: 'error',
        message: `"${oversized[0].name}" exceeds the 5 MB limit (${(
          oversized[0].size /
          (1024 * 1024)
        ).toFixed(1)} MB).`,
      });
      window.setTimeout(() => setComposerValidation(null), 4000);
      return;
    }
    setComposerValidation(null);
    const createdAttachments: ChatAttachment[] = rawArray.map(f => ({
      id: `att_local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: f.webkitRelativePath || f.name,
      mimeType: f.type || 'application/octet-stream',
      size: f.size,
      url: URL.createObjectURL(f),
      source: 'LOCAL_UPLOAD',
    }));
    setPendingAttachments(prev => [...prev, ...createdAttachments]);
  };

  const handleConfirmedDeleteMessage = () => {
    if (!activeConversation || !confirmDeleteMsg) return;
    const nextMessages = activeConversation.messages.filter(
      m => m.id !== confirmDeleteMsg.id
    );
    const lastMsg = nextMessages[nextMessages.length - 1];
    const updatedConv: ChatConversation = {
      ...activeConversation,
      messages: nextMessages,
      lastMessageText: lastMsg ? lastMsg.text : '',
      lastMessageAt: lastMsg ? lastMsg.createdAt : activeConversation.lastMessageAt,
    };
    persistConversationUpdate(updatedConv);
    setConfirmDeleteMsg(null);
  };

  // Adaptive File Selection with 5 MB Maximum File Size Limit
  const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

  const handleSelectLocalFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const rawArray = Array.from(fileList).slice(0, 10);
    e.target.value = '';

    const oversized = rawArray.filter(f => f.size > MAX_FILE_SIZE_BYTES);
    if (oversized.length > 0) {
      setFileSizeError(
        `"${oversized[0].name}" exceeds the 5 MB file size limit (${(
          oversized[0].size /
          (1024 * 1024)
        ).toFixed(1)} MB). Please choose a file under 5 MB.`
      );
      return;
    }

    setFileSizeError(null);
    setShowAttachmentSourceModal(false);
    setPendingUploadFiles(rawArray);
    setShowDriveUploadConfirm(true);
  };

  const isPinActive = (isPinned?: boolean, pinnedUntil?: string) => {
    if (!isPinned) return false;
    if (!pinnedUntil) return true;
    return new Date(pinnedUntil).getTime() > Date.now();
  };

  const handleTogglePinConversation = (conv: ChatConversation) => {
    if (isPinActive(conv.isPinned, conv.pinnedUntil)) {
      const updated: ChatConversation = {
        ...conv,
        isPinned: false,
        pinnedUntil: undefined,
      };
      persistConversationUpdate(updated);
    } else {
      setPinTargetModal({ kind: 'CONVERSATION', conv });
    }
  };

  const handleTogglePinMessage = (msg: ChatMessage) => {
    if (!activeConversation) return;
    const isCurrentlyPinned =
      activeConversation.pinnedMessageId === msg.id &&
      isPinActive(msg.isPinned ?? true, msg.pinnedUntil);
    if (isCurrentlyPinned) {
      const updated: ChatConversation = {
        ...activeConversation,
        pinnedMessageId: undefined,
        messages: activeConversation.messages.map(m => ({
          ...m,
          isPinned: false,
          pinnedUntil: undefined,
        })),
      };
      persistConversationUpdate(updated);
      setSelectedActionMsgId(null);
    } else {
      setPinTargetModal({ kind: 'MESSAGE', msg });
    }
  };

  const applyTimedPin = (hours: number | null) => {
    if (!pinTargetModal) return;
    const untilIso =
      hours !== null
        ? new Date(Date.now() + hours * 3600 * 1000).toISOString()
        : undefined;

    if (pinTargetModal.kind === 'CONVERSATION') {
      const updated: ChatConversation = {
        ...pinTargetModal.conv,
        isPinned: true,
        pinnedUntil: untilIso,
      };
      persistConversationUpdate(updated);
    } else if (pinTargetModal.kind === 'MESSAGE' && activeConversation) {
      const targetMsg = pinTargetModal.msg;
      const updated: ChatConversation = {
        ...activeConversation,
        pinnedMessageId: targetMsg.id,
        messages: activeConversation.messages.map(m => ({
          ...m,
          isPinned: m.id === targetMsg.id,
          pinnedUntil: m.id === targetMsg.id ? untilIso : undefined,
        })),
      };
      persistConversationUpdate(updated);
      setSelectedActionMsgId(null);
    }
    setPinTargetModal(null);
  };

  const handleForwardMessageToConv = (targetConv: ChatConversation, msg: ChatMessage) => {
    const nowIso = new Date().toISOString();
    const forwardedMsg: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: currentUserRole,
      text: msg.text,
      createdAt: nowIso,
      attachments: msg.attachments ? [...msg.attachments] : undefined,
      embeddedCard: msg.embeddedCard ? { ...msg.embeddedCard } : undefined,
    };
    const updatedTarget: ChatConversation = {
      ...targetConv,
      lastMessageText: forwardedMsg.text || 'Forwarded message',
      lastMessageAt: nowIso,
      messages: [...targetConv.messages, forwardedMsg],
    };
    persistConversationUpdate(updatedTarget);
    setShareModalMsg(null);
    setSelectedActionMsgId(null);
  };

  const handleAttachLocalWithoutDrive = async () => {
    if (pendingUploadFiles.length === 0) return;
    const createdAttachments: ChatAttachment[] = [];
    for (const f of pendingUploadFiles) {
      const url = URL.createObjectURL(f);
      createdAttachments.push({
        id: `att_local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: f.webkitRelativePath || f.name,
        mimeType: f.type || 'application/octet-stream',
        size: f.size,
        url,
        source: 'LOCAL_UPLOAD',
      });
    }
    setPendingAttachments(prev => [...prev, ...createdAttachments]);
    setPendingUploadFiles([]);
    setShowDriveUploadConfirm(false);
  };

  const handleConfirmUploadToDrive = async () => {
    if (pendingUploadFiles.length === 0) return;
    setIsUploadingDrive(true);
    setDriveError(null);
    try {
      const uploadedAttachments: ChatAttachment[] = [];
      for (const file of pendingUploadFiles) {
        const uploaded = await uploadFileToPersonalDrive(file);
        uploadedAttachments.push({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: uploaded.name,
          mimeType: uploaded.mimeType,
          size: uploaded.size,
          url: uploaded.webViewLink,
          driveFileId: uploaded.id,
          thumbnailUrl: uploaded.thumbnailLink,
          source: 'GOOGLE_DRIVE_UPLOAD',
        });
      }
      setPendingAttachments(prev => [...prev, ...uploadedAttachments]);
      setPendingUploadFiles([]);
      setShowDriveUploadConfirm(false);
    } catch (err: any) {
      setDriveError(
        err?.message || 'Could not upload file to personal Google Drive.'
      );
    } finally {
      setIsUploadingDrive(false);
    }
  };

  const handleOpenDrivePicker = async (queryText?: string) => {
    setShowAttachmentSourceModal(false);
    setShowDrivePickerModal(true);
    setIsLoadingDrive(true);
    setDriveError(null);
    try {
      const files = await listPersonalDriveFiles(queryText);
      setDriveFiles(files);
    } catch (err: any) {
      setDriveError(
        err?.message || 'Connect your personal Google Drive to pick files.'
      );
    } finally {
      setIsLoadingDrive(false);
    }
  };

  // Helper: map mentionable members for ClassicChatComposer
  const chatMentionOptions = useMemo<ClassicChatMentionOption[]>(() => {
    const pool =
      activeConversation && activeConversation.participantIds.length > 0
        ? activeMembers.filter(m => activeConversation.participantIds.includes(m.id))
        : signedInMembers.length > 0
        ? signedInMembers
        : activeMembers;
    return pool.slice(0, 40).map(m => ({
      id: m.id,
      name: m.name,
      roleLabel: m.churchTitle || m.churchTitles?.[0] || m.membershipStatus || 'Member',
      photoUrl: m.photoUrl,
    }));
  }, [activeConversation, activeMembers, signedInMembers]);

  const renderEmbeddedCard = (card: ChatEmbeddedCard, clickable = true) => {
    const iconMap: Record<string, React.ReactNode> = {
      TASK: (
        <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
      ),
      APPOINTMENT: (
        <Calendar className="w-4 h-4 text-purple-600 dark:text-purple-400" />
      ),
      FORM: <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
      GROUP_TEAM: (
        <Boxes className="w-4 h-4 text-amber-600 dark:text-amber-400" />
      ),
      GROUP: <Boxes className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      TEAM: <Crown className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
      PRAYER_REQUEST: (
        <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400" />
      ),
      MEMBER: (
        <Users className="w-4 h-4 text-teal-600 dark:text-teal-400" />
      ),
    };
    const labelMap: Record<string, string> = {
      TASK: 'Ministry Task',
      APPOINTMENT: 'Pastoral Care & Appointment',
      FORM: 'Church Form',
      GROUP_TEAM: 'Group / Team',
      GROUP: 'Group',
      TEAM: 'Ministry Team',
      PRAYER_REQUEST: 'Prayer Request',
      MEMBER: 'Member Contact',
    };

    return (
      <div
        onClick={e => {
          if (!clickable) return;
          e.stopPropagation();
          setViewingEmbeddedCard(card);
        }}
        
        className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 p-3.5 rounded-2xl border shadow-xs space-y-1.5 text-left transition-all ${
          clickable
            ? 'hover:border-[var(--app-cta)] cursor-pointer'
            : ''
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {iconMap[card.kind] || iconMap.TASK}
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              {labelMap[card.kind] || card.kind}
            </span>
          </div>
          {card.statusBadge && (
            <ClassicStatusBadge label={card.statusBadge} tone="active" />
          )}
        </div>
        <p className="text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white">
          {card.title}
        </p>
        {(card.metaPrimary || card.metaSecondary) && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-velaza-700 dark:text-neutral-300">
            {card.metaPrimary && <span>{card.metaPrimary}</span>}
            {card.metaSecondary && <span>• {card.metaSecondary}</span>}
          </div>
        )}
        {clickable && (
          <div className="pt-1 flex items-center justify-end">
            <span className="text-[11px] font-semibold text-[var(--app-cta)]">
              Tap to view details →
            </span>
          </div>
        )}
      </div>
    );
  };

  // Compute which members in the active Group/Team have signed in & messaged (#22)
  const activeParticipantStatuses = useMemo(() => {
    if (!activeConversation) return [];
    const senderIdsInConv = new Set(
      activeConversation.messages.map(m => m.senderId)
    );
    const senderNamesInConv = new Set(
      activeConversation.messages.map(m => m.senderName.toLowerCase())
    );
    return (activeConversation.participantIds || [])
      .map(id => activeMembers.find(m => m.id === id))
      .filter((m): m is Member => Boolean(m))
      .map(m => ({
        member: m,
        isSignedIn: signedInIds.has(m.id),
        hasMessaged:
          senderIdsInConv.has(m.id) ||
          senderNamesInConv.has(m.name.toLowerCase()),
      }));
  }, [activeConversation, activeMembers, signedInIds]);

  const bubbleMessages = useMemo<ClassicChatBubbleMessage[]>(() => {
    if (!activeConversation) return [];
    const out: ClassicChatBubbleMessage[] = [];
    let lastDate = '';
    activeConversation.messages.forEach(msg => {
      const msgDate = (msg.createdAt || '').slice(0, 10);
      if (msgDate && msgDate !== lastDate) {
        lastDate = msgDate;
        out.push({
          id: `sys_date_${msgDate}`,
          senderId: 'system',
          senderName: 'System',
          text: formatGlobalDate(msgDate),
          timestamp: '',
          isOwn: false,
          isSystem: true,
          systemVariant: 'divider',
        });
      }
      const isMe =
        msg.senderId === currentUserId ||
        msg.senderName === currentUserName;
      const senderMember = activeMembers.find(
        m => m.id === msg.senderId || m.name === msg.senderName
      );
      const isOnlyCard =
        Boolean(msg.embeddedCard) &&
        !msg.text &&
        !msg.replyToSnippet &&
        !(msg.attachments && msg.attachments.length > 0);

      out.push({
        id: msg.id,
        senderId: msg.senderId,
        senderName: msg.senderName,
        senderPhotoUrl: senderMember?.photoUrl,
        text: msg.text,
        timestamp: formatGlobalTime((msg.createdAt || '').slice(11, 16)),
        isOwn: isMe,
        status: msg.deliveryStatus || 'read',
        reactions: msg.reactions,
        replyToSender: msg.replyToSenderName,
        replyToPreview: msg.replyToSnippet || msg.replyToPreview,
        ghost: isOnlyCard,
        attachments: msg.attachments?.map<ClassicChatAttachmentItem>(att => ({
          id: att.id,
          name: att.name,
          type: att.mimeType?.startsWith('image/') ? 'image' : 'file',
          url: att.url || att.webViewLink,
          sizeLabel: att.size
            ? `${Math.max(1, Math.round(att.size / 1024))} KB`
            : undefined,
        })),
        customContent: msg.embeddedCard
          ? renderEmbeddedCard(msg.embeddedCard, true)
          : undefined,
      });
    });
    return out;
  }, [activeConversation, currentUserId, currentUserName, activeMembers]);

  // If inside a fixed Group or Team Overview and In-App Chat is turned OFF by admin (#21)
  if (fixedConversationType && fixedEntityId && fixedChatEnabled === false) {
    return (
      <div
        
        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border p-6 sm:p-8 text-center space-y-4"
      >
        <div
          
          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-12 h-12 rounded-2xl border text-velaza-700 dark:text-neutral-300 flex items-center justify-center mx-auto"
        >
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white">
            In-App Chat is Turned Off for {fixedEntityTitle || 'This Group'}
          </h3>
          <p className="text-xs text-velaza-500 dark:text-neutral-400">
            Members cannot access In-App Chat for this{' '}
            {fixedConversationType === 'GROUP' ? 'group' : 'team'} until an
            administrator turns it on.
          </p>
        </div>
        {currentUserRole === 'ADMIN' && onToggleFixedChatEnabled && (
          <ClassicCoreButton
            type="button"
            variant="primary"
            size="md"
            iconLeft={<Unlock className="w-4 h-4" />}
            onClick={() => onToggleFixedChatEnabled(true)}
          >
            Turn On In-App Chat
          </ClassicCoreButton>
        )}
      </div>
    );
  }

  const selectedActionMessage = activeConversation?.messages.find(
    m => m.id === selectedActionMsgId
  );
  const pinnedMessage = activeConversation?.pinnedMessageId
    ? activeConversation.messages.find(
        m => m.id === activeConversation.pinnedMessageId
      )
    : undefined;

  const chatMainWorkspace = (
    <div
      className={`${ isFullScreen ? 'bg-velaza-50/70 dark:bg-neutral-950/60 fixed inset-x-0 bottom-0 top-[calc(max(0.5rem,env(safe-area-inset-top,0px))+2.85rem)] xl:top-0 xl:left-72 z-[45] p-2 sm:p-3 md:p-4 flex flex-col border-t xl:border-t-0 border-velaza-200 dark:border-neutral-800'
          : 'space-y-2 pb-2'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleSelectLocalFiles}
      />

      <div
        ref={splitContainerRef}
        style={
          !isFullScreen && keyboardOffset > 0
            ? {
                height: `calc(100dvh - ${
                  keyboardOffset + (fixedConversationType ? 132 : 96)
                }px)`,
                minHeight: '280px',
              }
            : undefined
        }
        className={`flex flex-col md:flex-row ${
          fixedConversationType ? 'gap-3' : 'gap-0'
        } ${
          isFullScreen
            ? 'flex-1 min-h-0'
            : fixedConversationType
            ? 'h-[calc(100dvh-252px)] sm:h-[calc(100dvh-200px)] min-h-[380px]'
            : 'h-[calc(100dvh-215px)] sm:h-[calc(100dvh-150px)] min-h-[380px]'
        } ${isResizingPanes ? 'select-none cursor-col-resize' : ''}`}
      >
        {/* LEFT SIDEBAR: CONVERSATION LIST */}
        {!fixedConversationType && (
          <div
            style={{ width: typeof window !== 'undefined' && window.innerWidth >= 768 ? `${leftPaneWidthPercent}%` : undefined }} className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 w-full md:shrink-0 rounded-2xl border flex flex-col overflow-hidden ${
              mobileShowThread ? 'hidden md:flex' : 'flex h-full'
            }`}
          >
            {/* Sidebar Header */}
            <div
              
              className="border-velaza-200 dark:border-neutral-800 p-3.5 border-b space-y-2.5 shrink-0"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    style={{
                      backgroundColor: 'var(--app-tint-soft)',
                      color: 'var(--app-cta)',
                    }}
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-velaza-900 dark:text-white">
                    Chat
                  </h3>
                </div>

                <div className="flex items-center gap-1.5">
                  <ClassicIconButton
                    type="button"
                    variant={isSearchOpen || chatSearch ? 'primary' : 'surface'}
                    size="sm"
                    aria-label="Search chats"
                    title="Search chats"
                    icon={<Search className="w-3.5 h-3.5" />}
                    onClick={() => {
                      setIsSearchOpen(prev => {
                        if (prev) setChatSearch('');
                        return !prev;
                      });
                    }}
                  />

                  <ClassicIconButton
                    type="button"
                    variant={isFullScreen ? 'primary' : 'surface'}
                    size="sm"
                    aria-label={isFullScreen ? 'Exit Full Screen' : 'Full Screen Chat'}
                    title={isFullScreen ? 'Exit Full Screen' : 'Full Screen Chat'}
                    icon={
                      isFullScreen ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )
                    }
                    onClick={() => setIsFullScreen(prev => !prev)}
                  />

                  <ClassicCoreButton
                    type="button"
                    variant="primary"
                    size="sm"
                    iconLeft={<Plus className="w-3.5 h-3.5" />}
                    onClick={() => setShowNewDirectModal(true)}
                  >
                    New Chat
                  </ClassicCoreButton>
                </div>
              </div>

              {/* Collapsible Search Box */}
              {isSearchOpen && (
                <div className="animate-fade-in pt-0.5">
                  <ClassicValidatedInput
                    autoFocus
                    iconLeft={<Search className="w-3.5 h-3.5" />}
                    value={chatSearch}
                    onChange={e => setChatSearch(e.target.value)}
                    onClear={() => setChatSearch('')}
                    placeholder="Search chats or messages..."
                  />
                </div>
              )}

              {/* Scroll-Reactive Underline Filter Bar */}
              <div
                className={`transition-all duration-200 ease-out overflow-hidden ${
                  showFilterBar
                    ? 'max-h-14 opacity-100 mt-1'
                    : 'max-h-0 opacity-0 mt-0'
                }`}
              >
                <ClassicUnderlineTabList
                  layout="fill"
                  layoutId="inAppChatFilterTabs"
                  ariaLabel="Filter conversations"
                  activeTabId={chatFilterType}
                  onSelect={val =>
                    setChatFilterType(val as 'RECENT' | 'PEOPLE' | 'GROUPS_TEAMS')
                  }
                  tabs={[
                    { id: 'RECENT', label: 'Recent' },
                    { id: 'PEOPLE', label: 'People' },
                    { id: 'GROUPS_TEAMS', label: 'Groups & Teams' },
                  ]}
                />
              </div>
            </div>

            {/* Conversation List */}
            <div
              onScroll={handleScrollReactiveFilter}
              className="flex-1 overflow-y-auto divide-y divide-velaza-100 dark:divide-neutral-800 custom-scrollbar"
            >
              {chatFilterType === 'PEOPLE' && (
                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 px-3.5 py-2 flex items-center justify-between"
                >
                  <span className="text-[11px] font-semibold text-velaza-700 dark:text-neutral-300 tabular-nums">
                    Signed-In Members ({signedInMembers.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewDirectModal(true)}
                    className="text-[11px] font-semibold text-[var(--app-cta)] hover:underline cursor-pointer"
                  >
                    + Message Person
                  </button>
                </div>
              )}

              {filteredConversations.map(conv => {
                const isSelected = activeConversation?.id === conv.id;
                const lastMsg = conv.messages[conv.messages.length - 1];
                const directMember =
                  conv.type === 'DIRECT' && conv.linkedEntityId
                    ? activeMembers.find(m => m.id === conv.linkedEntityId)
                    : undefined;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full p-3.5 flex items-start gap-3 text-left transition-colors cursor-pointer ${isSelected ? 'bg-velaza-100/80 dark:bg-neutral-800' : 'hover:bg-velaza-100/70 dark:hover:bg-neutral-800'}`}
                  >
                    {conv.type === 'DIRECT' ? (
                      <ClassicAvatar
                        src={directMember?.photoUrl}
                        name={conv.title}
                        size="md"
                      />
                    ) : conv.type === 'GROUP' &&
                      conv.linkedEntityId &&
                      groupPhotoMap.get(conv.linkedEntityId) ? (
                      <img
                        src={groupPhotoMap.get(conv.linkedEntityId)}
                        alt={conv.title}
                        className="w-9 h-9 rounded-full object-cover shrink-0 border border-velaza-200 dark:border-neutral-800"
                      />
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          conv.type === 'GROUP'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {conv.type === 'GROUP' ? (
                          <Users className="w-4 h-4" />
                        ) : (
                          <Crown className="w-4 h-4" />
                        )}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs sm:text-[13px] font-semibold text-velaza-900 dark:text-white truncate inline-flex items-center gap-1.5">
                          <span className="truncate">{conv.title}</span>
                          {conv.isPinned && (
                            <Pin className="w-3 h-3 text-[var(--app-cta)] shrink-0" />
                          )}
                        </span>
                        {lastMsg && (
                          <span className="text-[10.5px] text-velaza-500 dark:text-neutral-400 tabular-nums shrink-0">
                            {formatGlobalTime(lastMsg.createdAt.slice(11, 16))}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                          {lastMsg
                            ? `${lastMsg.senderName}: ${
                                lastMsg.text ||
                                (lastMsg.embeddedCard
                                  ? `[${lastMsg.embeddedCard.title}]`
                                  : 'Attachment')
                              }`
                            : conv.leadersOnlyMessaging
                            ? 'Leaders-only announcements'
                            : 'Tap to start chatting'}
                        </p>
                        {conv.leadersOnlyMessaging && (
                          <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}

              {filteredConversations.length === 0 && (
                <div className="p-8 text-center">
                  <p className="text-xs font-medium text-velaza-500 dark:text-neutral-400">
                    {chatFilterType === 'GROUPS_TEAMS'
                      ? 'No Groups or Teams have In-App Chat turned on yet.'
                      : chatFilterType === 'PEOPLE'
                      ? 'No direct chats with signed-in members yet.'
                      : 'No recent conversations found.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* DRAGGABLE CENTER RESIZE HANDLE */}
        {!fixedConversationType && (
          <div
            onMouseDown={e => {
              e.preventDefault();
              setIsResizingPanes(true);
            }}
            title="Drag left or right to resize chat panels"
            className="hidden md:flex w-3 shrink-0 items-center justify-center cursor-col-resize group select-none"
          >
            <div
              className={`w-1 h-14 rounded-full transition-all ${
                isResizingPanes
                  ? 'bg-[var(--app-cta)] h-24'
                  : 'bg-velaza-200 dark:bg-neutral-700 group-hover:bg-[var(--app-cta)] group-hover:h-20'
              }`}
            />
          </div>
        )}

        {/* RIGHT PANE: MESSAGE THREAD */}
        <div
          style={!fixedConversationType && !isFullScreen && mobileShowThread && keyboardOffset > 0 ? { bottom: `${keyboardOffset}px` } : undefined} className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 flex-1 min-w-0 rounded-2xl border flex flex-col overflow-hidden ${
            !fixedConversationType && !mobileShowThread
              ? 'hidden md:flex'
              : !fixedConversationType && mobileShowThread && !isFullScreen
              ? 'fixed inset-x-0 top-[calc(max(0.5rem,env(safe-area-inset-top,0px))+2.85rem)] bottom-0 z-[45] rounded-t-2xl rounded-b-none pb-[max(4px,env(safe-area-inset-bottom,0px))] md:p-0 md:static md:z-auto md:rounded-2xl flex'
              : 'flex h-full'
          }`}
        >
          {activeConversation ? (
            <>
              {/* Thread Header */}
              <div
                
                className="border-velaza-200 dark:border-neutral-800 px-3.5 py-3 sm:p-3.5 border-b flex items-center justify-between gap-2 shrink-0"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  {!fixedConversationType && (
                    <ClassicIconButton
                      type="button"
                      variant="surface"
                      size="sm"
                      aria-label="Back to chats"
                      icon={<ArrowLeft className="w-4 h-4" />}
                      onClick={() => {
                        setSelectedActionMsgId(null);
                        setMobileShowThread(false);
                      }}
                      className="md:hidden shrink-0"
                    />
                  )}
                  {activeConversation.type === 'GROUP' &&
                  activeConversation.linkedEntityId &&
                  groupPhotoMap.get(activeConversation.linkedEntityId) ? (
                    <img
                      src={groupPhotoMap.get(activeConversation.linkedEntityId)}
                      alt={activeConversation.title}
                      className="w-9 h-9 rounded-full object-cover shrink-0 border border-velaza-200 dark:border-neutral-800"
                    />
                  ) : (
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        activeConversation.type === 'GROUP'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : activeConversation.type === 'TEAM'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-[var(--app-tint-soft)] text-[var(--app-cta)]'
                      }`}
                    >
                      {activeConversation.type === 'GROUP' ? (
                        <Users className="w-4 h-4" />
                      ) : activeConversation.type === 'TEAM' ? (
                        <Crown className="w-4 h-4" />
                      ) : (
                        <User className="w-4 h-4" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white truncate">
                        {activeConversation.title}
                      </h3>
                      {activeConversation.isPinned && (
                        <Pin className="w-3.5 h-3.5 text-[var(--app-cta)] shrink-0" />
                      )}
                      {activeConversation.leadersOnlyMessaging && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 shrink-0">
                          <Lock className="w-2.5 h-2.5" />
                          <span className="hidden sm:inline">Leaders Only</span>
                        </span>
                      )}
                    </div>
                    {(activeConversation.type === 'GROUP' ||
                      activeConversation.type === 'TEAM') && (
                      <button
                        type="button"
                        onClick={() => setShowParticipantsModal(true)}
                        className="hidden sm:flex text-[11px] font-medium text-velaza-700 dark:text-neutral-300 hover:text-[var(--app-cta)] hover:underline items-center gap-1 cursor-pointer tabular-nums mt-0.5"
                      >
                        <UserCheck className="w-3 h-3" />
                        <span>
                          {
                            activeParticipantStatuses.filter(p => p.isSignedIn)
                              .length
                          }{' '}
                          signed in ·{' '}
                          {
                            activeParticipantStatuses.filter(p => p.hasMessaged)
                              .length
                          }{' '}
                          messaged (View members)
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Top Header Right Area */}
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  {selectedActionMessage && (
                    <div
                      
                      className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-700 flex items-center gap-0.5 px-1.5 py-0.5 rounded-xl border animate-fade-in"
                    >
                      <ClassicIconButton
                        variant="ghost"
                        size="sm"
                        aria-label="Reply"
                        title="Reply"
                        icon={<Reply className="w-3.5 h-3.5" />}
                        onClick={() => {
                          setReplyingTo(selectedActionMessage);
                          setSelectedActionMsgId(null);
                        }}
                      />
                      <ClassicIconButton
                        variant={
                          activeConversation.pinnedMessageId ===
                          selectedActionMessage.id
                            ? 'primary'
                            : 'ghost'
                        }
                        size="sm"
                        aria-label="Pin or Unpin message"
                        title={
                          activeConversation.pinnedMessageId ===
                          selectedActionMessage.id
                            ? 'Unpin Message'
                            : 'Pin Message'
                        }
                        icon={<Pin className="w-3.5 h-3.5" />}
                        onClick={() => handleTogglePinMessage(selectedActionMessage)}
                      />
                      <ClassicIconButton
                        variant="ghost"
                        size="sm"
                        aria-label="Share or forward message"
                        title="Share / Forward Message"
                        icon={<Share2 className="w-3.5 h-3.5" />}
                        onClick={() => setShareModalMsg(selectedActionMessage)}
                      />
                      <ClassicIconButton
                        variant="ghost"
                        size="sm"
                        aria-label="Delete message"
                        title="Delete Message"
                        icon={<Trash2 className="w-3.5 h-3.5 text-red-500" />}
                        onClick={() => {
                          setConfirmDeleteMsg(selectedActionMessage);
                          setSelectedActionMsgId(null);
                        }}
                      />
                      <ClassicIconButton
                        variant="ghost"
                        size="sm"
                        aria-label="Clear selection"
                        icon={<X className="w-3.5 h-3.5" />}
                        onClick={() => setSelectedActionMsgId(null)}
                      />
                    </div>
                  )}

                  <ClassicIconButton
                    type="button"
                    variant="surface"
                    size="sm"
                    aria-label={isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
                    title={isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
                    icon={
                      isFullScreen ? (
                        <Minimize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )
                    }
                    onClick={() => setIsFullScreen(prev => !prev)}
                  />

                  <ClassicDropdownMenu
                    mobileTitle={activeConversation.title}
                    trigger={({ toggle }) => (
                      <ClassicIconButton
                        variant="surface"
                        size="sm"
                        aria-label="Conversation options"
                        icon={<MoreHorizontal className="w-4 h-4" />}
                        onClick={toggle}
                      />
                    )}
                    sections={[
                      {
                        id: 'thread-ops',
                        items: [
                          {
                            id: 'pin-conv',
                            label: activeConversation.isPinned
                              ? 'Unpin Conversation'
                              : 'Pin Conversation',
                            icon: <Pin className="w-4 h-4" />,
                            onClick: () =>
                              handleTogglePinConversation(activeConversation),
                          },
                          ...(activeConversation.type === 'GROUP' ||
                          activeConversation.type === 'TEAM'
                            ? [
                                {
                                  id: 'leaders-only',
                                  label: activeConversation.leadersOnlyMessaging
                                    ? 'Switch to Open Chat (All Members)'
                                    : 'Switch to Leaders-Only Chat',
                                  icon: activeConversation.leadersOnlyMessaging ? (
                                    <Unlock className="w-4 h-4" />
                                  ) : (
                                    <Lock className="w-4 h-4" />
                                  ),
                                  onClick: handleToggleLeadersOnly,
                                },
                                {
                                  id: 'view-members',
                                  label: `View Members · ${
                                    activeParticipantStatuses.filter(p => p.isSignedIn)
                                      .length
                                  } signed in · ${
                                    activeParticipantStatuses.filter(p => p.hasMessaged)
                                      .length
                                  } messaged`,
                                  icon: <UserCheck className="w-4 h-4" />,
                                  onClick: () => setShowParticipantsModal(true),
                                },
                              ]
                            : []),
                          ...(currentUserRole === 'ADMIN' &&
                          fixedConversationType &&
                          onToggleFixedChatEnabled
                            ? [
                                {
                                  id: 'disable-chat',
                                  label: 'Turn Off In-App Chat for Group/Team',
                                  icon: <Lock className="w-4 h-4" />,
                                  destructive: true,
                                  onClick: () => onToggleFixedChatEnabled(false),
                                },
                              ]
                            : []),
                        ],
                      },
                    ]}
                  />
                </div>
              </div>

              {/* Pinned Message Banner */}
              {pinnedMessage && (
                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-3.5 py-2 border-b flex items-center justify-between gap-2 text-xs shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedActionMsgId(pinnedMessage.id)}
                    className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                  >
                    <Pin className="w-3.5 h-3.5 text-[var(--app-cta)] shrink-0" />
                    <span className="font-semibold text-velaza-900 dark:text-white shrink-0">
                      Pinned:
                    </span>
                    <span className="text-velaza-700 dark:text-neutral-300 truncate">
                      {pinnedMessage.text ||
                        pinnedMessage.embeddedCard?.title ||
                        'Attachment'}
                    </span>
                  </button>
                  <ClassicIconButton
                    variant="ghost"
                    size="sm"
                    aria-label="Unpin message"
                    icon={<X className="w-3.5 h-3.5" />}
                    onClick={() => handleTogglePinMessage(pinnedMessage)}
                  />
                </div>
              )}

              {/* Messages Canvas & Floating Composer over White Light / Adaptive Dark Canvas */}
              <div className="relative flex-1 min-h-0 flex flex-col bg-white dark:bg-[#141416]">
                <div className="relative flex-1 min-h-0 flex flex-col">
                  <div
                    ref={messagesScrollContainerRef}
                    onScroll={e => {
                      const el = e.currentTarget;
                      const distFromBottom =
                        el.scrollHeight - el.scrollTop - el.clientHeight;
                      setShowScrollBottomBtn(distFromBottom > 140);
                    }}
                    className="flex-1 overflow-y-auto px-3 sm:px-5 pt-3 pb-2 custom-scrollbar"
                  >
                    <ClassicChatMessageList
                      messages={bubbleMessages}
                      currentUserId={currentUserId}
                      onReact={handleToggleReaction}
                      onReply={b => {
                        const orig = activeConversation.messages.find(
                          m => m.id === b.id
                        );
                        if (orig) setReplyingTo(orig);
                      }}
                      onDeleteMessage={id => {
                        const orig = activeConversation.messages.find(
                          m => m.id === id
                        );
                        if (orig) setConfirmDeleteMsg(orig);
                      }}
                      onAttachmentClick={att => setPreviewAttachment(att)}
                      emptyState={
                        <div className="h-full flex items-center justify-center">
                          <ClassicEmptyState
                            icon={<MessageSquare className="w-6 h-6" />}
                            title={activeConversation.title}
                            description="Start the conversation — mention members with @ or share tasks, appointments, or prayer requests."
                          />
                        </div>
                      }
                    />
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Floating Scroll-to-Bottom Pill */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center z-20">
                    <div className="pointer-events-auto">
                      <ClassicChatScrollButton
                        visible={showScrollBottomBtn}
                        label="Jump to latest"
                        onClick={() => {
                          const el = messagesScrollContainerRef.current;
                          if (el) {
                            el.scrollTo({
                              top: el.scrollHeight,
                              behavior: 'smooth',
                            });
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Floating Compact Centered Composer (No Outer Rectangle Tray) */}
                <div className="shrink-0 px-2.5 pb-2.5 pt-1 sm:px-5 sm:pb-3.5 pointer-events-none">
                  <div
                    ref={plusMenuRef}
                    className="max-w-2xl mx-auto w-full space-y-2 pointer-events-auto relative"
                  >
                    {pendingCard && (
                      <div className="relative">
                        {renderEmbeddedCard(pendingCard)}
                        <button
                          type="button"
                          onClick={() => setPendingCard(null)}
                          aria-label="Remove shared card"
                          className="absolute top-2 right-2 p-1 rounded-lg bg-red-500 text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* Share Church Item Popover — Anchored cleanly above composer */}
                    {showPlusMenu && (
                      <div
                        onMouseDown={e => e.stopPropagation()}
                        onTouchStart={e => e.stopPropagation()}
                        
                        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute bottom-full mb-2 left-0 z-50 w-64 max-w-[calc(100vw-2rem)] max-h-[min(320px,50dvh)] overflow-y-auto custom-scrollbar rounded-2xl border shadow-2xl p-1.5 space-y-0.5 animate-fade-in"
                      >
                        <div
                          
                          className="border-velaza-200 dark:border-neutral-800 px-2.5 py-1.5 mb-0.5 border-b flex items-center justify-between text-[11px] font-semibold text-velaza-500 dark:text-neutral-400"
                        >
                          <span>Share Church Item</span>
                          <button
                            type="button"
                            onClick={() => setShowPlusMenu(false)}
                            aria-label="Close share menu"
                            className="p-0.5 rounded text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCardModal('TASK');
                            setShowPlusMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="truncate">Task</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCardModal('APPOINTMENT');
                            setShowPlusMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <Calendar className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                          <span className="truncate">Pastoral Care &amp; Appointment</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCardModal('FORM');
                            setShowPlusMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                          <span className="truncate">Form</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCardModal('GROUP');
                            setShowPlusMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <Boxes className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span className="truncate">Group</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCardModal('TEAM');
                            setShowPlusMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <Crown className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          <span className="truncate">Team</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCardModal('PRAYER_REQUEST');
                            setShowPlusMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                          <span className="truncate">Prayer Request</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCardModal('MEMBER');
                            setShowPlusMenu(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-xs font-semibold text-velaza-900 dark:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <Users className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                          <span className="truncate">Member Contact</span>
                        </button>
                      </div>
                    )}

                    {!canSendMessage ? (
                      <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center justify-center gap-1.5">
                        <Lock className="w-3.5 h-3.5" />
                        <span>
                          Only group or team leaders can send messages in this chat.
                        </span>
                      </div>
                    ) : (
                      <ClassicChatComposer
                        value={messageInput}
                        onChange={setMessageInput}
                        onSend={() => handleSendMessage()}
                        placeholder="Type a message or @ to mention..."
                        elevation="elevated"
                        mentionOptions={chatMentionOptions}
                        attachments={pendingAttachments.map(att => ({
                          id: att.id,
                          name: att.name,
                          type: att.mimeType?.startsWith('image/') ? 'image' : 'file',
                          url: att.url,
                          sizeLabel: att.size
                            ? `${Math.max(1, Math.round(att.size / 1024))} KB`
                            : undefined,
                        }))}
                        onAddFiles={handleDirectAttachFiles}
                        onRemoveAttachment={id =>
                          setPendingAttachments(prev => prev.filter(p => p.id !== id))
                        }
                        replyTo={
                          replyingTo
                            ? {
                                senderName: replyingTo.senderName,
                                text:
                                  replyingTo.text ||
                                  replyingTo.embeddedCard?.title ||
                                  'Attachment',
                              }
                            : null
                        }
                        onCancelReply={() => setReplyingTo(null)}
                        validation={composerValidation}
                        enableDictation={true}
                        mobileToolItems={[
                          {
                            id: 'share-church-item',
                            label: 'Share Church Item',
                            icon: <Plus className="w-4 h-4 text-[var(--app-cta)]" />,
                            onClick: () => setShowPlusMenu(prev => !prev),
                          },
                          {
                            id: 'google-drive',
                            label: 'Choose from Google Drive',
                            icon: (
                              <HardDrive className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            ),
                            onClick: () => setShowAttachmentSourceModal(true),
                          },
                        ]}
                        footerLeftSlot={
                          <div className="flex items-center gap-1">
                            {/* + Share Church Item Popover Trigger (Desktop) */}
                            <button
                              type="button"
                              onClick={() => setShowPlusMenu(prev => !prev)}
                              title="Share Church Item"
                              aria-label="Share Church Item"
                              aria-expanded={showPlusMenu}
                              className="h-8 px-2 rounded-full text-velaza-700 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] inline-flex items-center gap-1 text-[11.5px] font-medium transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Share Item</span>
                            </button>

                            {/* Google Drive / Source Attachment Modal Trigger */}
                            <button
                              type="button"
                              onClick={() => setShowAttachmentSourceModal(true)}
                              title="Choose from Google Drive"
                              aria-label="Choose from Google Drive"
                              className="h-8 px-2 rounded-full text-velaza-700 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] inline-flex items-center gap-1 text-[11.5px] font-medium transition-colors cursor-pointer"
                            >
                              <HardDrive className="w-3.5 h-3.5" />
                              <span>Drive</span>
                            </button>
                          </div>
                        }
                      />
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <ClassicEmptyState
                icon={<MessageSquare className="w-6 h-6" />}
                title="Select a conversation"
                description="Choose a member, group, or ministry team from the left to begin messaging."
              />
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================
          PORTAL MODALS (Full-Screen Blackout Backdrops per #11)
      =================================================================== */}

      {/* 1. NEW DIRECT CHAT MODAL (Signed-In Members Only) */}
      {showNewDirectModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => {
              setShowNewDirectModal(false);
              setShowManageSignedInInModal(false);
            }}
            className="fixed inset-0 z-[230] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-md w-full p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                  New Direct Chat
                </h3>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => {
                    setShowNewDirectModal(false);
                    setShowManageSignedInInModal(false);
                  }}
                />
              </div>

              <ClassicValidatedInput
                iconLeft={<Search className="w-3.5 h-3.5" />}
                value={directMemberSearch}
                onChange={e => setDirectMemberSearch(e.target.value)}
                onClear={directMemberSearch ? () => setDirectMemberSearch('') : undefined}
                placeholder="Search signed-in member by name or phone..."
              />

              {currentUserRole === 'ADMIN' && (
                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 flex items-center justify-between px-3 py-2 rounded-xl border"
                >
                  <span className="text-[11px] font-semibold text-velaza-700 dark:text-neutral-300 tabular-nums">
                    {signedInMembers.length} of {activeMembers.length} members signed in
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setShowManageSignedInInModal(prev => !prev)
                    }
                    className="text-[11px] font-semibold text-[var(--app-cta)] hover:underline cursor-pointer"
                  >
                    {showManageSignedInInModal
                      ? 'Show Signed-In Only'
                      : 'Manage Signed-In Status'}
                  </button>
                </div>
              )}

              <div className="max-h-64 overflow-y-auto space-y-1.5">
                {showManageSignedInInModal ? (
                  activeMembers
                    .filter(m => {
                      if (!directMemberSearch.trim()) return true;
                      const q = directMemberSearch.toLowerCase();
                      return (
                        m.name.toLowerCase().includes(q) ||
                        (m.mobile || '').toLowerCase().includes(q)
                      );
                    })
                    .map(m => {
                      const isSigned = signedInIds.has(m.id);
                      return (
                        <div
                          key={m.id}
                          
                          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full flex items-center justify-between px-3 py-2 rounded-xl border"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ClassicAvatar src={m.photoUrl} name={m.name} size="sm" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                                {m.name}
                              </p>
                              {m.mobile && (
                                <p className="text-[10px] font-mono text-velaza-500 dark:text-neutral-400 tabular-nums">
                                  {formatPhoneWithDialCode(m.mobile)}
                                </p>
                              )}
                            </div>
                          </div>
                          <ClassicCoreButton
                            variant={isSigned ? 'primary' : 'surface'}
                            size="sm"
                            onClick={() => {
                              const next = toggleMemberSignedInAppStatus(
                                m.id,
                                members,
                                onUpdateMember
                              );
                              setSignedInIds(next);
                            }}
                          >
                            {isSigned ? 'Signed In' : 'Mark Signed In'}
                          </ClassicCoreButton>
                        </div>
                      );
                    })
                ) : signedInMembers.length === 0 ? (
                  <div className="py-8 text-center space-y-2.5">
                    <p className="text-xs font-semibold text-velaza-500 dark:text-neutral-400">
                      No members have signed in to the church app yet.
                    </p>
                    {currentUserRole === 'ADMIN' && (
                      <ClassicCoreButton
                        variant="primary"
                        size="sm"
                        onClick={() => setShowManageSignedInInModal(true)}
                      >
                        Mark Members as Signed In
                      </ClassicCoreButton>
                    )}
                  </div>
                ) : (
                  signedInMembers
                    .filter(m => {
                      if (!directMemberSearch.trim()) return true;
                      const q = directMemberSearch.toLowerCase();
                      return (
                        m.name.toLowerCase().includes(q) ||
                        (m.mobile || '').toLowerCase().includes(q)
                      );
                    })
                    .map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleStartDirectChat(m)}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full flex items-center justify-between px-3 py-2.5 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ClassicAvatar src={m.photoUrl} name={m.name} size="sm" />
                          <div className="min-w-0">
                            <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate block">
                              {m.name}
                            </span>
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                              Signed in to Church App
                            </span>
                          </div>
                        </div>
                        <MessageSquare className="w-4 h-4 text-velaza-500 dark:text-neutral-400 shrink-0" />
                      </button>
                    ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 2. ATTACHMENT SOURCE MODAL */}
      {showAttachmentSourceModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => {
              setShowAttachmentSourceModal(false);
              setFileSizeError(null);
            }}
            className="fixed inset-0 z-[230] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-sm w-full p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                    Attach File
                  </h3>
                  <span
                    
                    className="bg-velaza-100/80 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 px-2 py-0.5 rounded-md text-[10px] font-semibold"
                  >
                    Max 5 MB
                  </span>
                </div>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => {
                    setShowAttachmentSourceModal(false);
                    setFileSizeError(null);
                  }}
                />
              </div>

              {fileSizeError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {fileSizeError}
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[var(--app-cta)] text-[var(--app-cta-fg)] flex items-center justify-center shrink-0">
                      <UploadCloud className="w-4 h-4" />
                    </div>
                    <span className="text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white">
                      Upload File
                    </span>
                  </div>
                  <span className="text-[10px] font-medium text-velaza-500 dark:text-neutral-400">
                    Up to 5 MB
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenDrivePicker()}
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <HardDrive className="w-4 h-4" />
                    </div>
                    <span className="text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white">
                      Choose from Google Drive
                    </span>
                  </div>
                  <span className="text-[10px] font-medium text-velaza-500 dark:text-neutral-400">
                    Drive
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 3. ADD FILE CONFIRMATION MODAL */}
      {showDriveUploadConfirm &&
        pendingUploadFiles.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => {
              setShowDriveUploadConfirm(false);
              setPendingUploadFiles([]);
            }}
            className="fixed inset-0 z-[230] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-sm w-full p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                  Add File to Chat
                </h3>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => {
                    setShowDriveUploadConfirm(false);
                    setPendingUploadFiles([]);
                  }}
                />
              </div>

              {driveError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {driveError}
                </div>
              )}

              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {pendingUploadFiles.map((f, idx) => (
                  <div
                    key={idx}
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-2.5 rounded-xl border flex items-center justify-between text-xs"
                  >
                    <span className="font-semibold text-velaza-900 dark:text-white truncate">
                      {f.webkitRelativePath || f.name}
                    </span>
                    <span className="text-velaza-500 dark:text-neutral-400 shrink-0 ml-2 tabular-nums">
                      {Math.max(1, Math.round(f.size / 1024))} KB
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <ClassicCoreButton
                  variant="surface"
                  size="sm"
                  onClick={() => {
                    setShowDriveUploadConfirm(false);
                    setPendingUploadFiles([]);
                  }}
                >
                  Cancel
                </ClassicCoreButton>
                <ClassicCoreButton
                  variant="surface"
                  size="sm"
                  loading={isUploadingDrive}
                  iconLeft={<HardDrive className="w-3.5 h-3.5" />}
                  onClick={handleConfirmUploadToDrive}
                >
                  Save to Drive
                </ClassicCoreButton>
                <ClassicCoreButton
                  variant="primary"
                  size="sm"
                  onClick={handleAttachLocalWithoutDrive}
                >
                  Add File
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 4. PERSONAL GOOGLE DRIVE FILE PICKER MODAL */}
      {showDrivePickerModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setShowDrivePickerModal(false)}
            className="fixed inset-0 z-[230] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-lg w-full p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                  Personal Google Drive Files
                </h3>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setShowDrivePickerModal(false)}
                />
              </div>

              <div className="flex items-center gap-2">
                <ClassicValidatedInput
                  iconLeft={<Search className="w-3.5 h-3.5" />}
                  value={driveSearch}
                  onChange={e => setDriveSearch(e.target.value)}
                  onClear={driveSearch ? () => setDriveSearch('') : undefined}
                  placeholder="Search your Google Drive files..."
                />
                <ClassicCoreButton
                  variant="primary"
                  size="md"
                  onClick={() => handleOpenDrivePicker(driveSearch)}
                >
                  Search
                </ClassicCoreButton>
              </div>

              {driveError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {driveError}
                  </span>
                  <ClassicCoreButton
                    variant="primary"
                    size="sm"
                    onClick={async () => {
                      try {
                        await connectPersonalGoogleDrive();
                        await handleOpenDrivePicker(driveSearch);
                      } catch (e: any) {
                        setDriveError(
                          e?.message || 'Failed to connect Google Drive.'
                        );
                      }
                    }}
                  >
                    Connect Drive
                  </ClassicCoreButton>
                </div>
              )}

              <div className="max-h-64 overflow-y-auto space-y-1.5">
                {isLoadingDrive ? (
                  <p className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">
                    Loading files from your personal Google Drive...
                  </p>
                ) : driveFiles.length === 0 ? (
                  <p className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">
                    No files found in your Google Drive.
                  </p>
                ) : (
                  driveFiles.map(file => (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => {
                        setPendingAttachments(prev => [
                          ...prev,
                          {
                            id: `att_${Date.now()}_${file.id}`,
                            name: file.name,
                            mimeType: file.mimeType,
                            size: file.size,
                            url: file.webViewLink,
                            driveFileId: file.id,
                            thumbnailUrl: file.thumbnailLink,
                            source: 'GOOGLE_DRIVE_PICKER',
                          },
                        ]);
                        setShowDrivePickerModal(false);
                      }}
                      
                      className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full flex items-center justify-between p-2.5 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Paperclip className="w-4 h-4 text-[var(--app-cta)] shrink-0" />
                        <span className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                          {file.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[var(--app-cta)] shrink-0">
                        Attach
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 5. GROUP / TEAM SIGNED-IN & MESSAGED MEMBERS MODAL */}
      {showParticipantsModal &&
        activeConversation &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setShowParticipantsModal(false)}
            className="fixed inset-0 z-[230] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-md w-full p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white truncate pr-2">
                  {activeConversation.title} — Members
                </h3>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setShowParticipantsModal(false)}
                />
              </div>

              <div className="max-h-72 overflow-y-auto space-y-2">
                {activeParticipantStatuses.length === 0 ? (
                  <p className="py-6 text-center text-xs text-velaza-500 dark:text-neutral-400">
                    No members assigned to this group or team yet.
                  </p>
                ) : (
                  activeParticipantStatuses.map(
                    ({ member, isSignedIn, hasMessaged }) => (
                      <div
                        key={member.id}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ClassicAvatar
                            src={member.photoUrl}
                            name={member.name}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                              {member.name}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span
                                className={`text-[10px] font-semibold ${
                                  isSignedIn
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-velaza-500 dark:text-neutral-400'
                                }`}
                              >
                                {isSignedIn ? 'Signed In' : 'Not Signed In'}
                              </span>
                              <span className="text-velaza-500 dark:text-neutral-400">·</span>
                              <span
                                className={`text-[10px] font-semibold ${
                                  hasMessaged
                                    ? 'text-[var(--app-cta)]'
                                    : 'text-velaza-500 dark:text-neutral-400'
                                }`}
                              >
                                {hasMessaged ? 'Messaged' : 'No Messages Yet'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {currentUserRole === 'ADMIN' && (
                          <ClassicCoreButton
                            variant={isSignedIn ? 'primary' : 'surface'}
                            size="sm"
                            onClick={() => {
                              const next = toggleMemberSignedInAppStatus(
                                member.id,
                                members,
                                onUpdateMember
                              );
                              setSignedInIds(next);
                            }}
                          >
                            {isSignedIn ? 'Signed In' : 'Mark Signed In'}
                          </ClassicCoreButton>
                        )}
                      </div>
                    )
                  )
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 6. `+` CHURCH ACTION CARD PICKER MODAL (Select Existing Only + Prayer Option, Click-Outside Close) */}
      {activeCardModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setActiveCardModal(null)}
            className="fixed inset-0 z-[230] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-md w-full p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                  {activeCardModal === 'TASK' && 'Select Existing Task'}
                  {activeCardModal === 'APPOINTMENT' &&
                    'Select Pastoral Care & Appointment'}
                  {activeCardModal === 'FORM' && 'Insert Church Form'}
                  {activeCardModal === 'GROUP' && 'Select Group'}
                  {activeCardModal === 'TEAM' && 'Select Ministry Team'}
                  {activeCardModal === 'PRAYER_REQUEST' &&
                    'Send or Select Prayer Request'}
                  {activeCardModal === 'MEMBER' && 'Share Member Contact'}
                </h3>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setActiveCardModal(null)}
                />
              </div>

              {/* TASK SELECTOR (Existing Only per #9) */}
              {activeCardModal === 'TASK' && (
                <div className="max-h-64 overflow-y-auto space-y-1.5 custom-scrollbar">
                  {tasks.length === 0 ? (
                    <p className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">
                      No tasks available in Tasks manager.
                    </p>
                  ) : (
                    tasks.map(t => {
                      const taskTitle = t.name || (t as any).title || 'Untitled Task';
                      const assigneeList =
                        t.assignees && t.assignees.length > 0
                          ? t.assignees.map(a => a.name).join(', ')
                          : t.assignedToName || undefined;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setPendingCard({
                              kind: 'TASK',
                              referenceId: t.id,
                              title: taskTitle,
                              statusBadge: t.status,
                              metaPrimary: t.dueDate
                                ? `Due ${formatGlobalDate(t.dueDate)}`
                                : undefined,
                              metaSecondary: assigneeList,
                            });
                            setActiveCardModal(null);
                          }}
                          
                          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full p-3 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                              {taskTitle}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-velaza-500 dark:text-neutral-400">
                              <span>{t.status}</span>
                              {t.dueDate && (
                                <span>• Due {formatGlobalDate(t.dueDate)}</span>
                              )}
                            </div>
                          </div>
                          <ClassicColorBadge tone="green">Insert</ClassicColorBadge>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {/* APPOINTMENT SELECTOR (Existing Only per #9) */}
              {activeCardModal === 'APPOINTMENT' && (
                <div className="max-h-64 overflow-y-auto space-y-1.5 custom-scrollbar">
                  {appointments.length === 0 ? (
                    <p className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">
                      No scheduled appointments available.
                    </p>
                  ) : (
                    appointments.map(a => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setPendingCard({
                            kind: 'APPOINTMENT',
                            referenceId: a.id,
                            title: `${a.appointmentTypeName} — ${a.memberName}`,
                            statusBadge: a.status,
                            metaPrimary: `${formatGlobalDate(
                              a.date
                            )} at ${formatGlobalTime(a.startTime)}`,
                            metaSecondary: `Host: ${a.hostName}`,
                          });
                          setActiveCardModal(null);
                        }}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full p-3 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                            {a.appointmentTypeName} — {a.memberName}
                          </p>
                          <p className="text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums">
                            {formatGlobalDate(a.date)} •{' '}
                            {formatGlobalTime(a.startTime)}
                          </p>
                        </div>
                        <ClassicColorBadge tone="violet">Insert</ClassicColorBadge>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* FORM SELECTOR (Existing Forms from Form Area Only per #9) */}
              {activeCardModal === 'FORM' && (
                <div className="max-h-64 overflow-y-auto space-y-1.5 custom-scrollbar">
                  {forms.length === 0 ? (
                    <p className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">
                      No forms created in Forms Manager yet.
                    </p>
                  ) : (
                    forms.map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setPendingCard({
                            kind: 'FORM',
                            referenceId: f.id,
                            title: f.title,
                            statusBadge: f.status,
                            metaPrimary: f.category,
                            metaSecondary: `${f.fields.length} fields`,
                          });
                          setActiveCardModal(null);
                        }}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full p-3 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                            {f.title}
                          </p>
                          <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                            {f.category} • {f.status}
                          </p>
                        </div>
                        <ClassicColorBadge tone="blue">Insert Form</ClassicColorBadge>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* GROUP SELECTOR (Separated from Teams) */}
              {activeCardModal === 'GROUP' && (
                <div className="max-h-64 overflow-y-auto space-y-1.5">
                  {groups.length === 0 ? (
                    <p className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">
                      No groups created yet.
                    </p>
                  ) : (
                    groups.map(g => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setPendingCard({
                            kind: 'GROUP',
                            referenceId: g.id,
                            title: g.name,
                            statusBadge: 'Group',
                            metaPrimary: `${g.memberIds.length} members`,
                            metaSecondary: g.leaderName
                              ? `Leader: ${g.leaderName}`
                              : undefined,
                          });
                          setActiveCardModal(null);
                        }}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full p-3 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                            {g.name}
                          </p>
                          <p className="text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums">
                            {g.memberIds.length} members
                            {g.leaderName ? ` · ${g.leaderName}` : ''}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                          Insert
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* TEAM SELECTOR (Separated from Groups) */}
              {activeCardModal === 'TEAM' && (
                <div className="max-h-64 overflow-y-auto space-y-1.5">
                  {teams.length === 0 ? (
                    <p className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">
                      No ministry teams created yet.
                    </p>
                  ) : (
                    teams.map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setPendingCard({
                            kind: 'TEAM',
                            referenceId: t.id,
                            title: t.name,
                            statusBadge: 'Team',
                            metaPrimary: `${t.memberIds.length} members`,
                            metaSecondary: t.leaderName
                              ? `Leader: ${t.leaderName}`
                              : undefined,
                          });
                          setActiveCardModal(null);
                        }}
                        
                        className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full p-3 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                            {t.name}
                          </p>
                          <p className="text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums">
                            {t.memberIds.length} members
                            {t.leaderName ? ` · ${t.leaderName}` : ''}
                          </p>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                          Insert
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* MEMBER CONTACT SELECTOR */}
              {activeCardModal === 'MEMBER' && (
                <div className="max-h-64 overflow-y-auto space-y-1.5">
                  {members.filter(m => !m.isArchived).length === 0 ? (
                    <p className="py-8 text-center text-xs text-velaza-500 dark:text-neutral-400">
                      No active church members found.
                    </p>
                  ) : (
                    members
                      .filter(m => !m.isArchived)
                      .slice(0, 50)
                      .map(m => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setPendingCard({
                              kind: 'MEMBER',
                              referenceId: m.id,
                              title: m.name,
                              statusBadge: m.membershipStatus || 'ACTIVE',
                              metaPrimary: m.mobile || m.email || 'Church Member',
                              metaSecondary: m.familyName
                                ? `Household: ${m.familyName}`
                                : undefined,
                            });
                            setActiveCardModal(null);
                          }}
                          
                          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full p-3 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                              {m.name}
                            </p>
                            <p className="text-[11px] text-velaza-500 dark:text-neutral-400 font-mono tabular-nums truncate">
                              {m.mobile || m.email || 'No contact on file'}
                            </p>
                          </div>
                          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 ml-2">
                            Share
                          </span>
                        </button>
                      ))
                  )}
                </div>
              )}

              {/* PRAYER REQUEST: Send Option + Select Existing */}
              {activeCardModal === 'PRAYER_REQUEST' && (
                <div className="space-y-3">
                  <div
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border space-y-2.5"
                  >
                    <ClassicTextArea
                      autoGrow
                      rows={2}
                      value={quickPrayerText}
                      onChange={e => setQuickPrayerText(e.target.value)}
                      placeholder="Write a prayer request to send..."
                    />
                    <ClassicCoreButton
                      variant="primary"
                      size="sm"
                      fullWidth
                      onClick={() => {
                        if (!quickPrayerText.trim()) return;
                        const created: PrayerRequestItem = {
                          id: `pray_${Date.now()}`,
                          requesterName: currentUserName,
                          categories: ['General'],
                          requestText: quickPrayerText.trim(),
                          date: new Date().toISOString().slice(0, 10),
                          status: 'ACTIVE',
                          createdAt: new Date().toISOString().slice(0, 10),
                        };
                        if (onSavePrayerRequests) {
                          onSavePrayerRequests([created, ...prayerRequests]);
                        }
                        setPendingCard({
                          kind: 'PRAYER_REQUEST',
                          referenceId: created.id,
                          title: created.requestText || 'Prayer Request',
                          statusBadge: 'ACTIVE',
                          metaPrimary: `Requested by ${created.requesterName}`,
                        });
                        setQuickPrayerText('');
                        setActiveCardModal(null);
                      }}
                    >
                      Send Prayer Request
                    </ClassicCoreButton>
                  </div>

                  {prayerRequests.length > 0 && (
                    <div className="max-h-40 overflow-y-auto space-y-1.5">
                      {prayerRequests.slice(0, 12).map(pr => (
                        <button
                          key={pr.id}
                          type="button"
                          onClick={() => {
                            setPendingCard({
                              kind: 'PRAYER_REQUEST',
                              referenceId: pr.id,
                              title: pr.requestText || 'Prayer Request',
                              statusBadge: pr.status,
                              metaPrimary: `Requested by ${pr.requesterName}`,
                            });
                            setActiveCardModal(null);
                          }}
                          
                          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full p-2.5 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left flex items-center justify-between text-xs font-semibold text-velaza-900 dark:text-white cursor-pointer transition-colors"
                        >
                          <span className="truncate">{pr.requestText}</span>
                          <span className="text-[11px] font-semibold text-[var(--app-cta)] shrink-0 ml-2">
                            Share
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* 7. DELETE MESSAGE CONFIRMATION MODAL */}
      {confirmDeleteMsg &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setConfirmDeleteMsg(null)}
            className="fixed inset-0 z-[230] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-sm w-full p-5 shadow-2xl space-y-4"
            >
              <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                Delete this message?
              </h3>
              <p className="text-xs text-velaza-500 dark:text-neutral-400">
                This action cannot be undone.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <ClassicCoreButton
                  variant="surface"
                  size="md"
                  fullWidth
                  onClick={() => setConfirmDeleteMsg(null)}
                >
                  Cancel
                </ClassicCoreButton>
                <ClassicCoreButton
                  variant="destructive"
                  size="md"
                  fullWidth
                  onClick={handleConfirmedDeleteMessage}
                >
                  Delete
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 8. SHARE / FORWARD MESSAGE MODAL */}
      {shareModalMsg &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setShareModalMsg(null)}
            className="fixed inset-0 z-[230] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-sm w-full p-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                  Share Message
                </h3>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setShareModalMsg(null)}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    shareModalMsg.text ||
                      shareModalMsg.embeddedCard?.title ||
                      ''
                  );
                  setShareModalMsg(null);
                  setSelectedActionMsgId(null);
                }}
                
                className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full py-2.5 px-3 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white text-left flex items-center justify-between cursor-pointer transition-colors"
              >
                <span>Copy Message Text</span>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              </button>

              <div className="max-h-52 overflow-y-auto space-y-1.5 pt-1">
                {mergedConversations.map(conv => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() =>
                      handleForwardMessageToConv(conv, shareModalMsg)
                    }
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full p-2.5 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left flex items-center justify-between text-xs font-semibold text-velaza-900 dark:text-white cursor-pointer transition-colors"
                  >
                    <span className="truncate">{conv.title}</span>
                    <span className="text-[11px] font-semibold text-[var(--app-cta)] shrink-0 ml-2">
                      Forward
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 9. TIMED PIN DURATION MODAL */}
      {pinTargetModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setPinTargetModal(null)}
            className="fixed inset-0 z-[235] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-sm w-full p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                  {pinTargetModal.kind === 'CONVERSATION'
                    ? 'Pin Conversation Duration'
                    : 'Pin Message Duration'}
                </h3>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setPinTargetModal(null)}
                />
              </div>
              <div className="space-y-1.5">
                {[
                  { label: '1 Hour', hours: 1 },
                  { label: '24 Hours', hours: 24 },
                  { label: '7 Days', hours: 24 * 7 },
                  { label: '30 Days', hours: 24 * 30 },
                  { label: 'Until Unpinned', hours: null },
                ].map(opt => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => applyTimedPin(opt.hours)}
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 w-full p-3 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 text-left flex items-center justify-between text-xs font-semibold text-velaza-900 dark:text-white cursor-pointer transition-colors"
                  >
                    <span>{opt.label}</span>
                    <Pin className="w-3.5 h-3.5 text-[var(--app-cta)]" />
                  </button>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 10. SHARED ITEM CARD OVERVIEW MODAL */}
      {viewingEmbeddedCard &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setViewingEmbeddedCard(null)}
            className="fixed inset-0 z-[235] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-md w-full p-5 shadow-2xl space-y-4"
            >
              <div
                
                className="border-velaza-200 dark:border-neutral-800 flex items-center justify-between border-b pb-3"
              >
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                    {viewingEmbeddedCard.kind === 'APPOINTMENT'
                      ? 'Pastoral Care & Appointment'
                      : viewingEmbeddedCard.kind.replace('_', ' ')}
                  </span>
                  {viewingEmbeddedCard.statusBadge && (
                    <span
                      
                      className="bg-velaza-100/80 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 px-2 py-0.5 rounded-md text-[10px] font-semibold"
                    >
                      {viewingEmbeddedCard.statusBadge}
                    </span>
                  )}
                </div>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close modal"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setViewingEmbeddedCard(null)}
                />
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                  {viewingEmbeddedCard.title}
                </h3>

                {viewingEmbeddedCard.metaPrimary && (
                  <div
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border text-xs font-semibold text-velaza-900 dark:text-white"
                  >
                    {viewingEmbeddedCard.metaPrimary}
                  </div>
                )}

                {viewingEmbeddedCard.metaSecondary && (
                  <div
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border text-xs text-velaza-700 dark:text-neutral-300"
                  >
                    {viewingEmbeddedCard.metaSecondary}
                  </div>
                )}

                {(() => {
                  if (viewingEmbeddedCard.kind === 'TASK') {
                    const foundTask = tasks.find(
                      t => t.id === viewingEmbeddedCard.referenceId
                    );
                    if (!foundTask) return null;
                    return (
                      <div className="space-y-2 text-xs text-velaza-700 dark:text-neutral-300">
                        {foundTask.description && (
                          <p
                            
                            className="bg-velaza-50/70 dark:bg-neutral-950/60 p-3 rounded-xl"
                          >
                            {foundTask.description}
                          </p>
                        )}
                        {foundTask.checklist &&
                          foundTask.checklist.length > 0 && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                                Checklist ({foundTask.checklist.length})
                              </p>
                              {foundTask.checklist.map(item => (
                                <div
                                  key={item.id}
                                  className="flex items-center gap-2 text-xs"
                                >
                                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span
                                    className={
                                      item.completed ? 'line-through opacity-60' : ''
                                    }
                                  >
                                    {item.text}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                      </div>
                    );
                  }
                  if (viewingEmbeddedCard.kind === 'APPOINTMENT') {
                    const foundApt = appointments.find(
                      a => a.id === viewingEmbeddedCard.referenceId
                    );
                    if (!foundApt) return null;
                    return (
                      <div className="space-y-2 text-xs text-velaza-700 dark:text-neutral-300">
                        <p>
                          <strong className="text-velaza-900 dark:text-white">Member:</strong> {foundApt.memberName}
                        </p>
                        <p>
                          <strong className="text-velaza-900 dark:text-white">Host:</strong> {foundApt.hostName}
                        </p>
                        {foundApt.locationDetail && (
                          <p>
                            <strong className="text-velaza-900 dark:text-white">Location:</strong> {foundApt.locationDetail}
                          </p>
                        )}
                        {foundApt.notes && (
                          <p
                            
                            className="bg-velaza-50/70 dark:bg-neutral-950/60 p-3 rounded-xl"
                          >
                            {foundApt.notes}
                          </p>
                        )}
                      </div>
                    );
                  }
                  if (viewingEmbeddedCard.kind === 'FORM') {
                    const foundForm = forms.find(
                      f => f.id === viewingEmbeddedCard.referenceId
                    );
                    if (!foundForm) return null;
                    return (
                      <div className="space-y-2 text-xs text-velaza-700 dark:text-neutral-300">
                        <p>
                          <strong className="text-velaza-900 dark:text-white">Category:</strong> {foundForm.category} ·{' '}
                          {foundForm.fields.length} fields
                        </p>
                      </div>
                    );
                  }
                  return null;
                })()}
              </div>

              <div className="pt-2 flex justify-end">
                <ClassicCoreButton
                  variant="primary"
                  size="sm"
                  onClick={() => setViewingEmbeddedCard(null)}
                >
                  Close
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 11. ATTACHMENT LIGHTBOX / FILE PREVIEW MODAL */}
      {previewAttachment &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setPreviewAttachment(null)}
            className="fixed inset-0 z-[240] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border max-w-lg w-full p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[var(--app-cta)] shrink-0" />
                  <h3 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                    {previewAttachment.name}
                  </h3>
                </div>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close preview"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setPreviewAttachment(null)}
                />
              </div>

              {previewAttachment.type === 'image' && previewAttachment.url ? (
                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 rounded-xl border overflow-hidden flex items-center justify-center max-h-[60vh]"
                >
                  <img
                    src={previewAttachment.url}
                    alt={previewAttachment.name}
                    className="max-h-[58vh] w-auto object-contain"
                  />
                </div>
              ) : (
                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-6 rounded-xl border text-center space-y-2"
                >
                  <FileText className="w-8 h-8 mx-auto text-velaza-500 dark:text-neutral-400" />
                  <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                    {previewAttachment.name}
                  </p>
                  {previewAttachment.sizeLabel && (
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400 tabular-nums">
                      {previewAttachment.sizeLabel}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2">
                {previewAttachment.url && (
                  <a
                    href={previewAttachment.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={previewAttachment.name}
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white h-[34px] sm:h-7 px-2.5 rounded-lg border text-[11.5px] font-semibold inline-flex items-center gap-1.5 hover:brightness-95 transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open File</span>
                  </a>
                )}
                <ClassicCoreButton
                  variant="primary"
                  size="sm"
                  onClick={() => setPreviewAttachment(null)}
                >
                  Done
                </ClassicCoreButton>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );

  if (isFullScreen && typeof document !== 'undefined') {
    return createPortal(chatMainWorkspace, document.body);
  }

  return chatMainWorkspace;
};

export default InAppChatHub;
