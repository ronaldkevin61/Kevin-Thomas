import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Home,
  Users,
  Settings as SettingsIcon,
  Church,
  BrainCircuit,
  Boxes,
  ArrowLeftRight,
  FileBarChart,
  FolderOpen,
  PieChart,
  X,
  Menu,
  Tags,
  Building2,
  CreditCard,
  Landmark,
  Wallet,
  Archive,
  CheckSquare,
  GitBranch,
  Layers,
  FileText,
  User,
  Smartphone,
  BarChart3,
  Crown,
  ShieldCheck,
  PlusCircle,
  UserCheck,
  QrCode,
  Bell,
  Heart,
  MessageSquare,
  Calendar,
  CalendarDays,
  FileSpreadsheet,
  BookOpen,
  Music,
  CalendarOff,
  ClipboardList,
  DoorOpen,
  ScrollText,
  Award,
  Mail,
  Globe,
  Video,
  DollarSign,
  Server,
  BookMarked,
} from 'lucide-react';
import { UserProfile, MarriageRegistryTabType, PortalStudioTabType } from '../types';

export enum View {
  HOME_HUB = 'HOME_HUB',
  DASHBOARD = 'DASHBOARD',
  ADD_TRANSACTION = 'ADD_TRANSACTION',
  TRANSACTIONS = 'TRANSACTIONS',
  BATCHES = 'BATCHES',
  WORKFLOW = 'WORKFLOW',
  FUNDS = 'FUNDS',
  BANK_ACCOUNTS = 'BANK_ACCOUNTS',
  RECONCILIATION = 'RECONCILIATION',
  CATEGORIES = 'CATEGORIES',
  PAYMENT_METHODS = 'PAYMENT_METHODS',
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
  MEMBERS = 'MEMBERS',
  SUNDAY_SCHOOL = 'SUNDAY_SCHOOL',
  CHILD_SAFETY = 'CHILD_SAFETY',
  EVENTS = 'EVENTS',
  APPOINTMENTS = 'APPOINTMENTS',
  SERVICE_PLAN = 'SERVICE_PLAN',
  BLACKOUT_DATES = 'BLACKOUT_DATES',
  CHECKIN_KIOSK = 'CHECKIN_KIOSK',
  MINISTRY_PLANNER = 'MINISTRY_PLANNER',
  FORMS = 'FORMS',
  PAYEES = 'PAYEES',
  STATEMENTS = 'STATEMENTS',
  REPORTS = 'REPORTS',
  NOTIFICATIONS = 'NOTIFICATIONS',
  AI_ADVISOR = 'AI_ADVISOR',
  FILE_MANAGER = 'FILE_MANAGER',
  BUDGETS = 'BUDGETS',
  ARCHIVE = 'ARCHIVE',
  QA_DIAGNOSTICS = 'QA_DIAGNOSTICS',
  OVERALL_REPORT = 'OVERALL_REPORT',
  IMPORT_EXPORT = 'IMPORT_EXPORT',
  INVENTORY = 'INVENTORY',
  ROOMS_RESOURCES = 'ROOMS_RESOURCES',
  MARRIAGE_REGISTRY = 'MARRIAGE_REGISTRY',
  CERTIFICATES = 'CERTIFICATES',
  EMAIL_BUILDER = 'EMAIL_BUILDER',
  PORTAL_STUDIO = 'PORTAL_STUDIO',
  SETTINGS = 'SETTINGS',
}

export type SettingsTabType =
  | 'PROFILE'
  | 'APP'
  | 'NOTIFICATIONS'
  | 'AUDIT_LOG'
  | 'INSTALL_MOBILE';

export type MembersTabType =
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

export type EventsTabType = 'EVENTS' | 'CALENDAR';

type NavGroupKey =
  | 'HOME_HUB'
  | 'MEMBERS'
  | 'EVENTS'
  | 'SERVICE'
  | 'OPERATIONS'
  | 'FINANCE'
  | 'SYSTEM'
  | 'MARRIAGE_REGISTRY'
  | 'PORTAL_STUDIO'
  | 'NOTIFICATIONS'
  | 'SETTINGS';

export function getGroupForView(
  view: View,
  membersTab?: MembersTabType
): NavGroupKey {
  if (view === View.HOME_HUB) return 'HOME_HUB';
  if (view === View.SERVICE_PLAN) return 'SERVICE';
  if (view === View.PORTAL_STUDIO) return 'PORTAL_STUDIO';
  if (view === View.MEMBERS) {
    if (membersTab === 'TEAMS') return 'EVENTS';
    return 'MEMBERS';
  }
  if (
    view === View.EVENTS ||
    view === View.BLACKOUT_DATES ||
    view === View.SUNDAY_SCHOOL ||
    view === View.CHECKIN_KIOSK ||
    view === View.ROOMS_RESOURCES
  )
    return 'EVENTS';
  if (
    view === View.APPOINTMENTS ||
    view === View.MINISTRY_PLANNER ||
    view === View.FORMS ||
    view === View.CERTIFICATES ||
    view === View.EMAIL_BUILDER
  )
    return 'OPERATIONS';
  if (view === View.MARRIAGE_REGISTRY) return 'MARRIAGE_REGISTRY';
  if (view === View.NOTIFICATIONS) return 'NOTIFICATIONS';
  if (view === View.SETTINGS) return 'SETTINGS';
  if (
    view === View.CHILD_SAFETY ||
    view === View.INVENTORY ||
    view === View.ARCHIVE ||
    view === View.AI_ADVISOR ||
    view === View.QA_DIAGNOSTICS ||
    view === View.OVERALL_REPORT ||
    view === View.IMPORT_EXPORT
  ) {
    return 'SYSTEM';
  }
  return 'FINANCE';
}

interface SubPageItem {
  id: string;
  view: View;
  settingsTab?: SettingsTabType;
  membersTab?: MembersTabType;
  eventsTab?: EventsTabType;
  marriageTab?: MarriageRegistryTabType;
  portalTab?: PortalStudioTabType;
  icon: React.ElementType;
  label: string;
  group: NavGroupKey;
  badge?: string | number;
}

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  currentView: View;
  setCurrentView: (view: View) => void;
  settingsTab?: SettingsTabType;
  setSettingsTab?: (tab: SettingsTabType) => void;
  membersTab?: MembersTabType;
  setMembersTab?: (tab: MembersTabType) => void;
  eventsTab?: EventsTabType;
  setEventsTab?: (tab: EventsTabType) => void;
  marriageTab?: MarriageRegistryTabType;
  setMarriageTab?: (tab: MarriageRegistryTabType) => void;
  portalTab?: PortalStudioTabType;
  setPortalTab?: (tab: PortalStudioTabType) => void;
  userProfile: UserProfile | null;
  userEmail?: string | null;
  churchName: string;
  onLogout?: () => void;
  onOpenInstallSettings?: () => void;
  archivedCount?: number;
  openBatchesCount?: number;
  membersCount?: number;
  unreconciledCount?: number;
  notificationsCount?: number;
}

interface RailItemButtonProps {
  groupKey: NavGroupKey;
  label: string;
  icon: React.ElementType;
  isSelected: boolean;
  isDragActive?: boolean;
  motionClass?: string;
  containsActiveView: boolean;
  badgeCount?: number;
  onSelect: (groupKey: NavGroupKey) => void;
  onPressStart?: (groupKey: NavGroupKey, pointerId: number) => void;
}

const triggerHaptic = (_pattern: number | number[] = 8) => {
  // Haptic feedback intentionally disabled for smooth, silent navigation
};

const RailItemButton = React.memo<RailItemButtonProps>(
  ({
    groupKey,
    label,
    icon: Icon,
    isSelected,
    containsActiveView,
    badgeCount = 0,
    onSelect,
    onPressStart,
  }) => {
    return (
      <button
        type="button"
        onPointerDown={e => {
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // ignore
          }
          onPressStart?.(groupKey, e.pointerId);
        }}
        onClick={() => onSelect(groupKey)}
        title={label}
        aria-expanded={isSelected}
        style={{ WebkitTapHighlightColor: 'transparent' }}
        className={`group relative w-11 flex flex-col items-center justify-center select-none touch-none overflow-hidden transition-colors duration-150 ease-out antialiased cursor-pointer ${
          isSelected
            ? 'py-3.5 px-1.5 rounded-2xl bg-white/22 dark:bg-neutral-800/90 text-white shadow-sm gap-2.5'
            : 'h-11 rounded-xl bg-transparent hover:bg-white/14 text-white/85 hover:text-white'
        }`}
      >
        <div className="relative z-10 flex items-center justify-center">
          <Icon
            className="w-5 h-5 shrink-0 nav-icon-motion"
            strokeWidth={isSelected ? 2.2 : 1.95}
          />
          {badgeCount > 0 && !isSelected && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-amber-500 text-neutral-950 text-[9px] font-mono font-extrabold flex items-center justify-center shadow-2xs">
              {badgeCount > 99 ? '99+' : badgeCount}
            </span>
          )}
        </div>

        {isSelected && (
          <span
            className="relative z-10 text-[11px] font-bold tracking-wider whitespace-nowrap leading-none block"
            style={{
              writingMode: 'vertical-rl',
              transform: 'rotate(180deg)',
            }}
          >
            {label}
          </span>
        )}

        {!isSelected && containsActiveView && (
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-white/85 mt-1"
          />
        )}
      </button>
    );
  }
);
RailItemButton.displayName = 'RailItemButton';

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  setIsOpen,
  currentView,
  setCurrentView,
  settingsTab = 'PROFILE',
  setSettingsTab,
  membersTab = 'INDIVIDUALS',
  setMembersTab,
  eventsTab = 'EVENTS',
  setEventsTab,
  marriageTab = 'REGISTRY',
  setMarriageTab,
  portalTab = 'WEBSITE',
  setPortalTab,
  userProfile,
  userEmail,
  churchName,
  archivedCount = 0,
  openBatchesCount = 0,
  membersCount = 0,
  notificationsCount = 0,
}) => {
  // Selected main vertical rail category (switches sub-page list on click; syncs when currentView changes externally)
  const [selectedGroup, setSelectedGroup] = useState<NavGroupKey>(() =>
    getGroupForView(currentView, membersTab)
  );
  const [isPressDraggingRail, setIsPressDraggingRail] = useState(false);
  const [dragHoveredSubPageId, setDragHoveredSubPageId] = useState<string | null>(null);

  const activePointerIdRef = React.useRef<number | null>(null);
  const selectedGroupRef = React.useRef<NavGroupKey>(selectedGroup);
  const dragHoveredSubPageIdRef = React.useRef<string | null>(null);
  const rafMoveIdRef = React.useRef<number | null>(null);

  useEffect(() => {
    selectedGroupRef.current = selectedGroup;
  }, [selectedGroup]);

  useEffect(() => {
    const grp = getGroupForView(currentView, membersTab);
    selectedGroupRef.current = grp;
    setSelectedGroup(grp);
  }, [currentView, membersTab]);

  // Reset any lingering drag state whenever drawer opens/closes
  useEffect(() => {
    if (!isOpen) {
      activePointerIdRef.current = null;
      dragHoveredSubPageIdRef.current = null;
      setIsPressDraggingRail(false);
      setDragHoveredSubPageId(null);
    }
  }, [isOpen]);

  // Sub-page definitions across the main vertical rail categories
  const subPagesByGroup: Record<NavGroupKey, SubPageItem[]> = useMemo(
    () => ({
      // 0. HOME HUB (Dedicated Top-Level Button in Vertical Rail)
      HOME_HUB: [
        {
          id: 'HOME_HUB_MAIN',
          view: View.HOME_HUB,
          icon: Home,
          label: 'Home Hub',
          group: 'HOME_HUB',
        },
      ],

      // 1. PEOPLE
      MEMBERS: [
        {
          id: 'MEM_DASHBOARD',
          view: View.MEMBERS,
          membersTab: 'DASHBOARD',
          icon: LayoutDashboard,
          label: 'Dashboard',
          group: 'MEMBERS',
        },
        {
          id: 'MEM_DIRECTORY',
          view: View.MEMBERS,
          membersTab: 'INDIVIDUALS',
          icon: Users,
          label: 'Members',
          group: 'MEMBERS',
          badge: membersCount > 0 ? membersCount : undefined,
        },
        {
          id: 'MEM_GROUPS',
          view: View.MEMBERS,
          membersTab: 'GROUPS',
          icon: Boxes,
          label: 'Groups',
          group: 'MEMBERS',
        },
        {
          id: 'MEM_FOLLOW_UPS',
          view: View.MEMBERS,
          membersTab: 'FOLLOW_UPS',
          icon: UserCheck,
          label: 'Follow-Ups',
          group: 'MEMBERS',
        },
        {
          id: 'MEM_CONNECTION_CARD',
          view: View.MEMBERS,
          membersTab: 'CONNECTION_CARD',
          icon: QrCode,
          label: 'Connection Card',
          group: 'MEMBERS',
        },
        {
          id: 'MEM_PRAYER_REQUESTS',
          view: View.MEMBERS,
          membersTab: 'PRAYER_REQUESTS',
          icon: Heart,
          label: 'Prayer Requests',
          group: 'MEMBERS',
        },
        {
          id: 'MEM_COMMUNICATION',
          view: View.MEMBERS,
          membersTab: 'COMMUNICATION',
          icon: MessageSquare,
          label: 'Communication',
          group: 'MEMBERS',
        },
        {
          id: 'MEM_CUSTOM_FIELDS',
          view: View.MEMBERS,
          membersTab: 'CUSTOM_FIELDS',
          icon: Layers,
          label: 'Custom Profile Fields',
          group: 'MEMBERS',
        },
      ],

      // 2. EVENTS (Events, Teams right above Calendar, Calendar, Blockout Dates, Sunday School, Check-In Kiosk & Rooms & Resources)
      EVENTS: [
        {
          id: 'EVT_MAIN',
          view: View.EVENTS,
          eventsTab: 'EVENTS',
          icon: Layers,
          label: 'Events',
          group: 'EVENTS',
        },
        {
          id: 'EVT_TEAMS',
          view: View.MEMBERS,
          membersTab: 'TEAMS',
          icon: Crown,
          label: 'Teams',
          group: 'EVENTS',
        },
        {
          id: 'EVT_CALENDAR',
          view: View.EVENTS,
          eventsTab: 'CALENDAR',
          icon: Calendar,
          label: 'Calendar',
          group: 'EVENTS',
        },
        {
          id: 'EVT_BLACKOUT_DATES',
          view: View.BLACKOUT_DATES,
          icon: CalendarOff,
          label: 'Blockout Dates',
          group: 'EVENTS',
        },
        {
          id: 'EVT_SUNDAY_SCHOOL',
          view: View.SUNDAY_SCHOOL,
          icon: BookOpen,
          label: 'Sunday School',
          group: 'EVENTS',
        },
        {
          id: 'EVT_CHECKIN_KIOSK',
          view: View.CHECKIN_KIOSK,
          icon: QrCode,
          label: 'Check-In Kiosk',
          group: 'EVENTS',
        },
        {
          id: 'EVT_ROOMS_RESOURCES',
          view: View.ROOMS_RESOURCES,
          icon: DoorOpen,
          label: 'Rooms & Resources',
          group: 'EVENTS',
        },
      ],

      // 3. SERVICE (Dedicated Vertical Rail Category directly under Events: Service Setlist)
      SERVICE: [
        {
          id: 'SVC_SERVICE_CHECKLIST',
          view: View.SERVICE_PLAN,
          icon: Music,
          label: 'Service Setlist',
          group: 'SERVICE',
        },
      ],

      // 4. OPERATIONS (Pastoral Care, Tasks, Forms, Certificates, Email Builder)
      OPERATIONS: [
        {
          id: 'OPS_APPOINTMENTS',
          view: View.APPOINTMENTS,
          icon: UserCheck,
          label: 'Pastoral Care',
          group: 'OPERATIONS',
        },
        {
          id: 'OPS_MINISTRY_PLANNER',
          view: View.MINISTRY_PLANNER,
          icon: CheckSquare,
          label: 'Tasks',
          group: 'OPERATIONS',
        },
        {
          id: 'OPS_FORMS',
          view: View.FORMS,
          icon: FileText,
          label: 'Forms',
          group: 'OPERATIONS',
        },
        {
          id: 'OPS_CERTIFICATES',
          view: View.CERTIFICATES,
          icon: Award,
          label: 'Certificates',
          group: 'OPERATIONS',
        },
        {
          id: 'OPS_EMAIL_BUILDER',
          view: View.EMAIL_BUILDER,
          icon: Mail,
          label: 'Email Designer',
          group: 'OPERATIONS',
        },
      ],

      // 3. FINANCE
      FINANCE: [
        {
          id: 'FIN_DASHBOARD',
          view: View.DASHBOARD,
          icon: LayoutDashboard,
          label: 'Dashboard',
          group: 'FINANCE',
        },
        {
          id: 'FIN_ADD_TRANSACTION',
          view: View.ADD_TRANSACTION,
          icon: PlusCircle,
          label: 'Add Transaction',
          group: 'FINANCE',
        },
        {
          id: 'FIN_TRANSACTIONS',
          view: View.TRANSACTIONS,
          icon: ArrowLeftRight,
          label: 'Transactions',
          group: 'FINANCE',
        },
        {
          id: 'FIN_BATCHES',
          view: View.BATCHES,
          icon: Layers,
          label: 'Batch',
          group: 'FINANCE',
          badge: openBatchesCount > 0 ? openBatchesCount : undefined,
        },
        {
          id: 'FIN_CATEGORIES',
          view: View.CATEGORIES,
          icon: Tags,
          label: 'Categories',
          group: 'FINANCE',
        },
        {
          id: 'FIN_BUDGETS',
          view: View.BUDGETS,
          icon: PieChart,
          label: 'Budget',
          group: 'FINANCE',
        },
        {
          id: 'FIN_FUNDS',
          view: View.FUNDS,
          icon: Landmark,
          label: 'Funds',
          group: 'FINANCE',
        },
        {
          id: 'FIN_BANK_ACCOUNTS',
          view: View.BANK_ACCOUNTS,
          icon: Wallet,
          label: 'Bank and Account',
          group: 'FINANCE',
        },
        {
          id: 'FIN_RECONCILIATION',
          view: View.RECONCILIATION,
          icon: CheckSquare,
          label: 'Reconciliation',
          group: 'FINANCE',
        },
        {
          id: 'FIN_PAYEES',
          view: View.PAYEES,
          icon: Building2,
          label: 'Payee',
          group: 'FINANCE',
        },
        {
          id: 'FIN_PAYMENT_METHODS',
          view: View.PAYMENT_METHODS,
          icon: CreditCard,
          label: 'Payment Method',
          group: 'FINANCE',
        },
        {
          id: 'FIN_STATEMENTS',
          view: View.STATEMENTS,
          icon: FileText,
          label: 'Statements',
          group: 'FINANCE',
        },
        {
          id: 'FIN_WORKFLOW',
          view: View.WORKFLOW,
          icon: GitBranch,
          label: 'Workflow and Map',
          group: 'FINANCE',
        },
        {
          id: 'FIN_FILE_MANAGER',
          view: View.FILE_MANAGER,
          icon: FolderOpen,
          label: 'Receipts and File',
          group: 'FINANCE',
        },
        {
          id: 'FIN_REPORTS',
          view: View.REPORTS,
          icon: FileBarChart,
          label: 'Reports',
          group: 'FINANCE',
        },
      ],

      // 5. SYSTEM
      SYSTEM: [
        {
          id: 'SYS_CHILD_SAFETY',
          view: View.CHILD_SAFETY,
          icon: ShieldCheck,
          label: 'Child Safety',
          group: 'SYSTEM',
        },
        {
          id: 'SYS_INVENTORY',
          view: View.INVENTORY,
          icon: Boxes,
          label: 'Inventory',
          group: 'SYSTEM',
        },
        {
          id: 'SYS_OVERALL_REPORT',
          view: View.OVERALL_REPORT,
          icon: BarChart3,
          label: 'Overall Report',
          group: 'SYSTEM',
        },
        {
          id: 'SYS_AI_ADVISOR',
          view: View.AI_ADVISOR,
          icon: BrainCircuit,
          label: 'AI Advisor',
          group: 'SYSTEM',
        },
        {
          id: 'SYS_IMPORT_EXPORT',
          view: View.IMPORT_EXPORT,
          icon: FileSpreadsheet,
          label: 'Import & Export',
          group: 'SYSTEM',
        },
        {
          id: 'SYS_ARCHIVE',
          view: View.ARCHIVE,
          icon: Archive,
          label: 'Archive',
          group: 'SYSTEM',
          badge: archivedCount > 0 ? archivedCount : undefined,
        },
        {
          id: 'SYS_QA_DIAGNOSTICS',
          view: View.QA_DIAGNOSTICS,
          icon: ShieldCheck,
          label: 'QA & Diagnostics',
          group: 'SYSTEM',
        },
      ],

      // 6. REGISTRY (Standalone Registry Workspace — Dashboard, Registry, Custom Fields, Messages)
      MARRIAGE_REGISTRY: [
        {
          id: 'MRG_DASHBOARD',
          view: View.MARRIAGE_REGISTRY,
          marriageTab: 'DASHBOARD',
          icon: LayoutDashboard,
          label: 'Dashboard',
          group: 'MARRIAGE_REGISTRY',
        },
        {
          id: 'MRG_REGISTRY',
          view: View.MARRIAGE_REGISTRY,
          marriageTab: 'REGISTRY',
          icon: ScrollText,
          label: 'Registry',
          group: 'MARRIAGE_REGISTRY',
        },
        {
          id: 'MRG_CUSTOM_FIELDS',
          view: View.MARRIAGE_REGISTRY,
          marriageTab: 'CUSTOM_FIELDS',
          icon: Layers,
          label: 'Custom Fields',
          group: 'MARRIAGE_REGISTRY',
        },
        {
          id: 'MRG_MESSAGES',
          view: View.MARRIAGE_REGISTRY,
          marriageTab: 'MESSAGES',
          icon: MessageSquare,
          label: 'Messages',
          group: 'MARRIAGE_REGISTRY',
        },
      ],

      // 7. PORTAL & APP STUDIO (Website Builder, Mobile App, Sermons, Media, Blogs, Bible, Prayer, Giving, Domain)
      PORTAL_STUDIO: [
        {
          id: 'PRT_WEBSITE',
          view: View.PORTAL_STUDIO,
          portalTab: 'WEBSITE',
          icon: Globe,
          label: 'Website Builder',
          group: 'PORTAL_STUDIO',
        },
        {
          id: 'PRT_APP',
          view: View.PORTAL_STUDIO,
          portalTab: 'MOBILE_APP',
          icon: Smartphone,
          label: 'App Builder',
          group: 'PORTAL_STUDIO',
        },
        {
          id: 'PRT_SERMONS',
          view: View.PORTAL_STUDIO,
          portalTab: 'SERMONS',
          icon: Video,
          label: 'Media',
          group: 'PORTAL_STUDIO',
        },
        {
          id: 'PRT_BLOGS',
          view: View.PORTAL_STUDIO,
          portalTab: 'BLOGS',
          icon: FileText,
          label: 'Blogs',
          group: 'PORTAL_STUDIO',
        },
        {
          id: 'PRT_BIBLE',
          view: View.PORTAL_STUDIO,
          portalTab: 'BIBLE',
          icon: BookOpen,
          label: 'Bible',
          group: 'PORTAL_STUDIO',
        },
        {
          id: 'PRT_EVENTS',
          view: View.PORTAL_STUDIO,
          portalTab: 'EVENTS',
          icon: CalendarDays,
          label: 'Events',
          group: 'PORTAL_STUDIO',
        },
        {
          id: 'PRT_PRAYER',
          view: View.PORTAL_STUDIO,
          portalTab: 'PRAYER',
          icon: Heart,
          label: 'Prayer Wall',
          group: 'PORTAL_STUDIO',
        },
        {
          id: 'PRT_GIVING',
          view: View.PORTAL_STUDIO,
          portalTab: 'GIVING',
          icon: DollarSign,
          label: 'Online Giving',
          group: 'PORTAL_STUDIO',
        },
        {
          id: 'PRT_MEDIA',
          view: View.PORTAL_STUDIO,
          portalTab: 'MEDIA',
          icon: FolderOpen,
          label: 'Drive',
          group: 'PORTAL_STUDIO',
        },
        {
          id: 'PRT_DOMAIN',
          view: View.PORTAL_STUDIO,
          portalTab: 'DOMAIN',
          icon: Server,
          label: 'Domain & SSL',
          group: 'PORTAL_STUDIO',
        },
      ],

      // 4. NOTIFICATIONS (Placed at bottom of vertical rail ABOVE the divider line)
      NOTIFICATIONS: [
        {
          id: 'NOTIF_FEED',
          view: View.NOTIFICATIONS,
          icon: Bell,
          label: 'Notifications',
          group: 'NOTIFICATIONS',
          badge: notificationsCount > 0 ? notificationsCount : undefined,
        },
      ],

      // 5. SETTINGS
      SETTINGS: [
        {
          id: 'SET_PROFILE',
          view: View.SETTINGS,
          settingsTab: 'PROFILE',
          icon: User,
          label: 'Profile',
          group: 'SETTINGS',
        },
        {
          id: 'SET_APP',
          view: View.SETTINGS,
          settingsTab: 'APP',
          icon: Church,
          label: 'App',
          group: 'SETTINGS',
        },
        {
          id: 'SET_NOTIFICATIONS_TAB',
          view: View.SETTINGS,
          settingsTab: 'NOTIFICATIONS',
          icon: Bell,
          label: 'Notification Settings',
          group: 'SETTINGS',
        },
        {
          id: 'SET_AUDIT_LOG',
          view: View.SETTINGS,
          settingsTab: 'AUDIT_LOG',
          icon: ShieldCheck,
          label: 'Audit Log',
          group: 'SETTINGS',
        },
        {
          id: 'SET_INSTALL',
          view: View.SETTINGS,
          settingsTab: 'INSTALL_MOBILE',
          icon: Smartphone,
          label: 'Install App',
          group: 'SETTINGS',
        },
      ],
    }),
    [openBatchesCount, membersCount, archivedCount, notificationsCount]
  );

  const subPagesByGroupRef = React.useRef(subPagesByGroup);
  useEffect(() => {
    subPagesByGroupRef.current = subPagesByGroup;
  }, [subPagesByGroup]);

  // Top Vertical Rail Categories: Home Hub first, followed by People, Events, Service, Operations, Finance, System, Registry, Portal
  const topRailGroups: {
    key: NavGroupKey;
    label: string;
    icon: React.ElementType;
  }[] = [
    { key: 'HOME_HUB', label: 'Home Hub', icon: Home },
    { key: 'MEMBERS', label: 'People', icon: Users },
    { key: 'EVENTS', label: 'Events', icon: Calendar },
    { key: 'SERVICE', label: 'Service', icon: Music },
    { key: 'OPERATIONS', label: 'Operations', icon: ClipboardList },
    { key: 'FINANCE', label: 'Finance', icon: BarChart3 },
    { key: 'SYSTEM', label: 'System', icon: Boxes },
    { key: 'MARRIAGE_REGISTRY', label: 'Registry', icon: ScrollText },
    { key: 'PORTAL_STUDIO', label: 'Portal', icon: Globe },
  ];

  const bottomNotificationsRailGroup: {
    key: NavGroupKey;
    label: string;
    icon: React.ElementType;
  } = {
    key: 'NOTIFICATIONS',
    label: 'Notifications',
    icon: Bell,
  };

  const bottomSettingsRailGroup: {
    key: NavGroupKey;
    label: string;
    icon: React.ElementType;
  } = {
    key: 'SETTINGS',
    label: 'Settings',
    icon: SettingsIcon,
  };

  const activeGroupForCurrentView = getGroupForView(currentView, membersTab);

  const handleSelectRailGroup = (groupKey: NavGroupKey) => {
    selectedGroupRef.current = groupKey;
    dragHoveredSubPageIdRef.current = null;
    setSelectedGroup(groupKey);
    setDragHoveredSubPageId(null);
    setIsPressDraggingRail(false);
    if (groupKey === 'HOME_HUB') {
      setCurrentView(View.HOME_HUB);
      setIsOpen(false);
    } else if (groupKey === 'NOTIFICATIONS') {
      setCurrentView(View.NOTIFICATIONS);
      setIsOpen(false);
    }
  };

  const handlePressStartRailGroup = (groupKey: NavGroupKey, pointerId: number) => {
    activePointerIdRef.current = pointerId;
    dragHoveredSubPageIdRef.current = null;
    selectedGroupRef.current = groupKey;
    setSelectedGroup(groupKey);
    setIsPressDraggingRail(true);
    setDragHoveredSubPageId(null);
    triggerHaptic(8);
  };

  const handleSelectSubPage = React.useCallback(
    (item: SubPageItem) => {
      activePointerIdRef.current = null;
      dragHoveredSubPageIdRef.current = null;
      setIsPressDraggingRail(false);
      setDragHoveredSubPageId(null);
      triggerHaptic(14);

      if (item.settingsTab && setSettingsTab) {
        setSettingsTab(item.settingsTab);
      }
      if (item.membersTab && setMembersTab) {
        setMembersTab(item.membersTab);
      }
      if (item.eventsTab && setEventsTab) {
        setEventsTab(item.eventsTab);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('cfb-events-nav', { detail: item.eventsTab })
          );
        }
      }
      if (item.marriageTab && setMarriageTab) {
        setMarriageTab(item.marriageTab);
      }
      if (item.portalTab && setPortalTab) {
        setPortalTab(item.portalTab);
      }
      if (item.view === View.SUNDAY_SCHOOL && typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('cfb-sunday-school-nav', { detail: 'CLASSES' })
        );
      }
      setCurrentView(item.view);
      setIsOpen(false);
    },
    [setCurrentView, setEventsTab, setIsOpen, setMarriageTab, setMembersTab, setPortalTab, setSettingsTab]
  );

  const currentSubPages = subPagesByGroup[selectedGroup] || [];

  // Stable, RAF-throttled Pointer Gesture Engine (Zero listener churn, zero flicker/shatter, haptic feedback on item cross)
  useEffect(() => {
    if (!isPressDraggingRail) return;

    const inspectPoint = (clientX: number, clientY: number) => {
      const el = document.elementFromPoint(clientX, clientY);
      if (!el) return;

      const railBtn = el.closest('[data-rail-group]') as HTMLElement | null;
      if (railBtn) {
        const grp = railBtn.getAttribute('data-rail-group') as NavGroupKey | null;
        if (grp && grp !== selectedGroupRef.current) {
          selectedGroupRef.current = grp;
          dragHoveredSubPageIdRef.current = null;
          setSelectedGroup(grp);
          setDragHoveredSubPageId(null);
          triggerHaptic(10);
        }
        return;
      }

      const subBtn = el.closest('[data-subpage-id]') as HTMLElement | null;
      const subId = subBtn?.getAttribute('data-subpage-id') || null;
      if (subId !== dragHoveredSubPageIdRef.current) {
        dragHoveredSubPageIdRef.current = subId;
        setDragHoveredSubPageId(subId);
        if (subId) {
          triggerHaptic(6);
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (
        activePointerIdRef.current !== null &&
        e.pointerId !== activePointerIdRef.current
      ) {
        return;
      }
      const { clientX, clientY } = e;
      if (rafMoveIdRef.current !== null) {
        cancelAnimationFrame(rafMoveIdRef.current);
      }
      rafMoveIdRef.current = requestAnimationFrame(() => {
        rafMoveIdRef.current = null;
        inspectPoint(clientX, clientY);
      });
    };

    const finishPressDrag = (clientX?: number, clientY?: number) => {
      if (rafMoveIdRef.current !== null) {
        cancelAnimationFrame(rafMoveIdRef.current);
        rafMoveIdRef.current = null;
      }

      let targetSubId = dragHoveredSubPageIdRef.current;
      if (!targetSubId && clientX !== undefined && clientY !== undefined) {
        const el = document.elementFromPoint(clientX, clientY);
        const subBtn = el?.closest('[data-subpage-id]') as HTMLElement | null;
        targetSubId = subBtn?.getAttribute('data-subpage-id') || null;
      }

      activePointerIdRef.current = null;
      dragHoveredSubPageIdRef.current = null;
      setIsPressDraggingRail(false);
      setDragHoveredSubPageId(null);

      if (targetSubId) {
        const allItems = Object.values(subPagesByGroupRef.current).flat();
        const found = allItems.find(it => it.id === targetSubId);
        if (found) {
          handleSelectSubPage(found);
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (
        activePointerIdRef.current !== null &&
        e.pointerId !== activePointerIdRef.current
      ) {
        return;
      }
      finishPressDrag(e.clientX, e.clientY);
    };

    const handlePointerCancel = () => {
      if (rafMoveIdRef.current !== null) {
        cancelAnimationFrame(rafMoveIdRef.current);
        rafMoveIdRef.current = null;
      }
      activePointerIdRef.current = null;
      dragHoveredSubPageIdRef.current = null;
      setIsPressDraggingRail(false);
      setDragHoveredSubPageId(null);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('blur', handlePointerCancel);

    return () => {
      if (rafMoveIdRef.current !== null) {
        cancelAnimationFrame(rafMoveIdRef.current);
        rafMoveIdRef.current = null;
      }
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('blur', handlePointerCancel);
    };
  }, [isPressDraggingRail, handleSelectSubPage]);

  const renderSidebarContent = () => (
    <div className="flex h-full w-full bg-white dark:bg-neutral-900 border-r border-velaza-200/80 dark:border-neutral-800 shadow-sm overflow-hidden select-none">
      {/* =====================================================================
          LEFT VERTICAL MAIN RAIL (App Velaza Palette)
          - Top: Unique Custom App Emblem Logo + People, Events, Finance, System
          - Bottom: Notifications (above divider line) + Divider Line + Settings
      ===================================================================== */}
      <div
        className="w-14 shrink-0 bg-velaza-800 dark:bg-neutral-950 border-r border-white/15 dark:border-neutral-800 flex flex-col items-center justify-between py-3 px-1.5 z-10 select-none touch-none"
      >
        {/* Top Brand Emblem Logo + Main Categories (People, Events, Finance, System) */}
        <div className="flex flex-col items-center gap-2.5 w-full">
          {/* Unique App Logo Emblem in Vertical Rail Top Area */}
          <div className="w-full flex flex-col items-center pb-2.5 mb-0.5 border-b border-white/15">
            <button
              type="button"
              onClick={() => {
                setSelectedGroup('HOME_HUB');
                setCurrentView(View.HOME_HUB);
                setIsOpen(false);
              }}
              title={`${churchName} — Home Hub`}
              aria-label="Go to Home Hub"
              className="group relative w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 via-emerald-600 to-velaza-950 p-[1.5px] shadow-md shadow-black/25 transition-opacity duration-150 hover:opacity-95 touch-manipulation cursor-pointer"
            >
              <div className="w-full h-full rounded-[14.5px] bg-gradient-to-b from-velaza-900 via-velaza-950 to-black flex items-center justify-center relative overflow-hidden">
                {/* Subtle ambient glow inside emblem */}
                <div className="absolute -top-2 inset-x-0 h-5 bg-emerald-400/25 blur-xs pointer-events-none" />
                <svg
                  viewBox="0 0 36 36"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-7 h-7 relative z-10 nav-icon-motion"
                >
                  {/* Sanctuary Arch / Shield Frame */}
                  <path
                    d="M18 4.5L7.5 11.2V23.5C7.5 27.6 12.1 30.8 18 32C23.9 30.8 28.5 27.6 28.5 23.5V11.2L18 4.5Z"
                    className="fill-emerald-500/15 stroke-emerald-300/80"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  {/* Open Stewardship Ledger Pages at Base */}
                  <path
                    d="M10.5 24.2C13 23.2 15.6 23.5 18 24.8C20.4 23.5 23 23.2 25.5 24.2V18.8C23 17.8 20.4 18.1 18 19.4C15.6 18.1 13 17.8 10.5 18.8V24.2Z"
                    className="fill-white/15 stroke-white/90"
                    strokeWidth="1.35"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Central Spire & Cross */}
                  <path
                    d="M18 8.2V17.2M14.8 11.4H21.2"
                    className="stroke-amber-300"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  {/* Crown / Spire Finial Dot */}
                  <circle cx="18" cy="6.2" r="1" className="fill-amber-300" />
                </svg>
              </div>
            </button>
          </div>

          {topRailGroups.map(grp => (
            <div key={grp.key} data-rail-group={grp.key} className="w-full flex justify-center">
              <RailItemButton
                groupKey={grp.key}
                label={grp.label}
                icon={grp.icon}
                isSelected={selectedGroup === grp.key}
                isDragActive={isPressDraggingRail && selectedGroup === grp.key}
                containsActiveView={activeGroupForCurrentView === grp.key}
                onSelect={handleSelectRailGroup}
                onPressStart={handlePressStartRailGroup}
              />
            </div>
          ))}
        </div>

        {/* Bottom Area: Notifications ABOVE the divider line, Settings BELOW the divider line */}
        <div className="flex flex-col items-center gap-2.5 w-full">
          {/* Notifications Button on top of the divider line */}
          <div data-rail-group={bottomNotificationsRailGroup.key} className="w-full flex justify-center">
            <RailItemButton
              groupKey={bottomNotificationsRailGroup.key}
              label={bottomNotificationsRailGroup.label}
              icon={bottomNotificationsRailGroup.icon}
              isSelected={selectedGroup === bottomNotificationsRailGroup.key}
              isDragActive={
                isPressDraggingRail && selectedGroup === bottomNotificationsRailGroup.key
              }
              containsActiveView={
                activeGroupForCurrentView === bottomNotificationsRailGroup.key
              }
              badgeCount={notificationsCount}
              onSelect={handleSelectRailGroup}
              onPressStart={handlePressStartRailGroup}
            />
          </div>

          {/* Divider Line on top of Settings Icon */}
          <div
            data-rail-group={bottomSettingsRailGroup.key}
            className="flex flex-col items-center pt-2.5 border-t border-white/15 w-full"
          >
            <RailItemButton
              groupKey={bottomSettingsRailGroup.key}
              label={bottomSettingsRailGroup.label}
              icon={bottomSettingsRailGroup.icon}
              isSelected={selectedGroup === bottomSettingsRailGroup.key}
              isDragActive={
                isPressDraggingRail && selectedGroup === bottomSettingsRailGroup.key
              }
              containsActiveView={
                activeGroupForCurrentView === bottomSettingsRailGroup.key
              }
              onSelect={handleSelectRailGroup}
              onPressStart={handlePressStartRailGroup}
            />
          </div>
        </div>
      </div>

      {/* =====================================================================
          RIGHT SUB-PAGE PANEL
      ===================================================================== */}
      <div className="flex-1 min-w-0 flex flex-col h-full bg-white dark:bg-neutral-900 select-none">
        {/* 1. Top Church Name & Subtitle Header */}
        <div className="px-4 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2.5 shrink-0 bg-gradient-to-b from-velaza-50/40 to-transparent dark:from-neutral-800/30">
          <div className="min-w-0 flex-1">
            <h1 className="text-xs sm:text-[13px] font-bold tracking-tight text-velaza-900 dark:text-white truncate leading-tight">
              {churchName}
            </h1>
            <p className="text-[10px] font-medium text-velaza-500 dark:text-slate-400 truncate leading-tight mt-0.5">
              Church Fin Book
            </p>
          </div>

          {/* Mobile & Tablet Close Drawer Button */}
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="xl:hidden group p-1.5 text-velaza-500 hover:bg-velaza-100 dark:hover:bg-neutral-800 rounded-xl transition-colors shrink-0 touch-manipulation cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4 nav-icon-motion" />
          </button>
        </div>

        {/* 2. Sub-Page Navigation List (Zero-Flicker GPU Transitions + Tactile Drag Target) */}
        <nav
          className={`flex-1 overflow-y-auto px-2.5 py-3 custom-scrollbar overscroll-contain select-none ${
            isPressDraggingRail ? 'touch-none' : 'touch-pan-y'
          }`}
          onPointerLeave={() => {
            if (!isPressDraggingRail) {
              dragHoveredSubPageIdRef.current = null;
              setDragHoveredSubPageId(null);
            }
          }}
        >
          <div className="space-y-1 relative">
            {currentSubPages.map(item => {
              const Icon = item.icon;
              const isActive =
                item.view === View.SETTINGS
                  ? currentView === View.SETTINGS &&
                    settingsTab === (item.settingsTab || 'PROFILE')
                  : item.view === View.MARRIAGE_REGISTRY && item.marriageTab
                  ? currentView === View.MARRIAGE_REGISTRY &&
                    marriageTab === item.marriageTab
                  : item.view === View.PORTAL_STUDIO && item.portalTab
                  ? currentView === View.PORTAL_STUDIO &&
                    portalTab === item.portalTab
                  : item.view === View.EVENTS && item.eventsTab
                  ? currentView === View.EVENTS && eventsTab === item.eventsTab
                  : item.view === View.MEMBERS && item.membersTab
                  ? currentView === View.MEMBERS &&
                    (item.membersTab === 'DASHBOARD'
                      ? membersTab === 'DASHBOARD'
                      : item.membersTab === 'GROUPS'
                      ? membersTab === 'GROUPS'
                      : item.membersTab === 'TEAMS'
                      ? membersTab === 'TEAMS'
                      : item.membersTab === 'FOLLOW_UPS'
                      ? membersTab === 'FOLLOW_UPS'
                      : item.membersTab === 'CONNECTION_CARD'
                      ? membersTab === 'CONNECTION_CARD'
                      : item.membersTab === 'PRAYER_REQUESTS'
                      ? membersTab === 'PRAYER_REQUESTS'
                      : item.membersTab === 'COMMUNICATION'
                      ? membersTab === 'COMMUNICATION'
                      : item.membersTab === 'CUSTOM_FIELDS'
                      ? membersTab === 'CUSTOM_FIELDS'
                      : membersTab === 'INDIVIDUALS' ||
                        membersTab === 'HOUSEHOLDS')
                  : currentView === item.view ||
                    (item.view === View.TRANSACTIONS &&
                      (currentView === View.INCOME ||
                        currentView === View.EXPENSE));

              const isDragTarget =
                isPressDraggingRail && dragHoveredSubPageId === item.id;
              const showNeutralPill = dragHoveredSubPageId
                ? isDragTarget
                : isActive;

              return (
                <button
                  key={item.id}
                  type="button"
                  data-subpage-id={item.id}
                  onClick={() => handleSelectSubPage(item)}
                  style={{
                    WebkitTapHighlightColor: 'transparent',
                  }}
                  className={`group relative w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] antialiased select-none touch-manipulation transition-colors duration-150 ease-out cursor-pointer ${
                    showNeutralPill
                      ? 'bg-velaza-100 dark:bg-neutral-800 border border-velaza-300/90 dark:border-neutral-700 text-velaza-950 dark:text-white font-bold shadow-2xs'
                      : 'border border-transparent text-velaza-800 dark:text-slate-200 hover:bg-velaza-50/80 dark:hover:bg-neutral-800/60 hover:text-velaza-950 dark:hover:text-white font-semibold'
                  }`}
                >
                  {/* Crisp Left Accent Indicator Bar */}
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 inset-y-2 w-1 rounded-r-full bg-velaza-800 dark:bg-white transition-opacity duration-150 pointer-events-none ${
                      showNeutralPill ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <Icon
                      strokeWidth={showNeutralPill ? 2.25 : 2}
                      className={`w-4 h-4 shrink-0 nav-icon-motion ${
                        showNeutralPill
                          ? 'text-velaza-950 dark:text-white'
                          : 'text-velaza-700 dark:text-slate-300'
                      }`}
                    />
                    <span className="truncate leading-snug">{item.label}</span>
                  </div>

                  {item.badge !== undefined && Number(item.badge) > 0 && (
                    <span
                      className={`relative z-10 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold tabular-nums shrink-0 transition-colors duration-150 ${
                        showNeutralPill
                          ? 'bg-velaza-800 text-white dark:bg-neutral-700 dark:text-white'
                          : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* 3. Bottom User Profile Card */}
        <div className="p-3 border-t border-velaza-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectedGroup('SETTINGS');
              if (setSettingsTab) setSettingsTab('PROFILE');
              setCurrentView(View.SETTINGS);
              setIsOpen(false);
            }}
            className="w-full flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-velaza-50/75 dark:hover:bg-neutral-800/75 transition-colors text-left group touch-manipulation active:scale-[0.99] cursor-pointer"
            title="Open Profile Settings"
          >
            <div className="w-9 h-9 rounded-full bg-velaza-100 dark:bg-neutral-800 flex items-center justify-center text-velaza-800 dark:text-emerald-400 font-bold text-xs overflow-hidden shrink-0 border border-velaza-200 dark:border-neutral-700 shadow-2xs">
              {userProfile?.photoURL ? (
                <img
                  src={userProfile.photoURL}
                  alt="Profile"
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : userEmail ? (
                userEmail.charAt(0).toUpperCase()
              ) : (
                'U'
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-velaza-900 dark:text-white truncate leading-tight">
                {userProfile?.name || 'Administrator'}
              </p>
              <div className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 text-[10px] font-semibold leading-none">
                <Crown className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">Administrator</span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );

  const mobileBottomTabs: {
    id: string;
    label: string;
    icon: React.ElementType;
    isActive: () => boolean;
    onSelect: () => void;
  }[] = [
    {
      id: 'MOB_HOME_HUB',
      label: 'Home',
      icon: Home,
      isActive: () => !isOpen && currentView === View.HOME_HUB,
      onSelect: () => {
        setSelectedGroup('HOME_HUB');
        setCurrentView(View.HOME_HUB);
        setIsOpen(false);
      },
    },
    {
      id: 'MOB_MEMBERS',
      label: 'Members',
      icon: Users,
      isActive: () =>
        !isOpen &&
        currentView === View.MEMBERS &&
        (membersTab === 'INDIVIDUALS' || membersTab === 'HOUSEHOLDS'),
      onSelect: () => {
        setSelectedGroup('MEMBERS');
        if (setMembersTab) setMembersTab('INDIVIDUALS');
        setCurrentView(View.MEMBERS);
        setIsOpen(false);
      },
    },
    {
      id: 'MOB_ADD_TRANSACTION',
      label: 'Add',
      icon: PlusCircle,
      isActive: () => !isOpen && currentView === View.ADD_TRANSACTION,
      onSelect: () => {
        setSelectedGroup('FINANCE');
        setCurrentView(View.ADD_TRANSACTION);
        setIsOpen(false);
      },
    },
    {
      id: 'MOB_COMMUNICATION',
      label: 'Comms',
      icon: MessageSquare,
      isActive: () =>
        !isOpen &&
        ((currentView === View.MEMBERS && membersTab === 'COMMUNICATION') ||
          currentView === View.EMAIL_BUILDER),
      onSelect: () => {
        setSelectedGroup('MEMBERS');
        if (setMembersTab) setMembersTab('COMMUNICATION');
        setCurrentView(View.MEMBERS);
        setIsOpen(false);
      },
    },
    {
      id: 'MOB_MENU',
      label: 'Menu',
      icon: Menu,
      isActive: () =>
        isOpen ||
        !(
          currentView === View.HOME_HUB ||
          currentView === View.ADD_TRANSACTION ||
          currentView === View.EMAIL_BUILDER ||
          (currentView === View.MEMBERS &&
            ['INDIVIDUALS', 'HOUSEHOLDS', 'COMMUNICATION'].includes(membersTab))
        ),
      onSelect: () => {
        setIsOpen(!isOpen);
      },
    },
  ];

  const mainCapsuleTabs = mobileBottomTabs.slice(0, 4);
  const menuCircleTab = mobileBottomTabs[4];
  const activeMainIdx = mainCapsuleTabs.findIndex(t => t.isActive());
  const isMenuCircleActive = menuCircleTab.isActive() || activeMainIdx === -1;

  // Remember the last active index in the 4-tab capsule so the pill stays in position when fading out
  const lastMainIdxRef = useRef<number>(0);
  if (activeMainIdx >= 0) {
    lastMainIdxRef.current = activeMainIdx;
  }
  const slideIdx = activeMainIdx >= 0 ? activeMainIdx : lastMainIdxRef.current;

  return (
    <>
      {/* Desktop Sidebar (Permanent >= 1280px) */}
      <aside className="hidden xl:block w-72 h-screen fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile & Tablet Hamburger Drawer (Safe-Area Aware, Zero stuck overlay) */}
      <div
        aria-hidden={!isOpen}
        className={`xl:hidden fixed inset-0 z-50 transition-opacity duration-200 ease-out ${
          isOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Subtle Blur + Dim Backdrop */}
        <div
          className={`absolute inset-0 bg-black/30 dark:bg-black/55 backdrop-blur-xs transition-opacity duration-200 ${
            isOpen
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
          onClick={() => {
            setIsOpen(false);
          }}
        />

        {/* Crisp Drawer Panel with Calm Slide Transition */}
        <div
          style={{
            paddingTop: 'env(safe-area-inset-top, 0px)',
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            paddingLeft: 'env(safe-area-inset-left, 0px)',
          }}
          className={`absolute inset-y-0 left-0 w-[86vw] max-w-80 bg-white dark:bg-neutral-900 shadow-2xl transition-transform duration-200 ease-out antialiased ${
            isOpen
              ? 'translate-x-0 pointer-events-auto'
              : '-translate-x-full pointer-events-none'
          }`}
        >
          {renderSidebarContent()}
        </div>
      </div>

      {/* Classic Frosted Split Floating Bottom Navigation Bar (Mobile & Tablet Portrait + Landscape) */}
      <div className="xl:hidden fixed safe-dock-offset z-40 flex justify-center pointer-events-none no-print">
        <div className="pointer-events-auto w-full max-w-[460px] md:max-w-[520px] flex items-center gap-2.5 sm:gap-3 select-none touch-manipulation">
          {/* LEFT MAIN PILL CAPSULE (4 Tabs: Home, Members, Add, Comms) */}
          <nav
            aria-label="Primary Bottom Navigation"
            onTouchMove={e => {
              const touch = e.touches[0];
              if (!touch) return;
              const el = document.elementFromPoint(touch.clientX, touch.clientY);
              const btn = el?.closest('[data-dock-index]') as HTMLElement | null;
              if (!btn) return;
              const idx = Number(btn.getAttribute('data-dock-index'));
              if (
                !Number.isNaN(idx) &&
                idx >= 0 &&
                idx < mainCapsuleTabs.length &&
                idx !== activeMainIdx
              ) {
                mainCapsuleTabs[idx].onSelect();
              }
            }}
            className="relative flex-1 h-16 landscape-compact-dock p-1.5 rounded-full bg-white/88 dark:bg-neutral-900/88 backdrop-blur-2xl border border-velaza-200/90 dark:border-white/15 shadow-[0_12px_32px_-8px_rgba(15,35,30,0.22)] dark:shadow-[0_14px_36px_-8px_rgba(0,0,0,0.75)] grid grid-cols-4 items-center"
          >
            {/* Calm Sliding Active Pill Indicator */}
            <div
              aria-hidden="true"
              style={{
                width: 'calc((100% - 0.75rem) / 4)',
                backgroundColor: 'var(--app-cta)',
                transform: `translate3d(${slideIdx * 100}%, 0, 0)`,
              }}
              className={`absolute top-1.5 bottom-1.5 left-1.5 rounded-full shadow-sm transition-all duration-180 ease-out pointer-events-none ${
                activeMainIdx >= 0 ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {mainCapsuleTabs.map((tab, idx) => {
              const Icon = tab.icon;
              const active = idx === activeMainIdx;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-dock-index={idx}
                  onClick={tab.onSelect}
                  style={active ? { color: 'var(--app-cta-fg)' } : undefined}
                  className={`group relative z-10 h-full w-full rounded-full flex flex-col items-center justify-center gap-1 transition-colors duration-150 ease-out touch-manipulation cursor-pointer ${
                    active
                      ? 'font-bold'
                      : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white font-semibold'
                  }`}
                >
                  <Icon className="w-5 h-5 nav-icon-motion" />
                  <span className="text-[10px] sm:text-[11px] leading-none tracking-tight truncate max-w-[84px] px-0.5">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* RIGHT SEPARATE FROSTED CIRCLE BUTTON FOR MENU */}
          <button
            type="button"
            onClick={menuCircleTab.onSelect}
            aria-label="Open Navigation Menu"
            style={
              isMenuCircleActive
                ? {
                    backgroundColor: 'var(--app-cta)',
                    borderColor: 'var(--app-cta)',
                    color: 'var(--app-cta-fg)',
                  }
                : {
                    backgroundColor: 'var(--app-glass)',
                    borderColor: 'var(--app-glass-border)',
                  }
            }
            className={`group relative w-16 h-16 landscape-compact-dock rounded-full shrink-0 flex flex-col items-center justify-center gap-1 backdrop-blur-2xl border transition-colors duration-150 ease-out touch-manipulation cursor-pointer ${
              isMenuCircleActive
                ? 'font-bold shadow-md'
                : 'text-velaza-700 dark:text-neutral-200 hover:text-velaza-900 dark:hover:text-white font-semibold shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_36px_-8px_rgba(0,0,0,0.75)]'
            }`}
          >
            <Menu className="w-5 h-5 nav-icon-motion" />
            <span className="text-[10.5px] leading-none tracking-tight">
              Menu
            </span>
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
