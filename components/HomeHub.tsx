import React, { useMemo, useState, useRef, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Landmark,
  PieChart as PieChartIcon,
  Layers,
  Users,
  CalendarDays,
  Music,
  MessageSquare,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  ArrowUpDown,
  Cake,
  ChevronRight,
  CheckCircle2,
  Clock,
  Wallet,
  Sparkles,
  FileBarChart,
  MapPin,
  Filter,
  UserPlus,
  Heart,
} from 'lucide-react';
import {
  BankAccount,
  Batch,
  Budget,
  ChatConversation,
  ChurchEvent,
  ChurchGroup,
  Fund,
  Member,
  NewcomerFollowUp,
  PrayerRequestItem,
  ServicePlanItem,
  SundaySchoolAttendanceSession,
  Transaction,
  TransactionType,
} from '../types';
import { EventsTabType, MembersTabType, View } from './Sidebar';
import {
  ClassicAvatar,
  ClassicAvatarGroup,
  ClassicEmptyState,
} from './StandardUIControls';

type TimeframeKey = '1W' | '1M' | '3M' | 'YTD' | '1Y';

export interface HomeHubProps {
  churchName: string;
  administratorName?: string;
  currencySymbol: string;
  transactions: Transaction[];
  members: Member[];
  budgets: Budget[];
  batches: Batch[];
  bankAccounts: BankAccount[];
  funds: Fund[];
  events: ChurchEvent[];
  groups?: ChurchGroup[];
  attendanceSessions?: SundaySchoolAttendanceSession[];
  servicePlans: ServicePlanItem[];
  prayerRequests: PrayerRequestItem[];
  followUps: NewcomerFollowUp[];
  chatConversations: ChatConversation[];
  onNavigateView: (view: View) => void;
  onNavigateMembersTab: (tab: MembersTabType) => void;
  onNavigateEventsTab: (tab: EventsTabType) => void;
  onQuickAddTransaction: (type: 'INCOME' | 'EXPENSE') => void;
  darkMode?: boolean;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LIGHT_DONUT_COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#06B6D4'];
const DARK_DONUT_COLORS = ['#34D399', '#60A5FA', '#A78BFA', '#FBBF24', '#F87171', '#22D3EE'];

function parseIsoDate(raw?: string): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getTimeframeBounds(tf: TimeframeKey): { start: Date; prevStart: Date; prevEnd: Date; label: string } {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  let start = new Date(end);
  let prevStart = new Date(end);
  let prevEnd = new Date(end);
  let label = 'Year to date';

  if (tf === '1W') {
    start.setDate(end.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    prevEnd = new Date(start.getTime() - 1);
    prevStart = new Date(prevEnd);
    prevStart.setDate(prevEnd.getDate() - 6);
    prevStart.setHours(0, 0, 0, 0);
    label = 'Past 7 days';
  } else if (tf === '1M') {
    start.setDate(end.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    prevEnd = new Date(start.getTime() - 1);
    prevStart = new Date(prevEnd);
    prevStart.setDate(prevEnd.getDate() - 29);
    prevStart.setHours(0, 0, 0, 0);
    label = 'Past 30 days';
  } else if (tf === '3M') {
    start.setDate(end.getDate() - 89);
    start.setHours(0, 0, 0, 0);
    prevEnd = new Date(start.getTime() - 1);
    prevStart = new Date(prevEnd);
    prevStart.setDate(prevEnd.getDate() - 89);
    prevStart.setHours(0, 0, 0, 0);
    label = 'Past 90 days';
  } else if (tf === 'YTD') {
    start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    prevStart = new Date(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0);
    prevEnd = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), 23, 59, 59, 999);
    label = `Year to date (${now.getFullYear()})`;
  } else {
    start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate(), 0, 0, 0, 0);
    prevEnd = new Date(start.getTime() - 1);
    prevStart = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate(), 0, 0, 0, 0);
    label = 'Rolling 12 months';
  }

  return { start, prevStart, prevEnd, label };
}

function formatMoney(amount: number, symbol: string): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

function formatCompactMoney(amount: number, symbol: string): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) return `${symbol}${(amount / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${symbol}${(amount / 1_000).toFixed(1)}k`;
  return `${symbol}${Math.round(amount)}`;
}

function formatPercentDelta(current: number, previous: number): { label: string; tone: 'positive' | 'negative' | 'neutral' } {
  if (previous <= 0 && current <= 0) return { label: '0.0%', tone: 'neutral' };
  if (previous <= 0) return { label: '+100%', tone: 'positive' };
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.abs(pct) >= 100 ? pct.toFixed(0) : pct.toFixed(1);
  if (pct > 0.2) return { label: `+${rounded}%`, tone: 'positive' };
  if (pct < -0.2) return { label: `${rounded}%`, tone: 'negative' };
  return { label: '0.0%', tone: 'neutral' };
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`;
}

const DeltaBadge: React.FC<{ tone: 'positive' | 'negative' | 'neutral'; children: React.ReactNode }> = ({
  tone,
  children,
}) => {
  const cls =
    tone === 'positive'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50'
      : tone === 'negative'
      ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/50'
      : 'bg-velaza-50 text-velaza-600 border-velaza-200 dark:bg-neutral-800 dark:text-neutral-300 dark:border-neutral-700';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold font-mono tabular-nums border ${cls}`}>
      {children}
    </span>
  );
};

export const HomeHub: React.FC<HomeHubProps> = ({
  churchName,
  administratorName = 'Administrator',
  currencySymbol,
  transactions,
  members,
  budgets,
  batches,
  bankAccounts,
  funds,
  events,
  groups = [],
  attendanceSessions = [],
  servicePlans,
  prayerRequests,
  followUps,
  chatConversations,
  onNavigateView,
  onNavigateMembersTab,
  onNavigateEventsTab,
  onQuickAddTransaction,
  darkMode = false,
}) => {
  const incomeSeriesColor = darkMode ? '#34D399' : '#10B981';
  const expenseSeriesColor = darkMode ? '#F87171' : '#EF4444';
  const donutColors = darkMode ? DARK_DONUT_COLORS : LIGHT_DONUT_COLORS;
  const gridStroke = darkMode ? '#262626' : '#e4e8e1';
  const tickColor = darkMode ? '#a3a3a3' : '#64748b';

  const [timeframe, setTimeframe] = useState<TimeframeKey>('YTD');
  const [chartType, setChartType] = useState<'BAR' | 'AREA'>('BAR');
  const [breakdownMode, setBreakdownMode] = useState<'INCOME' | 'EXPENSE'>('INCOME');
  const [scheduleTab, setScheduleTab] = useState<'EVENTS' | 'PLANS'>('EVENTS');
  const [careTab, setCareTab] = useState<'CHATS' | 'PRAYERS' | 'FOLLOW_UPS'>('CHATS');

  const [activeOpsPanel, setActiveOpsPanel] = useState<'ACCOUNTS' | 'BUDGETS' | 'BATCHES' | null>(null);
  const [accountSort, setAccountSort] = useState<{ key: 'name' | 'type' | 'balance'; dir: 'asc' | 'desc' }>({
    key: 'balance',
    dir: 'desc',
  });
  const [accountTypeFilter, setAccountTypeFilter] = useState<string>('ALL');
  const [accountTypePopoverOpen, setAccountTypePopoverOpen] = useState(false);
  const accountTypeFilterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountTypePopoverOpen) return;
    const close = (e: MouseEvent | TouchEvent) => {
      if (accountTypeFilterRef.current && !accountTypeFilterRef.current.contains(e.target as Node)) {
        setAccountTypePopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close, { passive: true });
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('touchstart', close);
    };
  }, [accountTypePopoverOpen]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const activeTransactions = useMemo(() => transactions.filter(t => !t.isArchived), [transactions]);
  const activeMembers = useMemo(() => members.filter(m => !m.isArchived), [members]);
  const activeBudgets = useMemo(() => budgets.filter(b => !b.isArchived), [budgets]);
  const activeAccounts = useMemo(() => bankAccounts.filter(a => !a.isArchived), [bankAccounts]);
  const activeBatches = useMemo(() => batches.filter(b => !b.isArchived), [batches]);

  const periodMetrics = useMemo(() => {
    const { start, prevStart, prevEnd, label } = getTimeframeBounds(timeframe);
    let income = 0;
    let expense = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    let prevIncome = 0;
    let prevExpense = 0;

    activeTransactions.forEach(t => {
      const d = parseIsoDate(t.date);
      if (!d) return;
      const amt = Number(t.amount) || 0;
      if (d >= start) {
        if (t.type === TransactionType.INCOME) {
          income += amt;
          incomeCount += 1;
        } else if (t.type === TransactionType.EXPENSE) {
          expense += amt;
          expenseCount += 1;
        }
      } else if (d >= prevStart && d <= prevEnd) {
        if (t.type === TransactionType.INCOME) prevIncome += amt;
        else if (t.type === TransactionType.EXPENSE) prevExpense += amt;
      }
    });

    const net = income - expense;
    const prevNet = prevIncome - prevExpense;

    return {
      label,
      income,
      expense,
      net,
      incomeCount,
      expenseCount,
      incomeDelta: formatPercentDelta(income, prevIncome),
      expenseDelta: formatPercentDelta(expense, prevExpense),
      netDelta: formatPercentDelta(net, prevNet),
    };
  }, [activeTransactions, timeframe]);

  const accountRows = useMemo(() => {
    const rows = activeAccounts.map(acc => {
      let balance = Number(acc.openingBalance) || 0;
      let txCount = 0;
      activeTransactions.forEach(t => {
        const matchedById = t.bankAccountId === acc.id;
        const matchedByMethod =
          !t.bankAccountId &&
          Array.isArray(acc.connectedPaymentMethods) &&
          t.paymentMethod &&
          acc.connectedPaymentMethods.includes(t.paymentMethod);
        if (matchedById || matchedByMethod) {
          txCount += 1;
          if (t.type === TransactionType.INCOME) balance += Number(t.amount) || 0;
          else if (t.type === TransactionType.EXPENSE) balance -= Number(t.amount) || 0;
        }
      });
      return {
        account: acc,
        balance,
        txCount,
      };
    });

    const total = rows.reduce((sum, r) => sum + r.balance, 0);
    const filtered =
      accountTypeFilter === 'ALL'
        ? rows
        : rows.filter(r => r.account.accountType === accountTypeFilter);
    const sorted = [...filtered].sort((a, b) => {
      const mult = accountSort.dir === 'asc' ? 1 : -1;
      if (accountSort.key === 'name') return a.account.name.localeCompare(b.account.name) * mult;
      if (accountSort.key === 'type') return a.account.accountType.localeCompare(b.account.accountType) * mult;
      return (a.balance - b.balance) * mult;
    });

    const typeOptions = Array.from(new Set(rows.map(r => r.account.accountType))).map(t => ({
      value: t,
      label: t === 'CASH' ? 'Cash' : t === 'SAVINGS' ? 'Savings' : t === 'CURRENT' ? 'Checking' : t,
    }));

    return { rows: sorted, total, allCount: rows.length, typeOptions };
  }, [activeAccounts, activeTransactions, accountSort, accountTypeFilter]);

  const cashflowSeries = useMemo(() => {
    const now = new Date();
    if (timeframe === '1W') {
      const days: { key: string; label: string; income: number; expense: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        days.push({
          key,
          label: d.toLocaleDateString('en-US', { weekday: 'short' }),
          income: 0,
          expense: 0,
        });
      }
      const map = new Map(days.map(x => [x.key, x]));
      activeTransactions.forEach(t => {
        const key = (t.date || '').slice(0, 10);
        const bucket = map.get(key);
        if (!bucket) return;
        if (t.type === TransactionType.INCOME) bucket.income += Number(t.amount) || 0;
        else if (t.type === TransactionType.EXPENSE) bucket.expense += Number(t.amount) || 0;
      });
      return days;
    }

    if (timeframe === '1M') {
      const weeks = [
        { label: 'Wk 1', minDays: 22, maxDays: 30, income: 0, expense: 0 },
        { label: 'Wk 2', minDays: 15, maxDays: 21, income: 0, expense: 0 },
        { label: 'Wk 3', minDays: 8, maxDays: 14, income: 0, expense: 0 },
        { label: 'Wk 4', minDays: 0, maxDays: 7, income: 0, expense: 0 },
      ];
      activeTransactions.forEach(t => {
        const d = parseIsoDate(t.date);
        if (!d) return;
        const diffDays = Math.floor((now.getTime() - d.getTime()) / 86400000);
        if (diffDays < 0 || diffDays > 30) return;
        const wk = weeks.find(w => diffDays >= w.minDays && diffDays <= w.maxDays);
        if (!wk) return;
        if (t.type === TransactionType.INCOME) wk.income += Number(t.amount) || 0;
        else if (t.type === TransactionType.EXPENSE) wk.expense += Number(t.amount) || 0;
      });
      return weeks;
    }

    const monthCount = timeframe === '3M' ? 3 : timeframe === 'YTD' ? Math.max(now.getMonth() + 1, 4) : 12;
    const months: { key: string; label: string; income: number; expense: number }[] = [];
    for (let i = monthCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: MONTH_NAMES[d.getMonth()],
        income: 0,
        expense: 0,
      });
    }
    const map = new Map(months.map(m => [m.key, m]));
    activeTransactions.forEach(t => {
      const key = (t.date || '').slice(0, 7);
      const bucket = map.get(key);
      if (!bucket) return;
      if (t.type === TransactionType.INCOME) bucket.income += Number(t.amount) || 0;
      else if (t.type === TransactionType.EXPENSE) bucket.expense += Number(t.amount) || 0;
    });
    return months;
  }, [activeTransactions, timeframe]);

  const breakdownData = useMemo(() => {
    const { start } = getTimeframeBounds(timeframe);
    const totals = new Map<string, number>();
    const fundNames = new Map(funds.map(f => [f.id, f.name]));

    activeTransactions.forEach(t => {
      const d = parseIsoDate(t.date);
      if (!d || d < start) return;
      const targetType = breakdownMode === 'INCOME' ? TransactionType.INCOME : TransactionType.EXPENSE;
      if (t.type !== targetType) return;
      const key =
        breakdownMode === 'INCOME' && t.fundId && fundNames.get(t.fundId)
          ? fundNames.get(t.fundId)!
          : t.category || 'General';
      totals.set(key, (totals.get(key) || 0) + (Number(t.amount) || 0));
    });

    const sorted = Array.from(totals.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    const top = sorted.slice(0, 4);
    const rest = sorted.slice(4).reduce((sum, item) => sum + item.value, 0);
    if (rest > 0) top.push({ name: 'Other', value: rest });
    const grandTotal = top.reduce((sum, item) => sum + item.value, 0);

    return { items: top, total: grandTotal };
  }, [activeTransactions, funds, timeframe, breakdownMode]);

  const budgetRows = useMemo(() => {
    const nowYear = new Date().getFullYear();
    const rows = activeBudgets.map(b => {
      const limit = Number(b.amount) || 0;
      const spent = activeTransactions
        .filter(t => {
          if (t.type !== TransactionType.EXPENSE) return false;
          if (b.categories && b.categories.length > 0 && !b.categories.includes(t.category)) return false;
          if (b.startDate && t.date < b.startDate) return false;
          if (b.endDate && t.date > b.endDate) return false;
          if (!b.startDate && !b.endDate && b.year && !t.date.startsWith(String(b.year || nowYear))) return false;
          return true;
        })
        .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

      const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      const status: 'positive' | 'negative' | 'neutral' =
        pct > 100 ? 'negative' : pct >= 85 ? 'neutral' : 'positive';
      const statusLabel = pct > 100 ? 'Over' : pct >= 85 ? 'Watch' : 'Healthy';
      return { budget: b, spent, limit, pct, status, statusLabel };
    });

    const totalLimit = rows.reduce((s, r) => s + r.limit, 0);
    return { rows: rows.sort((a, b) => b.pct - a.pct).slice(0, 6), totalLimit };
  }, [activeBudgets, activeTransactions]);

  const openBatchRows = useMemo(() => {
    const open = activeBatches.filter(b => b.status === 'OPEN');
    const rows = open.map(batch => {
      const linked = activeTransactions.filter(t => t.batchId === batch.id);
      const recorded = linked.reduce((s, t) => s + (Number(t.amount) || 0), 0);
      const expected = Number(batch.expectedTotal ?? batch.expectedAmount ?? 0);
      const variance = expected > 0 ? recorded - expected : 0;
      return { batch, entryCount: linked.length, recorded, expected, variance };
    });
    const totalRecorded = rows.reduce((s, r) => s + r.recorded, 0);
    return { rows, totalRecorded };
  }, [activeBatches, activeTransactions]);

  const peopleSnapshot = useMemo(() => {
    const total = activeMembers.length;
    const active = activeMembers.filter(m => (m.membershipStatus || 'ACTIVE') === 'ACTIVE').length;
    const visitors = activeMembers.filter(m => m.membershipStatus === 'VISITOR').length;
    const households = new Set(
      activeMembers.map(m => (m.familyName || '').trim().toLowerCase()).filter(Boolean)
    ).size;

    const now = new Date();
    const todayDayOfYear = now.getMonth() * 31 + now.getDate();
    const celebrations: Array<{
      member: Member;
      kind: 'Birthday' | 'Anniversary';
      label: string;
      sortDelta: number;
    }> = [];

    activeMembers.forEach(m => {
      if (m.dateOfBirth && m.dateOfBirth.length >= 10) {
        const mo = Number(m.dateOfBirth.slice(5, 7));
        const dy = Number(m.dateOfBirth.slice(8, 10));
        if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) {
          const doy = (mo - 1) * 31 + dy;
          const delta = (doy - todayDayOfYear + 372) % 372;
          celebrations.push({
            member: m,
            kind: 'Birthday',
            label: `${MONTH_NAMES[mo - 1]} ${dy}`,
            sortDelta: delta,
          });
        }
      }
      if (m.anniversaryDate && m.anniversaryDate.length >= 10) {
        const mo = Number(m.anniversaryDate.slice(5, 7));
        const dy = Number(m.anniversaryDate.slice(8, 10));
        if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) {
          const doy = (mo - 1) * 31 + dy;
          const delta = (doy - todayDayOfYear + 372) % 372;
          celebrations.push({
            member: m,
            kind: 'Anniversary',
            label: `${MONTH_NAMES[mo - 1]} ${dy}`,
            sortDelta: delta,
          });
        }
      }
    });

    celebrations.sort((a, b) => a.sortDelta - b.sortDelta);

    const youth = activeMembers.filter(
      m => String(m.membershipStatus || '') === 'YOUTH' || m.familyRole === 'CHILD'
    ).length;
    const inactive = activeMembers.filter(m => m.membershipStatus === 'INACTIVE').length;
    const memberStatusDonut = [
      { name: 'Active', value: active, color: '#10B981' },
      { name: 'Visitors', value: visitors, color: '#3B82F6' },
      { name: 'Youth', value: youth, color: '#8B5CF6' },
      { name: 'Inactive', value: inactive, color: '#94A3B8' },
    ].filter(item => item.value > 0);

    return {
      total,
      active,
      visitors,
      youth,
      inactive,
      households,
      memberStatusDonut,
      celebrations: celebrations.slice(0, 5),
      previewAvatars: activeMembers.slice(0, 4).map(m => ({ name: m.name })),
    };
  }, [activeMembers]);

  const attendanceTrendSeries = useMemo(() => {
    const now = new Date();
    const weeks: Array<{ key: string; label: string; attendance: number; start: Date; end: Date }> = [];
    for (let i = 5; i >= 0; i--) {
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 7, 23, 59, 59, 999);
      const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6, 0, 0, 0, 0);
      weeks.push({
        key: `${start.getMonth() + 1}/${start.getDate()}`,
        label: `${MONTH_NAMES[end.getMonth()]} ${end.getDate()}`,
        attendance: 0,
        start,
        end,
      });
    }

    attendanceSessions.forEach(session => {
      const d = parseIsoDate(session.date);
      if (!d) return;
      const bucket = weeks.find(w => d >= w.start && d <= w.end);
      if (bucket) {
        bucket.attendance += Array.isArray(session.presentStudentIds)
          ? session.presentStudentIds.length
          : 0;
      }
    });

    events.forEach(ev => {
      if (ev.isArchived) return;
      const d = parseIsoDate(ev.date);
      if (!d) return;
      const bucket = weeks.find(w => d >= w.start && d <= w.end);
      if (bucket) {
        const checkedIn = Array.isArray((ev as any).checkedInMemberIds)
          ? (ev as any).checkedInMemberIds.length
          : Array.isArray((ev as any).attendees)
          ? (ev as any).attendees.length
          : Array.isArray((ev as any).rsvps)
          ? (ev as any).rsvps.filter((r: any) => r.status === 'GOING' || r.status === 'ATTENDED').length
          : 0;
        bucket.attendance += checkedIn;
      }
    });

    const totalLogged = weeks.reduce((s, w) => s + w.attendance, 0);
    if (totalLogged === 0 && activeTransactions.length > 0) {
      activeTransactions.forEach(t => {
        if (t.type !== TransactionType.INCOME) return;
        const d = parseIsoDate(t.date);
        if (!d) return;
        const bucket = weeks.find(w => d >= w.start && d <= w.end);
        if (bucket) bucket.attendance += 1;
      });
    }

    return weeks.map(w => ({ label: w.label, attendance: w.attendance }));
  }, [attendanceSessions, events, activeTransactions]);

  const groupsChartData = useMemo(() => {
    const activeGroups = groups.filter(g => !g.isArchived);
    if (activeGroups.length > 0) {
      return [...activeGroups]
        .map((g, idx) => ({
          name: g.name.length > 16 ? `${g.name.slice(0, 15)}…` : g.name,
          fullName: g.name,
          category: g.category || 'Group',
          members: Array.isArray(g.memberIds) ? g.memberIds.length : 0,
          color: donutColors[idx % donutColors.length],
        }))
        .sort((a, b) => b.members - a.members)
        .slice(0, 6);
    }
    const counts = new Map<string, number>();
    activeMembers.forEach(m => {
      (m.groups || []).forEach(g => {
        const trimmed = (g || '').trim();
        if (trimmed) counts.set(trimmed, (counts.get(trimmed) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .map(([name, count], idx) => ({
        name: name.length > 16 ? `${name.slice(0, 15)}…` : name,
        fullName: name,
        category: 'Ministry',
        members: count,
        color: donutColors[idx % donutColors.length],
      }))
      .sort((a, b) => b.members - a.members)
      .slice(0, 6);
  }, [groups, activeMembers, donutColors]);

  const upcomingEvents = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const nonArchived = events.filter(e => !e.isArchived);
    const future = nonArchived.filter(e => (e.date || '') >= todayIso).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    return (future.length > 0 ? future : [...nonArchived].sort((a, b) => (b.date || '').localeCompare(a.date || ''))).slice(0, 5);
  }, [events]);

  const upcomingPlans = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const future = servicePlans.filter(p => (p.date || '') >= todayIso).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    return (future.length > 0 ? future : [...servicePlans].sort((a, b) => (b.date || '').localeCompare(a.date || ''))).slice(0, 5);
  }, [servicePlans]);

  const recentChats = useMemo(
    () =>
      [...chatConversations]
        .sort((a, b) => (b.lastMessageAt || '').localeCompare(a.lastMessageAt || ''))
        .slice(0, 5),
    [chatConversations]
  );

  const activePrayers = useMemo(
    () =>
      prayerRequests
        .filter(p => p.status === 'ACTIVE')
        .sort((a, b) => (b.date || b.createdAt || '').localeCompare(a.date || a.createdAt || ''))
        .slice(0, 5),
    [prayerRequests]
  );

  const activeFollowUps = useMemo(
    () =>
      followUps
        .filter(f => !f.convertedMemberId)
        .sort((a, b) => (a.nextFollowUpDate || a.dueDate || '9999').localeCompare(b.nextFollowUpDate || b.dueDate || '9999'))
        .slice(0, 5),
    [followUps]
  );

  const unreadChatCount = useMemo(
    () => chatConversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [chatConversations]
  );

  const toggleAccountSort = (key: 'name' | 'type' | 'balance') => {
    setAccountSort(prev =>
      prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'balance' ? 'desc' : 'asc' }
    );
  };

  const chartTooltipStyle: React.CSSProperties = {
    backgroundColor: darkMode ? '#171717' : '#ffffff',
    borderColor: darkMode ? '#262626' : '#d3dbd0',
    borderRadius: 12,
    fontSize: 12,
    color: darkMode ? '#ffffff' : '#132420',
    boxShadow: '0 10px 25px -8px rgba(0,0,0,0.18)',
  };

  return (
    <div className="w-full min-w-0 space-y-5 pb-8 animate-fade-in">
      {/* 1. Classic Velaza Executive Hero Header */}
      <div className="rounded-2xl bg-velaza-800 dark:bg-neutral-900 border border-velaza-700/40 dark:border-neutral-800 shadow-lg shadow-velaza-800/15 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-white">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-200 dark:text-emerald-400">
            <span>Home Hub</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{churchName}</span>
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white leading-tight text-balance">
            {greeting}, {administratorName}
          </h1>
          <p className="text-xs sm:text-[13px] font-medium text-white/75 dark:text-neutral-400 tabular-nums">
            {todayFormatted}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center p-1 rounded-xl bg-black/20 dark:bg-neutral-800 border border-white/10 dark:border-neutral-700">
            {(['1W', '1M', '3M', 'YTD', '1Y'] as TimeframeKey[]).map(tf => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  timeframe === tf
                    ? 'bg-white text-velaza-900 dark:bg-emerald-600 dark:text-white shadow-xs'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onQuickAddTransaction('INCOME')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Income</span>
            </button>
            <button
              type="button"
              onClick={() => onQuickAddTransaction('EXPENSE')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/12 hover:bg-white/20 dark:bg-neutral-800 dark:hover:bg-neutral-700 border border-white/15 dark:border-neutral-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-rose-300" />
              <span>Expense</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Executive KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigateView(View.TRANSACTIONS)}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer group transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-velaza-600 dark:text-neutral-300 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </span>
              <span className="truncate">Total Income</span>
            </span>
            <DeltaBadge tone={periodMetrics.incomeDelta.tone}>{periodMetrics.incomeDelta.label}</DeltaBadge>
          </div>
          <div className="w-full">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 tracking-tight truncate">
              {formatMoney(periodMetrics.income, currencySymbol)}
            </div>
            <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-1 truncate tabular-nums">
              {periodMetrics.incomeCount} entries · {timeframe}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView(View.TRANSACTIONS)}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer group transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-velaza-600 dark:text-neutral-300 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-red-500/12 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <ArrowDownRight className="w-4 h-4" />
              </span>
              <span className="truncate">Total Expenses</span>
            </span>
            <DeltaBadge
              tone={
                periodMetrics.expenseDelta.tone === 'positive'
                  ? 'negative'
                  : periodMetrics.expenseDelta.tone === 'negative'
                  ? 'positive'
                  : 'neutral'
              }
            >
              {periodMetrics.expenseDelta.label}
            </DeltaBadge>
          </div>
          <div className="w-full">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400 tracking-tight truncate">
              {formatMoney(periodMetrics.expense, currencySymbol)}
            </div>
            <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-1 truncate tabular-nums">
              {periodMetrics.expenseCount} entries · {timeframe}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateView(View.REPORTS)}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer group transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-velaza-600 dark:text-neutral-300 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" />
              </span>
              <span className="truncate">Net Cashflow</span>
            </span>
            <DeltaBadge tone={periodMetrics.net >= 0 ? 'positive' : 'negative'}>
              {periodMetrics.net >= 0 ? 'Surplus' : 'Deficit'}
            </DeltaBadge>
          </div>
          <div className="w-full">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-velaza-900 dark:text-white tracking-tight truncate">
              {formatMoney(periodMetrics.net, currencySymbol)}
            </div>
            <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-1 truncate tabular-nums">
              {openBatchRows.rows.length} open {openBatchRows.rows.length === 1 ? 'batch' : 'batches'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onNavigateMembersTab('INDIVIDUALS');
            onNavigateView(View.MEMBERS);
          }}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-4 sm:p-5 flex flex-col justify-between gap-3 cursor-pointer group transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-velaza-600 dark:text-neutral-300 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </span>
              <span className="truncate">Congregation</span>
            </span>
            <div className="hidden sm:block">
              {peopleSnapshot.previewAvatars.length > 0 && (
                <ClassicAvatarGroup
                  members={peopleSnapshot.previewAvatars}
                  overflowCount={Math.max(0, peopleSnapshot.total - peopleSnapshot.previewAvatars.length)}
                />
              )}
            </div>
          </div>
          <div className="w-full">
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-velaza-900 dark:text-white tracking-tight">
              {peopleSnapshot.total.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-velaza-500 dark:text-neutral-400 mt-1 truncate tabular-nums">
              {peopleSnapshot.active} active · {peopleSnapshot.households} families
            </div>
          </div>
        </button>
      </div>

      {/* 3. Quick Action Shortcut Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {[
          {
            id: 'qa_income',
            title: 'Record Income',
            desc: 'Tithe or offering',
            icon: ArrowUpRight,
            iconTone: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
            onClick: () => onQuickAddTransaction('INCOME'),
          },
          {
            id: 'qa_expense',
            title: 'Log Expense',
            desc: 'Bills & ministry',
            icon: ArrowDownRight,
            iconTone: 'bg-red-500/12 text-red-600 dark:text-red-400',
            onClick: () => onQuickAddTransaction('EXPENSE'),
          },
          {
            id: 'qa_batch',
            title: 'Offering Batch',
            desc: 'Sunday count',
            icon: Layers,
            iconTone: 'bg-sky-500/12 text-sky-600 dark:text-sky-400',
            onClick: () => onNavigateView(View.BATCHES),
          },
          {
            id: 'qa_member',
            title: 'Add Member',
            desc: 'Directory profile',
            icon: UserPlus,
            iconTone: 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
            onClick: () => {
              onNavigateMembersTab('INDIVIDUALS');
              onNavigateView(View.MEMBERS);
              if (typeof window !== 'undefined') {
                window.setTimeout(() => {
                  window.dispatchEvent(new CustomEvent('cfb:open-add-member'));
                }, 140);
              }
            },
          },
          {
            id: 'qa_chat',
            title: 'Church Chat',
            desc: unreadChatCount > 0 ? `${unreadChatCount} unread` : 'Team & groups',
            icon: MessageSquare,
            iconTone: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
            onClick: () => {
              onNavigateMembersTab('COMMUNICATION');
              onNavigateView(View.MEMBERS);
            },
          },
          {
            id: 'qa_service',
            title: 'Service Plan',
            desc: 'Schedule & roles',
            icon: Music,
            iconTone: 'bg-teal-500/12 text-teal-600 dark:text-teal-400',
            onClick: () => onNavigateView(View.SERVICE_PLAN),
          },
        ].map(action => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              onClick={action.onClick}
              className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 hover:shadow-md p-3.5 flex items-center gap-3 min-w-0 transition-all cursor-pointer"
            >
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${action.iconTone}`}>
                <Icon className="w-4 h-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                  {action.title}
                </span>
                <span className="block text-[11px] text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                  {action.desc}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* 4. Finance Charts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-5 flex flex-col gap-4 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                Income vs. Expenses
              </h2>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                {periodMetrics.label} · Click Transactions for full ledger filters
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap shrink-0">
              <div className="inline-flex p-1 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700">
                {(['BAR', 'AREA'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setChartType(mode)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      chartType === mode
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                        : 'text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white'
                    }`}
                  >
                    {mode === 'BAR' ? 'Bars' : 'Trend'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigateView(View.TRANSACTIONS)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-velaza-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <span>Ledger</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-5 text-xs text-velaza-600 dark:text-neutral-300 flex-wrap">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
              <span>Income</span>
              <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatMoney(periodMetrics.income, currencySymbol)}
              </span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-red-500" />
              <span>Expenses</span>
              <span className="font-mono font-semibold text-red-600 dark:text-red-400 tabular-nums">
                {formatMoney(periodMetrics.expense, currencySymbol)}
              </span>
            </span>
          </div>

          <div className="w-full h-[250px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'BAR' ? (
                <BarChart data={cashflowSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: tickColor, fontSize: 11 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    tickFormatter={v => formatCompactMoney(Number(v), currencySymbol)}
                  />
                  <Tooltip
                    cursor={{ fill: darkMode ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                    contentStyle={chartTooltipStyle}
                    formatter={(val: number, name: string) => [
                      formatMoney(Number(val) || 0, currencySymbol),
                      name === 'income' ? 'Income' : 'Expense',
                    ]}
                  />
                  <Bar dataKey="income" name="income" fill={incomeSeriesColor} radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expense" name="expense" fill={expenseSeriesColor} radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              ) : (
                <AreaChart data={cashflowSeries} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="velazaIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={incomeSeriesColor} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={incomeSeriesColor} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="velazaExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={expenseSeriesColor} stopOpacity={0.2} />
                      <stop offset="95%" stopColor={expenseSeriesColor} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: tickColor, fontSize: 11 }} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    tickFormatter={v => formatCompactMoney(Number(v), currencySymbol)}
                  />
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    formatter={(val: number, name: string) => [
                      formatMoney(Number(val) || 0, currencySymbol),
                      name === 'income' ? 'Income' : 'Expense',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    name="income"
                    stroke={incomeSeriesColor}
                    strokeWidth={2}
                    fill="url(#velazaIncomeGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="expense"
                    stroke={expenseSeriesColor}
                    strokeWidth={2}
                    fill="url(#velazaExpenseGrad)"
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fund / Category Distribution Donut */}
        <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-5 flex flex-col justify-between gap-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                {breakdownMode === 'INCOME' ? 'Giving by Fund' : 'Expense Mix'}
              </h2>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">{periodMetrics.label}</p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 shrink-0">
              {(['INCOME', 'EXPENSE'] as const).map(mode => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setBreakdownMode(mode)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    breakdownMode === mode
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                      : 'text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white'
                  }`}
                >
                  {mode === 'INCOME' ? 'In' : 'Out'}
                </button>
              ))}
            </div>
          </div>

          {breakdownData.items.length === 0 ? (
            <ClassicEmptyState
              icon={<PieChartIcon className="w-5 h-5" />}
              title="No activity in range"
              description="Transactions recorded in this period will appear here."
              className="py-8"
            />
          ) : (
            <>
              <div className="relative h-[168px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={breakdownData.items}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={74}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {breakdownData.items.map((_, idx) => (
                        <Cell key={idx} fill={donutColors[idx % donutColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={chartTooltipStyle}
                      formatter={(val: number) => [formatMoney(Number(val) || 0, currencySymbol), 'Total']}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[11px] text-velaza-500 dark:text-neutral-400">Total</span>
                  <span className="text-sm font-bold font-mono tabular-nums text-velaza-900 dark:text-white">
                    {formatCompactMoney(breakdownData.total, currencySymbol)}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                {breakdownData.items.map((item, idx) => {
                  const share = breakdownData.total > 0 ? Math.round((item.value / breakdownData.total) * 100) : 0;
                  return (
                    <div key={item.name} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: donutColors[idx % donutColors.length] }}
                        />
                        <span className="text-velaza-900 dark:text-white font-medium truncate">{item.name}</span>
                      </span>
                      <span className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                        <span className="text-velaza-500 dark:text-neutral-400">{share}%</span>
                        <span className="font-semibold text-velaza-900 dark:text-white">
                          {formatMoney(item.value, currencySymbol)}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 4B. People & Ministry Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div
          onClick={() => {
            onNavigateMembersTab('INDIVIDUALS');
            onNavigateView(View.MEMBERS);
          }}
          className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-5 flex flex-col justify-between gap-3.5 min-w-0 cursor-pointer transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                Member Directory Mix
              </h2>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                {peopleSnapshot.total} people · {peopleSnapshot.households} families
              </p>
            </div>
            <span className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-3">
            <div className="relative h-[148px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={
                      peopleSnapshot.memberStatusDonut.length > 0
                        ? peopleSnapshot.memberStatusDonut
                        : [{ name: 'No members', value: 1, color: '#e2e8f0' }]
                    }
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={64}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {(peopleSnapshot.memberStatusDonut.length > 0
                      ? peopleSnapshot.memberStatusDonut
                      : [{ name: 'No members', value: 1, color: '#e2e8f0' }]
                    ).map((entry, idx) => (
                      <Cell key={`mem-donut-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    formatter={(val: number, name: string) => [`${val}`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[11px] text-velaza-500 dark:text-neutral-400">Total</span>
                <span className="text-base font-bold font-mono tabular-nums text-velaza-900 dark:text-white">
                  {peopleSnapshot.total}
                </span>
              </div>
            </div>

            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {[
                { label: 'Active', val: peopleSnapshot.active, color: '#10B981' },
                { label: 'Visitors', val: peopleSnapshot.visitors, color: '#3B82F6' },
                { label: 'Youth', val: peopleSnapshot.youth, color: '#8B5CF6' },
                { label: 'Inactive', val: peopleSnapshot.inactive, color: '#94A3B8' },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between text-xs py-1.5">
                  <span className="flex items-center gap-2 text-velaza-600 dark:text-neutral-300 font-medium">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: row.color }} />
                    <span>{row.label}</span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-velaza-900 dark:text-white">
                    {row.val}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Attendance Trend */}
        <div
          onClick={() => onNavigateView(View.SUNDAY_SCHOOL)}
          className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-5 flex flex-col justify-between gap-3.5 min-w-0 cursor-pointer transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                Attendance Trend
              </h2>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                Last 6 weeks across services &amp; classes
              </p>
            </div>
            <span className="w-8 h-8 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </span>
          </div>

          <div className="w-full h-[168px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendanceTrendSeries} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="homeAttendanceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: tickColor, fontSize: 10 }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: tickColor, fontSize: 10 }} />
                <Tooltip contentStyle={chartTooltipStyle} formatter={(val: number) => [`${val} check-ins`, 'Attendance']} />
                <Area type="monotone" dataKey="attendance" stroke="#3B82F6" strokeWidth={2.2} fill="url(#homeAttendanceGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Groups Breakdown */}
        <div
          onClick={() => {
            onNavigateMembersTab('GROUPS');
            onNavigateView(View.MEMBERS);
          }}
          className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-5 flex flex-col justify-between gap-3.5 min-w-0 cursor-pointer transition-all duration-150"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                Groups Breakdown
              </h2>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5 tabular-nums">
                {groupsChartData.length} active fellowship &amp; ministry groups
              </p>
            </div>
            <span className="w-8 h-8 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </span>
          </div>

          {groupsChartData.length === 0 ? (
            <div className="h-[168px] flex flex-col items-center justify-center text-center px-4">
              <p className="text-xs font-semibold text-velaza-600 dark:text-neutral-300">
                No groups created yet
              </p>
              <p className="text-[11px] text-velaza-500 dark:text-neutral-400 mt-1">
                Create groups under People to track fellowship participation here.
              </p>
            </div>
          ) : (
            <div className="w-full h-[168px] min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={groupsChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: tickColor, fontSize: 10 }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: tickColor, fontSize: 10 }} />
                  <Tooltip
                    cursor={{ fill: darkMode ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                    contentStyle={chartTooltipStyle}
                    formatter={(val: number) => [`${val} members`, 'Members']}
                  />
                  <Bar dataKey="members" radius={[6, 6, 0, 0]} maxBarSize={28}>
                    {groupsChartData.map((entry, idx) => (
                      <Cell key={`grp-bar-${idx}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* 5. Operational Overview */}
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={() => setActiveOpsPanel(prev => (prev === 'ACCOUNTS' ? null : 'ACCOUNTS'))}
            className={`text-left rounded-2xl bg-white dark:bg-neutral-900 border p-4 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 ${
              activeOpsPanel === 'ACCOUNTS'
                ? 'border-emerald-500 ring-1 ring-emerald-500/20'
                : 'border-velaza-100 dark:border-neutral-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="w-8 h-8 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Landmark className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-medium font-mono tabular-nums text-velaza-500 dark:text-neutral-400">
                {accountRows.rows.length} {accountRows.rows.length === 1 ? 'acct' : 'accts'}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 truncate">
                Bank &amp; Cash
              </p>
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5 truncate">
                {formatMoney(accountRows.total, currencySymbol)}
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 truncate">
                {activeOpsPanel === 'ACCOUNTS' ? 'Hide accounts' : 'View accounts'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveOpsPanel(prev => (prev === 'BUDGETS' ? null : 'BUDGETS'))}
            className={`text-left rounded-2xl bg-white dark:bg-neutral-900 border p-4 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 ${
              activeOpsPanel === 'BUDGETS'
                ? 'border-violet-500 ring-1 ring-violet-500/20'
                : 'border-velaza-100 dark:border-neutral-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="w-8 h-8 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <PieChartIcon className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-medium font-mono tabular-nums text-velaza-500 dark:text-neutral-400">
                {budgetRows.rows.length} active
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 truncate">
                Budget Health
              </p>
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5 truncate">
                {formatMoney(budgetRows.totalLimit, currencySymbol)}
              </p>
              <p className="text-[11px] text-violet-600 dark:text-violet-400 font-medium mt-0.5 truncate">
                {activeOpsPanel === 'BUDGETS' ? 'Hide budgets' : 'View budgets'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveOpsPanel(prev => (prev === 'BATCHES' ? null : 'BATCHES'))}
            className={`text-left rounded-2xl bg-white dark:bg-neutral-900 border p-4 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5 ${
              activeOpsPanel === 'BATCHES'
                ? 'border-sky-500 ring-1 ring-sky-500/20'
                : 'border-velaza-100 dark:border-neutral-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="w-8 h-8 rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-medium font-mono tabular-nums text-velaza-500 dark:text-neutral-400">
                {openBatchRows.rows.length} open
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 truncate">
                Offering Batches
              </p>
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5 truncate">
                {formatMoney(openBatchRows.totalRecorded, currencySymbol)}
              </p>
              <p className="text-[11px] text-sky-600 dark:text-sky-400 font-medium mt-0.5 truncate">
                {activeOpsPanel === 'BATCHES' ? 'Hide batches' : 'View batches'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              onNavigateMembersTab('FOLLOW_UPS');
              onNavigateView(View.MEMBERS);
            }}
            className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 p-4 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="w-8 h-8 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-medium font-mono tabular-nums text-velaza-500 dark:text-neutral-400">
                {activePrayers.length} prayers
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 truncate">
                Follow-Ups &amp; Care
              </p>
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5 truncate">
                {activeFollowUps.length} open
              </p>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-0.5 truncate">
                Open care queue
              </p>
            </div>
          </button>
        </div>

        {/* Expanded Detail Panels */}
        {activeOpsPanel === 'ACCOUNTS' && (
          <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Landmark className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-sm font-semibold text-velaza-900 dark:text-white">
                  Bank &amp; Cash Accounts
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateView(View.BANK_ACCOUNTS)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-velaza-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <span>Manage All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {accountRows.rows.length === 0 ? (
              <ClassicEmptyState
                icon={<Landmark className="w-5 h-5" />}
                title="No bank or cash accounts yet"
                description="Add your church checking, savings, or cash safe accounts to track live balances."
                action={
                  <button
                    type="button"
                    onClick={() => onNavigateView(View.BANK_ACCOUNTS)}
                    className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Manage Accounts
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left">
                  <thead className="bg-velaza-50/80 dark:bg-neutral-800/60 border-b border-velaza-100 dark:border-neutral-800">
                    <tr>
                      <th className="px-5 py-2.5">
                        <button
                          type="button"
                          onClick={() => toggleAccountSort('name')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                        >
                          <span>Account</span>
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="px-4 py-2.5">
                        <div ref={accountTypeFilterRef} className="relative inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleAccountSort('type')}
                            className="inline-flex items-center gap-1 text-xs font-medium text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer"
                          >
                            <span>Type</span>
                            <ArrowUpDown className="w-3 h-3" />
                          </button>
                          {accountRows.typeOptions.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={() => setAccountTypePopoverOpen(v => !v)}
                                title="Filter account type"
                                className={`p-1 rounded-md transition-colors cursor-pointer ${
                                  accountTypeFilter !== 'ALL'
                                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                    : 'text-velaza-400 dark:text-neutral-500 hover:text-velaza-900 dark:hover:text-white'
                                }`}
                              >
                                <Filter className="w-3 h-3" />
                              </button>
                              {accountTypePopoverOpen && (
                                <div className="absolute left-0 top-full mt-1 w-40 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-xl p-1 z-30">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAccountTypeFilter('ALL');
                                      setAccountTypePopoverOpen(false);
                                    }}
                                    className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs cursor-pointer ${
                                      accountTypeFilter === 'ALL'
                                        ? 'bg-velaza-100 dark:bg-emerald-950/60 font-semibold text-velaza-900 dark:text-emerald-300'
                                        : 'text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                                    }`}
                                  >
                                    All Types
                                  </button>
                                  {accountRows.typeOptions.map(opt => (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() => {
                                        setAccountTypeFilter(opt.value);
                                        setAccountTypePopoverOpen(false);
                                      }}
                                      className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs cursor-pointer ${
                                        accountTypeFilter === opt.value
                                          ? 'bg-velaza-100 dark:bg-emerald-950/60 font-semibold text-velaza-900 dark:text-emerald-300'
                                          : 'text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </th>
                      <th className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => toggleAccountSort('balance')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer ml-auto"
                        >
                          <span>Available</span>
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                      </th>
                      <th className="px-5 py-2.5 text-right text-xs font-medium text-velaza-500 dark:text-neutral-400">
                        Share
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {accountRows.rows.map(({ account, balance }) => {
                      const share =
                        accountRows.total > 0 ? Math.max(0, Math.round((balance / accountRows.total) * 100)) : 0;
                      const last4 = account.accountNumber ? `··${account.accountNumber.slice(-4)}` : '';
                      return (
                        <tr
                          key={account.id}
                          onClick={() => onNavigateView(View.BANK_ACCOUNTS)}
                          className="cursor-pointer hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 transition-colors"
                        >
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                  account.accountKind === 'CASH' || account.accountType === 'CASH'
                                    ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                                    : account.accountType === 'SAVINGS'
                                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                                    : 'bg-blue-500/12 text-blue-600 dark:text-blue-400'
                                }`}
                              >
                                {account.accountKind === 'CASH' || account.accountType === 'CASH' ? (
                                  <Wallet className="w-3.5 h-3.5" />
                                ) : (
                                  <Landmark className="w-3.5 h-3.5" />
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                                  {account.name}
                                </div>
                                <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                                  {account.bankName || (account.accountKind === 'CASH' ? 'Church Safe' : 'Bank Account')}
                                  {last4 ? ` · ${last4}` : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[13px] text-velaza-600 dark:text-neutral-300 whitespace-nowrap">
                            {account.accountType === 'CASH'
                              ? 'Cash'
                              : account.accountType === 'SAVINGS'
                              ? 'Savings'
                              : account.accountType === 'CURRENT'
                              ? 'Checking'
                              : account.accountType}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[13px] font-semibold tabular-nums text-velaza-900 dark:text-white whitespace-nowrap">
                            {formatMoney(balance, currencySymbol)}
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            <DeltaBadge tone={balance >= 0 ? 'positive' : 'negative'}>{share}%</DeltaBadge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeOpsPanel === 'BUDGETS' && (
          <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                  <PieChartIcon className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-sm font-semibold text-velaza-900 dark:text-white">
                  Budget Health &amp; Utilization
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateView(View.BUDGETS)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-velaza-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <span>Manage All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {budgetRows.rows.length === 0 ? (
              <ClassicEmptyState
                icon={<PieChartIcon className="w-5 h-5" />}
                title="No active budgets configured"
                description="Create ministry or annual budgets to monitor spending utilization in real time."
                action={
                  <button
                    type="button"
                    onClick={() => onNavigateView(View.BUDGETS)}
                    className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Create Budget
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left">
                  <thead className="bg-velaza-50/80 dark:bg-neutral-800/60 border-b border-velaza-100 dark:border-neutral-800">
                    <tr>
                      <th className="px-5 py-2.5 text-xs font-medium text-velaza-500 dark:text-neutral-400">Budget</th>
                      <th className="px-4 py-2.5 w-[200px] text-xs font-medium text-velaza-500 dark:text-neutral-400">Utilization</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium text-velaza-500 dark:text-neutral-400">Spent</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium text-velaza-500 dark:text-neutral-400">Limit</th>
                      <th className="px-5 py-2.5 text-right text-xs font-medium text-velaza-500 dark:text-neutral-400">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {budgetRows.rows.map(({ budget, spent, limit, pct, status, statusLabel }) => (
                      <tr
                        key={budget.id}
                        onClick={() => onNavigateView(View.BUDGETS)}
                        className="cursor-pointer hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 transition-colors"
                      >
                        <td className="px-5 py-3">
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                              {budget.name}
                            </div>
                            <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                              {budget.categories?.slice(0, 3).join(', ') || 'All categories'}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 rounded-full bg-velaza-100 dark:bg-neutral-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct > 100
                                    ? 'bg-rose-500'
                                    : pct >= 85
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono tabular-nums text-velaza-500 dark:text-neutral-400 w-9 text-right">
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[13px] font-semibold tabular-nums text-velaza-900 dark:text-white whitespace-nowrap">
                          {formatMoney(spent, currencySymbol)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[13px] tabular-nums text-velaza-600 dark:text-neutral-300 whitespace-nowrap">
                          {formatMoney(limit, currencySymbol)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <DeltaBadge tone={status}>{statusLabel}</DeltaBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeOpsPanel === 'BATCHES' && (
          <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                  <Layers className="w-3.5 h-3.5" />
                </span>
                <h3 className="text-sm font-semibold text-velaza-900 dark:text-white">
                  Open Offering Batches
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateView(View.BATCHES)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-velaza-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <span>Open Batches</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {openBatchRows.rows.length === 0 ? (
              <ClassicEmptyState
                icon={<CheckCircle2 className="w-5 h-5" />}
                title="All offering batches are closed"
                description="Start a new offering batch for upcoming Sunday collections or special campaigns."
                action={
                  <button
                    type="button"
                    onClick={() => onNavigateView(View.BATCHES)}
                    className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Batches
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left">
                  <thead className="bg-velaza-50/80 dark:bg-neutral-800/60 border-b border-velaza-100 dark:border-neutral-800">
                    <tr>
                      <th className="px-5 py-2.5 text-xs font-medium text-velaza-500 dark:text-neutral-400">Batch</th>
                      <th className="px-4 py-2.5 text-xs font-medium text-velaza-500 dark:text-neutral-400">Date</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium text-velaza-500 dark:text-neutral-400">Entries</th>
                      <th className="px-4 py-2.5 text-right text-xs font-medium text-velaza-500 dark:text-neutral-400">Counted</th>
                      <th className="px-5 py-2.5 text-right text-xs font-medium text-velaza-500 dark:text-neutral-400">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {openBatchRows.rows.map(({ batch, entryCount, recorded, expected, variance }) => (
                      <tr
                        key={batch.id}
                        onClick={() => onNavigateView(View.BATCHES)}
                        className="cursor-pointer hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 transition-colors"
                      >
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                expected > 0
                                  ? variance < 0
                                    ? 'bg-amber-500'
                                    : 'bg-emerald-500'
                                  : 'bg-sky-500'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                                {batch.name}
                              </div>
                              <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                                {batch.batchNumber ? `Batch #${batch.batchNumber}` : batch.defaultCategory || 'Offering batch'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums text-velaza-600 dark:text-neutral-300 whitespace-nowrap">
                          {batch.date}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-velaza-600 dark:text-neutral-300">
                          {entryCount}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[13px] font-semibold tabular-nums text-velaza-900 dark:text-white whitespace-nowrap">
                          {formatMoney(recorded, currencySymbol)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          {expected > 0 ? (
                            <DeltaBadge tone={variance >= 0 ? 'positive' : 'negative'}>
                              {variance === 0 ? 'Balanced' : formatMoney(variance, currencySymbol)}
                            </DeltaBadge>
                          ) : (
                            <DeltaBadge tone="neutral">Open</DeltaBadge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 6. People, Upcoming Schedule & Care Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-12 gap-4">
        {/* Column 1: People Growth & Celebrations */}
        <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-4 sm:p-5 flex flex-col gap-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                People &amp; Celebrations
              </h2>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                Upcoming birthdays &amp; anniversaries
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onNavigateMembersTab('INDIVIDUALS');
                onNavigateView(View.MEMBERS);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-velaza-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <span>Directory</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 divide-x divide-velaza-200 dark:divide-neutral-700 rounded-xl bg-velaza-50/80 dark:bg-neutral-800/50 py-2.5 text-center">
            <div>
              <div className="text-base font-bold font-mono tabular-nums text-velaza-900 dark:text-white">
                {peopleSnapshot.active}
              </div>
              <div className="text-[11px] text-velaza-500 dark:text-neutral-400">Active</div>
            </div>
            <div>
              <div className="text-base font-bold font-mono tabular-nums text-velaza-900 dark:text-white">
                {peopleSnapshot.visitors}
              </div>
              <div className="text-[11px] text-velaza-500 dark:text-neutral-400">Visitors</div>
            </div>
            <div>
              <div className="text-base font-bold font-mono tabular-nums text-velaza-900 dark:text-white">
                {peopleSnapshot.households}
              </div>
              <div className="text-[11px] text-velaza-500 dark:text-neutral-400">Families</div>
            </div>
          </div>

          {peopleSnapshot.celebrations.length === 0 ? (
            <ClassicEmptyState
              icon={<Cake className="w-5 h-5" />}
              title="No upcoming celebrations"
              description="Add birth dates or anniversaries on member profiles to see reminders here."
              className="py-6"
            />
          ) : (
            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {peopleSnapshot.celebrations.map(item => (
                <button
                  key={`${item.member.id}_${item.kind}`}
                  type="button"
                  onClick={() => {
                    onNavigateMembersTab('INDIVIDUALS');
                    onNavigateView(View.MEMBERS);
                  }}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 -mx-2 px-2 rounded-xl transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClassicAvatar name={item.member.name} size="sm" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                        {item.member.name}
                      </div>
                      <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                        {item.kind} · {item.member.familyName || item.member.membershipStatus || 'Member'}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-velaza-600 dark:text-neutral-300 shrink-0">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Column 2: Upcoming Events & Service Plans */}
        <div className="xl:col-span-4 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-4 sm:p-5 flex flex-col gap-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                Schedule &amp; Services
              </h2>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                Upcoming calendar events &amp; worship plans
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (scheduleTab === 'EVENTS') {
                  onNavigateEventsTab('EVENTS');
                  onNavigateView(View.EVENTS);
                } else {
                  onNavigateView(View.SERVICE_PLAN);
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-velaza-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <span>Open</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700">
            {[
              { id: 'EVENTS' as const, label: 'Events', count: upcomingEvents.length },
              { id: 'PLANS' as const, label: 'Service Plans', count: upcomingPlans.length },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScheduleTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  scheduleTab === tab.id
                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-xs'
                    : 'text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[10px] opacity-80 font-mono tabular-nums">({tab.count})</span>
              </button>
            ))}
          </div>

          {scheduleTab === 'EVENTS' ? (
            upcomingEvents.length === 0 ? (
              <ClassicEmptyState
                icon={<CalendarDays className="w-5 h-5" />}
                title="No upcoming events"
                description="Schedule Sunday services, ministry gatherings, or conferences."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateEventsTab('EVENTS');
                      onNavigateView(View.EVENTS);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Create Event
                  </button>
                }
                className="py-6"
              />
            ) : (
              <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                {upcomingEvents.map(ev => {
                  const d = parseIsoDate(ev.date);
                  const mo = d ? MONTH_NAMES[d.getMonth()] : '---';
                  const dy = d ? String(d.getDate()).padStart(2, '0') : '--';
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => {
                        onNavigateEventsTab('EVENTS');
                        onNavigateView(View.EVENTS);
                      }}
                      className="w-full py-2.5 flex items-center gap-3 text-left hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] font-semibold text-velaza-500 dark:text-neutral-400 leading-none">
                          {mo}
                        </span>
                        <span className="text-sm font-bold font-mono tabular-nums text-velaza-900 dark:text-white leading-tight mt-0.5">
                          {dy}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                          {ev.title}
                        </div>
                        <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate flex items-center gap-1.5 mt-0.5">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{ev.startTime || ev.time || 'TBD'}</span>
                          {(ev.allocatedRoomName || ev.location) && (
                            <>
                              <span aria-hidden="true">·</span>
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">{ev.allocatedRoomName || ev.location}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-velaza-400 dark:text-neutral-500 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )
          ) : upcomingPlans.length === 0 ? (
            <ClassicEmptyState
              icon={<Music className="w-5 h-5" />}
              title="No service plans yet"
              description="Build an order of service, worship setlist, and volunteer schedule."
              action={
                <button
                  type="button"
                  onClick={() => onNavigateView(View.SERVICE_PLAN)}
                  className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Plan Service
                </button>
              }
              className="py-6"
            />
          ) : (
            <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {upcomingPlans.map(plan => {
                const filled = (plan.volunteers || []).filter(v => Boolean(v.memberId || v.memberName)).length;
                const totalSlots = Math.max(
                  filled,
                  (plan.volunteers || []).length +
                    (plan.neededPositions || []).reduce((s, p) => s + (p.countNeeded || 0), 0)
                );
                const pct = totalSlots > 0 ? Math.round((filled / totalSlots) * 100) : 100;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => onNavigateView(View.SERVICE_PLAN)}
                    className="w-full py-3 text-left space-y-1.5 hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                        {plan.title}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-velaza-500 dark:text-neutral-400 shrink-0">
                        {plan.date}
                      </span>
                    </div>
                    <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                      {plan.serviceCategory}
                      {plan.themeOrSermonTitle ? ` · ${plan.themeOrSermonTitle}` : ''}
                    </div>
                    <div className="flex items-center gap-2 pt-0.5">
                      <div className="flex-1 h-1.5 rounded-full bg-velaza-100 dark:bg-neutral-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-velaza-800 dark:bg-emerald-500"
                          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-velaza-500 dark:text-neutral-400">
                        {filled}/{totalSlots || 0} roles
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Column 3: Recent Chats, Prayers & Follow-Ups */}
        <div className="lg:col-span-2 xl:col-span-4 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card p-4 sm:p-5 flex flex-col gap-4 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-velaza-900 dark:text-white tracking-tight">
                Care &amp; Communication
              </h2>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                Recent chats, prayer needs &amp; follow-ups
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onNavigateMembersTab(
                  careTab === 'CHATS'
                    ? 'COMMUNICATION'
                    : careTab === 'PRAYERS'
                    ? 'PRAYER_REQUESTS'
                    : 'FOLLOW_UPS'
                );
                onNavigateView(View.MEMBERS);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-velaza-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <span>View all</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 p-1 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700">
            {[
              {
                id: 'CHATS' as const,
                label: 'Chats',
                count: unreadChatCount > 0 ? unreadChatCount : recentChats.length,
              },
              { id: 'PRAYERS' as const, label: 'Prayers', count: activePrayers.length },
              { id: 'FOLLOW_UPS' as const, label: 'Follow-Ups', count: activeFollowUps.length },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCareTab(tab.id)}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                  careTab === tab.id
                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-xs'
                    : 'text-velaza-600 dark:text-neutral-300 hover:text-velaza-900 dark:hover:text-white'
                }`}
              >
                <span className="truncate">{tab.label}</span>
                <span className="text-[10px] opacity-80 font-mono tabular-nums">({tab.count})</span>
              </button>
            ))}
          </div>

          {careTab === 'CHATS' &&
            (recentChats.length === 0 ? (
              <ClassicEmptyState
                icon={<MessageSquare className="w-5 h-5" />}
                title="No recent conversations"
                description="Start a direct message, group thread, or ministry team chat."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateMembersTab('COMMUNICATION');
                      onNavigateView(View.MEMBERS);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Chat
                  </button>
                }
                className="py-6"
              />
            ) : (
              <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                {recentChats.map(conv => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      onNavigateMembersTab('COMMUNICATION');
                      onNavigateView(View.MEMBERS);
                    }}
                    className="w-full py-2.5 flex items-center gap-3 text-left hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <ClassicAvatar name={conv.title} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                          {conv.title}
                        </span>
                        <span className="text-[11px] font-mono text-velaza-500 dark:text-neutral-400 shrink-0">
                          {formatRelativeTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                        {conv.lastMessageText || `${conv.participantNames?.length || 0} participants`}
                      </div>
                    </div>
                    {(conv.unreadCount || 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-velaza-800 dark:bg-emerald-600 text-white text-[10px] font-mono font-semibold tabular-nums shrink-0">
                        {conv.unreadCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            ))}

          {careTab === 'PRAYERS' &&
            (activePrayers.length === 0 ? (
              <ClassicEmptyState
                icon={<Heart className="w-5 h-5" />}
                title="No active prayer requests"
                description="Prayer needs submitted by members or pastors appear here."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateMembersTab('PRAYER_REQUESTS');
                      onNavigateView(View.MEMBERS);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Prayer Requests
                  </button>
                }
                className="py-6"
              />
            ) : (
              <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                {activePrayers.map(pr => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => {
                      onNavigateMembersTab('PRAYER_REQUESTS');
                      onNavigateView(View.MEMBERS);
                    }}
                    className="w-full py-2.5 text-left space-y-1 hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                        {pr.isImportant && <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />}
                        <span className="truncate">{pr.title || pr.requesterName}</span>
                      </span>
                      <span className="text-[11px] font-mono text-velaza-500 dark:text-neutral-400 shrink-0">
                        {pr.date}
                      </span>
                    </div>
                    <p className="text-xs text-velaza-500 dark:text-neutral-400 line-clamp-2">
                      {pr.requestText || `${pr.requesterName} · ${(pr.categories || []).join(', ')}`}
                    </p>
                  </button>
                ))}
              </div>
            ))}

          {careTab === 'FOLLOW_UPS' &&
            (activeFollowUps.length === 0 ? (
              <ClassicEmptyState
                icon={<Users className="w-5 h-5" />}
                title="All follow-ups up to date"
                description="Newcomer visits and pastoral care follow-ups appear here."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateMembersTab('FOLLOW_UPS');
                      onNavigateView(View.MEMBERS);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Follow-Ups
                  </button>
                }
                className="py-6"
              />
            ) : (
              <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                {activeFollowUps.map(fu => (
                  <button
                    key={fu.id}
                    type="button"
                    onClick={() => {
                      onNavigateMembersTab('FOLLOW_UPS');
                      onNavigateView(View.MEMBERS);
                    }}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ClassicAvatar name={fu.name || fu.personName} size="sm" />
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">
                          {fu.name || fu.personName}
                        </div>
                        <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                          {fu.assignedMemberName || fu.assignedToName || 'Unassigned'} ·{' '}
                          {fu.followUpActionType || fu.source || 'Follow-Up'}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-velaza-600 dark:text-neutral-300 shrink-0">
                      {fu.nextFollowUpDate || fu.dueDate || fu.firstVisitDate}
                    </span>
                  </button>
                ))}
              </div>
            ))}
        </div>
      </div>

      {/* 7. Bottom Reports & Analytics Shortcut Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => onNavigateView(View.REPORTS)}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 hover:shadow-md p-4 flex items-center justify-between gap-3 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <FileBarChart className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">Financial Reports</div>
              <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate">Income, expense &amp; fund statements</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-velaza-400 dark:text-neutral-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateView(View.DASHBOARD)}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 hover:shadow-md p-4 flex items-center justify-between gap-3 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">Finance Overview</div>
              <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate">Stewardship &amp; deep ledger metrics</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-velaza-400 dark:text-neutral-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateView(View.AI_ADVISOR)}
          className="text-left rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-100 dark:border-neutral-800 shadow-card hover:border-velaza-300 dark:hover:border-neutral-700 hover:shadow-md p-4 flex items-center justify-between gap-3 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-velaza-900 dark:text-white truncate">Church AI Advisor</div>
              <div className="text-xs text-velaza-500 dark:text-neutral-400 truncate">Ask questions about your ledger</div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-velaza-400 dark:text-neutral-500 shrink-0" />
        </button>
      </div>
    </div>
  );
};
