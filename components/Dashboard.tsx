import React, { useState, useMemo } from 'react';
import {
  Transaction,
  TransactionType,
  Member,
  Budget,
  BankAccount,
  AccountTransfer,
} from '../types';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  ArrowUpRight,
  ArrowDownRight,
  PieChart as PieIcon,
  Calendar,
  Layers,
  CreditCard,
  Wallet,
  Building2,
  Landmark,
  AlertTriangle,
  Banknote,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { View } from './Sidebar';
import { motion } from 'framer-motion';
import Filter from './Filter';
import { PageTopActions } from './BulkActionSystem';

interface DashboardProps {
  transactions: Transaction[];
  members: Member[];
  budgets?: Budget[];
  bankAccounts?: BankAccount[];
  accountTransfers?: AccountTransfer[];
  currencySymbol: string;
  onNavigate: (view: View) => void;
  onOpenInstallSettings?: () => void;
}

const BALANCE_COLORS = ['#10b981', '#0ea5e9', '#8b5cf6', '#f59e0b'];

const Dashboard: React.FC<DashboardProps> = ({
  transactions,
  members,
  budgets = [],
  bankAccounts = [],
  accountTransfers = [],
  currencySymbol,
  onNavigate,
}) => {
  // Filter State for Charts (inside FilterPopover)
  const [selectedYear, setSelectedYear] = useState<string>(
    new Date().getFullYear().toString()
  );
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // --- Overall Stats (All Time) ---
  const totalIncome = transactions
    .filter(t => t.type === TransactionType.INCOME)
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter(t => t.type === TransactionType.EXPENSE)
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense;

  // --- Cash vs Bank Balance Monitor ---
  const cashVsBankData = useMemo(() => {
    let cashTotal = 0;
    let bankTotal = 0;

    if (bankAccounts.length > 0) {
      bankAccounts.forEach(acc => {
        if (acc.isArchived) return;
        const accIn = transactions
          .filter(t => t.type === TransactionType.INCOME && t.bankAccountId === acc.id)
          .reduce((s, t) => s + t.amount, 0);
        const accOut = transactions
          .filter(t => t.type === TransactionType.EXPENSE && t.bankAccountId === acc.id)
          .reduce((s, t) => s + t.amount, 0);
        const transfersIn = accountTransfers
          .filter(tr => tr.toAccountId === acc.id)
          .reduce((s, tr) => s + tr.amount, 0);
        const transfersOut = accountTransfers
          .filter(tr => tr.fromAccountId === acc.id)
          .reduce((s, tr) => s + tr.amount, 0);

        const bal = (acc.openingBalance || 0) + accIn - accOut + transfersIn - transfersOut;
        if (acc.accountKind === 'CASH' || acc.accountType === 'CASH') {
          cashTotal += bal;
        } else {
          bankTotal += bal;
        }
      });
    }

    // Fallback or supplement from payment methods for unassigned transactions
    const unassignedTransactions =
      bankAccounts.length > 0
        ? transactions.filter(t => !t.bankAccountId)
        : transactions;

    unassignedTransactions.forEach(t => {
      const method = String(t.paymentMethod || 'Cash').toLowerCase();
      const delta = t.type === TransactionType.INCOME ? t.amount : -t.amount;
      if (method.includes('cash')) {
        cashTotal += delta;
      } else {
        bankTotal += delta;
      }
    });

    const displayCash = Math.max(0, cashTotal);
    const displayBank = Math.max(0, bankTotal);
    const combinedPositive = displayCash + displayBank || 1;

    return {
      cashTotal,
      bankTotal,
      cashPct: Math.round((displayCash / combinedPositive) * 100),
      bankPct: Math.round((displayBank / combinedPositive) * 100),
      chartItems: [
        { name: 'Cash on Hand', value: displayCash || (cashTotal === 0 && bankTotal === 0 ? 1 : 0), raw: cashTotal, color: '#10b981' },
        { name: 'Bank Accounts', value: displayBank || (cashTotal === 0 && bankTotal === 0 ? 1 : 0), raw: bankTotal, color: '#0ea5e9' },
      ],
    };
  }, [transactions, bankAccounts, accountTransfers]);

  // --- Monthly Giving Trend (Current Selected Year or Last 12 Months) ---
  const monthlyGivingTrend = useMemo(() => {
    const targetYear =
      selectedYear === 'ALL' ? new Date().getFullYear() : parseInt(selectedYear, 10);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const data = months.map(m => ({ month: m, giving: 0, count: 0 }));

    transactions.forEach(t => {
      if (t.type !== TransactionType.INCOME) return;
      const d = new Date(t.date);
      if (d.getFullYear() === targetYear) {
        const m = d.getMonth();
        data[m].giving += t.amount;
        data[m].count += 1;
      }
    });

    return data;
  }, [transactions, selectedYear]);

  // --- Chart Data Preparation (Income vs Expenses) ---
  const chartData = useMemo(() => {
    const filtered = transactions.filter(t => {
      if (startDate || endDate) {
        if (startDate && t.date < startDate) return false;
        if (endDate && t.date > endDate) return false;
        return true;
      }
      const d = new Date(t.date);
      const yearMatch =
        selectedYear === 'ALL' || d.getFullYear().toString() === selectedYear;
      const monthMatch =
        selectedMonth === 'ALL' || d.getMonth().toString() === selectedMonth;
      return yearMatch && monthMatch;
    });

    if (selectedYear === 'ALL') {
      const yearMap = new Map<number, { income: number; expense: number }>();

      filtered.forEach(t => {
        const y = new Date(t.date).getFullYear();
        if (!yearMap.has(y)) yearMap.set(y, { income: 0, expense: 0 });
        const entry = yearMap.get(y)!;
        if (t.type === TransactionType.INCOME) entry.income += t.amount;
        else entry.expense += t.amount;
      });

      const years = Array.from(yearMap.keys()).sort();
      if (years.length === 0) {
        const cur = new Date().getFullYear();
        return [{ name: cur.toString(), income: 0, expense: 0 }];
      }

      return years.map(y => ({
        name: y.toString(),
        income: yearMap.get(y)!.income,
        expense: yearMap.get(y)!.expense,
      }));
    } else if (selectedMonth === 'ALL') {
      const months = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];
      const data = months.map(m => ({ name: m, income: 0, expense: 0 }));

      filtered.forEach(t => {
        const m = new Date(t.date).getMonth();
        if (t.type === TransactionType.INCOME) data[m].income += t.amount;
        else data[m].expense += t.amount;
      });

      return data;
    } else {
      const yearNum = parseInt(selectedYear);
      const monthNum = parseInt(selectedMonth);
      const daysInMonth = new Date(yearNum, monthNum + 1, 0).getDate();

      const data = Array.from({ length: daysInMonth }, (_, i) => ({
        name: (i + 1).toString(),
        income: 0,
        expense: 0,
      }));

      filtered.forEach(t => {
        const d = new Date(t.date).getDate();
        if (d >= 1 && d <= daysInMonth) {
          if (t.type === TransactionType.INCOME) data[d - 1].income += t.amount;
          else data[d - 1].expense += t.amount;
        }
      });

      return data;
    }
  }, [transactions, selectedYear, selectedMonth, startDate, endDate]);

  // --- Upcoming Budget Alerts & Active Budgets ---
  const budgetSummaries = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return budgets
      .filter(b => !b.year || b.year === currentYear)
      .map(b => {
        const spent = transactions
          .filter(t => {
            if (t.type !== TransactionType.EXPENSE) return false;
            if (t.budgetId === b.id) return true;
            if (!t.budgetId && b.categories.includes(t.category)) {
              const txYear = new Date(t.date).getFullYear();
              return !b.year || txYear === b.year;
            }
            return false;
          })
          .reduce((acc, t) => acc + t.amount, 0);
        const rawPct = b.amount > 0 ? (spent / b.amount) * 100 : 0;
        return {
          ...b,
          spent,
          rawPct,
          percentage: Math.min(rawPct, 100),
          status:
            rawPct >= 100
              ? ('OVER' as const)
              : rawPct >= 75
              ? ('WARNING' as const)
              : ('HEALTHY' as const),
        };
      })
      .sort((a, b) => b.rawPct - a.rawPct);
  }, [budgets, transactions]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const startYear = 2020;
    const endYear = currentYear + 5;
    const opts = [{ value: 'ALL', label: 'All Years' }];
    for (let i = endYear; i >= startYear; i--) {
      opts.push({ value: i.toString(), label: i.toString() });
    }
    return opts;
  }, []);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 10, scale: 0.985 },
    show: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { type: 'spring' as const, stiffness: 460, damping: 26, mass: 0.72 },
    },
  };

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-4 sm:space-y-6 pb-8 touch-pan-y"
    >
      {/* Seamless Header Title with Filter */}
      <div className="hidden xl:flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight">
            Finance Dashboard
          </h2>
        </div>

        <PageTopActions includeThreeDotMenu>
          <Filter
            year={selectedYear}
            onYearChange={setSelectedYear}
            yearOptions={yearOptions}
            defaultYear={new Date().getFullYear().toString()}
            month={selectedMonth}
            onMonthChange={setSelectedMonth}
            startDate={startDate}
            onStartDateChange={setStartDate}
            endDate={endDate}
            onEndDateChange={setEndDate}
          />
        </PageTopActions>
      </div>

      {/* Primary KPI Cards - Mobile 2x2 Grid, Desktop 4-Col */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 touch-pan-y">
        <motion.div
          variants={item}
          whileTap={{ scale: 0.97 }}
          onClick={() => onNavigate(View.REPORTS)}
          className="bg-velaza-800 dark:bg-velaza-900 p-3.5 sm:p-5 rounded-2xl shadow-lg shadow-velaza-800/15 text-white relative overflow-hidden group cursor-pointer border border-white/10 touch-pan-y touch-manipulation"
        >
          <div className="relative z-10 flex justify-between items-start mb-2 sm:mb-3">
            <div className="p-2 sm:p-2.5 bg-white/12 rounded-xl backdrop-blur-sm">
              <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-white/90" />
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-white/75">
              Net
            </span>
          </div>
          <div className="relative z-10">
            <p className="text-white/70 text-[11px] sm:text-xs font-medium mb-0.5">
              Total Balance
            </p>
            <h3 className="text-base sm:text-2xl font-extrabold font-mono tabular-nums tracking-tight truncate">
              {currencySymbol}
              {netBalance.toLocaleString('en-IN')}
            </h3>
          </div>
        </motion.div>

        <motion.div
          variants={item}
          whileTap={{ scale: 0.97 }}
          onClick={() => onNavigate(View.TRANSACTIONS)}
          className="bg-white dark:bg-neutral-900 p-3.5 sm:p-5 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 hover:border-velaza-200 transition-all group cursor-pointer touch-pan-y touch-manipulation"
        >
          <div className="flex justify-between items-start mb-2 sm:mb-3">
            <div className="p-2 sm:p-2.5 bg-green-50 dark:bg-green-900/20 rounded-xl group-hover:bg-green-100 transition-colors">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400" />
            </div>
            <span className="flex items-center text-[10px] font-semibold text-green-600 dark:text-green-400">
              <ArrowUpRight className="w-2.5 h-2.5 mr-0.5" /> In
            </span>
          </div>
          <div>
            <p className="text-velaza-500 dark:text-slate-400 text-[11px] sm:text-xs font-medium mb-0.5">
              Total Income
            </p>
            <h3 className="text-base sm:text-2xl font-bold font-mono tabular-nums text-velaza-800 dark:text-white tracking-tight truncate">
              {currencySymbol}
              {totalIncome.toLocaleString('en-IN')}
            </h3>
          </div>
        </motion.div>

        <motion.div
          variants={item}
          whileTap={{ scale: 0.97 }}
          onClick={() => onNavigate(View.TRANSACTIONS)}
          className="bg-white dark:bg-neutral-900 p-3.5 sm:p-5 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 hover:border-velaza-200 transition-all group cursor-pointer touch-pan-y touch-manipulation"
        >
          <div className="flex justify-between items-start mb-2 sm:mb-3">
            <div className="p-2 sm:p-2.5 bg-red-50 dark:bg-red-900/20 rounded-xl group-hover:bg-red-100 transition-colors">
              <TrendingDown className="w-4 h-4 sm:w-5 sm:h-5 text-red-500 dark:text-red-400" />
            </div>
            <span className="flex items-center text-[10px] font-semibold text-red-500 dark:text-red-400">
              <ArrowDownRight className="w-2.5 h-2.5 mr-0.5" /> Out
            </span>
          </div>
          <div>
            <p className="text-velaza-500 dark:text-slate-400 text-[11px] sm:text-xs font-medium mb-0.5">
              Expenses
            </p>
            <h3 className="text-base sm:text-2xl font-bold font-mono tabular-nums text-velaza-800 dark:text-white tracking-tight truncate">
              {currencySymbol}
              {totalExpense.toLocaleString('en-IN')}
            </h3>
          </div>
        </motion.div>

        <motion.div
          variants={item}
          whileTap={{ scale: 0.97 }}
          onClick={() => onNavigate(View.MEMBERS)}
          className="bg-white dark:bg-neutral-900 p-3.5 sm:p-5 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 hover:border-velaza-200 transition-all group cursor-pointer touch-pan-y touch-manipulation"
        >
          <div className="flex justify-between items-start mb-2 sm:mb-3">
            <div className="p-2 sm:p-2.5 bg-blue-50 dark:bg-blue-900/20 rounded-xl group-hover:bg-blue-100 transition-colors">
              <Users className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              Active
            </span>
          </div>
          <div>
            <p className="text-velaza-500 dark:text-slate-400 text-[11px] sm:text-xs font-medium mb-0.5">
              Members
            </p>
            <h3 className="text-base sm:text-2xl font-bold font-mono tabular-nums text-velaza-800 dark:text-white tracking-tight">
              {members.length}
            </h3>
          </div>
        </motion.div>
      </div>

      {/* Compact Side-by-Side Finance Operations Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* 1. Batches & Reconciliation Status */}
        <motion.div
          variants={item}
          onClick={() => onNavigate(View.BATCHES)}
          className="bg-white dark:bg-neutral-900 p-3.5 sm:p-4 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 cursor-pointer hover:border-emerald-500 transition-all space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 truncate">
              Batches &amp; Recon
            </span>
            <span className="w-7 h-7 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Layers className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] sm:text-xs">
              <span className="text-velaza-600 dark:text-slate-400">Batched</span>
              <span className="font-bold font-mono text-velaza-900 dark:text-white">
                {transactions.filter(t => Boolean(t.batchId)).length}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] sm:text-xs">
              <span className="text-velaza-600 dark:text-slate-400">Reconciled</span>
              <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {transactions.filter(t => Boolean(t.isReconciled || t.reconciledAt)).length}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] sm:text-xs">
              <span className="text-velaza-600 dark:text-slate-400">Pending</span>
              <span className="font-bold font-mono text-amber-600 dark:text-amber-400">
                {transactions.filter(t => !t.isReconciled && !t.reconciledAt).length}
              </span>
            </div>
          </div>
        </motion.div>

        {/* 2. Payment Methods Breakdown */}
        <motion.div
          variants={item}
          onClick={() => onNavigate(View.PAYMENT_METHODS)}
          className="bg-white dark:bg-neutral-900 p-3.5 sm:p-4 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 cursor-pointer hover:border-emerald-500 transition-all space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 truncate">
              Payment Methods
            </span>
            <span className="w-7 h-7 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <CreditCard className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="space-y-1.5">
            {Array.from(
              transactions.reduce((map, t) => {
                const m = String(t.paymentMethod || 'Cash');
                map.set(m, (map.get(m) || 0) + t.amount);
                return map;
              }, new Map<string, number>())
            )
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([method, amt]) => (
                <div key={method} className="flex items-center justify-between text-[11px] sm:text-xs gap-1">
                  <span className="text-velaza-600 dark:text-slate-400 truncate">{method}</span>
                  <span className="font-bold font-mono text-velaza-900 dark:text-white shrink-0">
                    {currencySymbol}
                    {amt.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
          </div>
        </motion.div>

        {/* 3. Top Giving Categories */}
        <motion.div
          variants={item}
          onClick={() => onNavigate(View.FUNDS)}
          className="bg-white dark:bg-neutral-900 p-3.5 sm:p-4 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 cursor-pointer hover:border-emerald-500 transition-all space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 truncate">
              Top Giving
            </span>
            <span className="w-7 h-7 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <Wallet className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="space-y-1.5">
            {Array.from(
              transactions
                .filter(t => t.type === TransactionType.INCOME)
                .reduce((map, t) => {
                  map.set(t.category, (map.get(t.category) || 0) + t.amount);
                  return map;
                }, new Map<string, number>())
            )
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([cat, amt]) => (
                <div key={cat} className="flex items-center justify-between text-[11px] sm:text-xs gap-1">
                  <span className="text-velaza-600 dark:text-slate-400 truncate">{cat}</span>
                  <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                    {currencySymbol}
                    {amt.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
          </div>
        </motion.div>

        {/* 4. Top Outflows & Payees */}
        <motion.div
          variants={item}
          onClick={() => onNavigate(View.PAYEES)}
          className="bg-white dark:bg-neutral-900 p-3.5 sm:p-4 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 cursor-pointer hover:border-emerald-500 transition-all space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 truncate">
              Top Outflows
            </span>
            <span className="w-7 h-7 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Building2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="space-y-1.5">
            {Array.from(
              transactions
                .filter(t => t.type === TransactionType.EXPENSE)
                .reduce((map, t) => {
                  const key = t.payee || t.category;
                  map.set(key, (map.get(key) || 0) + t.amount);
                  return map;
                }, new Map<string, number>())
            )
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([payee, amt]) => (
                <div key={payee} className="flex items-center justify-between text-[11px] sm:text-xs gap-1">
                  <span className="text-velaza-600 dark:text-slate-400 truncate">{payee}</span>
                  <span className="font-bold font-mono text-red-500 dark:text-red-400 shrink-0">
                    {currencySymbol}
                    {amt.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
          </div>
        </motion.div>
      </div>

      {/* Financial Trends (Income vs Expenses) + Upcoming Budget Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 touch-pan-y">
        {/* Financial Trends Chart (7 cols) */}
        <motion.div
          variants={item}
          className="lg:col-span-7 bg-white dark:bg-neutral-900 p-4 sm:p-6 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 flex flex-col justify-between transition-colors touch-pan-y"
        >
          <div>
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-6">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-velaza-800 dark:text-white">
                  Income vs. Expenses
                </h3>
                <p className="text-xs text-velaza-500 dark:text-slate-400">
                  Comparative cashflow breakdown
                </p>
              </div>
              <span className="text-[11px] font-semibold text-velaza-500 dark:text-slate-400 bg-velaza-50 dark:bg-neutral-800 px-2.5 py-1 rounded-lg">
                {selectedYear === 'ALL' ? 'All Years' : selectedYear}
              </span>
            </div>

            <div className="h-52 sm:h-64 w-full touch-pan-y" style={{ touchAction: 'pan-y' }}>
              <ResponsiveContainer width="100%" height="100%" className="touch-pan-y">
                <BarChart
                  data={chartData}
                  margin={{ top: 5, right: 5, left: -18, bottom: 0 }}
                  barGap={4}
                  style={{ touchAction: 'pan-y' }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E3DEC8"
                    strokeOpacity={0.3}
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    dy={8}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    tickFormatter={value => `${currencySymbol}${value}`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }}
                    formatter={(value: number) => [
                      `${currencySymbol}${value.toLocaleString('en-IN')}`,
                      '',
                    ]}
                    contentStyle={{
                      backgroundColor: '#1F3B34',
                      borderRadius: '10px',
                      border: 'none',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Bar
                    dataKey="income"
                    name="Income"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={24}
                  />
                  <Bar
                    dataKey="expense"
                    name="Expenses"
                    fill="#EF4444"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>

        {/* Upcoming Budget Alerts & Utilization (5 cols) */}
        <motion.div
          variants={item}
          className="lg:col-span-5 bg-white dark:bg-neutral-900 p-4 sm:p-6 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-velaza-800 dark:text-white flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Upcoming Budget Alerts
                </h3>
                <p className="text-xs text-velaza-500 dark:text-slate-400">
                  Ministry budget utilization &amp; thresholds
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(View.BUDGETS)}
                className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Manage
              </button>
            </div>

            {budgetSummaries.length > 0 ? (
              <div className="space-y-3">
                {budgetSummaries.slice(0, 4).map(b => (
                  <div
                    key={b.id}
                    onClick={() => onNavigate(View.BUDGETS)}
                    className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-100 dark:border-neutral-800 cursor-pointer hover:border-emerald-500/40 transition-all"
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="truncate text-velaza-800 dark:text-white flex items-center gap-1.5">
                        <PieIcon className="w-3.5 h-3.5 text-velaza-500 shrink-0" />
                        {b.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                          b.status === 'OVER'
                            ? 'bg-red-100 text-red-700 dark:bg-red-950/80 dark:text-red-300'
                            : b.status === 'WARNING'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                        }`}
                      >
                        {b.rawPct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-velaza-200 dark:bg-neutral-700 rounded-full overflow-hidden mb-1.5">
                      <div
                        className={`h-full rounded-full transition-all ${
                          b.status === 'OVER'
                            ? 'bg-red-500'
                            : b.status === 'WARNING'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${b.percentage}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-velaza-500 dark:text-slate-400 font-mono">
                      <span>
                        Spent: {currencySymbol}
                        {b.spent.toLocaleString('en-IN')}
                      </span>
                      <span>
                        Limit: {currencySymbol}
                        {b.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-velaza-400 dark:text-slate-500">
                No active budgets configured for this year.
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Cash vs Bank Balance Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <motion.div
          variants={item}
          onClick={() => onNavigate(View.BANK_ACCOUNTS)}
          className="lg:col-span-12 bg-white dark:bg-neutral-900 p-4 sm:p-6 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 hover:border-emerald-500/40 transition-all cursor-pointer flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-velaza-800 dark:text-white flex items-center gap-2">
                <Landmark className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Cash vs. Bank Balance Monitor
              </h3>
              <p className="text-xs text-velaza-500 dark:text-slate-400">
                Liquidity split across cash &amp; bank accounts
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              Accounts
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-4 h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={cashVsBankData.chartItems}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={36}
                    outerRadius={56}
                    paddingAngle={4}
                  >
                    {cashVsBankData.chartItems.map((entry, idx) => (
                      <Cell key={entry.name} fill={entry.color || BALANCE_COLORS[idx % BALANCE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(_v: number, _n: string, props: { payload?: { raw?: number; name?: string } }) => [
                      `${currencySymbol}${(props?.payload?.raw ?? 0).toLocaleString('en-IN')}`,
                      props?.payload?.name || '',
                    ]}
                    contentStyle={{
                      backgroundColor: '#1F3B34',
                      borderRadius: '10px',
                      border: 'none',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="sm:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/70 border border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Banknote className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-velaza-800 dark:text-white">Cash on Hand</p>
                    <p className="text-[10px] text-velaza-500 dark:text-slate-400">
                      {cashVsBankData.cashPct}% of positive liquidity
                    </p>
                  </div>
                </div>
                <span className="text-xs sm:text-sm font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {currencySymbol}
                  {cashVsBankData.cashTotal.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/70 border border-velaza-100 dark:border-neutral-800 flex items-center justify-center sm:justify-between">
                <div className="flex items-center gap-2.5 w-full justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                      <Landmark className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-velaza-800 dark:text-white">Bank Accounts</p>
                      <p className="text-[10px] text-velaza-500 dark:text-slate-400">
                        {cashVsBankData.bankPct}% of positive liquidity
                      </p>
                    </div>
                  </div>
                  <span className="text-xs sm:text-sm font-extrabold font-mono text-sky-600 dark:text-sky-400">
                    {currencySymbol}
                    {cashVsBankData.bankTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Recent Activity Moved to Bottom */}
      <motion.div
        variants={item}
        className="bg-white dark:bg-neutral-900 p-4 sm:p-6 rounded-2xl shadow-card border border-transparent dark:border-neutral-800 transition-colors touch-pan-y"
      >
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-velaza-800 dark:text-white">
              Recent Activity
            </h3>
            <p className="text-xs text-velaza-500 dark:text-slate-400">
              Latest recorded income &amp; expense entries
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate(View.TRANSACTIONS)}
              className="px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-semibold hover:opacity-95 transition-opacity"
            >
              See All
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 touch-pan-y">
          {transactions.slice(0, 6).map(t => (
            <div
              key={t.id}
              onClick={() => onNavigate(View.TRANSACTIONS)}
              className="flex items-center justify-between p-3 rounded-xl bg-velaza-50/50 dark:bg-neutral-800/50 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 border border-velaza-100/80 dark:border-neutral-800 transition-colors cursor-pointer group touch-pan-y touch-manipulation"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    t.type === TransactionType.INCOME
                      ? 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400'
                      : 'bg-red-50 text-red-500 dark:bg-red-900/20 dark:text-red-400'
                  }`}
                >
                  {t.type === TransactionType.INCOME ? (
                    <ArrowUpRight className="w-4 h-4" />
                  ) : (
                    <ArrowDownRight className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-velaza-800 dark:text-white truncate">
                    {t.category}
                  </p>
                  <p className="text-[11px] text-velaza-400 dark:text-slate-500 truncate flex items-center gap-1">
                    <Calendar className="w-2.5 h-2.5 shrink-0" />
                    <span>{new Date(t.date).toLocaleDateString()}</span>
                  </p>
                </div>
              </div>
              <div
                className={`text-xs sm:text-sm font-bold font-mono tabular-nums whitespace-nowrap pl-2 ${
                  t.type === TransactionType.INCOME
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-500 dark:text-red-400'
                }`}
              >
                {t.type === TransactionType.INCOME ? '+' : '-'}
                {currencySymbol}
                {t.amount.toLocaleString('en-IN')}
              </div>
            </div>
          ))}

          {transactions.length === 0 && (
            <div className="col-span-full text-center py-6 text-velaza-400 dark:text-slate-600 text-xs">
              No recent transactions.
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;