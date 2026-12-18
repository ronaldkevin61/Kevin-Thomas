import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  FileSpreadsheet,
  FileDown,
  Users,
  Boxes,
  Crown,
  UserCheck,
  Heart,
  Calendar,
  CheckSquare,
  FileText,
  Landmark,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  Check,
  ArrowLeft,
  Eye,
  X,
  Building2,
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Member,
  Transaction,
  TransactionType,
  Fund,
  Batch,
  BankAccount,
  Budget,
  AppSettings,
} from '../types';
import CustomDatePicker from './CustomDatePicker';
import { PageTopActions } from './BulkActionSystem';

const formatDateDisplay = (dateStr?: string) => {
  if (!dateStr) return '-';
  const clean = dateStr.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const d = new Date(`${clean}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }
  return dateStr;
};

interface OverallReportProps {
  members: Member[];
  transactions: Transaction[];
  funds: Fund[];
  batches: Batch[];
  bankAccounts: BankAccount[];
  budgets: Budget[];
  settings: AppSettings;
  currencySymbol: string;
}

type DatePreset = 'THIS_MONTH' | 'THIS_QUARTER' | 'THIS_YEAR' | 'ALL_TIME' | 'CUSTOM';

type ReportModuleKey =
  | 'PEOPLE'
  | 'GROUPS_TEAMS'
  | 'CARE_FOLLOWUPS'
  | 'EVENTS_ATTENDANCE'
  | 'APPOINTMENTS_FORMS'
  | 'TASKS_PLANS'
  | 'FINANCE';

const MODULE_LABELS: { key: ReportModuleKey; label: string }[] = [
  { key: 'PEOPLE', label: 'People & Households' },
  { key: 'GROUPS_TEAMS', label: 'Groups & Teams' },
  { key: 'CARE_FOLLOWUPS', label: 'Follow-Ups & Prayer Requests' },
  { key: 'EVENTS_ATTENDANCE', label: 'Events & Attendance' },
  { key: 'APPOINTMENTS_FORMS', label: 'Pastoral Care & Forms' },
  { key: 'TASKS_PLANS', label: 'Tasks & Ministry Plans' },
  { key: 'FINANCE', label: 'Finance, Funds & Batches' },
];

export const OverallReport: React.FC<OverallReportProps> = ({
  members,
  transactions,
  funds,
  batches,
  settings,
  currencySymbol,
}) => {
  const today = useMemo(() => new Date(), []);
  const toIsoDate = (d: Date) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const [preset, setPreset] = useState<DatePreset>('ALL_TIME');
  const [startDate, setStartDate] = useState<string>(() => {
    const startOfYear = new Date(today.getFullYear(), 0, 1);
    return toIsoDate(startOfYear);
  });
  const [endDate, setEndDate] = useState<string>(() => toIsoDate(today));
  const [selectedModules, setSelectedModules] = useState<ReportModuleKey[]>([
    'PEOPLE',
    'GROUPS_TEAMS',
    'CARE_FOLLOWUPS',
    'EVENTS_ATTENDANCE',
    'APPOINTMENTS_FORMS',
    'TASKS_PLANS',
    'FINANCE',
  ]);

  // Top Filter Popover & In-Page Full Report View State
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filterPopoverPos, setFilterPopoverPos] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 72, left: 16, width: 340 });
  const [activeReportView, setActiveReportView] = useState<
    ReportModuleKey | 'ALL' | null
  >(null);
  const filterPopoverRef = useRef<HTMLDivElement | null>(null);
  const filterPortalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isFilterOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        filterPopoverRef.current?.contains(target) ||
        filterPortalRef.current?.contains(target) ||
        target.closest('[data-keep-menu-open="true"]')
      ) {
        return;
      }
      setIsFilterOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFilterOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isFilterOpen]);

  const applyPreset = (nextPreset: DatePreset) => {
    setPreset(nextPreset);
    const now = new Date();
    if (nextPreset === 'THIS_MONTH') {
      setStartDate(toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)));
      setEndDate(toIsoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
    } else if (nextPreset === 'THIS_QUARTER') {
      const qStartMonth = Math.floor(now.getMonth() / 3) * 3;
      setStartDate(toIsoDate(new Date(now.getFullYear(), qStartMonth, 1)));
      setEndDate(toIsoDate(new Date(now.getFullYear(), qStartMonth + 3, 0)));
    } else if (nextPreset === 'THIS_YEAR') {
      setStartDate(toIsoDate(new Date(now.getFullYear(), 0, 1)));
      setEndDate(toIsoDate(new Date(now.getFullYear(), 11, 31)));
    }
  };

  const toggleModule = (modKey: ReportModuleKey) => {
    setSelectedModules(prev =>
      prev.includes(modKey)
        ? prev.length > 1
          ? prev.filter(k => k !== modKey)
          : prev
        : [...prev, modKey]
    );
  };

  const isWithinDateRange = (dateStr?: string) => {
    if (preset === 'ALL_TIME') return true;
    if (!dateStr) return true;
    const cleanDate = dateStr.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return true;
    if (startDate && cleanDate < startDate) return false;
    if (endDate && cleanDate > endDate) return false;
    return true;
  };

  const formatMoney = (amount: number) =>
    `${currencySymbol}${amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // Safe ASCII currency formatter for jsPDF standard Helvetica font (prevents ₹ glyph width corruption/clipping)
  const pdfCurrencyPrefix = useMemo(() => {
    if (!currencySymbol || currencySymbol === '₹') return 'Rs. ';
    if (/[^\x00-\x7F]/.test(currencySymbol)) return `${settings.currency || 'INR'} `;
    return currencySymbol;
  }, [currencySymbol, settings.currency]);

  const formatPdfMoney = (amount: number) =>
    `${pdfCurrencyPrefix}${amount.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // 1. People, Groups & Teams
  const activeMembers = useMemo(
    () =>
      members.filter(
        m => !m.isArchived && isWithinDateRange(m.joinDate || m.createdAt)
      ),
    [members, preset, startDate, endDate]
  );

  const householdsCount = useMemo(() => {
    const set = new Set<string>();
    activeMembers.forEach(m => {
      if (m.householdId) set.add(m.householdId);
      else if (m.familyName) set.add(m.familyName);
    });
    return set.size;
  }, [activeMembers]);

  const signedInMembersCount = useMemo(
    () => activeMembers.filter(m => m.hasSignedIn).length,
    [activeMembers]
  );

  const groups = useMemo(() => settings.customGroups || [], [settings.customGroups]);
  const teams = useMemo(() => settings.customTeams || [], [settings.customTeams]);

  // 2. Care: Follow-Ups & Prayer Requests
  const followUps = useMemo(
    () =>
      (settings.newcomerFollowUps || []).filter(f =>
        isWithinDateRange(f.createdAt || f.dueDate)
      ),
    [settings.newcomerFollowUps, preset, startDate, endDate]
  );

  const prayerRequests = useMemo(
    () =>
      (settings.prayerRequests || []).filter(p =>
        isWithinDateRange(p.createdAt)
      ),
    [settings.prayerRequests, preset, startDate, endDate]
  );

  // 3. Events & Attendance Check-Ins
  const events = useMemo(
    () =>
      (settings.churchEvents || []).filter(
        e => !e.isArchived && isWithinDateRange(e.date)
      ),
    [settings.churchEvents, preset, startDate, endDate]
  );

  const totalEventAttendance = useMemo(
    () =>
      events.reduce(
        (sum, ev) =>
          sum +
          (ev.attendanceRecords?.filter(r => r.status === 'PRESENT').length ||
            0) +
          (ev.guestCount || 0),
        0
      ),
    [events]
  );

  const totalEventRegistrations = useMemo(
    () =>
      events.reduce((sum, ev) => sum + (ev.registrations?.length || 0), 0),
    [events]
  );

  // 4. Pastoral Care & Appointments + Forms
  const appointments = useMemo(
    () =>
      (settings.churchAppointments || []).filter(
        a => !a.isArchived && isWithinDateRange(a.date)
      ),
    [settings.churchAppointments, preset, startDate, endDate]
  );

  const forms = useMemo(
    () => (settings.churchForms || []).filter(f => !f.isArchived),
    [settings.churchForms]
  );

  const totalFormSubmissions = useMemo(
    () =>
      forms.reduce(
        (sum, f) =>
          sum +
          (f.submissions || []).filter(s => isWithinDateRange(s.submittedAt))
            .length,
        0
      ),
    [forms, preset, startDate, endDate]
  );

  // 5. Tasks & Ministry Service Plans
  const tasks = useMemo(
    () =>
      (settings.churchTasks || []).filter(
        t => !t.isArchived && isWithinDateRange(t.dueDate || t.createdAt)
      ),
    [settings.churchTasks, preset, startDate, endDate]
  );

  const ministryPlans = useMemo(
    () =>
      (settings.ministryPlans || []).filter(p =>
        isWithinDateRange(p.serviceDate)
      ),
    [settings.ministryPlans, preset, startDate, endDate]
  );

  // 6. Finance, Funds, Batches & Giving
  const filteredTransactions = useMemo(
    () =>
      transactions.filter(
        t => !t.isArchived && isWithinDateRange(t.date)
      ),
    [transactions, preset, startDate, endDate]
  );

  const financeStats = useMemo(() => {
    let income = 0;
    let expense = 0;
    const donorSet = new Set<string>();
    filteredTransactions.forEach(t => {
      if (t.type === TransactionType.INCOME) {
        income += t.amount;
        if (t.memberId) donorSet.add(t.memberId);
      } else {
        expense += t.amount;
      }
    });
    return {
      income,
      expense,
      net: income - expense,
      txCount: filteredTransactions.length,
      activeDonors: donorSet.size,
    };
  }, [filteredTransactions]);

  const filteredBatches = useMemo(
    () =>
      batches.filter(b => !b.isArchived && isWithinDateRange(b.date)),
    [batches, preset, startDate, endDate]
  );

  const fundBreakdown = useMemo(() => {
    const activeFunds = funds.filter(f => !f.isArchived);
    return activeFunds.map(f => {
      const fundTxs = filteredTransactions.filter(
        t => t.fundId === f.id || (!t.fundId && f.isDefault)
      );
      const inc = fundTxs
        .filter(t => t.type === TransactionType.INCOME)
        .reduce((s, t) => s + t.amount, 0);
      const exp = fundTxs
        .filter(t => t.type === TransactionType.EXPENSE)
        .reduce((s, t) => s + t.amount, 0);
      return {
        id: f.id,
        name: f.name,
        opening: f.openingBalance || 0,
        income: inc,
        expense: exp,
        netBalance: (f.openingBalance || 0) + inc - exp,
      };
    });
  }, [funds, filteredTransactions]);

  const dateRangeLabel = useMemo(() => {
    if (preset === 'ALL_TIME') return 'All Time';
    return `${formatDateDisplay(startDate)} — ${formatDateDisplay(endDate)}`;
  }, [preset, startDate, endDate]);

  const getEffectiveModules = (scope?: ReportModuleKey | 'ALL' | null): ReportModuleKey[] => {
    const target = scope ?? activeReportView;
    if (target && target !== 'ALL') return [target];
    return selectedModules;
  };

  // CSV Export Handler (supports exporting either the active opened report or all selected modules)
  const handleExportCSV = (scopeOverride?: ReportModuleKey | 'ALL' | null) => {
    const mods = getEffectiveModules(scopeOverride);
    const rows: string[][] = [];
    const esc = (val: string | number | undefined) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    rows.push([`${settings.churchName || 'Church'} — Overall Church Report`]);
    rows.push(['Period', dateRangeLabel]);
    rows.push(['Generated On', new Date().toLocaleString()]);
    rows.push([]);

    if (mods.includes('PEOPLE')) {
      rows.push(['=== PEOPLE & DIRECTORY SUMMARY ===']);
      rows.push(['Metric', 'Count / Value', 'Details']);
      rows.push([
        'Total Active Members',
        String(activeMembers.length),
        `Signed-In Portal Users: ${signedInMembersCount}`,
      ]);
      rows.push([
        'Households / Families',
        String(householdsCount),
        'Distinct family groups',
      ]);
      rows.push([
        'Adults / Youth / Children',
        `${activeMembers.filter(m => m.ageGroup === 'Adult').length} / ${
          activeMembers.filter(m => m.ageGroup === 'Youth').length
        } / ${activeMembers.filter(m => m.ageGroup === 'Child').length}`,
        'Demographic distribution',
      ]);
      rows.push([]);
      rows.push(['Member Name', 'Role / Status', 'Phone', 'Email', 'Signed In', 'Groups']);
      activeMembers.forEach(m => {
        rows.push([
          m.name,
          m.memberStatus || m.role || 'Member',
          m.mobile || m.phone || '-',
          m.email || '-',
          m.hasSignedIn ? 'Yes' : 'No',
          (m.groups || []).join('; ') || '-',
        ]);
      });
      rows.push([]);
    }

    if (mods.includes('GROUPS_TEAMS')) {
      rows.push(['=== GROUPS & TEAMS SUMMARY ===']);
      rows.push(['Type', 'Name', 'Category', 'Leader', 'Members Count']);
      groups.forEach(g => {
        const count = activeMembers.filter(m =>
          (m.groups || []).includes(g.name)
        ).length;
        rows.push([
          'Group',
          g.name,
          g.category || 'General',
          g.leaderName || '-',
          String(count),
        ]);
      });
      teams.forEach(tm => {
        rows.push([
          'Team',
          tm.name,
          tm.category || 'Ministry',
          tm.leaderName || '-',
          String(tm.members?.length || 0),
        ]);
      });
      rows.push([]);
    }

    if (mods.includes('CARE_FOLLOWUPS')) {
      rows.push(['=== FOLLOW-UPS & PRAYER REQUESTS ===']);
      rows.push(['Type', 'Person / Title', 'Status / Stage', 'Assigned To', 'Date']);
      followUps.forEach(f => {
        rows.push([
          'Follow-Up',
          f.personName || f.name || '-',
          f.status || f.stageId || '-',
          f.assignedToName || '-',
          f.dueDate || f.createdAt || '-',
        ]);
      });
      prayerRequests.forEach(p => {
        rows.push([
          'Prayer Request',
          `${p.requesterName}: ${p.title}`,
          p.status,
          p.isConfidential ? 'Confidential' : 'Public/Team',
          p.createdAt || '-',
        ]);
      });
      rows.push([]);
    }

    if (mods.includes('EVENTS_ATTENDANCE')) {
      rows.push(['=== EVENTS & ATTENDANCE CHECK-INS ===']);
      rows.push(['Event Title', 'Category', 'Date', 'Checked-In Present', 'Registrations']);
      events.forEach(ev => {
        const present =
          (ev.attendanceRecords?.filter(r => r.status === 'PRESENT').length ||
            0) + (ev.guestCount || 0);
        rows.push([
          ev.title,
          ev.category,
          ev.date,
          String(present),
          String(ev.registrations?.length || 0),
        ]);
      });
      rows.push([]);
    }

    if (mods.includes('APPOINTMENTS_FORMS')) {
      rows.push(['=== PASTORAL CARE & APPOINTMENTS / FORMS SUBMISSIONS ===']);
      rows.push(['Record Type', 'Title / Member', 'Host / Category', 'Status / Submissions', 'Date']);
      appointments.forEach(a => {
        rows.push([
          'Pastoral Care & Appointment',
          `${a.title} (${a.memberName})`,
          a.hostName,
          a.status,
          `${a.date} ${a.startTime}`,
        ]);
      });
      forms.forEach(f => {
        const subCount = (f.submissions || []).filter(s =>
          isWithinDateRange(s.submittedAt)
        ).length;
        rows.push([
          'Form',
          f.title,
          f.category || 'General',
          `${subCount} submissions`,
          f.updatedAt || f.createdAt || '-',
        ]);
      });
      rows.push([]);
    }

    if (mods.includes('TASKS_PLANS')) {
      rows.push(['=== MINISTRY TASKS & SERVICE PLANS ===']);
      rows.push(['Item Type', 'Title', 'Status / Priority', 'Assignee / Team', 'Date']);
      tasks.forEach(t => {
        rows.push([
          'Task',
          t.name || t.title || '-',
          `${t.status} (${t.priority})`,
          t.assigneeName || (t.assignees || []).join(', ') || '-',
          t.dueDate || '-',
        ]);
      });
      ministryPlans.forEach(p => {
        rows.push([
          'Service Plan',
          p.title,
          `${p.items?.length || 0} plan items`,
          `${p.volunteers?.length || 0} volunteers`,
          p.serviceDate,
        ]);
      });
      rows.push([]);
    }

    if (mods.includes('FINANCE')) {
      rows.push(['=== FINANCIAL SUMMARY ===']);
      rows.push(['Metric', 'Amount']);
      rows.push(['Total Income', formatMoney(financeStats.income)]);
      rows.push(['Total Expense', formatMoney(financeStats.expense)]);
      rows.push(['Net Balance', formatMoney(financeStats.net)]);
      rows.push(['Total Transactions', String(financeStats.txCount)]);
      rows.push(['Active Donors', String(financeStats.activeDonors)]);
      rows.push(['Batches Count', String(filteredBatches.length)]);
      rows.push([]);
      rows.push(['Fund Name', 'Opening Balance', 'Income', 'Expense', 'Closing Balance']);
      fundBreakdown.forEach(fb => {
        rows.push([
          fb.name,
          formatMoney(fb.opening),
          formatMoney(fb.income),
          formatMoney(fb.expense),
          formatMoney(fb.netBalance),
        ]);
      });
      rows.push([]);
      rows.push(['Date', 'Type', 'Category', 'Amount', 'Payment Method', 'Member / Payee', 'Description']);
      filteredTransactions.forEach(tx => {
        const memName = tx.memberId
          ? members.find(m => m.id === tx.memberId)?.name || ''
          : '';
        rows.push([
          tx.date,
          tx.type,
          tx.category,
          formatMoney(tx.amount),
          tx.paymentMethod || '-',
          memName || tx.payee || '-',
          tx.description || '-',
        ]);
      });
    }

    const csvString = rows.map(r => r.map(esc).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csvString], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(settings.churchName || 'church')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-overall-report-${toIsoDate(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // PDF Export Handler (with Church Logo, Church Name, and clean ASCII Rs. currency formatting)
  const handleExportPDF = (scopeOverride?: ReportModuleKey | 'ALL' | null) => {
    const mods = getEffectiveModules(scopeOverride);
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    let yPos = 40;

    // Header Banner
    doc.setFillColor(6, 78, 59); // Deep Emerald
    doc.rect(0, 0, pageWidth, 82, 'F');

    let textLeftX = 36;
    if (settings.logoUrl && settings.logoUrl.startsWith('data:image/')) {
      try {
        const formatMatch = settings.logoUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,/i);
        const imgFormat = formatMatch
          ? formatMatch[1].toUpperCase() === 'JPG'
            ? 'JPEG'
            : formatMatch[1].toUpperCase()
          : 'PNG';
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(36, 17, 46, 46, 8, 8, 'F');
        doc.addImage(settings.logoUrl, imgFormat, 39, 20, 40, 40);
        textLeftX = 94;
      } catch {
        textLeftX = 36;
      }
    }

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(17);
    doc.setFont('helvetica', 'bold');
    doc.text(`${settings.churchName || 'Church'} — Overall Report`, textLeftX, 36);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Reporting Period: ${dateRangeLabel}   •   Generated: ${new Date().toLocaleDateString()}`,
      textLeftX,
      56
    );

    yPos = 104;

    // Executive Summary Table
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Executive Church Overview', 36, yPos);
    yPos += 10;

    autoTable(doc, {
      startY: yPos,
      head: [['Church Area', 'Primary Metric', 'Secondary Details']],
      body: [
        [
          'People & Households',
          `${activeMembers.length} Members`,
          `${householdsCount} Households • ${signedInMembersCount} Signed-In Portal Users`,
        ],
        [
          'Groups & Ministry Teams',
          `${groups.length} Groups • ${teams.length} Teams`,
          `${teams.reduce((s, t) => s + (t.members?.length || 0), 0)} Active Team Volunteers`,
        ],
        [
          'Care: Follow-Ups & Prayers',
          `${followUps.length} Follow-Ups • ${prayerRequests.length} Prayers`,
          `${followUps.filter(f => f.status === 'DONE').length} Completed Follow-Ups • ${
            prayerRequests.filter(p => p.status === 'ANSWERED').length
          } Answered Prayers`,
        ],
        [
          'Events & Attendance Check-Ins',
          `${events.length} Events`,
          `${totalEventAttendance} Total Attendance Check-Ins • ${totalEventRegistrations} Registrations`,
        ],
        [
          'Pastoral Care & Forms',
          `${appointments.length} Pastoral Care • ${forms.length} Forms`,
          `${totalFormSubmissions} Form Submissions Received`,
        ],
        [
          'Tasks & Service Plans',
          `${tasks.length} Tasks • ${ministryPlans.length} Plans`,
          `${tasks.filter(t => t.status === 'COMPLETED').length} Completed Tasks`,
        ],
        [
          'Financial Overview',
          `Net: ${formatPdfMoney(financeStats.net)}`,
          `Income: ${formatPdfMoney(financeStats.income)} | Expense: ${formatPdfMoney(
            financeStats.expense
          )} (${financeStats.txCount} txs)`,
        ],
      ],
      theme: 'grid',
      headStyles: { fillColor: [6, 95, 70], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59], cellPadding: 6 },
      columnStyles: {
        0: { cellWidth: 145, fontStyle: 'bold' },
        1: { cellWidth: 135, fontStyle: 'bold' },
        2: { cellWidth: 'auto' },
      },
      margin: { left: 36, right: 36 },
    });

    yPos = (doc as any).lastAutoTable.finalY + 22;

    const ensurePageSpace = (needed: number) => {
      if (yPos + needed > doc.internal.pageSize.getHeight() - 50) {
        doc.addPage();
        yPos = 40;
      }
    };

    if (mods.includes('PEOPLE') && activeMembers.length > 0) {
      ensurePageSpace(80);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(`People Directory (${activeMembers.length})`, 36, yPos);
      yPos += 8;
      autoTable(doc, {
        startY: yPos,
        head: [['Name', 'Status / Role', 'Phone', 'Email', 'Signed In', 'Groups']],
        body: activeMembers.slice(0, 60).map(m => [
          m.name,
          m.memberStatus || m.role || 'Member',
          m.mobile || m.phone || '-',
          m.email || '-',
          m.hasSignedIn ? 'Yes' : 'No',
          (m.groups || []).join(', ') || '-',
        ]),
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 8.5 },
        bodyStyles: { fontSize: 8 },
        margin: { left: 36, right: 36 },
      });
      yPos = (doc as any).lastAutoTable.finalY + 20;
    }

    if (
      mods.includes('GROUPS_TEAMS') &&
      (groups.length > 0 || teams.length > 0)
    ) {
      ensurePageSpace(80);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(
        `Groups (${groups.length}) & Ministry Teams (${teams.length})`,
        36,
        yPos
      );
      yPos += 8;
      autoTable(doc, {
        startY: yPos,
        head: [['Type', 'Name', 'Category', 'Leader', 'Members']],
        body: [
          ...groups.map(g => [
            'Group',
            g.name,
            g.category || 'General',
            g.leaderName || '-',
            String(
              activeMembers.filter(m => (m.groups || []).includes(g.name))
                .length
            ),
          ]),
          ...teams.map(tm => [
            'Team',
            tm.name,
            tm.category || 'Ministry',
            tm.leaderName || '-',
            String(tm.members?.length || 0),
          ]),
        ],
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 8.5 },
        bodyStyles: { fontSize: 8 },
        margin: { left: 36, right: 36 },
      });
      yPos = (doc as any).lastAutoTable.finalY + 20;
    }

    if (
      mods.includes('CARE_FOLLOWUPS') &&
      (followUps.length > 0 || prayerRequests.length > 0)
    ) {
      ensurePageSpace(80);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(
        `Follow-Ups (${followUps.length}) & Prayer Requests (${prayerRequests.length})`,
        36,
        yPos
      );
      yPos += 8;
      autoTable(doc, {
        startY: yPos,
        head: [['Type', 'Person / Request', 'Status', 'Assigned / Visibility', 'Date']],
        body: [
          ...followUps.map(f => [
            'Follow-Up',
            f.personName || f.name || '-',
            f.status || f.stageId || '-',
            f.assignedToName || '-',
            formatDateDisplay(f.dueDate || f.createdAt || ''),
          ]),
          ...prayerRequests.map(p => [
            'Prayer Request',
            `${p.requesterName}: ${p.title}`,
            p.status,
            p.isConfidential ? 'Confidential' : 'Team/Public',
            formatDateDisplay(p.createdAt || ''),
          ]),
        ],
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 8.5 },
        bodyStyles: { fontSize: 8 },
        margin: { left: 36, right: 36 },
      });
      yPos = (doc as any).lastAutoTable.finalY + 20;
    }

    if (mods.includes('EVENTS_ATTENDANCE') && events.length > 0) {
      ensurePageSpace(80);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(`Events & Attendance Summary (${events.length})`, 36, yPos);
      yPos += 8;
      autoTable(doc, {
        startY: yPos,
        head: [['Event Title', 'Category', 'Date', 'Checked-In Attendance', 'Registrations']],
        body: events.map(ev => {
          const present =
            (ev.attendanceRecords?.filter(r => r.status === 'PRESENT').length ||
              0) + (ev.guestCount || 0);
          return [
            ev.title,
            ev.category,
            formatDateDisplay(ev.date),
            String(present),
            String(ev.registrations?.length || 0),
          ];
        }),
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 8.5 },
        bodyStyles: { fontSize: 8 },
        margin: { left: 36, right: 36 },
      });
      yPos = (doc as any).lastAutoTable.finalY + 20;
    }

    if (
      mods.includes('APPOINTMENTS_FORMS') &&
      (appointments.length > 0 || forms.length > 0)
    ) {
      ensurePageSpace(80);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(
        `Pastoral Care (${appointments.length}) & Forms (${forms.length})`,
        36,
        yPos
      );
      yPos += 8;
      autoTable(doc, {
        startY: yPos,
        head: [['Type', 'Title / Member', 'Host / Category', 'Status / Submissions', 'Date']],
        body: [
          ...appointments.map(a => [
            'Pastoral Care & Appt',
            `${a.title} (${a.memberName})`,
            a.hostName,
            a.status,
            `${formatDateDisplay(a.date)} ${a.startTime}`,
          ]),
          ...forms.map(f => [
            'Form',
            f.title,
            f.category || 'General',
            `${
              (f.submissions || []).filter(s => isWithinDateRange(s.submittedAt))
                .length
            } submissions`,
            formatDateDisplay(f.updatedAt || f.createdAt || ''),
          ]),
        ],
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 8.5 },
        bodyStyles: { fontSize: 8 },
        margin: { left: 36, right: 36 },
      });
      yPos = (doc as any).lastAutoTable.finalY + 20;
    }

    if (
      mods.includes('TASKS_PLANS') &&
      (tasks.length > 0 || ministryPlans.length > 0)
    ) {
      ensurePageSpace(80);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(
        `Ministry Tasks (${tasks.length}) & Service Plans (${ministryPlans.length})`,
        36,
        yPos
      );
      yPos += 8;
      autoTable(doc, {
        startY: yPos,
        head: [['Type', 'Title', 'Status / Priority', 'Assignee / Volunteers', 'Date']],
        body: [
          ...tasks.map(t => [
            'Task',
            t.name || t.title || '-',
            `${t.status} (${t.priority})`,
            t.assigneeName || (t.assignees || []).join(', ') || '-',
            formatDateDisplay(t.dueDate || ''),
          ]),
          ...ministryPlans.map(p => [
            'Service Plan',
            p.title,
            `${p.items?.length || 0} items`,
            `${p.volunteers?.length || 0} volunteers`,
            formatDateDisplay(p.serviceDate),
          ]),
        ],
        theme: 'striped',
        headStyles: { fillColor: [16, 185, 129], textColor: 255, fontSize: 8.5 },
        bodyStyles: { fontSize: 8 },
        margin: { left: 36, right: 36 },
      });
      yPos = (doc as any).lastAutoTable.finalY + 20;
    }

    if (mods.includes('FINANCE')) {
      ensurePageSpace(90);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Financial Funds & Giving Breakdown', 36, yPos);
      yPos += 8;
      autoTable(doc, {
        startY: yPos,
        head: [['Fund Name', 'Opening Balance', 'Income', 'Expense', 'Closing Balance']],
        body: fundBreakdown.map(fb => [
          fb.name,
          formatPdfMoney(fb.opening),
          formatPdfMoney(fb.income),
          formatPdfMoney(fb.expense),
          formatPdfMoney(fb.netBalance),
        ]),
        theme: 'grid',
        headStyles: { fillColor: [6, 95, 70], textColor: 255, fontSize: 8.5 },
        bodyStyles: { fontSize: 8, cellPadding: 5 },
        columnStyles: {
          0: { cellWidth: 140, fontStyle: 'bold' },
          1: { halign: 'right' },
          2: { halign: 'right' },
          3: { halign: 'right' },
          4: { halign: 'right', fontStyle: 'bold' },
        },
        margin: { left: 36, right: 36 },
      });
    }

    doc.save(
      `${(settings.churchName || 'church')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')}-overall-report-${toIsoDate(new Date())}.pdf`
    );
  };

  const moduleCards: {
    key: ReportModuleKey;
    title: string;
    icon: React.FC<{ className?: string }>;
    accentClass: string;
    primaryMetric: string;
    secondaryText: string;
    rows: { label: string; value: string }[];
  }[] = [
    {
      key: 'PEOPLE',
      title: 'People & Households',
      icon: Users,
      accentClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
      primaryMetric: `${activeMembers.length} Members`,
      secondaryText: `${householdsCount} households • ${signedInMembersCount} signed in`,
      rows: [
        {
          label: 'Active Members',
          value: String(activeMembers.filter(m => m.memberStatus !== 'Inactive').length),
        },
        { label: 'Signed-In Portal Users', value: String(signedInMembersCount) },
        { label: 'Households / Families', value: String(householdsCount) },
        {
          label: 'Adults / Youth / Children',
          value: `${activeMembers.filter(m => m.ageGroup === 'Adult').length} / ${
            activeMembers.filter(m => m.ageGroup === 'Youth').length
          } / ${activeMembers.filter(m => m.ageGroup === 'Child').length}`,
        },
      ],
    },
    {
      key: 'GROUPS_TEAMS',
      title: 'Groups & Ministry Teams',
      icon: Crown,
      accentClass: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50',
      primaryMetric: `${groups.length + teams.length} Groups & Teams`,
      secondaryText: `${groups.length} fellowship groups • ${teams.length} ministry teams`,
      rows: [
        { label: 'Fellowship Groups', value: String(groups.length) },
        { label: 'Ministry Teams', value: String(teams.length) },
        {
          label: 'Serving Team Volunteers',
          value: String(
            teams.reduce((s, t) => s + (t.memberIds?.length || t.members?.length || 0), 0)
          ),
        },
      ],
    },
    {
      key: 'CARE_FOLLOWUPS',
      title: 'Follow-Ups & Prayer Requests',
      icon: Heart,
      accentClass: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50',
      primaryMetric: `${followUps.length + prayerRequests.length} Care Records`,
      secondaryText: `${followUps.length} follow-ups • ${prayerRequests.length} prayers`,
      rows: [
        { label: 'Total Follow-Ups', value: String(followUps.length) },
        {
          label: 'Completed Follow-Ups',
          value: String(followUps.filter(f => f.status === 'DONE').length),
        },
        { label: 'Prayer Requests Logged', value: String(prayerRequests.length) },
        {
          label: 'Answered Prayers',
          value: String(prayerRequests.filter(p => p.status === 'ANSWERED').length),
        },
      ],
    },
    {
      key: 'EVENTS_ATTENDANCE',
      title: 'Events & Attendance Check-Ins',
      icon: Calendar,
      accentClass: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50',
      primaryMetric: `${events.length} Events`,
      secondaryText: `${totalEventAttendance} attended • ${totalEventRegistrations} registered`,
      rows: [
        { label: 'Scheduled Events', value: String(events.length) },
        { label: 'Total Checked-In Attendance', value: String(totalEventAttendance) },
        { label: 'Event Registrations', value: String(totalEventRegistrations) },
      ],
    },
    {
      key: 'APPOINTMENTS_FORMS',
      title: 'Pastoral Care & Forms',
      icon: FileText,
      accentClass: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/50',
      primaryMetric: `${appointments.length} Care • ${forms.length} Forms`,
      secondaryText: `${totalFormSubmissions} form submissions received`,
      rows: [
        { label: 'Pastoral Care Visits', value: String(appointments.length) },
        {
          label: 'Completed Sessions',
          value: String(appointments.filter(a => a.status === 'COMPLETED').length),
        },
        { label: 'Published Forms', value: String(forms.length) },
        { label: 'Form Submissions', value: String(totalFormSubmissions) },
      ],
    },
    {
      key: 'TASKS_PLANS',
      title: 'Tasks & Service Plans',
      icon: CheckSquare,
      accentClass: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/50',
      primaryMetric: `${tasks.length} Tasks • ${ministryPlans.length} Plans`,
      secondaryText: `${tasks.filter(t => t.status === 'COMPLETED').length} completed tasks`,
      rows: [
        { label: 'Total Tasks', value: String(tasks.length) },
        {
          label: 'Completed Tasks',
          value: String(tasks.filter(t => t.status === 'COMPLETED').length),
        },
        {
          label: 'Open / In Progress',
          value: String(tasks.filter(t => t.status !== 'COMPLETED').length),
        },
        { label: 'Service Plans', value: String(ministryPlans.length) },
      ],
    },
    {
      key: 'FINANCE',
      title: 'Finance, Funds & Batches',
      icon: Landmark,
      accentClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
      primaryMetric: `Net ${formatMoney(financeStats.net)}`,
      secondaryText: `+${formatMoney(financeStats.income)} / -${formatMoney(financeStats.expense)}`,
      rows: [
        { label: 'Total Income', value: formatMoney(financeStats.income) },
        { label: 'Total Expenses', value: formatMoney(financeStats.expense) },
        { label: 'Net Balance', value: formatMoney(financeStats.net) },
        {
          label: 'Transactions & Batches',
          value: `${financeStats.txCount} txs • ${filteredBatches.length} batches`,
        },
      ],
    },
  ];

  // ============================================================================
  // IN-PAGE DEDICATED REPORT WORKSPACE (Keeps Top Hamburger Header Accessible)
  // ============================================================================
  if (activeReportView) {
    const viewModules = getEffectiveModules(activeReportView);
    const activeTitle =
      activeReportView === 'ALL'
        ? 'Full Church Executive Report'
        : MODULE_LABELS.find(m => m.key === activeReportView)?.label ||
          'Module Report';

    return (
      <div className="space-y-5 pb-20 animate-fade-in">
        {/* Single-Line Top Bar with Back Button + Export CSV / Export PDF */}
        <div className="flex items-center justify-between gap-2 flex-nowrap">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setActiveReportView(null)}
              className="h-9 px-3 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-white inline-flex items-center gap-1.5 shadow-2xs shrink-0 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Back to Overall Report</span>
            </button>
            <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-velaza-100 dark:bg-emerald-500/15 text-velaza-800 dark:text-emerald-300 text-xs font-black border border-velaza-200 dark:border-emerald-500/30 whitespace-nowrap">
              {dateRangeLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleExportCSV(activeReportView)}
              title="Export CSV"
              className="h-9 px-2.5 sm:px-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 hover:border-emerald-500/50 text-velaza-800 dark:text-slate-200 text-xs font-black inline-flex items-center gap-1.5 shadow-2xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="sm:hidden">CSV</span>
              <span className="hidden sm:inline">Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => handleExportPDF(activeReportView)}
              title="Export PDF"
              className="h-9 px-2.5 sm:px-3.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4 shrink-0" />
              <span className="sm:hidden">PDF</span>
              <span className="hidden sm:inline">Export PDF</span>
            </button>
          </div>
        </div>

        {/* Official Report Sheet Container */}
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-md p-5 sm:p-8 space-y-6">
          {/* Branded Header with Church Logo & Name */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-velaza-900 dark:border-neutral-700">
            <div className="flex items-center gap-3.5">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt={settings.churchName || 'Church Logo'}
                  className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-contain bg-white border border-velaza-200 dark:border-neutral-700 p-1 shrink-0"
                />
              ) : (
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-velaza-900 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-6 h-6" />
                </div>
              )}
              <div>
                <h1 className="text-lg sm:text-xl font-black text-velaza-900 dark:text-white tracking-tight">
                  {settings.churchName || 'Grace Community Church'}
                </h1>
                <p className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400">
                  {activeTitle}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right text-xs text-velaza-500 dark:text-neutral-400">
              <p className="font-bold text-velaza-900 dark:text-white">
                Period: {dateRangeLabel}
              </p>
              <p className="text-[11px] font-mono mt-0.5">
                Generated: {new Date().toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Detailed Sections for Active Report View */}
          {viewModules.includes('PEOPLE') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-velaza-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>People &amp; Households Directory ({activeMembers.length})</span>
                </h3>
                <span className="text-xs font-bold text-velaza-500">
                  {householdsCount} households • {signedInMembersCount} signed in
                </span>
              </div>
              <div className="overflow-x-auto rounded-xl border border-velaza-200 dark:border-neutral-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-black uppercase tracking-wider text-velaza-500">
                      <th className="py-2.5 px-3">Member Name</th>
                      <th className="py-2.5 px-3">Role / Status</th>
                      <th className="py-2.5 px-3">Phone</th>
                      <th className="py-2.5 px-3">Email</th>
                      <th className="py-2.5 px-3">Signed In</th>
                      <th className="py-2.5 px-3">Groups</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {activeMembers.slice(0, 50).map(m => (
                      <tr key={m.id}>
                        <td className="py-2 px-3 font-bold text-velaza-900 dark:text-white">
                          {m.name}
                        </td>
                        <td className="py-2 px-3 text-velaza-600 dark:text-neutral-300">
                          {m.memberStatus || m.role || 'Member'}
                        </td>
                        <td className="py-2 px-3 font-mono text-velaza-600 dark:text-neutral-300">
                          {m.mobile || m.phone || '-'}
                        </td>
                        <td className="py-2 px-3 text-velaza-600 dark:text-neutral-300">
                          {m.email || '-'}
                        </td>
                        <td className="py-2 px-3">
                          {m.hasSignedIn ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                              Signed In
                            </span>
                          ) : (
                            <span className="text-velaza-400">No</span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-velaza-600 dark:text-neutral-300">
                          {(m.groups || []).join(', ') || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewModules.includes('GROUPS_TEAMS') && (
            <div className="space-y-3">
              <h3 className="text-sm font-black text-velaza-900 dark:text-white flex items-center gap-2">
                <Crown className="w-4 h-4 text-blue-600" />
                <span>
                  Groups ({groups.length}) &amp; Ministry Teams ({teams.length})
                </span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-velaza-200 dark:border-neutral-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-black uppercase tracking-wider text-velaza-500">
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Name</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3 text-right">Members</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {groups.map(g => (
                      <tr key={g.id}>
                        <td className="py-2 px-3 font-semibold text-blue-600">Group</td>
                        <td className="py-2 px-3 font-bold text-velaza-900 dark:text-white">
                          {g.name}
                        </td>
                        <td className="py-2 px-3 text-velaza-600 dark:text-neutral-300">
                          {g.category || 'General'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold">
                          {g.memberIds?.length ||
                            activeMembers.filter(m => (m.groups || []).includes(g.name))
                              .length}
                        </td>
                      </tr>
                    ))}
                    {teams.map(tm => (
                      <tr key={tm.id}>
                        <td className="py-2 px-3 font-semibold text-emerald-600">Team</td>
                        <td className="py-2 px-3 font-bold text-velaza-900 dark:text-white">
                          {tm.name}
                        </td>
                        <td className="py-2 px-3 text-velaza-600 dark:text-neutral-300">
                          {tm.category || 'Ministry'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold">
                          {tm.memberIds?.length || tm.members?.length || 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewModules.includes('CARE_FOLLOWUPS') && (
            <div className="space-y-3">
              <h3 className="text-sm font-black text-velaza-900 dark:text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-rose-600" />
                <span>
                  Follow-Ups ({followUps.length}) &amp; Prayer Requests ({prayerRequests.length})
                </span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-velaza-200 dark:border-neutral-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-black uppercase tracking-wider text-velaza-500">
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Person / Request</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {followUps.map(f => (
                      <tr key={f.id}>
                        <td className="py-2 px-3 font-semibold text-amber-600">Follow-Up</td>
                        <td className="py-2 px-3 font-bold text-velaza-900 dark:text-white">
                          {f.personName || f.name}
                        </td>
                        <td className="py-2 px-3">{f.status}</td>
                        <td className="py-2 px-3 font-mono">
                          {formatDateDisplay(f.dueDate || f.createdAt)}
                        </td>
                      </tr>
                    ))}
                    {prayerRequests.map(p => (
                      <tr key={p.id}>
                        <td className="py-2 px-3 font-semibold text-rose-600">Prayer</td>
                        <td className="py-2 px-3 font-bold text-velaza-900 dark:text-white">
                          {p.requesterName}: {p.title}
                        </td>
                        <td className="py-2 px-3">{p.status}</td>
                        <td className="py-2 px-3 font-mono">
                          {formatDateDisplay(p.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewModules.includes('EVENTS_ATTENDANCE') && (
            <div className="space-y-3">
              <h3 className="text-sm font-black text-velaza-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>Events &amp; Attendance Check-Ins ({events.length})</span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-velaza-200 dark:border-neutral-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-black uppercase tracking-wider text-velaza-500">
                      <th className="py-2.5 px-3">Event Title</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3 text-right">Checked-In Present</th>
                      <th className="py-2.5 px-3 text-right">Registrations</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {events.map(ev => {
                      const present =
                        (ev.attendanceRecords?.filter(r => r.status === 'PRESENT')
                          .length || 0) + (ev.guestCount || 0);
                      return (
                        <tr key={ev.id}>
                          <td className="py-2 px-3 font-bold text-velaza-900 dark:text-white">
                            {ev.title}
                          </td>
                          <td className="py-2 px-3">{ev.category}</td>
                          <td className="py-2 px-3 font-mono">
                            {formatDateDisplay(ev.date)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600">
                            {present}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {ev.registrations?.length || 0}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewModules.includes('APPOINTMENTS_FORMS') && (
            <div className="space-y-3">
              <h3 className="text-sm font-black text-velaza-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-purple-600" />
                <span>
                  Pastoral Care ({appointments.length}) &amp; Forms ({forms.length})
                </span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-velaza-200 dark:border-neutral-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-black uppercase tracking-wider text-velaza-500">
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Title / Member</th>
                      <th className="py-2.5 px-3">Host / Category</th>
                      <th className="py-2.5 px-3">Status / Entries</th>
                      <th className="py-2.5 px-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {appointments.map(a => (
                      <tr key={a.id}>
                        <td className="py-2 px-3 font-semibold text-purple-600">
                          Pastoral Care
                        </td>
                        <td className="py-2 px-3 font-bold text-velaza-900 dark:text-white">
                          {a.title} ({a.memberName})
                        </td>
                        <td className="py-2 px-3">{a.hostName}</td>
                        <td className="py-2 px-3 font-bold">{a.status}</td>
                        <td className="py-2 px-3 font-mono">
                          {formatDateDisplay(a.date)} {a.startTime}
                        </td>
                      </tr>
                    ))}
                    {forms.map(f => (
                      <tr key={f.id}>
                        <td className="py-2 px-3 font-semibold text-emerald-600">Form</td>
                        <td className="py-2 px-3 font-bold text-velaza-900 dark:text-white">
                          {f.title}
                        </td>
                        <td className="py-2 px-3">{f.category || 'General'}</td>
                        <td className="py-2 px-3 font-bold">
                          {(f.submissions || []).filter(s =>
                            isWithinDateRange(s.submittedAt)
                          ).length}{' '}
                          submissions
                        </td>
                        <td className="py-2 px-3 font-mono">
                          {formatDateDisplay(f.updatedAt || f.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewModules.includes('TASKS_PLANS') && (
            <div className="space-y-3">
              <h3 className="text-sm font-black text-velaza-900 dark:text-white flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-teal-600" />
                <span>
                  Tasks ({tasks.length}) &amp; Service Plans ({ministryPlans.length})
                </span>
              </h3>
              <div className="overflow-x-auto rounded-xl border border-velaza-200 dark:border-neutral-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-black uppercase tracking-wider text-velaza-500">
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Title</th>
                      <th className="py-2.5 px-3">Status / Priority</th>
                      <th className="py-2.5 px-3">Assignees</th>
                      <th className="py-2.5 px-3">Due / Service Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {tasks.map(t => (
                      <tr key={t.id}>
                        <td className="py-2 px-3 font-semibold text-teal-600">Task</td>
                        <td className="py-2 px-3 font-bold text-velaza-900 dark:text-white">
                          {t.name || t.title}
                        </td>
                        <td className="py-2 px-3">
                          {t.status} ({t.priority})
                        </td>
                        <td className="py-2 px-3">
                          {t.assigneeName || (t.assignees || []).join(', ') || '-'}
                        </td>
                        <td className="py-2 px-3 font-mono">
                          {formatDateDisplay(t.dueDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {viewModules.includes('FINANCE') && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-velaza-900 dark:text-white flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-emerald-600" />
                  <span>Financial Income, Expenses, Funds &amp; Batches</span>
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    Income: {formatMoney(financeStats.income)}
                  </span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    Expense: {formatMoney(financeStats.expense)}
                  </span>
                  <span className="font-black text-velaza-900 dark:text-white">
                    Net: {formatMoney(financeStats.net)}
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-velaza-200 dark:border-neutral-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-black uppercase tracking-wider text-velaza-500">
                      <th className="py-2.5 px-3">Fund</th>
                      <th className="py-2.5 px-3 text-right">Opening</th>
                      <th className="py-2.5 px-3 text-right">Income</th>
                      <th className="py-2.5 px-3 text-right">Expense</th>
                      <th className="py-2.5 px-3 text-right">Closing Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {fundBreakdown.map(fb => (
                      <tr key={fb.id}>
                        <td className="py-2.5 px-3 font-bold text-velaza-900 dark:text-white">
                          {fb.name}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatMoney(fb.opening)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                          {formatMoney(fb.income)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">
                          {formatMoney(fb.expense)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-black text-velaza-900 dark:text-white">
                          {formatMoney(fb.netBalance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-20">
      {/* Single-Line Top Header with Icon Filter Button & Open Full Report Button */}
      <div className="hidden lg:flex items-center justify-between gap-2 flex-nowrap">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-xl font-black text-velaza-900 dark:text-white tracking-tight truncate">
            Overall Report
          </h2>
          <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-neutral-900 text-velaza-800 dark:text-emerald-300 text-xs font-bold border border-velaza-200 dark:border-neutral-800 truncate">
            {dateRangeLabel}
          </span>
        </div>

        <PageTopActions includeThreeDotMenu>
          {/* Filter Popover Button (Floats cleanly centered inside Page Options or anchored on Desktop) */}
          <div className="relative" ref={filterPopoverRef}>
            <button
              type="button"
              data-keep-menu-open="true"
              onClick={e => {
                const btnRect = e.currentTarget.getBoundingClientRect();
                const drawerEl = e.currentTarget.closest(
                  '[data-mobile-options-drawer="true"]'
                ) as HTMLElement | null;
                const vw = window.innerWidth;
                const vh = window.innerHeight;
                const margin = 12;
                if (drawerEl) {
                  const dRect = drawerEl.getBoundingClientRect();
                  const width = Math.min(336, Math.max(240, dRect.width - 24));
                  const left = Math.max(
                    margin,
                    Math.min(vw - width - margin, dRect.left + (dRect.width - width) / 2)
                  );
                  const top = Math.min(
                    Math.max(btnRect.bottom + 8, dRect.top + 56),
                    Math.max(56, vh - 380)
                  );
                  setFilterPopoverPos({ top, left, width });
                } else {
                  const width = Math.min(384, vw - margin * 2);
                  const left = Math.max(
                    margin,
                    Math.min(vw - width - margin, btnRect.right - width)
                  );
                  const top = Math.min(btnRect.bottom + 8, Math.max(56, vh - 380));
                  setFilterPopoverPos({ top, left, width });
                }
                setIsFilterOpen(prev => !prev);
              }}
              title="Filter Report"
              aria-label="Filter Report"
              data-mobile-label="Filter"
              className={`h-9 w-full sm:w-auto px-3 sm:px-3.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer whitespace-nowrap ${
                isFilterOpen || preset !== 'ALL_TIME' || selectedModules.length < 7
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500/50 text-emerald-800 dark:text-emerald-300'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-800 dark:text-slate-200'
              }`}
            >
              <Filter className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Filter</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveReportView('ALL')}
            title="Full Report"
            aria-label="Full Report"
            data-mobile-label="Full Report"
            className="h-9 px-2.5 sm:px-3.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-xs transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Open Full Report</span>
          </button>
        </PageTopActions>
      </div>

      {/* Single Portal-Mounted Filter Popover (Always stays cleanly above Page Options or Desktop Header) */}
      {isFilterOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={filterPortalRef}
            data-keep-menu-open="true"
            style={{
              position: 'fixed',
              top: filterPopoverPos.top,
              left: filterPopoverPos.left,
              width: filterPopoverPos.width,
              zIndex: 340,
            }}
            onClick={e => e.stopPropagation()}
            className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xl p-4 space-y-4 max-h-[78vh] overflow-y-auto custom-scrollbar"
          >
            <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-2.5">
              <span className="text-xs font-black uppercase tracking-wider text-velaza-800 dark:text-white">
                Report Period &amp; Modules
              </span>
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="p-1 rounded-lg text-velaza-400 hover:text-velaza-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                Date Range Preset
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'THIS_MONTH' as const, label: 'This Month' },
                    { id: 'THIS_QUARTER' as const, label: 'This Quarter' },
                    { id: 'THIS_YEAR' as const, label: 'This Year' },
                    { id: 'ALL_TIME' as const, label: 'All Time' },
                    { id: 'CUSTOM' as const, label: 'Custom Range' },
                  ]
                ).map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyPreset(p.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      preset === p.id
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                        : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {preset !== 'ALL_TIME' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <CustomDatePicker
                  label="Start Date"
                  value={startDate}
                  onChange={val => {
                    setPreset('CUSTOM');
                    setStartDate(val);
                  }}
                />
                <CustomDatePicker
                  label="End Date"
                  value={endDate}
                  onChange={val => {
                    setPreset('CUSTOM');
                    setEndDate(val);
                  }}
                />
              </div>
            )}

            <div className="space-y-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                Included Church Modules
              </label>
              <div className="flex flex-wrap gap-1.5">
                {MODULE_LABELS.map(m => {
                  const active = selectedModules.includes(m.key);
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => toggleModule(m.key)}
                      className={`px-2.5 py-1 rounded-xl text-xs font-bold inline-flex items-center gap-1 border transition-all cursor-pointer ${
                        active
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/50 text-emerald-900 dark:text-emerald-300'
                          : 'bg-velaza-50/50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-500'
                      }`}
                    >
                      {active && <Check className="w-3 h-3 text-emerald-600" />}
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Top Executive KPI Cards Across All Church Modules */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-velaza-500 dark:text-slate-400">
            <span className="text-[11px] font-bold">People &amp; Families</span>
            <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-xl font-black text-velaza-900 dark:text-white tabular-nums">
            {activeMembers.length}
          </p>
          <p className="text-[11px] text-velaza-500 dark:text-slate-400">
            {householdsCount} households • {signedInMembersCount} signed in
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-velaza-500 dark:text-slate-400">
            <span className="text-[11px] font-bold">Groups &amp; Teams</span>
            <Boxes className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="text-xl font-black text-velaza-900 dark:text-white tabular-nums">
            {groups.length + teams.length}
          </p>
          <p className="text-[11px] text-velaza-500 dark:text-slate-400">
            {groups.length} groups • {teams.length} teams
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-velaza-500 dark:text-slate-400">
            <span className="text-[11px] font-bold">Care &amp; Prayers</span>
            <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="text-xl font-black text-velaza-900 dark:text-white tabular-nums">
            {followUps.length + prayerRequests.length}
          </p>
          <p className="text-[11px] text-velaza-500 dark:text-slate-400">
            {followUps.length} follow-ups • {prayerRequests.length} prayers
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-velaza-500 dark:text-slate-400">
            <span className="text-[11px] font-bold">Events &amp; Check-Ins</span>
            <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="text-xl font-black text-velaza-900 dark:text-white tabular-nums">
            {events.length}
          </p>
          <p className="text-[11px] text-velaza-500 dark:text-slate-400">
            {totalEventAttendance} attended • {totalEventRegistrations} registered
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-velaza-500 dark:text-slate-400">
            <span className="text-[11px] font-bold">Care, Forms &amp; Tasks</span>
            <CheckSquare className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </div>
          <p className="text-xl font-black text-velaza-900 dark:text-white tabular-nums">
            {appointments.length + totalFormSubmissions + tasks.length}
          </p>
          <p className="text-[11px] text-velaza-500 dark:text-slate-400">
            {appointments.length} appts • {totalFormSubmissions} form entries
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3.5 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-velaza-500 dark:text-slate-400">
            <span className="text-[11px] font-bold">Net Finance</span>
            <Landmark className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums truncate">
            {formatMoney(financeStats.net)}
          </p>
          <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
            +{formatMoney(financeStats.income)} / -{formatMoney(financeStats.expense)}
          </p>
        </div>
      </div>

      {/* Module Report Cards Grid — Each Card Has "Open Report" Button */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {moduleCards
          .filter(card => selectedModules.includes(card.key))
          .map(card => {
            const Icon = card.icon;
            return (
              <div
                key={card.key}
                className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-emerald-500/40 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.accentClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-velaza-900 dark:text-white">
                          {card.title}
                        </h3>
                        <p className="text-[11px] font-bold text-velaza-500 dark:text-slate-400">
                          {card.secondaryText}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                    {card.rows.map(r => (
                      <div
                        key={r.label}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-velaza-600 dark:text-slate-400">
                          {r.label}
                        </span>
                        <span className="font-black text-velaza-900 dark:text-white font-mono tabular-nums">
                          {r.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                    {card.primaryMetric}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveReportView(card.key)}
                    className="px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Open Report</span>
                  </button>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
};

export default OverallReport;
