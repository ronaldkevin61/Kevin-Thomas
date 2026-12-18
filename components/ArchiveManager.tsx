import React, { useState, useMemo, useEffect } from 'react';
import {
  Archive,
  RotateCcw,
  Trash2,
  Search,
  ArrowLeftRight,
  Landmark,
  PieChart,
  Users,
  Building2,
  Layers,
  X,
  Download,
  GraduationCap,
  Calendar,
  FileText,
  ShieldCheck,
  Package,
  UserCheck,
} from 'lucide-react';
import {
  Transaction,
  TransactionType,
  Fund,
  Budget,
  Member,
  Payee,
  Batch,
  AppSettings,
  SundaySchoolArchivedAcademicYear as SundaySchoolArchivedYearSnapshot,
  SundaySchoolClass,
  CustomGroup,
  CustomTeam,
  ChurchEvent,
  ChurchFormItem,
  ChildSafetyRecord as ChildSafetyClearanceRecord,
  ChurchInventoryItem as ChurchInventoryAsset,
} from '../types';
import ListPagination from './ListPagination';
import { CustomSelect } from './CustomSelect';
import {
  useBulkSelection,
  BulkCheckbox,
  BulkToolbarControls,
  BulkActionBar,
  ConfirmArchiveRestoreModal,
  PageTopActions,
  exportRowsToCsv,
} from './BulkActionSystem';

interface ArchiveManagerProps {
  transactions: Transaction[];
  funds: Fund[];
  budgets: Budget[];
  members: Member[];
  payees: Payee[];
  batches?: Batch[];
  settings?: AppSettings;
  onSaveSettings?: (nextSettings: AppSettings) => Promise<void> | void;
  onRestoreTransaction: (tx: Transaction) => Promise<void>;
  onDeleteTransaction: (id: string) => Promise<void>;
  onRestoreFund: (fund: Fund) => Promise<void>;
  onDeleteFund: (id: string) => Promise<void>;
  onRestoreBudget: (budget: Budget) => Promise<void>;
  onDeleteBudget: (id: string) => Promise<void>;
  onRestoreMember: (member: Member) => Promise<void>;
  onDeleteMember: (id: string) => Promise<void>;
  onRestorePayee: (payee: Payee) => Promise<void>;
  onDeletePayee: (id: string) => Promise<void>;
  onRestoreBatch?: (batch: Batch) => Promise<void> | void;
  onDeleteBatch?: (id: string) => Promise<void> | void;
  currencySymbol: string;
}

type ArchiveEntityTab =
  | 'TRANSACTIONS'
  | 'BATCHES'
  | 'FUNDS'
  | 'BUDGETS'
  | 'MEMBERS'
  | 'PAYEES'
  | 'SUNDAY_SCHOOL'
  | 'GROUPS'
  | 'TEAMS'
  | 'EVENTS'
  | 'FORMS'
  | 'CHILD_SAFETY'
  | 'INVENTORY';

const PAGE_SIZE = 20;

const readLocalJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const writeLocalJson = <T,>(key: string, val: T) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore
  }
};

const ArchiveManager: React.FC<ArchiveManagerProps> = ({
  transactions,
  funds,
  budgets,
  members,
  payees,
  batches = [],
  settings,
  onSaveSettings,
  onRestoreTransaction,
  onDeleteTransaction,
  onRestoreFund,
  onDeleteFund,
  onRestoreBudget,
  onDeleteBudget,
  onRestoreMember,
  onDeleteMember,
  onRestorePayee,
  onDeletePayee,
  onRestoreBatch,
  onDeleteBatch,
  currencySymbol,
}) => {
  const [activeTab, setActiveTab] = useState<ArchiveEntityTab>('TRANSACTIONS');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [localRefreshTick, setLocalRefreshTick] = useState(0);
  const [pendingRestore, setPendingRestore] = useState<{
    label: string;
    onConfirm: () => void;
  } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    label: string;
    onConfirm: () => void;
  } | null>(null);

  const archivedTransactions = useMemo(
    () => transactions.filter(t => Boolean(t.isArchived)),
    [transactions]
  );
  const archivedBatches = useMemo(
    () => batches.filter(b => Boolean(b.isArchived)),
    [batches]
  );
  const archivedFunds = useMemo(
    () => funds.filter(f => Boolean(f.isArchived)),
    [funds]
  );
  const archivedBudgets = useMemo(
    () => budgets.filter(b => Boolean(b.isArchived)),
    [budgets]
  );
  const archivedMembers = useMemo(
    () => members.filter(m => Boolean(m.isArchived)),
    [members]
  );
  const archivedPayees = useMemo(
    () => payees.filter(p => Boolean(p.isArchived)),
    [payees]
  );

  // Sunday School Archived Years + Archived Classes
  const archivedSundaySchoolItems = useMemo(() => {
    const years: SundaySchoolArchivedYearSnapshot[] =
      settings?.sundaySchoolArchivedYears ||
      readLocalJson<SundaySchoolArchivedYearSnapshot[]>(
        'cfb_sunday_school_archived_years_v1',
        []
      );
    const classes: SundaySchoolClass[] =
      settings?.sundaySchoolClasses ||
      readLocalJson<SundaySchoolClass[]>('cfb_sunday_school_classes_v2', []);
    const archivedClasses = classes.filter(c => Boolean((c as any).isArchived));
    return [
      ...years.map(y => ({
        id: `year_${y.id}`,
        kind: 'YEAR' as const,
        name: `Academic Year ${y.academicYear || y.yearLabel || ''}`,
        details: `${(y.classes || y.classesSnapshot || []).length} Classes • Archived ${y.archivedAt?.slice(0, 10) || ''}`,
        raw: y,
      })),
      ...archivedClasses.map(c => ({
        id: `class_${c.id}`,
        kind: 'CLASS' as const,
        name: c.name,
        details: `${c.ageRange || 'Sunday School'} • ${c.room || 'Sunday School Class'}`,
        raw: c,
      })),
    ];
  }, [settings, localRefreshTick]);

  const archivedGroups = useMemo(() => {
    const allGroups: CustomGroup[] =
      settings?.customGroups || readLocalJson<CustomGroup[]>('cfb_custom_groups_v1', []);
    return allGroups.filter(g => Boolean((g as any).isArchived));
  }, [settings, localRefreshTick]);

  const archivedTeams = useMemo(() => {
    const allTeams: CustomTeam[] =
      settings?.customTeams || readLocalJson<CustomTeam[]>('cfb_custom_teams_v1', []);
    return allTeams.filter(t => Boolean((t as any).isArchived));
  }, [settings, localRefreshTick]);

  const archivedEvents = useMemo(() => {
    const allEvents: ChurchEvent[] =
      settings?.churchEvents || readLocalJson<ChurchEvent[]>('cfb_church_events_v1', []);
    return allEvents.filter(e => Boolean((e as any).isArchived));
  }, [settings, localRefreshTick]);

  const archivedForms = useMemo(() => {
    const allForms: ChurchFormItem[] =
      settings?.churchForms || readLocalJson<ChurchFormItem[]>('cfb_church_forms_v1', []);
    return allForms.filter(
      f => Boolean((f as any).isArchived) || f.status === 'CLOSED'
    );
  }, [settings, localRefreshTick]);

  const archivedChildSafety = useMemo(() => {
    const allRecords: ChildSafetyClearanceRecord[] =
      settings?.childSafetyRecords ||
      readLocalJson<ChildSafetyClearanceRecord[]>('cfb_child_safety_v1', []);
    return allRecords.filter(r => Boolean((r as any).isArchived));
  }, [settings, localRefreshTick]);

  const archivedInventory = useMemo(() => {
    const allAssets: ChurchInventoryAsset[] =
      settings?.churchInventoryItems ||
      readLocalJson<ChurchInventoryAsset[]>('cfb_inventory_assets_v1', []);
    return allAssets.filter(a => Boolean(a.isArchived));
  }, [settings, localRefreshTick]);

  const totalArchivedCount =
    archivedTransactions.length +
    archivedBatches.length +
    archivedFunds.length +
    archivedBudgets.length +
    archivedMembers.length +
    archivedPayees.length +
    archivedSundaySchoolItems.length +
    archivedGroups.length +
    archivedTeams.length +
    archivedEvents.length +
    archivedForms.length +
    archivedChildSafety.length +
    archivedInventory.length;

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchTerm]);

  const q = searchTerm.trim().toLowerCase();

  const filteredTx = useMemo(() => {
    if (!q) return archivedTransactions;
    return archivedTransactions.filter(
      t =>
        t.category.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.payee || '').toLowerCase().includes(q) ||
        t.date.includes(q)
    );
  }, [archivedTransactions, q]);

  const filteredBatches = useMemo(() => {
    if (!q) return archivedBatches;
    return archivedBatches.filter(
      b =>
        b.name.toLowerCase().includes(q) ||
        (b.notes || '').toLowerCase().includes(q) ||
        b.date.includes(q)
    );
  }, [archivedBatches, q]);

  const filteredFunds = useMemo(() => {
    if (!q) return archivedFunds;
    return archivedFunds.filter(
      f =>
        f.name.toLowerCase().includes(q) ||
        (f.description || '').toLowerCase().includes(q)
    );
  }, [archivedFunds, q]);

  const filteredBudgets = useMemo(() => {
    if (!q) return archivedBudgets;
    return archivedBudgets.filter(b => b.name.toLowerCase().includes(q));
  }, [archivedBudgets, q]);

  const filteredMembers = useMemo(() => {
    if (!q) return archivedMembers;
    return archivedMembers.filter(
      m =>
        m.name.toLowerCase().includes(q) ||
        (m.mobile || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q)
    );
  }, [archivedMembers, q]);

  const filteredPayees = useMemo(() => {
    if (!q) return archivedPayees;
    return archivedPayees.filter(
      p =>
        p.name.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    );
  }, [archivedPayees, q]);

  const filteredSundaySchool = useMemo(() => {
    if (!q) return archivedSundaySchoolItems;
    return archivedSundaySchoolItems.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        item.details.toLowerCase().includes(q)
    );
  }, [archivedSundaySchoolItems, q]);

  const filteredGroups = useMemo(() => {
    if (!q) return archivedGroups;
    return archivedGroups.filter(
      g =>
        g.name.toLowerCase().includes(q) ||
        (g.category || '').toLowerCase().includes(q)
    );
  }, [archivedGroups, q]);

  const filteredTeams = useMemo(() => {
    if (!q) return archivedTeams;
    return archivedTeams.filter(
      t =>
        t.name.toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
    );
  }, [archivedTeams, q]);

  const filteredEvents = useMemo(() => {
    if (!q) return archivedEvents;
    return archivedEvents.filter(
      e =>
        e.title.toLowerCase().includes(q) ||
        (e.category || '').toLowerCase().includes(q)
    );
  }, [archivedEvents, q]);

  const filteredForms = useMemo(() => {
    if (!q) return archivedForms;
    return archivedForms.filter(
      f =>
        f.title.toLowerCase().includes(q) ||
        (f.category || '').toLowerCase().includes(q)
    );
  }, [archivedForms, q]);

  const filteredChildSafety = useMemo(() => {
    if (!q) return archivedChildSafety;
    return archivedChildSafety.filter(
      r =>
        r.memberName.toLowerCase().includes(q) ||
        r.role.toLowerCase().includes(q)
    );
  }, [archivedChildSafety, q]);

  const filteredInventory = useMemo(() => {
    if (!q) return archivedInventory;
    return archivedInventory.filter(
      a =>
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        (a.location || '').toLowerCase().includes(q)
    );
  }, [archivedInventory, q]);

  // Restore & Delete helpers for app settings entities
  const handleRestoreSundaySchoolItem = (item: (typeof archivedSundaySchoolItems)[number]) => {
    if (item.kind === 'YEAR') {
      const snap = item.raw as SundaySchoolArchivedYearSnapshot;
      const years: SundaySchoolArchivedYearSnapshot[] =
        settings?.sundaySchoolArchivedYears ||
        readLocalJson<SundaySchoolArchivedYearSnapshot[]>(
          'cfb_sunday_school_archived_years_v1',
          []
        );
      const nextYears = years.filter(y => y.id !== snap.id);
      const restoredClasses = snap.classes || snap.classesSnapshot || [];
      writeLocalJson('cfb_sunday_school_archived_years_v1', nextYears);
      writeLocalJson('cfb_sunday_school_classes_v2', restoredClasses);
      if (settings && onSaveSettings) {
        onSaveSettings({
          ...settings,
          sundaySchoolArchivedYears: nextYears,
          sundaySchoolClasses: restoredClasses,
          sundaySchoolAttendance: snap.attendanceSessions,
          sundaySchoolBadges: snap.badges,
          sundaySchoolExamRecords: snap.examRecords,
        });
      }
    } else {
      const cls = item.raw as SundaySchoolClass;
      const classes: SundaySchoolClass[] =
        settings?.sundaySchoolClasses ||
        readLocalJson<SundaySchoolClass[]>('cfb_sunday_school_classes_v2', []);
      const nextClasses = classes.map(c =>
        c.id === cls.id ? ({ ...c, isArchived: false } as SundaySchoolClass) : c
      );
      writeLocalJson('cfb_sunday_school_classes_v2', nextClasses);
      if (settings && onSaveSettings) {
        onSaveSettings({
          ...settings,
          sundaySchoolClasses: nextClasses,
        });
      }
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleDeleteSundaySchoolItem = (item: (typeof archivedSundaySchoolItems)[number]) => {
    if (item.kind === 'YEAR') {
      const snap = item.raw as SundaySchoolArchivedYearSnapshot;
      const years: SundaySchoolArchivedYearSnapshot[] =
        settings?.sundaySchoolArchivedYears ||
        readLocalJson<SundaySchoolArchivedYearSnapshot[]>(
          'cfb_sunday_school_archived_years_v1',
          []
        );
      const nextYears = years.filter(y => y.id !== snap.id);
      writeLocalJson('cfb_sunday_school_archived_years_v1', nextYears);
      if (settings && onSaveSettings) {
        onSaveSettings({
          ...settings,
          sundaySchoolArchivedYears: nextYears,
        });
      }
    } else {
      const cls = item.raw as SundaySchoolClass;
      const classes: SundaySchoolClass[] =
        settings?.sundaySchoolClasses ||
        readLocalJson<SundaySchoolClass[]>('cfb_sunday_school_classes_v2', []);
      const nextClasses = classes.filter(c => c.id !== cls.id);
      writeLocalJson('cfb_sunday_school_classes_v2', nextClasses);
      if (settings && onSaveSettings) {
        onSaveSettings({
          ...settings,
          sundaySchoolClasses: nextClasses,
        });
      }
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleRestoreGroup = (group: CustomGroup) => {
    const allGroups: CustomGroup[] =
      settings?.customGroups || readLocalJson<CustomGroup[]>('cfb_custom_groups_v1', []);
    const next = allGroups.map(g =>
      g.id === group.id ? ({ ...g, isArchived: false } as CustomGroup) : g
    );
    writeLocalJson('cfb_custom_groups_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, customGroups: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleDeleteGroup = (id: string) => {
    const allGroups: CustomGroup[] =
      settings?.customGroups || readLocalJson<CustomGroup[]>('cfb_custom_groups_v1', []);
    const next = allGroups.filter(g => g.id !== id);
    writeLocalJson('cfb_custom_groups_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, customGroups: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleRestoreTeam = (team: CustomTeam) => {
    const allTeams: CustomTeam[] =
      settings?.customTeams || readLocalJson<CustomTeam[]>('cfb_custom_teams_v1', []);
    const next = allTeams.map(t =>
      t.id === team.id ? ({ ...t, isArchived: false } as CustomTeam) : t
    );
    writeLocalJson('cfb_custom_teams_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, customTeams: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleDeleteTeam = (id: string) => {
    const allTeams: CustomTeam[] =
      settings?.customTeams || readLocalJson<CustomTeam[]>('cfb_custom_teams_v1', []);
    const next = allTeams.filter(t => t.id !== id);
    writeLocalJson('cfb_custom_teams_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, customTeams: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleRestoreEvent = (ev: ChurchEvent) => {
    const allEvents: ChurchEvent[] =
      settings?.churchEvents || readLocalJson<ChurchEvent[]>('cfb_church_events_v1', []);
    const next = allEvents.map(e =>
      e.id === ev.id ? ({ ...e, isArchived: false } as ChurchEvent) : e
    );
    writeLocalJson('cfb_church_events_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, churchEvents: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleDeleteEvent = (id: string) => {
    const allEvents: ChurchEvent[] =
      settings?.churchEvents || readLocalJson<ChurchEvent[]>('cfb_church_events_v1', []);
    const next = allEvents.filter(e => e.id !== id);
    writeLocalJson('cfb_church_events_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, churchEvents: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleRestoreForm = (form: ChurchFormItem) => {
    const allForms: ChurchFormItem[] =
      settings?.churchForms || readLocalJson<ChurchFormItem[]>('cfb_church_forms_v1', []);
    const next = allForms.map(f =>
      f.id === form.id
        ? ({ ...f, isArchived: false, status: 'ACTIVE' } as ChurchFormItem)
        : f
    );
    writeLocalJson('cfb_church_forms_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, churchForms: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleDeleteForm = (id: string) => {
    const allForms: ChurchFormItem[] =
      settings?.churchForms || readLocalJson<ChurchFormItem[]>('cfb_church_forms_v1', []);
    const next = allForms.filter(f => f.id !== id);
    writeLocalJson('cfb_church_forms_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, churchForms: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleRestoreChildSafety = (rec: ChildSafetyClearanceRecord) => {
    const allRecords: ChildSafetyClearanceRecord[] =
      settings?.childSafetyRecords ||
      readLocalJson<ChildSafetyClearanceRecord[]>('cfb_child_safety_v1', []);
    const next = allRecords.map(r =>
      r.id === rec.id
        ? ({ ...r, isArchived: false } as ChildSafetyClearanceRecord)
        : r
    );
    writeLocalJson('cfb_child_safety_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, childSafetyRecords: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleDeleteChildSafety = (id: string) => {
    const allRecords: ChildSafetyClearanceRecord[] =
      settings?.childSafetyRecords ||
      readLocalJson<ChildSafetyClearanceRecord[]>('cfb_child_safety_v1', []);
    const next = allRecords.filter(r => r.id !== id);
    writeLocalJson('cfb_child_safety_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, childSafetyRecords: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleRestoreInventory = (asset: ChurchInventoryAsset) => {
    const allAssets: ChurchInventoryAsset[] =
      settings?.churchInventoryItems ||
      readLocalJson<ChurchInventoryAsset[]>('cfb_inventory_assets_v1', []);
    const next = allAssets.map(a =>
      a.id === asset.id
        ? ({ ...a, isArchived: false, archivedAt: undefined } as ChurchInventoryAsset)
        : a
    );
    writeLocalJson('cfb_inventory_assets_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, churchInventoryItems: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const handleDeleteInventory = (id: string) => {
    const allAssets: ChurchInventoryAsset[] =
      settings?.churchInventoryItems ||
      readLocalJson<ChurchInventoryAsset[]>('cfb_inventory_assets_v1', []);
    const next = allAssets.filter(a => a.id !== id);
    writeLocalJson('cfb_inventory_assets_v1', next);
    if (settings && onSaveSettings) {
      onSaveSettings({ ...settings, churchInventoryItems: next });
    }
    setLocalRefreshTick(t => t + 1);
  };

  const tabs: {
    id: ArchiveEntityTab;
    label: string;
    count: number;
    icon: React.ElementType;
  }[] = [
    {
      id: 'TRANSACTIONS',
      label: 'Transactions',
      count: archivedTransactions.length,
      icon: ArrowLeftRight,
    },
    {
      id: 'BATCHES',
      label: 'Batches',
      count: archivedBatches.length,
      icon: Layers,
    },
    {
      id: 'FUNDS',
      label: 'Funds',
      count: archivedFunds.length,
      icon: Landmark,
    },
    {
      id: 'BUDGETS',
      label: 'Budgets',
      count: archivedBudgets.length,
      icon: PieChart,
    },
    {
      id: 'MEMBERS',
      label: 'Members',
      count: archivedMembers.length,
      icon: Users,
    },
    {
      id: 'PAYEES',
      label: 'Payees',
      count: archivedPayees.length,
      icon: Building2,
    },
    {
      id: 'SUNDAY_SCHOOL',
      label: 'Sunday School',
      count: archivedSundaySchoolItems.length,
      icon: GraduationCap,
    },
    {
      id: 'GROUPS',
      label: 'Groups',
      count: archivedGroups.length,
      icon: Users,
    },
    {
      id: 'TEAMS',
      label: 'Teams',
      count: archivedTeams.length,
      icon: UserCheck,
    },
    {
      id: 'EVENTS',
      label: 'Events',
      count: archivedEvents.length,
      icon: Calendar,
    },
    {
      id: 'FORMS',
      label: 'Forms',
      count: archivedForms.length,
      icon: FileText,
    },
    {
      id: 'CHILD_SAFETY',
      label: 'Child Safety',
      count: archivedChildSafety.length,
      icon: ShieldCheck,
    },
    {
      id: 'INVENTORY',
      label: 'Inventory',
      count: archivedInventory.length,
      icon: Package,
    },
  ];

  const activeItems = useMemo<{ id: string; label: string; subLabel: string; raw: any }[]>(() => {
    switch (activeTab) {
      case 'TRANSACTIONS':
        return filteredTx.map(t => ({
          id: t.id,
          label: `${t.category} (${t.date})`,
          subLabel: t.description || t.payee || t.paymentMethod,
          raw: t,
        }));
      case 'BATCHES':
        return filteredBatches.map(b => ({
          id: b.id,
          label: b.name,
          subLabel: `${b.date} • ${b.notes || 'Collection / Expense Batch'}`,
          raw: b,
        }));
      case 'FUNDS':
        return filteredFunds.map(f => ({
          id: f.id,
          label: f.name,
          subLabel: f.description || 'Designated Church Fund',
          raw: f,
        }));
      case 'BUDGETS':
        return filteredBudgets.map(b => ({
          id: b.id,
          label: b.name,
          subLabel: `Target: ${currencySymbol}${b.amount.toLocaleString()}`,
          raw: b,
        }));
      case 'MEMBERS':
        return filteredMembers.map(m => ({
          id: m.id,
          label: m.name,
          subLabel: m.mobile || m.email || 'Church Member',
          raw: m,
        }));
      case 'PAYEES':
        return filteredPayees.map(p => ({
          id: p.id,
          label: p.name,
          subLabel: p.category || p.mobile || 'Vendor / Payee',
          raw: p,
        }));
      case 'SUNDAY_SCHOOL':
        return filteredSundaySchool.map(item => ({
          id: item.id,
          label: item.name,
          subLabel: item.details,
          raw: item,
        }));
      case 'GROUPS':
        return filteredGroups.map(g => ({
          id: g.id,
          label: g.name,
          subLabel: `${g.category || 'Group'} • ${g.memberIds?.length || 0} members`,
          raw: g,
        }));
      case 'TEAMS':
        return filteredTeams.map(t => ({
          id: t.id,
          label: t.name,
          subLabel: `${t.category || 'Ministry Team'} • ${t.leaderName || 'Team'}`,
          raw: t,
        }));
      case 'EVENTS':
        return filteredEvents.map(e => ({
          id: e.id,
          label: e.title,
          subLabel: `${e.date} • ${e.category || 'Event'}`,
          raw: e,
        }));
      case 'FORMS':
        return filteredForms.map(f => ({
          id: f.id,
          label: f.title,
          subLabel: `${f.category} • ${f.submissions?.length || 0} submissions`,
          raw: f,
        }));
      case 'CHILD_SAFETY':
        return filteredChildSafety.map(r => ({
          id: r.id,
          label: r.memberName,
          subLabel: `${r.role} • ${r.clearanceBadge || r.clearanceStatus || 'CLEARED'}`,
          raw: r,
        }));
      case 'INVENTORY':
        return filteredInventory.map(a => ({
          id: a.id,
          label: a.name,
          subLabel: `${a.category} • Qty: ${a.quantity} • ${a.location}`,
          raw: a,
        }));
    }
  }, [
    activeTab,
    filteredTx,
    filteredBatches,
    filteredFunds,
    filteredBudgets,
    filteredMembers,
    filteredPayees,
    filteredSundaySchool,
    filteredGroups,
    filteredTeams,
    filteredEvents,
    filteredForms,
    filteredChildSafety,
    filteredInventory,
    currencySymbol,
  ]);

  const executeRestoreOne = (raw: any) => {
    switch (activeTab) {
      case 'TRANSACTIONS':
        onRestoreTransaction(raw);
        break;
      case 'BATCHES':
        onRestoreBatch?.(raw);
        break;
      case 'FUNDS':
        onRestoreFund(raw);
        break;
      case 'BUDGETS':
        onRestoreBudget(raw);
        break;
      case 'MEMBERS':
        onRestoreMember(raw);
        break;
      case 'PAYEES':
        onRestorePayee(raw);
        break;
      case 'SUNDAY_SCHOOL':
        handleRestoreSundaySchoolItem(raw);
        break;
      case 'GROUPS':
        handleRestoreGroup(raw);
        break;
      case 'TEAMS':
        handleRestoreTeam(raw);
        break;
      case 'EVENTS':
        handleRestoreEvent(raw);
        break;
      case 'FORMS':
        handleRestoreForm(raw);
        break;
      case 'CHILD_SAFETY':
        handleRestoreChildSafety(raw);
        break;
      case 'INVENTORY':
        handleRestoreInventory(raw);
        break;
    }
  };

  const executeDeleteOne = (id: string, raw: any) => {
    switch (activeTab) {
      case 'TRANSACTIONS':
        onDeleteTransaction(id);
        break;
      case 'BATCHES':
        onDeleteBatch?.(id);
        break;
      case 'FUNDS':
        onDeleteFund(id);
        break;
      case 'BUDGETS':
        onDeleteBudget(id);
        break;
      case 'MEMBERS':
        onDeleteMember(id);
        break;
      case 'PAYEES':
        onDeletePayee(id);
        break;
      case 'SUNDAY_SCHOOL':
        handleDeleteSundaySchoolItem(raw);
        break;
      case 'GROUPS':
        handleDeleteGroup(id);
        break;
      case 'TEAMS':
        handleDeleteTeam(id);
        break;
      case 'EVENTS':
        handleDeleteEvent(id);
        break;
      case 'FORMS':
        handleDeleteForm(id);
        break;
      case 'CHILD_SAFETY':
        handleDeleteChildSafety(id);
        break;
      case 'INVENTORY':
        handleDeleteInventory(id);
        break;
    }
  };

  const bulk = useBulkSelection(activeItems, item => item.id);

  useEffect(() => {
    bulk.clearSelection();
  }, [activeTab]);

  const activeTabLabel =
    tabs.find(t => t.id === activeTab)?.label || 'Items';

  return (
    <div className="space-y-4 sm:space-y-6 pb-20 animate-fade-in">
      {/* Outside Header */}
      <div className="hidden lg:flex items-center justify-between gap-3">
        <div className="hidden lg:flex items-center gap-2.5">
          <h2 className="text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white">
            Archive
          </h2>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 tabular-nums">
            {totalArchivedCount}
          </span>
        </div>

        <PageTopActions includeThreeDotMenu>
          <BulkToolbarControls
            totalCount={activeItems.length}
            selectedCount={bulk.selectedCount}
            isAllSelected={bulk.isAllSelected}
            isSelectionMode={bulk.isSelectionMode}
            onSelectAll={bulk.selectAll}
            onClearSelection={bulk.clearSelection}
          />
        </PageTopActions>
      </div>

      {/* Category Tabs & Search */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 p-3 shadow-sm space-y-3">
        {/* Mobile CustomSelect Dropdown for Archive Category */}
        <div className="sm:hidden">
          <CustomSelect
            value={activeTab}
            onChange={val => setActiveTab(val as any)}
            options={tabs.map(t => ({
              value: t.id,
              label: `${t.label} (${t.count})`,
            }))}
          />
        </div>

        {/* Desktop Pill Strip */}
        <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-velaza-800 text-white dark:bg-emerald-600 shadow-sm'
                    : 'bg-velaza-50/70 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 hover:bg-velaza-100 dark:hover:bg-neutral-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-velaza-200/70 dark:bg-neutral-700 text-velaza-700 dark:text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder={`Search archived ${activeTabLabel.toLowerCase()}...`}
            className="w-full pl-9 pr-8 py-2 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-700 rounded-xl text-xs text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* List Container */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-sm overflow-hidden">
        {activeItems.length === 0 ? (
          <div className="p-10 text-center">
            <div className="w-12 h-12 rounded-2xl bg-velaza-100 dark:bg-neutral-800 flex items-center justify-center mx-auto mb-3 text-velaza-500 dark:text-slate-400">
              <Archive className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
              No Archived {activeTabLabel}
            </h3>
            <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
              Items you archive from {activeTabLabel} will be stored safely here for restore or permanent deletion.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
            {activeItems
              .slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
              .map(entry => {
                const isSelected = bulk.selectedIds.has(entry.id);
                const lp = bulk.getLongPressProps(entry.id);
                const tx = activeTab === 'TRANSACTIONS' ? (entry.raw as Transaction) : null;
                return (
                  <div
                    key={entry.id}
                    {...lp}
                    onClick={() => {
                      if (!bulk.consumeLongPress()) {
                        bulk.toggleOne(entry.id);
                      }
                    }}
                    className={`p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                        : 'hover:bg-velaza-50/50 dark:hover:bg-neutral-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(entry.id)}
                        selectionMode={bulk.isSelectionMode}
                        alwaysVisible
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-velaza-900 dark:text-white">
                            {entry.label}
                          </span>
                          {tx && (
                            <span
                              className={`text-xs font-bold tabular-nums ${
                                tx.type === TransactionType.INCOME
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {tx.type === TransactionType.INCOME ? '+' : '-'}
                              {currencySymbol}
                              {tx.amount.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate mt-0.5">
                          {entry.subLabel}
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2 shrink-0"
                      onClick={e => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setPendingRestore({
                            label: entry.label,
                            onConfirm: () => executeRestoreOne(entry.raw),
                          })
                        }
                        className="px-3 py-1.5 rounded-xl bg-velaza-100 hover:bg-velaza-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-velaza-800 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({
                            label: entry.label,
                            onConfirm: () => executeDeleteOne(entry.id, entry.raw),
                          })
                        }
                        className="p-1.5 rounded-xl text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        title="Delete permanently"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {activeItems.length > 0 && (
        <ListPagination
          currentPage={currentPage}
          totalItems={activeItems.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
        />
      )}

      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingDelete)}
        mode="DELETE"
        itemLabel={pendingDelete?.label}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const fn = pendingDelete?.onConfirm;
          setPendingDelete(null);
          fn?.();
        }}
      />
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingRestore)}
        mode="RESTORE"
        itemLabel={pendingRestore?.label}
        onCancel={() => setPendingRestore(null)}
        onConfirm={() => {
          const fn = pendingRestore?.onConfirm;
          setPendingRestore(null);
          fn?.();
        }}
      />

      {/* Floating Bulk Action Bar */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={activeItems.length}
        isAllSelected={bulk.isAllSelected}
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        entityLabel={`archived ${activeTabLabel.toLowerCase()}`}
        actions={[
          {
            id: 'bulk-restore',
            label: 'Restore Selected',
            icon: RotateCcw,
            variant: 'primary',
            onClick: () => {
              bulk.selectedItems.forEach(({ raw }) => {
                executeRestoreOne(raw);
              });
              bulk.clearSelection();
            },
          },
          {
            id: 'export-csv',
            label: 'Export CSV',
            icon: Download,
            onClick: () => {
              const rows = bulk.selectedItems.map(item => ({
                Type: activeTabLabel,
                ID: item.id,
                Name: item.label,
                Details: item.subLabel,
              }));
              exportRowsToCsv(`archive-${activeTab.toLowerCase()}-export.csv`, rows);
            },
          },
          {
            id: 'bulk-delete',
            label: 'Delete Permanently',
            icon: Trash2,
            variant: 'danger',
            confirmMessage:
              'Selected archived records will be permanently deleted and cannot be recovered.',
            onClick: () => {
              bulk.selectedItems.forEach(({ id, raw }) => {
                executeDeleteOne(id, raw);
              });
              bulk.clearSelection();
            },
          },
        ]}
      />
    </div>
  );
};

export default ArchiveManager;
