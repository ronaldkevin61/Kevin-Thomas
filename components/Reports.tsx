import React, { useState, useMemo, useRef } from 'react';
import {
  Transaction,
  TransactionType,
  Member,
  Fund,
  FundTransfer,
  Budget,
  Batch,
  BankAccount,
  AccountTransfer,
  ReconciliationRecord,
  Payee,
  ExpenseCategory,
} from '../types';
import {
  Download,
  Printer,
  Filter,
  Calendar,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Landmark,
  Target,
  HeartHandshake,
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  RotateCcw,
  X,
  ArrowLeftRight,
  ShieldCheck,
  Receipt,
  UserCheck,
  ExternalLink,
  Building2,
  Eye,
  ArrowLeft,
  SlidersHorizontal,
} from 'lucide-react';
import {
  findFundForCategory,
  resolveTransactionBankAccount,
  ensureAccountsHavePaymentMethods,
} from '../constants';
import {
  exportRowsToCsv,
  PageTopActions,
  MobileHeaderMenu,
} from './BulkActionSystem';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomSelect, SelectOption } from './CustomSelect';

interface ReportsProps {
  transactions: Transaction[];
  members: Member[];
  payees?: Payee[];
  funds?: Fund[];
  fundTransfers?: FundTransfer[];
  budgets?: Budget[];
  batches?: Batch[];
  bankAccounts?: BankAccount[];
  accountTransfers?: AccountTransfer[];
  reconciliationHistory?: ReconciliationRecord[];
  churchName?: string;
  currencySymbol?: string;
  logoUrl?: string;
  onOpenStatements?: () => void;
}

type ReportType =
  | 'INCOME_EXPENSE'
  | 'FUND_ACTIVITY'
  | 'BATCH_DEPOSIT'
  | 'BUDGET_VARIANCE'
  | 'ACCOUNT_RECONCILIATION'
  | 'DONOR_GIVING'
  | 'EXPENSE_PAYEE';

type DateRangePreset =
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'THIS_QUARTER'
  | 'THIS_YEAR'
  | 'LAST_YEAR'
  | 'ALL_TIME'
  | 'CUSTOM';

interface DrillDownState {
  title: string;
  subtitle: string;
  transactions: Transaction[];
  badgeText?: string;
}

const formatLocalYMD = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDisplayDate = (ymd: string) => {
  if (!ymd) return '—';
  const parts = ymd.split('-');
  if (parts.length !== 3) return ymd;
  const d = new Date(
    parseInt(parts[0], 10),
    parseInt(parts[1], 10) - 1,
    parseInt(parts[2], 10)
  );
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const Reports: React.FC<ReportsProps> = ({
  transactions,
  members,
  payees = [],
  funds = [],
  fundTransfers = [],
  budgets = [],
  batches = [],
  bankAccounts = [],
  accountTransfers = [],
  reconciliationHistory = [],
  churchName = 'Grace Community Church',
  currencySymbol = '₹',
  logoUrl,
  onOpenStatements,
}) => {
  const resolvedLogoUrl = useMemo(() => {
    if (logoUrl) return logoUrl;
    try {
      const raw = localStorage.getItem('settings');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.logoUrl) return parsed.logoUrl as string;
      }
    } catch {
      // ignore
    }
    return '';
  }, [logoUrl]);
  const [reportType, setReportType] = useState<ReportType>('INCOME_EXPENSE');
  const [incomeExpenseSubView, setIncomeExpenseSubView] = useState<
    'CATEGORY_PL' | 'MONTHLY' | 'YEARLY'
  >('CATEGORY_PL');
  const [expensePayeeSubView, setExpensePayeeSubView] = useState<
    'BY_PAYEE' | 'BY_CATEGORY'
  >('BY_PAYEE');
  const [selectedDonorIdForStatement, setSelectedDonorIdForStatement] =
    useState<string | null>(null);
  const [selectedBatchIdForSlip, setSelectedBatchIdForSlip] = useState<
    string | null
  >(null);

  // Date range state (Default: THIS_YEAR)
  const [datePreset, setDatePreset] = useState<DateRangePreset>('THIS_YEAR');
  const [startDate, setStartDate] = useState<string>(() => {
    const now = new Date();
    return formatLocalYMD(new Date(now.getFullYear(), 0, 1));
  });
  const [endDate, setEndDate] = useState<string>(() => {
    const now = new Date();
    return formatLocalYMD(new Date(now.getFullYear(), 11, 31));
  });

  // Multi-dimension filters
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedFundId, setSelectedFundId] = useState<string>('ALL');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('ALL');
  const [selectedBatchId, setSelectedBatchId] = useState<string>('ALL');
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAdvancedFilters, setShowAdvancedFilters] =
    useState<boolean>(false);

  // Mobile fullscreen report preview window state
  const [isMobileReportOpen, setIsMobileReportOpen] = useState<boolean>(false);
  const [showMobileModalFilters, setShowMobileModalFilters] =
    useState<boolean>(false);

  // Interactive drill-down modal state
  const [drillDown, setDrillDown] = useState<DrillDownState | null>(null);

  const printableRef = useRef<HTMLDivElement>(null);

  const activeFunds = useMemo(
    () => funds.filter(f => !f.isArchived),
    [funds]
  );
  const hydratedAccounts = useMemo(
    () =>
      ensureAccountsHavePaymentMethods(bankAccounts).filter(a => !a.isArchived),
    [bankAccounts]
  );
  const activeBatches = useMemo(
    () => batches.filter(b => !b.isArchived),
    [batches]
  );
  const activeBudgets = useMemo(
    () => budgets.filter(b => !b.isArchived),
    [budgets]
  );

  // Handle preset change
  const handlePresetChange = (preset: DateRangePreset) => {
    setDatePreset(preset);
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    switch (preset) {
      case 'THIS_MONTH':
        setStartDate(formatLocalYMD(new Date(year, month, 1)));
        setEndDate(formatLocalYMD(new Date(year, month + 1, 0)));
        break;
      case 'LAST_MONTH':
        setStartDate(formatLocalYMD(new Date(year, month - 1, 1)));
        setEndDate(formatLocalYMD(new Date(year, month, 0)));
        break;
      case 'THIS_QUARTER': {
        const quarterStartMonth = Math.floor(month / 3) * 3;
        setStartDate(formatLocalYMD(new Date(year, quarterStartMonth, 1)));
        setEndDate(formatLocalYMD(new Date(year, quarterStartMonth + 3, 0)));
        break;
      }
      case 'THIS_YEAR':
        setStartDate(formatLocalYMD(new Date(year, 0, 1)));
        setEndDate(formatLocalYMD(new Date(year, 11, 31)));
        break;
      case 'LAST_YEAR':
        setStartDate(formatLocalYMD(new Date(year - 1, 0, 1)));
        setEndDate(formatLocalYMD(new Date(year - 1, 11, 31)));
        break;
      case 'ALL_TIME':
        setStartDate('2000-01-01');
        setEndDate('2099-12-31');
        break;
      case 'CUSTOM':
        break;
    }
  };

  const resetAllFilters = () => {
    handlePresetChange('THIS_YEAR');
    setSelectedCategory('ALL');
    setSelectedFundId('ALL');
    setSelectedAccountId('ALL');
    setSelectedBatchId('ALL');
    setSelectedPaymentMethod('ALL');
    setSearchQuery('');
  };

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedCategory !== 'ALL') count++;
    if (selectedFundId !== 'ALL') count++;
    if (selectedAccountId !== 'ALL') count++;
    if (selectedBatchId !== 'ALL') count++;
    if (selectedPaymentMethod !== 'ALL') count++;
    if (searchQuery.trim() !== '') count++;
    return count;
  }, [
    selectedCategory,
    selectedFundId,
    selectedAccountId,
    selectedBatchId,
    selectedPaymentMethod,
    searchQuery,
  ]);

  // Unique categories & payment methods
  const categories = useMemo(() => {
    const cats = new Set<string>();
    transactions.forEach(t => {
      if (t.category) cats.add(t.category);
    });
    return Array.from(cats).sort();
  }, [transactions]);

  const paymentMethods = useMemo(() => {
    const methods = new Set<string>();
    transactions.forEach(t => {
      if (t.paymentMethod) methods.add(t.paymentMethod);
    });
    return Array.from(methods).sort();
  }, [transactions]);

  // Select options for CustomSelect
  const fundSelectOptions: SelectOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'All Church Funds' },
      ...activeFunds.map(f => ({ value: f.id, label: f.name })),
    ],
    [activeFunds]
  );

  const accountSelectOptions: SelectOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'All Accounts & Safe' },
      ...hydratedAccounts.map(acc => ({ value: acc.id, label: acc.name })),
    ],
    [hydratedAccounts]
  );

  const batchSelectOptions: SelectOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'All Batches & Direct' },
      ...activeBatches.map(b => ({
        value: b.id,
        label: `${b.batchNumber ? `${b.batchNumber} — ` : ''}${b.name}`,
      })),
    ],
    [activeBatches]
  );

  const categorySelectOptions: SelectOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'All Categories' },
      ...categories.map(c => ({ value: c, label: c })),
    ],
    [categories]
  );

  const methodSelectOptions: SelectOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'All Methods' },
      ...paymentMethods.map(pm => ({ value: pm, label: pm })),
    ],
    [paymentMethods]
  );

  // Helper to resolve fund and bank account for a transaction
  const getTxFund = (t: Transaction): Fund | undefined =>
    findFundForCategory(t.category, funds, t.fundId);

  const getTxAccount = (t: Transaction): BankAccount | undefined =>
    resolveTransactionBankAccount(t, bankAccounts, funds);

  const getMemberName = (memberId?: string) => {
    if (!memberId) return '';
    const m = members.find(mem => mem.id === memberId);
    return m ? m.name : '';
  };

  // Non-date filtered transactions
  const dimensionFilteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      if (t.isArchived) return false;
      const matchesCategory =
        selectedCategory === 'ALL' || t.category === selectedCategory;
      const resolvedFund = getTxFund(t);
      const matchesFund =
        selectedFundId === 'ALL' ||
        t.fundId === selectedFundId ||
        resolvedFund?.id === selectedFundId;
      const resolvedAccount = getTxAccount(t);
      const matchesAccount =
        selectedAccountId === 'ALL' ||
        t.bankAccountId === selectedAccountId ||
        resolvedAccount?.id === selectedAccountId;
      const matchesBatch =
        selectedBatchId === 'ALL' || t.batchId === selectedBatchId;
      const matchesMethod =
        selectedPaymentMethod === 'ALL' ||
        (t.paymentMethod || '').toLowerCase() ===
          selectedPaymentMethod.toLowerCase();

      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        t.category.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (t.payee || '').toLowerCase().includes(q) ||
        getMemberName(t.memberId).toLowerCase().includes(q) ||
        (t.referenceNumber || '').toLowerCase().includes(q);

      return (
        matchesCategory &&
        matchesFund &&
        matchesAccount &&
        matchesBatch &&
        matchesMethod &&
        matchesSearch
      );
    });
  }, [
    transactions,
    selectedCategory,
    selectedFundId,
    selectedAccountId,
    selectedBatchId,
    selectedPaymentMethod,
    searchQuery,
    funds,
    bankAccounts,
    members,
  ]);

  // Date + Dimension Filtered transactions
  const filteredTransactions = useMemo(() => {
    return dimensionFilteredTransactions
      .filter(t => t.date >= startDate && t.date <= endDate)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [dimensionFilteredTransactions, startDate, endDate]);

  // Top-level KPIs for filtered period
  const { totalIncome, totalExpense, netBalance, incomeCount, expenseCount } =
    useMemo(() => {
      let inc = 0;
      let exp = 0;
      let incCnt = 0;
      let expCnt = 0;
      filteredTransactions.forEach(t => {
        if (t.type === TransactionType.INCOME) {
          inc += t.amount;
          incCnt++;
        } else {
          exp += t.amount;
          expCnt++;
        }
      });
      return {
        totalIncome: inc,
        totalExpense: exp,
        netBalance: inc - exp,
        incomeCount: incCnt,
        expenseCount: expCnt,
      };
    }, [filteredTransactions]);

  // ============================================================================
  // 1. INCOME VS EXPENSE STATEMENT (P&L BY CATEGORY, MONTHLY, YEARLY)
  // ============================================================================
  const incomeByCategoryData = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        value: number;
        count: number;
        fundName: string;
        txs: Transaction[];
      }
    >();
    filteredTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .forEach(t => {
        const existing = map.get(t.category);
        const fundName = getTxFund(t)?.name || 'General';
        if (existing) {
          existing.value += t.amount;
          existing.count += 1;
          existing.txs.push(t);
        } else {
          map.set(t.category, {
            name: t.category,
            value: t.amount,
            count: 1,
            fundName,
            txs: [t],
          });
        }
      });
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [filteredTransactions, funds]);

  const expenseByCategoryData = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        value: number;
        count: number;
        fundName: string;
        txs: Transaction[];
      }
    >();
    filteredTransactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .forEach(t => {
        const existing = map.get(t.category);
        const fundName = getTxFund(t)?.name || 'General';
        if (existing) {
          existing.value += t.amount;
          existing.count += 1;
          existing.txs.push(t);
        } else {
          map.set(t.category, {
            name: t.category,
            value: t.amount,
            count: 1,
            fundName,
            txs: [t],
          });
        }
      });
    return Array.from(map.values()).sort((a, b) => b.value - a.value);
  }, [filteredTransactions, funds]);

  const monthlySummaryData = useMemo(() => {
    const map = new Map<
      string,
      {
        monthKey: string;
        monthLabel: string;
        INCOME: number;
        EXPENSE: number;
        NET: number;
        txs: Transaction[];
      }
    >();

    const sorted = [...filteredTransactions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    sorted.forEach(t => {
      const date = new Date(t.date);
      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`;
      const monthLabel = date.toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      });

      if (!map.has(monthKey)) {
        map.set(monthKey, {
          monthKey,
          monthLabel,
          INCOME: 0,
          EXPENSE: 0,
          NET: 0,
          txs: [],
        });
      }
      const entry = map.get(monthKey)!;
      if (t.type === TransactionType.INCOME) {
        entry.INCOME += t.amount;
      } else {
        entry.EXPENSE += t.amount;
      }
      entry.NET = entry.INCOME - entry.EXPENSE;
      entry.txs.push(t);
    });

    return Array.from(map.values());
  }, [filteredTransactions]);

  const yearlySummaryData = useMemo(() => {
    const map = new Map<
      string,
      {
        year: string;
        INCOME: number;
        EXPENSE: number;
        NET: number;
        txs: Transaction[];
      }
    >();

    const sorted = [...filteredTransactions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    sorted.forEach(t => {
      const year = new Date(t.date).getFullYear().toString();
      if (!map.has(year)) {
        map.set(year, { year, INCOME: 0, EXPENSE: 0, NET: 0, txs: [] });
      }
      const entry = map.get(year)!;
      if (t.type === TransactionType.INCOME) {
        entry.INCOME += t.amount;
      } else {
        entry.EXPENSE += t.amount;
      }
      entry.NET = entry.INCOME - entry.EXPENSE;
      entry.txs.push(t);
    });

    return Array.from(map.values());
  }, [filteredTransactions]);

  // ============================================================================
  // 2. FUND ACTIVITY & BALANCE STATEMENT
  // ============================================================================
  const fundActivityRows = useMemo(() => {
    return activeFunds
      .filter(f => selectedFundId === 'ALL' || f.id === selectedFundId)
      .map(fund => {
        const baseOpening = fund.openingBalance || 0;

        let priorIncome = 0;
        let priorExpense = 0;
        let periodIncome = 0;
        let periodExpense = 0;
        const periodTxs: Transaction[] = [];

        transactions
          .filter(t => !t.isArchived)
          .forEach(t => {
            const txFund = getTxFund(t);
            if (txFund?.id !== fund.id) return;

            if (t.date < startDate) {
              if (t.type === TransactionType.INCOME) priorIncome += t.amount;
              else priorExpense += t.amount;
            } else if (t.date >= startDate && t.date <= endDate) {
              if (t.type === TransactionType.INCOME) periodIncome += t.amount;
              else periodExpense += t.amount;
              periodTxs.push(t);
            }
          });

        let priorTransferNet = 0;
        let periodTransferIn = 0;
        let periodTransferOut = 0;

        fundTransfers.forEach(tr => {
          if (tr.date < startDate) {
            if (tr.toFundId === fund.id) priorTransferNet += tr.amount;
            if (tr.fromFundId === fund.id) priorTransferNet -= tr.amount;
          } else if (tr.date >= startDate && tr.date <= endDate) {
            if (tr.toFundId === fund.id) periodTransferIn += tr.amount;
            if (tr.fromFundId === fund.id) periodTransferOut += tr.amount;
          }
        });

        const openingBalance =
          baseOpening + priorIncome - priorExpense + priorTransferNet;
        const netTransfers = periodTransferIn - periodTransferOut;
        const endingBalance =
          openingBalance + periodIncome - periodExpense + netTransfers;

        return {
          fund,
          openingBalance,
          periodIncome,
          periodExpense,
          periodTransferIn,
          periodTransferOut,
          netTransfers,
          endingBalance,
          txCount: periodTxs.length,
          txs: periodTxs,
        };
      });
  }, [
    activeFunds,
    selectedFundId,
    transactions,
    fundTransfers,
    startDate,
    endDate,
  ]);

  const periodFundTransfers = useMemo(() => {
    return fundTransfers
      .filter(tr => tr.date >= startDate && tr.date <= endDate)
      .filter(
        tr =>
          selectedFundId === 'ALL' ||
          tr.fromFundId === selectedFundId ||
          tr.toFundId === selectedFundId
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [fundTransfers, startDate, endDate, selectedFundId]);

  // ============================================================================
  // 3. OFFERING BATCH & DEPOSIT SUMMARY
  // ============================================================================
  const batchSummaryRows = useMemo(() => {
    return activeBatches
      .filter(b => b.date >= startDate && b.date <= endDate)
      .filter(b => selectedBatchId === 'ALL' || b.id === selectedBatchId)
      .map(batch => {
        const batchTxs = transactions.filter(
          t => !t.isArchived && t.batchId === batch.id
        );

        let incomeTotal = 0;
        let expenseTotal = 0;
        let cashTotal = 0;
        let upiTotal = 0;
        let checkTotal = 0;
        let bankTransferTotal = 0;
        let otherMethodTotal = 0;

        batchTxs.forEach(t => {
          if (t.type === TransactionType.INCOME) incomeTotal += t.amount;
          else expenseTotal += t.amount;

          const pm = (t.paymentMethod || '').toLowerCase();
          if (pm.includes('cash')) cashTotal += t.amount;
          else if (pm.includes('upi') || pm.includes('qr')) upiTotal += t.amount;
          else if (pm.includes('check') || pm.includes('cheque'))
            checkTotal += t.amount;
          else if (
            pm.includes('bank') ||
            pm.includes('neft') ||
            pm.includes('imps')
          )
            bankTransferTotal += t.amount;
          else otherMethodTotal += t.amount;
        });

        const resolvedBatchType = batch.batchType || batch.type || 'INCOME';
        const recordedTotal =
          resolvedBatchType === 'EXPENSE'
            ? expenseTotal
            : resolvedBatchType === 'MIXED'
            ? incomeTotal - expenseTotal
            : incomeTotal;

        const expected = batch.expectedTotal ?? batch.expectedAmount ?? 0;
        const variance = expected > 0 ? recordedTotal - expected : 0;
        const defaultFund = funds.find(f => f.id === batch.defaultFundId);
        const defaultAcc = bankAccounts.find(
          a => a.id === batch.defaultBankAccountId
        );

        return {
          batch,
          resolvedBatchType,
          batchTxs,
          txCount: batchTxs.length,
          incomeTotal,
          expenseTotal,
          recordedTotal,
          expected,
          variance,
          cashTotal,
          upiTotal,
          checkTotal,
          bankTransferTotal,
          otherMethodTotal,
          fundName: defaultFund?.name || 'Multiple / General',
          accountName: defaultAcc?.name || 'Auto-Routed',
        };
      })
      .sort(
        (a, b) =>
          new Date(b.batch.date).getTime() - new Date(a.batch.date).getTime()
      );
  }, [
    activeBatches,
    transactions,
    startDate,
    endDate,
    selectedBatchId,
    funds,
    bankAccounts,
  ]);

  // ============================================================================
  // 4. BUDGET VS ACTUALS VARIANCE REPORT
  // ============================================================================
  const budgetVarianceRows = useMemo(() => {
    const dStart = new Date(startDate);
    const dEnd = new Date(endDate);
    const monthsSpan = Math.max(
      1,
      Math.round(
        (dEnd.getTime() - dStart.getTime()) / (1000 * 60 * 60 * 24 * 30.4375)
      )
    );
    const builtInExpenseSet = new Set<string>(
      Object.values(ExpenseCategory) as string[]
    );

    return activeBudgets.map(budget => {
      const cats =
        budget.categories && budget.categories.length > 0
          ? budget.categories
          : [budget.name];

      const matchingTxs = filteredTransactions.filter(
        t => t.budgetId === budget.id || cats.includes(t.category)
      );

      const isExpenseBudget =
        matchingTxs.some(t => t.type === TransactionType.EXPENSE) ||
        cats.some(c => builtInExpenseSet.has(c));
      const bType = isExpenseBudget
        ? TransactionType.EXPENSE
        : TransactionType.INCOME;

      const actualAmount = matchingTxs
        .filter(t => t.type === bType)
        .reduce((s, t) => s + t.amount, 0);

      const monthlyTarget =
        budget.targetType === 'MONTHLY' && budget.monthlyTarget
          ? budget.monthlyTarget
          : Math.round((budget.amount || 0) / 12);
      const annualTarget =
        budget.targetType === 'MONTHLY' && budget.monthlyTarget
          ? budget.monthlyTarget * 12
          : budget.amount || 0;

      const effectiveBudgetTarget =
        datePreset === 'THIS_MONTH' || datePreset === 'LAST_MONTH'
          ? monthlyTarget
          : datePreset === 'THIS_YEAR' || datePreset === 'LAST_YEAR'
          ? annualTarget
          : monthlyTarget * Math.min(12, monthsSpan);

      const variance = effectiveBudgetTarget - actualAmount;
      const utilizationPct =
        effectiveBudgetTarget > 0
          ? (actualAmount / effectiveBudgetTarget) * 100
          : 0;

      let status: 'ON_TRACK' | 'NEAR_LIMIT' | 'OVER_BUDGET' | 'GOAL_MET' =
        'ON_TRACK';
      if (bType === TransactionType.EXPENSE) {
        if (utilizationPct > 100) status = 'OVER_BUDGET';
        else if (utilizationPct >= 85) status = 'NEAR_LIMIT';
        else status = 'ON_TRACK';
      } else {
        if (utilizationPct >= 100) status = 'GOAL_MET';
        else if (utilizationPct >= 75) status = 'ON_TRACK';
        else status = 'NEAR_LIMIT';
      }

      const linkedFund = findFundForCategory(cats[0] || '', funds);

      return {
        budget,
        bType,
        categoriesLabel: cats.join(', '),
        fundName: linkedFund?.name || 'General Fund',
        monthlyTarget,
        annualTarget,
        effectiveBudgetTarget,
        actualAmount,
        variance,
        utilizationPct,
        status,
        txCount: matchingTxs.length,
        txs: matchingTxs,
      };
    });
  }, [
    activeBudgets,
    filteredTransactions,
    datePreset,
    startDate,
    endDate,
    funds,
  ]);

  // ============================================================================
  // 5. BANK & CASH ACCOUNT LEDGER & RECONCILIATION SUMMARY
  // ============================================================================
  const accountLedgerRows = useMemo(() => {
    return hydratedAccounts
      .filter(acc => selectedAccountId === 'ALL' || acc.id === selectedAccountId)
      .map(acc => {
        const baseOpening = acc.openingBalance || 0;
        let priorIn = 0;
        let priorOut = 0;
        let periodIn = 0;
        let periodOut = 0;
        let reconciledCount = 0;
        let unreconciledCount = 0;
        let clearedVolume = 0;
        let unclearedVolume = 0;
        const periodTxs: Transaction[] = [];

        transactions
          .filter(t => !t.isArchived)
          .forEach(t => {
            const resolvedAcc = getTxAccount(t);
            if (resolvedAcc?.id !== acc.id) return;

            if (t.date < startDate) {
              if (t.type === TransactionType.INCOME) priorIn += t.amount;
              else priorOut += t.amount;
            } else if (t.date >= startDate && t.date <= endDate) {
              if (t.type === TransactionType.INCOME) periodIn += t.amount;
              else periodOut += t.amount;

              if (t.isReconciled) {
                reconciledCount++;
                clearedVolume +=
                  t.type === TransactionType.INCOME ? t.amount : -t.amount;
              } else {
                unreconciledCount++;
                unclearedVolume +=
                  t.type === TransactionType.INCOME ? t.amount : -t.amount;
              }
              periodTxs.push(t);
            }
          });

        let priorTransferNet = 0;
        let periodTransferIn = 0;
        let periodTransferOut = 0;

        accountTransfers.forEach(tr => {
          if (tr.date < startDate) {
            if (tr.toAccountId === acc.id) priorTransferNet += tr.amount;
            if (tr.fromAccountId === acc.id) priorTransferNet -= tr.amount;
          } else if (tr.date >= startDate && tr.date <= endDate) {
            if (tr.toAccountId === acc.id) periodTransferIn += tr.amount;
            if (tr.fromAccountId === acc.id) periodTransferOut += tr.amount;
          }
        });

        const openingBalance =
          baseOpening + priorIn - priorOut + priorTransferNet;
        const netTransfers = periodTransferIn - periodTransferOut;
        const endingBalance =
          openingBalance + periodIn - periodOut + netTransfers;

        const accountReconciliations = reconciliationHistory
          .filter(r => r.bankAccountId === acc.id)
          .sort(
            (a, b) =>
              new Date(b.statementDate).getTime() -
              new Date(a.statementDate).getTime()
          );
        const latestRec = accountReconciliations[0];

        return {
          account: acc,
          openingBalance,
          periodIn,
          periodOut,
          periodTransferIn,
          periodTransferOut,
          netTransfers,
          endingBalance,
          reconciledCount,
          unreconciledCount,
          clearedVolume,
          unclearedVolume,
          latestRec,
          txCount: periodTxs.length,
          txs: periodTxs,
        };
      });
  }, [
    hydratedAccounts,
    selectedAccountId,
    transactions,
    accountTransfers,
    reconciliationHistory,
    startDate,
    endDate,
  ]);

  const periodAccountTransfers = useMemo(() => {
    return accountTransfers
      .filter(tr => tr.date >= startDate && tr.date <= endDate)
      .filter(
        tr =>
          selectedAccountId === 'ALL' ||
          tr.fromAccountId === selectedAccountId ||
          tr.toAccountId === selectedAccountId
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [accountTransfers, startDate, endDate, selectedAccountId]);

  // ============================================================================
  // 6. DONOR GIVING & TAX STATEMENT SUMMARY
  // ============================================================================
  const donorGivingRows = useMemo(() => {
    const map = new Map<
      string,
      {
        donorId: string;
        member?: Member;
        donorName: string;
        phone: string;
        email: string;
        totalGiven: number;
        taxDeductibleTotal: number;
        nonDeductibleTotal: number;
        giftCount: number;
        firstGiftDate: string;
        lastGiftDate: string;
        fundsMap: Record<string, number>;
        methodsMap: Record<string, number>;
        txs: Transaction[];
      }
    >();

    filteredTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .forEach(t => {
        const matchedMember = t.memberId
          ? members.find(m => m.id === t.memberId)
          : undefined;
        const donorKey = matchedMember ? matchedMember.id : '__ANONYMOUS__';
        const donorName = matchedMember
          ? matchedMember.name
          : 'Anonymous / Loose Offering';

        const txFund = getTxFund(t);
        const isTaxDeductible = txFund ? txFund.isTaxDeductible !== false : true;
        const fundName = txFund?.name || 'General Fund';
        const pm = t.paymentMethod || 'Cash';

        if (!map.has(donorKey)) {
          map.set(donorKey, {
            donorId: donorKey,
            member: matchedMember,
            donorName,
            phone: matchedMember?.mobile || '—',
            email: matchedMember?.email || '',
            totalGiven: 0,
            taxDeductibleTotal: 0,
            nonDeductibleTotal: 0,
            giftCount: 0,
            firstGiftDate: t.date,
            lastGiftDate: t.date,
            fundsMap: {},
            methodsMap: {},
            txs: [],
          });
        }

        const row = map.get(donorKey)!;
        row.totalGiven += t.amount;
        if (isTaxDeductible) row.taxDeductibleTotal += t.amount;
        else row.nonDeductibleTotal += t.amount;
        row.giftCount += 1;
        if (t.date < row.firstGiftDate) row.firstGiftDate = t.date;
        if (t.date > row.lastGiftDate) row.lastGiftDate = t.date;
        row.fundsMap[fundName] = (row.fundsMap[fundName] || 0) + t.amount;
        row.methodsMap[pm] = (row.methodsMap[pm] || 0) + t.amount;
        row.txs.push(t);
      });

    return Array.from(map.values()).sort((a, b) => {
      if (a.donorId === '__ANONYMOUS__') return 1;
      if (b.donorId === '__ANONYMOUS__') return -1;
      return b.totalGiven - a.totalGiven;
    });
  }, [filteredTransactions, members, funds]);

  const selectedDonorStatement = useMemo(() => {
    if (!selectedDonorIdForStatement) return null;
    return (
      donorGivingRows.find(d => d.donorId === selectedDonorIdForStatement) ||
      null
    );
  }, [donorGivingRows, selectedDonorIdForStatement]);

  // ============================================================================
  // 7. EXPENSES BY CATEGORY & PAYEE / VENDOR BREAKDOWN
  // ============================================================================
  const payeeBreakdownRows = useMemo(() => {
    const map = new Map<
      string,
      {
        payeeKey: string;
        payeeName: string;
        defaultCategory: string;
        phone: string;
        totalSpent: number;
        txCount: number;
        lastPaidDate: string;
        categoriesUsed: Set<string>;
        methodsUsed: Set<string>;
        txs: Transaction[];
      }
    >();

    filteredTransactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .forEach(t => {
        const rawPayee = (t.payee || '').trim();
        const payeeProfile = rawPayee
          ? payees.find(p => p.name.toLowerCase() === rawPayee.toLowerCase())
          : undefined;

        const payeeKey = rawPayee
          ? rawPayee.toLowerCase()
          : '__UNSPECIFIED_PAYEE__';
        const payeeName =
          payeeProfile?.name || rawPayee || 'Unspecified Payee / Direct Expense';

        if (!map.has(payeeKey)) {
          map.set(payeeKey, {
            payeeKey,
            payeeName,
            defaultCategory: payeeProfile?.category || t.category,
            phone: payeeProfile?.mobile || '—',
            totalSpent: 0,
            txCount: 0,
            lastPaidDate: t.date,
            categoriesUsed: new Set<string>(),
            methodsUsed: new Set<string>(),
            txs: [],
          });
        }

        const entry = map.get(payeeKey)!;
        entry.totalSpent += t.amount;
        entry.txCount += 1;
        if (t.date > entry.lastPaidDate) entry.lastPaidDate = t.date;
        if (t.category) entry.categoriesUsed.add(t.category);
        if (t.paymentMethod) entry.methodsUsed.add(t.paymentMethod);
        entry.txs.push(t);
      });

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [filteredTransactions, payees]);

  // ============================================================================
  // CSV EXPORT HANDLER
  // ============================================================================
  const handleExportCSV = () => {
    const periodSlug = `${startDate}_to_${endDate}`;

    if (reportType === 'INCOME_EXPENSE') {
      if (incomeExpenseSubView === 'MONTHLY') {
        exportRowsToCsv(
          `monthly_income_expense_${periodSlug}.csv`,
          monthlySummaryData.map(m => ({
            Month: m.monthLabel,
            Income: m.INCOME,
            Expenses: m.EXPENSE,
            'Net Surplus/Deficit': m.NET,
            'Transaction Count': m.txs.length,
          }))
        );
        return;
      }
      if (incomeExpenseSubView === 'YEARLY') {
        exportRowsToCsv(
          `yearly_income_expense_${periodSlug}.csv`,
          yearlySummaryData.map(y => ({
            Year: y.year,
            Income: y.INCOME,
            Expenses: y.EXPENSE,
            'Net Surplus/Deficit': y.NET,
            'Transaction Count': y.txs.length,
          }))
        );
        return;
      }

      const rows = [
        ...incomeByCategoryData.map(item => ({
          Type: 'INCOME',
          Category: item.name,
          Fund: item.fundName,
          Transactions: item.count,
          Amount: item.value,
          'Share (%)':
            totalIncome > 0
              ? ((item.value / totalIncome) * 100).toFixed(1)
              : '0.0',
        })),
        ...expenseByCategoryData.map(item => ({
          Type: 'EXPENSE',
          Category: item.name,
          Fund: item.fundName,
          Transactions: item.count,
          Amount: item.value,
          'Share (%)':
            totalExpense > 0
              ? ((item.value / totalExpense) * 100).toFixed(1)
              : '0.0',
        })),
      ];
      exportRowsToCsv(`income_expense_statement_${periodSlug}.csv`, rows);
      return;
    }

    if (reportType === 'FUND_ACTIVITY') {
      exportRowsToCsv(
        `fund_activity_statement_${periodSlug}.csv`,
        fundActivityRows.map(r => ({
          'Fund Name': r.fund.name,
          'Tax Deductible': r.fund.isTaxDeductible !== false ? 'Yes' : 'No',
          'Opening Balance': r.openingBalance,
          'Period Income': r.periodIncome,
          'Period Expenses': r.periodExpense,
          'Transfers In': r.periodTransferIn,
          'Transfers Out': r.periodTransferOut,
          'Net Transfers': r.netTransfers,
          'Ending Balance': r.endingBalance,
          'Target Goal': r.fund.goalAmount || 0,
          'Period Transactions': r.txCount,
        }))
      );
      return;
    }

    if (reportType === 'BATCH_DEPOSIT') {
      exportRowsToCsv(
        `batch_deposit_summary_${periodSlug}.csv`,
        batchSummaryRows.map(r => ({
          'Batch Number': r.batch.batchNumber || r.batch.id,
          'Batch Name': r.batch.name,
          Date: r.batch.date,
          Notes: r.batch.notes || '',
          Type: r.resolvedBatchType,
          Status: r.batch.status,
          'Expected Total': r.expected,
          'Recorded Total': r.recordedTotal,
          Variance: r.variance,
          Cash: r.cashTotal,
          UPI: r.upiTotal,
          Check: r.checkTotal,
          'Bank Transfer': r.bankTransferTotal,
          'Default Fund': r.fundName,
          'Default Account': r.accountName,
          'Item Count': r.txCount,
        }))
      );
      return;
    }

    if (reportType === 'BUDGET_VARIANCE') {
      exportRowsToCsv(
        `budget_vs_actuals_${periodSlug}.csv`,
        budgetVarianceRows.map(r => ({
          'Budget Name': r.budget.name,
          Type: r.bType,
          'Connected Categories': r.categoriesLabel,
          'Linked Fund': r.fundName,
          'Monthly Limit': r.monthlyTarget,
          'Annual Budget': r.annualTarget,
          'Period Target': r.effectiveBudgetTarget,
          'Actual Amount': r.actualAmount,
          'Remaining / Variance': r.variance,
          'Utilization (%)': r.utilizationPct.toFixed(1),
          Status: r.status,
          Transactions: r.txCount,
        }))
      );
      return;
    }

    if (reportType === 'ACCOUNT_RECONCILIATION') {
      exportRowsToCsv(
        `account_ledger_reconciliation_${periodSlug}.csv`,
        accountLedgerRows.map(r => ({
          'Account Name': r.account.name,
          'Account Kind': r.account.accountKind,
          'Bank Name': r.account.bankName || '',
          'Opening Balance': r.openingBalance,
          'Period Inflows': r.periodIn,
          'Period Outflows': r.periodOut,
          'Transfers In': r.periodTransferIn,
          'Transfers Out': r.periodTransferOut,
          'Ending Book Balance': r.endingBalance,
          'Reconciled Tx Count': r.reconciledCount,
          'Unreconciled Tx Count': r.unreconciledCount,
          'Last Reconciled Date': r.latestRec?.statementDate || 'Never',
        }))
      );
      return;
    }

    if (reportType === 'DONOR_GIVING') {
      if (selectedDonorStatement) {
        exportRowsToCsv(
          `donor_statement_${selectedDonorStatement.donorName
            .replace(/\s+/g, '_')
            .toLowerCase()}_${periodSlug}.csv`,
          selectedDonorStatement.txs.map(t => ({
            Date: t.date,
            Donor: selectedDonorStatement.donorName,
            Category: t.category,
            Fund: getTxFund(t)?.name || 'General Fund',
            'Tax Deductible':
              getTxFund(t)?.isTaxDeductible !== false ? 'Yes' : 'No',
            'Payment Method': t.paymentMethod,
            'Reference / Check #': t.referenceNumber || '',
            Notes: t.description || '',
            Amount: t.amount,
          }))
        );
        return;
      }

      exportRowsToCsv(
        `donor_giving_summary_${periodSlug}.csv`,
        donorGivingRows.map(d => ({
          'Donor Name': d.donorName,
          Phone: d.phone,
          Email: d.email,
          'Gift Count': d.giftCount,
          'Tax-Deductible Total': d.taxDeductibleTotal,
          'Non-Deductible Total': d.nonDeductibleTotal,
          'Total Given': d.totalGiven,
          'First Gift Date': d.firstGiftDate,
          'Last Gift Date': d.lastGiftDate,
        }))
      );
      return;
    }

    if (reportType === 'EXPENSE_PAYEE') {
      if (expensePayeeSubView === 'BY_CATEGORY') {
        exportRowsToCsv(
          `expenses_by_category_${periodSlug}.csv`,
          expenseByCategoryData.map(c => ({
            Category: c.name,
            Fund: c.fundName,
            'Transaction Count': c.count,
            'Total Spent': c.value,
            'Share of Expenses (%)':
              totalExpense > 0
                ? ((c.value / totalExpense) * 100).toFixed(1)
                : '0.0',
          }))
        );
        return;
      }

      exportRowsToCsv(
        `expenses_by_payee_${periodSlug}.csv`,
        payeeBreakdownRows.map(p => ({
          'Payee / Vendor': p.payeeName,
          'Primary Category': p.defaultCategory,
          Phone: p.phone,
          'Transaction Count': p.txCount,
          'Total Paid': p.totalSpent,
          'Last Payment Date': p.lastPaidDate,
          'Share of Expenses (%)':
            totalExpense > 0
              ? ((p.totalSpent / totalExpense) * 100).toFixed(1)
              : '0.0',
        }))
      );
    }
  };

  // ============================================================================
  // PRINT / SAVE PDF HANDLER (Iframe-Safe Hidden Print Frame)
  // ============================================================================
  const handlePrint = () => {
    const printContent =
      printableRef.current || document.getElementById('printable-report');
    if (!printContent) {
      window.print();
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    const styles = Array.from(
      document.querySelectorAll('style, link[rel="stylesheet"]')
    )
      .map(el => el.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${churchName} - Financial Statement</title>
          ${styles}
          <style>
            body {
              background: white !important;
              color: #0f172a !important;
              padding: 16px !important;
              font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            }
            .print\\:block { display: block !important; }
            .print\\:hidden { display: none !important; }
            .print\\:grid { display: grid !important; }
            .print\\:shadow-none { box-shadow: none !important; }
            .print\\:border-none { border: none !important; }
            .print\\:p-0 { padding: 0 !important; }
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          </style>
        </head>
        <body>
          ${printContent.outerHTML}
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.focus();
                window.print();
                setTimeout(function() {
                  window.frameElement.remove();
                }, 1000);
              }, 350);
            };
          </script>
        </body>
      </html>
    `);
    doc.close();
  };

  const reportTabs: {
    id: ReportType;
    label: string;
    formalTitle: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'INCOME_EXPENSE',
      label: 'Income & Expense',
      formalTitle: 'Income vs. Expense Statement (Profit & Loss)',
      icon: FileText,
    },
    {
      id: 'FUND_ACTIVITY',
      label: 'Fund Balances',
      formalTitle: 'Fund Activity & Stewardship Balance Statement',
      icon: Layers,
    },
    {
      id: 'BATCH_DEPOSIT',
      label: 'Batch Deposits',
      formalTitle: 'Offering Batch & Bank Deposit Statement',
      icon: Receipt,
    },
    {
      id: 'BUDGET_VARIANCE',
      label: 'Budget vs. Actual',
      formalTitle: 'Ministry Budget vs. Actuals Variance Statement',
      icon: Target,
    },
    {
      id: 'ACCOUNT_RECONCILIATION',
      label: 'Accounts & Recon',
      formalTitle: 'Bank & Cash Account Ledger Statement',
      icon: Landmark,
    },
    {
      id: 'DONOR_GIVING',
      label: 'Donor Giving',
      formalTitle: 'Donor Giving & Tax Contribution Statement',
      icon: HeartHandshake,
    },
    {
      id: 'EXPENSE_PAYEE',
      label: 'Payees & Expenses',
      formalTitle: 'Expense Disbursements by Payee & Category',
      icon: Briefcase,
    },
  ];

  const activeReportMeta =
    reportTabs.find(r => r.id === reportType) || reportTabs[0];

  const totalEndingFundBalance = useMemo(
    () => fundActivityRows.reduce((s, r) => s + r.endingBalance, 0),
    [fundActivityRows]
  );

  // Reusable Filter Controls Block (Used in Desktop Bar, Mobile Configurator, and Mobile Fullscreen Modal)
  const renderFilterControls = (isInsideModalView = false) => (
    <div className="space-y-3.5">
      {/* Date Range Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider mr-1 flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5 text-emerald-600" /> Period:
        </span>
        {(
          [
            { id: 'THIS_MONTH', label: 'This Month' },
            { id: 'LAST_MONTH', label: 'Last Month' },
            { id: 'THIS_QUARTER', label: 'This Quarter' },
            { id: 'THIS_YEAR', label: 'This Year' },
            { id: 'LAST_YEAR', label: 'Last Year' },
            { id: 'ALL_TIME', label: 'All Time' },
            { id: 'CUSTOM', label: 'Custom' },
          ] as { id: DateRangePreset; label: string }[]
        ).map(p => (
          <button
            key={p.id}
            type="button"
            onClick={() => handlePresetChange(p.id)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              datePreset === p.id
                ? 'bg-velaza-800 text-white dark:bg-emerald-600 shadow-xs'
                : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-700'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* App-Native CustomDatePicker + Filter Toggle */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-end">
        <div className="sm:col-span-1 lg:col-span-4">
          <CustomDatePicker
            label="From Date"
            value={startDate}
            onChange={val => {
              if (val) {
                setStartDate(val);
                setDatePreset('CUSTOM');
              }
            }}
            inline={isInsideModalView}
          />
        </div>
        <div className="sm:col-span-1 lg:col-span-4">
          <CustomDatePicker
            label="To Date"
            value={endDate}
            onChange={val => {
              if (val) {
                setEndDate(val);
                setDatePreset('CUSTOM');
              }
            }}
            inline={isInsideModalView}
          />
        </div>
        <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdvancedFilters(prev => !prev)}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
              showAdvancedFilters || activeFilterCount > 0
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                : 'bg-velaza-50/70 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-100'
            }`}
          >
            <Filter className="w-3.5 h-3.5 text-emerald-600" />
            <span>More Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded-md text-[10px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>

          {(activeFilterCount > 0 || datePreset !== 'THIS_YEAR') && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-600 hover:text-velaza-900 dark:text-neutral-300 dark:hover:text-white bg-white dark:bg-neutral-800 transition-colors"
              title="Reset filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Expandable Dimension Filters using App-Native CustomSelect */}
      {(showAdvancedFilters || activeFilterCount > 0) && (
        <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold text-velaza-400 dark:text-neutral-400 uppercase tracking-wider mb-1">
              Fund
            </label>
            <CustomSelect
              value={selectedFundId}
              onChange={setSelectedFundId}
              options={fundSelectOptions}
              inline={isInsideModalView}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-velaza-400 dark:text-neutral-400 uppercase tracking-wider mb-1">
              Bank / Cash Account
            </label>
            <CustomSelect
              value={selectedAccountId}
              onChange={setSelectedAccountId}
              options={accountSelectOptions}
              inline={isInsideModalView}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-velaza-400 dark:text-neutral-400 uppercase tracking-wider mb-1">
              Offering Batch
            </label>
            <CustomSelect
              value={selectedBatchId}
              onChange={setSelectedBatchId}
              options={batchSelectOptions}
              inline={isInsideModalView}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-velaza-400 dark:text-neutral-400 uppercase tracking-wider mb-1">
              Category
            </label>
            <CustomSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categorySelectOptions}
              inline={isInsideModalView}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-velaza-400 dark:text-neutral-400 uppercase tracking-wider mb-1">
              Payment Method
            </label>
            <CustomSelect
              value={selectedPaymentMethod}
              onChange={setSelectedPaymentMethod}
              options={methodSelectOptions}
              inline={isInsideModalView}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-velaza-400 dark:text-neutral-400 uppercase tracking-wider mb-1">
              Keyword Search
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Donor, payee, ref..."
                className="w-full pl-8 pr-3 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs font-medium text-velaza-800 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  // ============================================================================
  // FORMAL PRINTABLE ACCOUNTING SHEET RENDERER
  // ============================================================================
  const renderPrintableReportSheet = () => (
    <div
      id="printable-report"
      ref={printableRef}
      className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-md p-4 sm:p-8 md:p-10 max-w-5xl mx-auto space-y-6 print:shadow-none print:border-none print:p-0"
    >
      {/* 1. OFFICIAL CHURCH LETTERHEAD */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b-2 border-velaza-900 dark:border-neutral-700 pb-5">
        <div className="flex items-start gap-3">
          {resolvedLogoUrl ? (
            <img
              src={resolvedLogoUrl}
              alt={churchName}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-contain bg-white border border-velaza-200 dark:border-neutral-700 p-1 shrink-0 mt-0.5"
            />
          ) : (
            <div className="w-11 h-11 bg-velaza-900 dark:bg-emerald-600 text-white rounded-xl flex items-center justify-center shrink-0 mt-0.5">
              <Building2 className="w-5 h-5" />
            </div>
          )}
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-velaza-900 dark:text-white uppercase tracking-tight">
              {churchName}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
              {selectedDonorStatement
                ? `Official Contribution & Tax Receipt — ${selectedDonorStatement.donorName}`
                : activeReportMeta.formalTitle}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-velaza-500 dark:text-neutral-400 mt-1">
              <span>
                Period:{' '}
                <strong className="font-mono text-velaza-800 dark:text-neutral-200">
                  {formatDisplayDate(startDate)}
                </strong>{' '}
                –{' '}
                <strong className="font-mono text-velaza-800 dark:text-neutral-200">
                  {formatDisplayDate(endDate)}
                </strong>
              </span>
              {selectedFundId !== 'ALL' && (
                <span>
                  • Fund:{' '}
                  <strong className="text-velaza-800 dark:text-neutral-200">
                    {activeFunds.find(f => f.id === selectedFundId)?.name}
                  </strong>
                </span>
              )}
              {selectedAccountId !== 'ALL' && (
                <span>
                  • Account:{' '}
                  <strong className="text-velaza-800 dark:text-neutral-200">
                    {
                      hydratedAccounts.find(a => a.id === selectedAccountId)
                        ?.name
                    }
                  </strong>
                </span>
              )}
              {selectedBatchId !== 'ALL' && (
                <span>
                  • Batch:{' '}
                  <strong className="text-velaza-800 dark:text-neutral-200">
                    {activeBatches.find(b => b.id === selectedBatchId)?.name}
                  </strong>
                </span>
              )}
              {selectedPaymentMethod !== 'ALL' && (
                <span>
                  • Method:{' '}
                  <strong className="text-velaza-800 dark:text-neutral-200">
                    {selectedPaymentMethod}
                  </strong>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right text-xs text-velaza-500 dark:text-neutral-400 shrink-0 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-velaza-100 dark:border-neutral-800 flex sm:flex-col justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 block">
              Statement Date
            </span>
            <span className="font-mono font-semibold text-velaza-800 dark:text-neutral-200">
              {new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </div>
          <div className="sm:mt-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 block">
              Entries Included
            </span>
            <span className="font-mono font-semibold text-velaza-800 dark:text-neutral-200">
              {filteredTransactions.length} record
              {filteredTransactions.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. EMBEDDED SHEET SUMMARY STRIP (Total Income, Expenses, Net Surplus, Fund Balance) */}
      {!selectedDonorStatement && (
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-velaza-200 dark:border-neutral-700 rounded-xl overflow-hidden divide-y sm:divide-y-0 divide-x-0 sm:divide-x divide-velaza-200 dark:divide-neutral-700 bg-velaza-50/50 dark:bg-neutral-800/40">
          <div className="p-3.5 sm:p-4 border-b sm:border-b-0 border-r border-velaza-200 dark:border-neutral-700">
            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              Total Income
            </p>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
              {currencySymbol}
              {totalIncome.toLocaleString()}
            </p>
            <p className="text-[10px] font-mono text-velaza-400 dark:text-neutral-500 mt-0.5">
              {incomeCount} receipt{incomeCount === 1 ? '' : 's'}
            </p>
          </div>

          <div className="p-3.5 sm:p-4 border-b lg:border-b-0 border-velaza-200 dark:border-neutral-700">
            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              Total Expenses
            </p>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-red-600 dark:text-red-400 mt-0.5">
              {currencySymbol}
              {totalExpense.toLocaleString()}
            </p>
            <p className="text-[10px] font-mono text-velaza-400 dark:text-neutral-500 mt-0.5">
              {expenseCount} voucher{expenseCount === 1 ? '' : 's'}
            </p>
          </div>

          <div className="p-3.5 sm:p-4 border-r border-velaza-200 dark:border-neutral-700">
            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              Net Period Balance
            </p>
            <p
              className={`text-base sm:text-lg font-bold font-mono tabular-nums mt-0.5 ${
                netBalance >= 0
                  ? 'text-velaza-900 dark:text-white'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {netBalance >= 0 ? '+' : ''}
              {currencySymbol}
              {netBalance.toLocaleString()}
            </p>
            <p className="text-[10px] font-mono text-velaza-400 dark:text-neutral-500 mt-0.5">
              {totalIncome > 0
                ? `${((netBalance / totalIncome) * 100).toFixed(1)}% net ratio`
                : 'Period net'}
            </p>
          </div>

          <div className="p-3.5 sm:p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              Ending Funds Balance
            </p>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
              {currencySymbol}
              {totalEndingFundBalance.toLocaleString()}
            </p>
            <p className="text-[10px] font-mono text-velaza-400 dark:text-neutral-500 mt-0.5">
              {fundActivityRows.length} active fund
              {fundActivityRows.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: INCOME VS EXPENSE STATEMENT (PURE ACCOUNTING TABLES)          */}
      {/* ==================================================================== */}
      {reportType === 'INCOME_EXPENSE' && (
        <div className="space-y-6">
          {/* Sub-view Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <span className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              Statement Breakdown View
            </span>
            <div className="flex items-center gap-1 bg-velaza-100 dark:bg-neutral-800 p-1 rounded-xl">
              {(
                [
                  { id: 'CATEGORY_PL', label: 'By Category (P&L)' },
                  { id: 'MONTHLY', label: 'Monthly Summary' },
                  { id: 'YEARLY', label: 'Yearly Summary' },
                ] as const
              ).map(v => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setIncomeExpenseSubView(v.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    incomeExpenseSubView === v.id
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                      : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          {incomeExpenseSubView === 'CATEGORY_PL' && (
            <div className="space-y-6">
              {/* I. INCOME / RECEIPTS SCHEDULE */}
              <div className="border border-velaza-200 dark:border-neutral-700 rounded-xl overflow-hidden">
                <div className="bg-velaza-50 dark:bg-neutral-800/80 px-4 py-2.5 border-b border-velaza-200 dark:border-neutral-700 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-velaza-800 dark:text-neutral-200 flex items-center gap-1.5">
                    <ArrowUpRight className="w-4 h-4 text-emerald-600" /> I.
                    Income & Offering Receipts
                  </span>
                  <span className="text-xs font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {currencySymbol}
                    {totalIncome.toLocaleString()}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                        <th className="py-2.5 px-4">Income Category</th>
                        <th className="py-2.5 px-3">Designated Fund</th>
                        <th className="py-2.5 px-3 text-right">Entries</th>
                        <th className="py-2.5 px-3 text-right">Share</th>
                        <th className="py-2.5 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                      {incomeByCategoryData.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-6 text-center text-velaza-400 text-xs"
                          >
                            No income transactions recorded in this period.
                          </td>
                        </tr>
                      ) : (
                        incomeByCategoryData.map(item => (
                          <tr
                            key={item.name}
                            onClick={() =>
                              setDrillDown({
                                title: `Income Category: ${item.name}`,
                                subtitle: `${item.count} transaction(s) • Total ${currencySymbol}${item.value.toLocaleString()}`,
                                transactions: item.txs,
                                badgeText: item.fundName,
                              })
                            }
                            className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                          >
                            <td className="py-2.5 px-4 font-semibold text-velaza-900 dark:text-neutral-100">
                              {item.name}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-velaza-500 dark:text-neutral-400">
                              {item.fundName}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-velaza-600 dark:text-neutral-400">
                              {item.count}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-velaza-500 dark:text-neutral-400">
                              {totalIncome > 0
                                ? ((item.value / totalIncome) * 100).toFixed(1)
                                : '0.0'}
                              %
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                              {currencySymbol}
                              {item.value.toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot className="bg-velaza-50/90 dark:bg-neutral-800/80 border-t-2 border-velaza-300 dark:border-neutral-600 font-bold text-xs sm:text-sm">
                      <tr>
                        <td
                          colSpan={2}
                          className="py-3 px-4 text-velaza-900 dark:text-white uppercase text-xs tracking-wide"
                        >
                          Total Income Receipts
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-velaza-700 dark:text-neutral-300">
                          {incomeCount}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-velaza-500 text-xs">
                          100.0%
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {currencySymbol}
                          {totalIncome.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* II. EXPENSE / DISBURSEMENTS SCHEDULE */}
              <div className="border border-velaza-200 dark:border-neutral-700 rounded-xl overflow-hidden">
                <div className="bg-velaza-50 dark:bg-neutral-800/80 px-4 py-2.5 border-b border-velaza-200 dark:border-neutral-700 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-velaza-800 dark:text-neutral-200 flex items-center gap-1.5">
                    <ArrowDownRight className="w-4 h-4 text-red-600" /> II.
                    Operating & Ministry Disbursements
                  </span>
                  <span className="text-xs font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
                    {currencySymbol}
                    {totalExpense.toLocaleString()}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                        <th className="py-2.5 px-4">Expense Category</th>
                        <th className="py-2.5 px-3">Charged Fund</th>
                        <th className="py-2.5 px-3 text-right">Vouchers</th>
                        <th className="py-2.5 px-3 text-right">Share</th>
                        <th className="py-2.5 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                      {expenseByCategoryData.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="py-6 text-center text-velaza-400 text-xs"
                          >
                            No expense transactions recorded in this period.
                          </td>
                        </tr>
                      ) : (
                        expenseByCategoryData.map(item => (
                          <tr
                            key={item.name}
                            onClick={() =>
                              setDrillDown({
                                title: `Expense Category: ${item.name}`,
                                subtitle: `${item.count} transaction(s) • Total ${currencySymbol}${item.value.toLocaleString()}`,
                                transactions: item.txs,
                                badgeText: item.fundName,
                              })
                            }
                            className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                          >
                            <td className="py-2.5 px-4 font-semibold text-velaza-900 dark:text-neutral-100">
                              {item.name}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-velaza-500 dark:text-neutral-400">
                              {item.fundName}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-velaza-600 dark:text-neutral-400">
                              {item.count}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-velaza-500 dark:text-neutral-400">
                              {totalExpense > 0
                                ? ((item.value / totalExpense) * 100).toFixed(1)
                                : '0.0'}
                              %
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-red-600 dark:text-red-400">
                              {currencySymbol}
                              {item.value.toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot className="bg-velaza-50/90 dark:bg-neutral-800/80 border-t-2 border-velaza-300 dark:border-neutral-600 font-bold text-xs sm:text-sm">
                      <tr>
                        <td
                          colSpan={2}
                          className="py-3 px-4 text-velaza-900 dark:text-white uppercase text-xs tracking-wide"
                        >
                          Total Expense Disbursements
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-velaza-700 dark:text-neutral-300">
                          {expenseCount}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-velaza-500 text-xs">
                          100.0%
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                          {currencySymbol}
                          {totalExpense.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* III. NET STATEMENT SUMMARY LINE */}
              <div className="flex items-center justify-between px-4 py-3.5 rounded-xl border-2 border-velaza-800 dark:border-neutral-600 bg-velaza-50 dark:bg-neutral-800/60">
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-velaza-900 dark:text-white">
                  Net Excess / (Deficit) of Receipts Over Disbursements
                </span>
                <span
                  className={`text-base sm:text-lg font-bold font-mono tabular-nums ${
                    netBalance >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {netBalance >= 0 ? '+' : ''}
                  {currencySymbol}
                  {netBalance.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* Monthly Summary Table (No Chart) */}
          {incomeExpenseSubView === 'MONTHLY' && (
            <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Month</th>
                    <th className="py-3 px-4 text-right">Records</th>
                    <th className="py-3 px-4 text-right">Total Income</th>
                    <th className="py-3 px-4 text-right">Total Expenses</th>
                    <th className="py-3 px-4 text-right">
                      Net Surplus / (Deficit)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {monthlySummaryData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-velaza-400 text-xs"
                      >
                        No monthly activity recorded in this period.
                      </td>
                    </tr>
                  ) : (
                    monthlySummaryData.map(row => (
                      <tr
                        key={row.monthKey}
                        onClick={() =>
                          setDrillDown({
                            title: `Monthly Statement: ${row.monthLabel}`,
                            subtitle: `Income ${currencySymbol}${row.INCOME.toLocaleString()} • Expenses ${currencySymbol}${row.EXPENSE.toLocaleString()}`,
                            transactions: row.txs,
                          })
                        }
                        className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4 font-semibold text-velaza-900 dark:text-neutral-100">
                          {row.monthLabel}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-velaza-500">
                          {row.txs.length}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                          {currencySymbol}
                          {row.INCOME.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-red-600 dark:text-red-400">
                          {currencySymbol}
                          {row.EXPENSE.toLocaleString()}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono tabular-nums font-bold ${
                            row.NET >= 0
                              ? 'text-velaza-900 dark:text-white'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {row.NET >= 0 ? '+' : ''}
                          {currencySymbol}
                          {row.NET.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot className="bg-velaza-50 dark:bg-neutral-800 border-t-2 border-velaza-300 dark:border-neutral-600 font-bold">
                  <tr>
                    <td className="py-3 px-4 uppercase text-xs">
                      Period Total
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {filteredTransactions.length}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {currencySymbol}
                      {totalIncome.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                      {currencySymbol}
                      {totalExpense.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {netBalance >= 0 ? '+' : ''}
                      {currencySymbol}
                      {netBalance.toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {/* Yearly Summary Table */}
          {incomeExpenseSubView === 'YEARLY' && (
            <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Calendar / Fiscal Year</th>
                    <th className="py-3 px-4 text-right">Records</th>
                    <th className="py-3 px-4 text-right">Total Income</th>
                    <th className="py-3 px-4 text-right">Total Expenses</th>
                    <th className="py-3 px-4 text-right">Net Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {yearlySummaryData.map(row => (
                    <tr
                      key={row.year}
                      onClick={() =>
                        setDrillDown({
                          title: `Yearly Statement: ${row.year}`,
                          subtitle: `Income ${currencySymbol}${row.INCOME.toLocaleString()} • Expenses ${currencySymbol}${row.EXPENSE.toLocaleString()}`,
                          transactions: row.txs,
                        })
                      }
                      className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-bold text-velaza-900 dark:text-neutral-100">
                        {row.year}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-velaza-500">
                        {row.txs.length}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                        {currencySymbol}
                        {row.INCOME.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-red-600 dark:text-red-400">
                        {currencySymbol}
                        {row.EXPENSE.toLocaleString()}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-bold ${
                          row.NET >= 0
                            ? 'text-velaza-900 dark:text-white'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {row.NET >= 0 ? '+' : ''}
                        {currencySymbol}
                        {row.NET.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: FUND ACTIVITY & BALANCE STATEMENT                             */}
      {/* ==================================================================== */}
      {reportType === 'FUND_ACTIVITY' && (
        <div className="space-y-6">
          <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Designated Fund</th>
                  <th className="py-3 px-3">Tax Status</th>
                  <th className="py-3 px-3 text-right">Opening Balance</th>
                  <th className="py-3 px-3 text-right">+ Receipts</th>
                  <th className="py-3 px-3 text-right">- Disbursements</th>
                  <th className="py-3 px-3 text-right">Net Transfers</th>
                  <th className="py-3 px-4 text-right">Ending Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                {fundActivityRows.map(row => (
                  <tr
                    key={row.fund.id}
                    onClick={() =>
                      setDrillDown({
                        title: `Fund Ledger: ${row.fund.name}`,
                        subtitle: `Opening ${currencySymbol}${row.openingBalance.toLocaleString()} • Ending ${currencySymbol}${row.endingBalance.toLocaleString()}`,
                        transactions: row.txs,
                        badgeText:
                          row.fund.isTaxDeductible !== false
                            ? 'Tax-Deductible Fund'
                            : 'Non-Deductible Fund',
                      })
                    }
                    className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-velaza-900 dark:text-neutral-100">
                        {row.fund.name}
                      </div>
                      <div className="text-[11px] text-velaza-400">
                        {row.txCount} entry{row.txCount === 1 ? '' : 's'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-velaza-600 dark:text-neutral-400">
                      {row.fund.isTaxDeductible !== false
                        ? 'Tax-Deductible'
                        : 'Non-Deductible'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-velaza-600 dark:text-neutral-300">
                      {currencySymbol}
                      {row.openingBalance.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                      +{currencySymbol}
                      {row.periodIncome.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-red-600 dark:text-red-400">
                      -{currencySymbol}
                      {row.periodExpense.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-velaza-600 dark:text-neutral-300">
                      {row.netTransfers > 0 ? '+' : ''}
                      {currencySymbol}
                      {row.netTransfers.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-velaza-900 dark:text-white">
                      {currencySymbol}
                      {row.endingBalance.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-velaza-50 dark:bg-neutral-800 border-t-2 border-velaza-300 dark:border-neutral-600 font-bold">
                <tr>
                  <td
                    colSpan={2}
                    className="py-3 px-4 uppercase text-xs tracking-wide"
                  >
                    Total All Funds
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {currencySymbol}
                    {fundActivityRows
                      .reduce((s, r) => s + r.openingBalance, 0)
                      .toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    +{currencySymbol}
                    {fundActivityRows
                      .reduce((s, r) => s + r.periodIncome, 0)
                      .toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                    -{currencySymbol}
                    {fundActivityRows
                      .reduce((s, r) => s + r.periodExpense, 0)
                      .toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {currencySymbol}
                    {fundActivityRows
                      .reduce((s, r) => s + r.netTransfers, 0)
                      .toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-velaza-900 dark:text-white">
                    {currencySymbol}
                    {totalEndingFundBalance.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {periodFundTransfers.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600" />
                Inter-Fund Transfers in Period ({periodFundTransfers.length})
              </h4>
              <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 font-bold text-velaza-500 uppercase">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">From Fund</th>
                      <th className="py-2.5 px-4">To Fund</th>
                      <th className="py-2.5 px-4">Authorization Memo</th>
                      <th className="py-2.5 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {periodFundTransfers.map(tr => {
                      const fromName =
                        funds.find(f => f.id === tr.fromFundId)?.name ||
                        tr.fromFundId;
                      const toName =
                        funds.find(f => f.id === tr.toFundId)?.name ||
                        tr.toFundId;
                      return (
                        <tr key={tr.id}>
                          <td className="py-2.5 px-4 font-mono tabular-nums">
                            {tr.date}
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-red-600 dark:text-red-400">
                            {fromName}
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                            {toName}
                          </td>
                          <td className="py-2.5 px-4 text-velaza-500">
                            {tr.description || '—'}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">
                            {currencySymbol}
                            {tr.amount.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: OFFERING BATCH & DEPOSIT SUMMARY                              */}
      {/* ==================================================================== */}
      {reportType === 'BATCH_DEPOSIT' && (
        <div className="space-y-5">
          {selectedBatchIdForSlip && (
            <div className="flex justify-end print:hidden">
              <button
                type="button"
                onClick={() => setSelectedBatchIdForSlip(null)}
                className="px-3 py-1.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-200"
              >
                ← Back to All Batches
              </button>
            </div>
          )}

          {selectedBatchIdForSlip ? (
            (() => {
              const slip = batchSummaryRows.find(
                b => b.batch.id === selectedBatchIdForSlip
              );
              if (!slip) return null;
              return (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-4 rounded-xl bg-velaza-50 dark:bg-neutral-800/60 border border-velaza-200 dark:border-neutral-700">
                    <div>
                      <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 uppercase">
                        {slip.batch.batchNumber || slip.batch.id} • OFFICIAL
                        BATCH DEPOSIT SLIP
                      </span>
                      <h4 className="text-base font-bold text-velaza-900 dark:text-white mt-0.5">
                        {slip.batch.name}
                      </h4>
                      <p className="text-xs text-velaza-500">
                        Date: {slip.batch.date} • Fund: {slip.fundName} •
                        Status: {slip.batch.status}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] font-bold uppercase text-velaza-400 block">
                        Recorded Batch Total
                      </span>
                      <span className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {currencySymbol}
                        {slip.recordedTotal.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 border border-velaza-200 dark:border-neutral-700 rounded-xl overflow-hidden divide-x divide-velaza-200 dark:divide-neutral-700">
                    <div className="p-3">
                      <p className="text-[10px] font-bold uppercase text-velaza-400">
                        Cash
                      </p>
                      <p className="text-sm font-bold font-mono tabular-nums mt-0.5">
                        {currencySymbol}
                        {slip.cashTotal.toLocaleString()}
                      </p>
                    </div>
                    <div className="p-3">
                      <p className="text-[10px] font-bold uppercase text-velaza-400">
                        Check / DD
                      </p>
                      <p className="text-sm font-bold font-mono tabular-nums mt-0.5">
                        {currencySymbol}
                        {slip.checkTotal.toLocaleString()}
                      </p>
                    </div>
                    <div className="p-3">
                      <p className="text-[10px] font-bold uppercase text-velaza-400">
                        UPI / QR
                      </p>
                      <p className="text-sm font-bold font-mono tabular-nums mt-0.5">
                        {currencySymbol}
                        {slip.upiTotal.toLocaleString()}
                      </p>
                    </div>
                    <div className="p-3">
                      <p className="text-[10px] font-bold uppercase text-velaza-400">
                        Bank Transfer
                      </p>
                      <p className="text-sm font-bold font-mono tabular-nums mt-0.5">
                        {currencySymbol}
                        {slip.bankTransferTotal.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 font-bold text-velaza-500 uppercase">
                          <th className="py-2.5 px-4">Date</th>
                          <th className="py-2.5 px-4">Donor / Payee</th>
                          <th className="py-2.5 px-4">Category</th>
                          <th className="py-2.5 px-4">Method</th>
                          <th className="py-2.5 px-4">Ref / Check #</th>
                          <th className="py-2.5 px-4 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                        {slip.batchTxs.map(t => (
                          <tr key={t.id}>
                            <td className="py-2.5 px-4 font-mono tabular-nums">
                              {t.date}
                            </td>
                            <td className="py-2.5 px-4 font-semibold text-velaza-900 dark:text-neutral-100">
                              {getMemberName(t.memberId) ||
                                t.payee ||
                                'Anonymous / Loose Offering'}
                            </td>
                            <td className="py-2.5 px-4">{t.category}</td>
                            <td className="py-2.5 px-4">{t.paymentMethod}</td>
                            <td className="py-2.5 px-4 font-mono">
                              {t.referenceNumber || '—'}
                            </td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">
                              {currencySymbol}
                              {t.amount.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Batch # & Name</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Cash</th>
                    <th className="py-3 px-3 text-right">Non-Cash</th>
                    <th className="py-3 px-3 text-right">Expected</th>
                    <th className="py-3 px-4 text-right">Recorded Total</th>
                    <th className="py-3 px-3 text-center print:hidden">Slip</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {batchSummaryRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-8 text-center text-velaza-400 text-xs"
                      >
                        No offering batches found in this date range.
                      </td>
                    </tr>
                  ) : (
                    batchSummaryRows.map(r => (
                      <tr
                        key={r.batch.id}
                        onClick={() =>
                          setDrillDown({
                            title: `Batch ${
                              r.batch.batchNumber || r.batch.id
                            }: ${r.batch.name}`,
                            subtitle: `${r.txCount} items • Recorded Total ${currencySymbol}${r.recordedTotal.toLocaleString()}`,
                            transactions: r.batchTxs,
                            badgeText: r.batch.status,
                          })
                        }
                        className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-velaza-900 dark:text-neutral-100">
                            {r.batch.batchNumber && (
                              <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 mr-1.5">
                                {r.batch.batchNumber}
                              </span>
                            )}
                            {r.batch.name}
                          </div>
                          <div className="text-[11px] text-velaza-400">
                            {r.fundName} • {r.txCount} entries
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-xs">
                          {r.batch.date}
                        </td>
                        <td className="py-3 px-3 text-xs font-semibold">
                          {r.batch.status}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                          {currencySymbol}
                          {r.cashTotal.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                          {currencySymbol}
                          {(
                            r.upiTotal +
                            r.checkTotal +
                            r.bankTransferTotal +
                            r.otherMethodTotal
                          ).toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-velaza-500">
                          {r.expected > 0
                            ? `${currencySymbol}${r.expected.toLocaleString()}`
                            : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                          {currencySymbol}
                          {r.recordedTotal.toLocaleString()}
                        </td>
                        <td
                          className="py-3 px-3 text-center print:hidden"
                          onClick={e => {
                            e.stopPropagation();
                            setSelectedBatchIdForSlip(r.batch.id);
                          }}
                        >
                          <button
                            type="button"
                            className="px-2.5 py-1 rounded-lg bg-velaza-100 hover:bg-emerald-50 text-velaza-700 hover:text-emerald-700 dark:bg-neutral-800 dark:text-neutral-300 text-xs font-semibold transition-colors"
                          >
                            Slip
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: BUDGET VS ACTUALS VARIANCE REPORT                             */}
      {/* ==================================================================== */}
      {reportType === 'BUDGET_VARIANCE' && (
        <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                <th className="py-3 px-4">Budget / Ministry Line</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3 text-right">Period Target</th>
                <th className="py-3 px-3 text-right">Actual Recorded</th>
                <th className="py-3 px-3 text-right">Variance</th>
                <th className="py-3 px-3 text-right">Used %</th>
                <th className="py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
              {budgetVarianceRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-velaza-400 text-xs"
                  >
                    No budgets configured. Add budgets in the Budgets section to
                    track variance.
                  </td>
                </tr>
              ) : (
                budgetVarianceRows.map(r => (
                  <tr
                    key={r.budget.id}
                    onClick={() =>
                      setDrillDown({
                        title: `Budget Drill-Down: ${r.budget.name}`,
                        subtitle: `Actual ${currencySymbol}${r.actualAmount.toLocaleString()} of ${currencySymbol}${r.effectiveBudgetTarget.toLocaleString()} (${r.utilizationPct.toFixed(1)}%)`,
                        transactions: r.txs,
                        badgeText: r.fundName,
                      })
                    }
                    className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-velaza-900 dark:text-neutral-100">
                        {r.budget.name}
                      </div>
                      <div className="text-[11px] text-velaza-400">
                        {r.categoriesLabel} • {r.txCount} tx
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold">
                      {r.bType}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-velaza-600 dark:text-neutral-300">
                      {currencySymbol}
                      {r.effectiveBudgetTarget.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-velaza-900 dark:text-white">
                      {currencySymbol}
                      {r.actualAmount.toLocaleString()}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
                        r.variance >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {r.variance >= 0 ? '+' : ''}
                      {currencySymbol}
                      {r.variance.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold">
                      {r.utilizationPct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold">
                      {r.status === 'OVER_BUDGET' && (
                        <span className="text-red-600 dark:text-red-400 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Over Budget
                        </span>
                      )}
                      {r.status === 'NEAR_LIMIT' && (
                        <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Near Limit
                        </span>
                      )}
                      {(r.status === 'ON_TRACK' || r.status === 'GOAL_MET') && (
                        <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                          {r.status === 'GOAL_MET'
                            ? 'Goal Met'
                            : 'Within Budget'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 5: BANK & CASH ACCOUNT LEDGER & RECONCILIATION SUMMARY           */}
      {/* ==================================================================== */}
      {reportType === 'ACCOUNT_RECONCILIATION' && (
        <div className="space-y-6">
          <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Account / Cash Safe</th>
                  <th className="py-3 px-3 text-right">Opening</th>
                  <th className="py-3 px-3 text-right">+ Inflows</th>
                  <th className="py-3 px-3 text-right">- Outflows</th>
                  <th className="py-3 px-3 text-right">Net Transfers</th>
                  <th className="py-3 px-3 text-right">Ending Balance</th>
                  <th className="py-3 px-3">Reconciliation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                {accountLedgerRows.map(r => (
                  <tr
                    key={r.account.id}
                    onClick={() =>
                      setDrillDown({
                        title: `Account Ledger: ${r.account.name}`,
                        subtitle: `Book Balance ${currencySymbol}${r.endingBalance.toLocaleString()} • ${r.reconciledCount} Cleared / ${r.unreconciledCount} Unreconciled`,
                        transactions: r.txs,
                        badgeText: r.account.accountKind,
                      })
                    }
                    className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-velaza-900 dark:text-neutral-100">
                        {r.account.name}
                      </div>
                      <div className="text-[11px] text-velaza-400">
                        {r.account.bankName || r.account.accountKind}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-velaza-600 dark:text-neutral-300">
                      {currencySymbol}
                      {r.openingBalance.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-emerald-700 dark:text-emerald-400">
                      +{currencySymbol}
                      {r.periodIn.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-red-600 dark:text-red-400">
                      -{currencySymbol}
                      {r.periodOut.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                      {r.netTransfers > 0 ? '+' : ''}
                      {currencySymbol}
                      {r.netTransfers.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-velaza-900 dark:text-white">
                      {currencySymbol}
                      {r.endingBalance.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-xs">
                      <div className="font-semibold text-velaza-800 dark:text-neutral-200 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        {r.reconciledCount} clr / {r.unreconciledCount} unclr
                      </div>
                      <div className="text-[10px] text-velaza-400">
                        {r.latestRec
                          ? `Stmt: ${r.latestRec.statementDate}`
                          : 'Unreconciled'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {periodAccountTransfers.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600" />
                Cash Deposits & Inter-Account Transfers (
                {periodAccountTransfers.length})
              </h4>
              <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 font-bold text-velaza-500 uppercase">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">From Account</th>
                      <th className="py-2.5 px-4">To Account</th>
                      <th className="py-2.5 px-4">Reference / Memo</th>
                      <th className="py-2.5 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {periodAccountTransfers.map(tr => {
                      const fromAcc = bankAccounts.find(
                        a => a.id === tr.fromAccountId
                      );
                      const toAcc = bankAccounts.find(
                        a => a.id === tr.toAccountId
                      );
                      return (
                        <tr key={tr.id}>
                          <td className="py-2.5 px-4 font-mono tabular-nums">
                            {tr.date}
                          </td>
                          <td className="py-2.5 px-4 text-red-600 dark:text-red-400 font-medium">
                            {fromAcc?.name || tr.fromAccountId}
                          </td>
                          <td className="py-2.5 px-4 text-emerald-700 dark:text-emerald-400 font-medium">
                            {toAcc?.name || tr.toAccountId}
                          </td>
                          <td className="py-2.5 px-4 text-velaza-500">
                            {tr.referenceNumber
                              ? `[${tr.referenceNumber}] `
                              : ''}
                            {tr.description || '—'}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">
                            {currencySymbol}
                            {tr.amount.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 6: DONOR GIVING & TAX STATEMENT SUMMARY                          */}
      {/* ==================================================================== */}
      {reportType === 'DONOR_GIVING' && (
        <div className="space-y-5">
          {selectedDonorStatement && (
            <div className="flex justify-end print:hidden">
              <button
                type="button"
                onClick={() => setSelectedDonorIdForStatement(null)}
                className="px-3.5 py-1.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-xs font-semibold text-velaza-800 dark:text-neutral-200 hover:bg-velaza-200 transition-colors"
              >
                ← Back to All Contributors Table
              </button>
            </div>
          )}

          {selectedDonorStatement ? (
            <div className="space-y-5">
              {/* Donor Info + Embedded Receipt Totals */}
              <div className="grid grid-cols-1 sm:grid-cols-4 border border-velaza-200 dark:border-neutral-700 rounded-xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-velaza-200 dark:divide-neutral-700 bg-velaza-50/50 dark:bg-neutral-800/40">
                <div className="p-3.5 sm:col-span-1">
                  <p className="text-[10px] font-bold uppercase text-velaza-400 flex items-center gap-1">
                    <UserCheck className="w-3 h-3 text-emerald-600" />{' '}
                    Contributor
                  </p>
                  <p className="text-sm font-bold text-velaza-900 dark:text-white mt-0.5">
                    {selectedDonorStatement.donorName}
                  </p>
                  <p className="text-[11px] text-velaza-500 mt-0.5">
                    {selectedDonorStatement.phone !== '—'
                      ? selectedDonorStatement.phone
                      : 'Registered Member'}
                  </p>
                </div>
                <div className="p-3.5">
                  <p className="text-[10px] font-bold uppercase text-velaza-400">
                    Tax-Deductible
                  </p>
                  <p className="text-base font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {currencySymbol}
                    {selectedDonorStatement.taxDeductibleTotal.toLocaleString()}
                  </p>
                </div>
                <div className="p-3.5">
                  <p className="text-[10px] font-bold uppercase text-velaza-400">
                    Non-Deductible
                  </p>
                  <p className="text-base font-bold font-mono tabular-nums text-velaza-700 dark:text-neutral-300 mt-0.5">
                    {currencySymbol}
                    {selectedDonorStatement.nonDeductibleTotal.toLocaleString()}
                  </p>
                </div>
                <div className="p-3.5">
                  <p className="text-[10px] font-bold uppercase text-velaza-400">
                    Total Given ({selectedDonorStatement.giftCount})
                  </p>
                  <p className="text-base font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                    {currencySymbol}
                    {selectedDonorStatement.totalGiven.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Itemized Contributions Table */}
              <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 font-bold text-velaza-500 uppercase">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4">Fund</th>
                      <th className="py-2.5 px-4">Tax Status</th>
                      <th className="py-2.5 px-4">Method / Ref</th>
                      <th className="py-2.5 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {selectedDonorStatement.txs.map(t => {
                      const f = getTxFund(t);
                      const taxDed = f ? f.isTaxDeductible !== false : true;
                      return (
                        <tr key={t.id}>
                          <td className="py-2.5 px-4 font-mono tabular-nums">
                            {t.date}
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-velaza-900 dark:text-neutral-100">
                            {t.category}
                          </td>
                          <td className="py-2.5 px-4">
                            {f?.name || 'General Fund'}
                          </td>
                          <td className="py-2.5 px-4">
                            {taxDed ? 'Tax-Deductible' : 'Non-Deductible'}
                          </td>
                          <td className="py-2.5 px-4">
                            {t.paymentMethod}
                            {t.referenceNumber ? ` (${t.referenceNumber})` : ''}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                            {currencySymbol}
                            {t.amount.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-velaza-50 dark:bg-neutral-800 border-t-2 border-velaza-300 dark:border-neutral-600 font-bold">
                    <tr>
                      <td colSpan={5} className="py-2.5 px-4 uppercase">
                        Total Contributions
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {currencySymbol}
                        {selectedDonorStatement.totalGiven.toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <p className="text-xs text-velaza-500 italic">
                Thank you for your faithful generosity and stewardship at{' '}
                {churchName}. No goods or services were provided in exchange for
                the tax-deductible religious contributions listed above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Contributor / Member</th>
                    <th className="py-3 px-3 text-right">Gifts</th>
                    <th className="py-3 px-3 text-right">Tax-Deductible</th>
                    <th className="py-3 px-3 text-right">Non-Deductible</th>
                    <th className="py-3 px-4 text-right">Total Given</th>
                    <th className="py-3 px-3 text-right">Share</th>
                    <th className="py-3 px-3 text-center print:hidden">
                      Statement
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {donorGivingRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-8 text-center text-velaza-400 text-xs"
                      >
                        No contributions recorded in the selected date range.
                      </td>
                    </tr>
                  ) : (
                    donorGivingRows.map(d => (
                      <tr
                        key={d.donorId}
                        onClick={() =>
                          setDrillDown({
                            title: `Contributor History: ${d.donorName}`,
                            subtitle: `${d.giftCount} gift(s) • Total ${currencySymbol}${d.totalGiven.toLocaleString()}`,
                            transactions: d.txs,
                          })
                        }
                        className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-velaza-900 dark:text-neutral-100">
                            {d.donorName}
                          </div>
                          <div className="text-[11px] text-velaza-400">
                            {d.phone !== '—' ? d.phone : 'No phone'} • Last:{' '}
                            {d.lastGiftDate}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                          {d.giftCount}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium">
                          {currencySymbol}
                          {d.taxDeductibleTotal.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-velaza-500">
                          {currencySymbol}
                          {d.nonDeductibleTotal.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-velaza-900 dark:text-white">
                          {currencySymbol}
                          {d.totalGiven.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-velaza-500">
                          {totalIncome > 0
                            ? ((d.totalGiven / totalIncome) * 100).toFixed(1)
                            : '0.0'}
                          %
                        </td>
                        <td
                          className="py-3 px-3 text-center print:hidden"
                          onClick={e => {
                            e.stopPropagation();
                            setSelectedDonorIdForStatement(d.donorId);
                          }}
                        >
                          <button
                            type="button"
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-semibold transition-colors"
                          >
                            Receipt
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 7: EXPENSES BY CATEGORY & PAYEE / VENDOR BREAKDOWN (NO CHARTS)   */}
      {/* ==================================================================== */}
      {reportType === 'EXPENSE_PAYEE' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <span className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              Disbursement Schedule View
            </span>
            <div className="flex items-center gap-1 bg-velaza-100 dark:bg-neutral-800 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setExpensePayeeSubView('BY_PAYEE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  expensePayeeSubView === 'BY_PAYEE'
                    ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                    : 'text-velaza-600 dark:text-neutral-400'
                }`}
              >
                By Payee / Vendor ({payeeBreakdownRows.length})
              </button>
              <button
                type="button"
                onClick={() => setExpensePayeeSubView('BY_CATEGORY')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  expensePayeeSubView === 'BY_CATEGORY'
                    ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                    : 'text-velaza-600 dark:text-neutral-400'
                }`}
              >
                By Expense Category ({expenseByCategoryData.length})
              </button>
            </div>
          </div>

          {expensePayeeSubView === 'BY_PAYEE' ? (
            <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Payee / Vendor Name</th>
                    <th className="py-3 px-3">Categories</th>
                    <th className="py-3 px-3">Payment Methods</th>
                    <th className="py-3 px-3 text-right">Vouchers</th>
                    <th className="py-3 px-3 text-right">Share</th>
                    <th className="py-3 px-4 text-right">Total Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {payeeBreakdownRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-velaza-400 text-xs"
                      >
                        No expense transactions found in the selected date
                        range.
                      </td>
                    </tr>
                  ) : (
                    payeeBreakdownRows.map(p => (
                      <tr
                        key={p.payeeKey}
                        onClick={() =>
                          setDrillDown({
                            title: `Payee Ledger: ${p.payeeName}`,
                            subtitle: `${p.txCount} payment(s) • Total ${currencySymbol}${p.totalSpent.toLocaleString()}`,
                            transactions: p.txs,
                          })
                        }
                        className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-velaza-900 dark:text-neutral-100">
                            {p.payeeName}
                          </div>
                          <div className="text-[11px] text-velaza-400">
                            Last paid: {p.lastPaidDate}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-velaza-600 dark:text-neutral-300">
                          {Array.from(p.categoriesUsed).join(', ')}
                        </td>
                        <td className="py-3 px-3 text-xs text-velaza-500">
                          {Array.from(p.methodsUsed).join(', ')}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                          {p.txCount}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-velaza-500">
                          {totalExpense > 0
                            ? ((p.totalSpent / totalExpense) * 100).toFixed(1)
                            : '0.0'}
                          %
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-red-600 dark:text-red-400">
                          {currencySymbol}
                          {p.totalSpent.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot className="bg-velaza-50 dark:bg-neutral-800 border-t-2 border-velaza-300 dark:border-neutral-600 font-bold">
                  <tr>
                    <td colSpan={3} className="py-3 px-4 uppercase text-xs">
                      Total Disbursements
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {expenseCount}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                      100.0%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-red-600 dark:text-red-400">
                      {currencySymbol}
                      {totalExpense.toLocaleString()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-700 rounded-xl">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-500 dark:text-neutral-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Expense Category</th>
                    <th className="py-3 px-3">Charged Fund</th>
                    <th className="py-3 px-3 text-right">Vouchers</th>
                    <th className="py-3 px-3 text-right">Share</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {expenseByCategoryData.map(item => (
                    <tr
                      key={item.name}
                      onClick={() =>
                        setDrillDown({
                          title: `Expense Category: ${item.name}`,
                          subtitle: `${item.count} transaction(s) • Total ${currencySymbol}${item.value.toLocaleString()}`,
                          transactions: item.txs,
                        })
                      }
                      className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/50 cursor-pointer"
                    >
                      <td className="py-3 px-4 font-semibold text-velaza-900 dark:text-neutral-100">
                        {item.name}
                      </td>
                      <td className="py-3 px-3 text-xs text-velaza-500">
                        {item.fundName}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">
                        {item.count}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-velaza-500">
                        {totalExpense > 0
                          ? ((item.value / totalExpense) * 100).toFixed(1)
                          : '0.0'}
                        %
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-red-600 dark:text-red-400">
                        {currencySymbol}
                        {item.value.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 4. OFFICIAL DUAL SIGNATURE FOOTER INSIDE THE SHEET */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-10 mt-8 border-t border-velaza-200 dark:border-neutral-800 text-xs text-velaza-600 dark:text-neutral-400">
        <div>
          <div className="border-b border-velaza-300 dark:border-neutral-700 h-8 mb-2 w-56" />
          <p className="font-bold text-velaza-900 dark:text-neutral-200">
            Prepared By
          </p>
          <p className="text-[11px] text-velaza-400">
            Finance Secretary / Church Accountant
          </p>
        </div>
        <div className="sm: flex sm:flex-col sm:items-end">
          <div className="border-b border-velaza-300 dark:border-neutral-700 h-8 mb-2 w-56" />
          <p className="font-bold text-velaza-900 dark:text-neutral-200">
            Reviewed & Approved By
          </p>
          <p className="text-[11px] text-velaza-400">
            Church Treasurer • {churchName}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-5 pb-10">
      {/* ==================================================================== */}
      {/* CLEAN TOP HEADER (No Subtitles or Clutter)                           */}
      {/* ==================================================================== */}
      <div className="hidden lg:flex justify-between items-center gap-3 print:hidden">
        <h2 className="text-xl sm:text-2xl font-bold text-velaza-900 dark:text-white tracking-tight">
          Financial Reports
        </h2>

        <PageTopActions>
          {onOpenStatements && (
            <button
              type="button"
              onClick={onOpenStatements}
              data-mobile-label="Statements"
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-xl text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors text-xs font-semibold shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Statements</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCSV}
            data-mobile-label="Export CSV"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-xl text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors text-xs font-semibold shadow-2xs"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            data-mobile-label="Print / PDF"
            className="flex items-center gap-1.5 px-4 py-2 bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white rounded-xl transition-colors text-xs font-semibold shadow-2xs"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>Print / PDF</span>
          </button>
          <MobileHeaderMenu />
        </PageTopActions>
      </div>

      {/* ==================================================================== */}
      {/* REPORT SELECTOR TABS (Clean Single-Line Labels, No Subtitles)        */}
      {/* ==================================================================== */}
      <div className="bg-white dark:bg-neutral-900 p-3 sm:p-4 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-2xs space-y-4 print:hidden">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-neutral-400 mb-2 md:hidden">
            1. Select Report Type
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
            {reportTabs.map(tab => {
              const Icon = tab.icon;
              const isActive = reportType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setReportType(tab.id);
                    setSelectedDonorIdForStatement(null);
                    setSelectedBatchIdForSlip(null);
                  }}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all ${
                    isActive
                      ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-500 shadow-xs'
                      : 'bg-velaza-50/60 dark:bg-neutral-800/70 text-velaza-700 dark:text-neutral-300 border-velaza-200/70 dark:border-neutral-700 hover:bg-velaza-100 dark:hover:bg-neutral-800'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? 'text-emerald-300 dark:text-white'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  />
                  <span className="text-xs font-bold truncate">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter & Date Controls: Collapsible Dropdown on Mobile, Expanded on Desktop */}
        <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800">
          {/* Mobile Collapsible Reporting Period & Filters Trigger */}
          <div className="md:hidden">
            <button
              type="button"
              onClick={() => setShowMobileModalFilters(prev => !prev)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50/80 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 flex items-center justify-between gap-2 text-xs font-extrabold text-velaza-800 dark:text-white cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Reporting Period &amp; Filters</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-mono">
                    {activeFilterCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-mono text-velaza-500 dark:text-neutral-400">
                {showMobileModalFilters ? 'Hide' : `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`}
              </span>
            </button>
            {showMobileModalFilters && (
              <div className="mt-3 pt-3 border-t border-velaza-100 dark:border-neutral-800 animate-fade-in">
                {renderFilterControls(false)}
              </div>
            )}
          </div>

          {/* Desktop Always-Visible Filter Controls */}
          <div className="hidden md:block">
            {renderFilterControls(false)}
          </div>
        </div>

        {/* MOBILE PRIMARY CTA: "View Report" Button */}
        <div className="pt-2 md:hidden space-y-2">
          <button
            type="button"
            onClick={() => setIsMobileReportOpen(true)}
            className="w-full py-3.5 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
          >
            <Eye className="w-4 h-4" />
            <span>View {activeReportMeta.label} Report</span>
            <span className="px-2 py-0.5 rounded-md bg-white/15 text-[11px] font-mono">
              {filteredTransactions.length}
            </span>
          </button>

          {onOpenStatements && (
            <button
              type="button"
              onClick={onOpenStatements}
              className="w-full py-2.5 px-4 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200 font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
              Open Member Statements Portal
            </button>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* DESKTOP INLINE PRINTABLE SHEET PREVIEW                               */}
      {/* ==================================================================== */}
      <div className="hidden md:block">{renderPrintableReportSheet()}</div>

      {/* ==================================================================== */}
      {/* MOBILE FULLSCREEN REPORT PREVIEW WINDOW (With Integrated Filters)    */}
      {/* ==================================================================== */}
      {isMobileReportOpen && (
        <div className="fixed inset-0 z-50 md:hidden bg-velaza-50 dark:bg-neutral-950 flex flex-col overflow-hidden">
          {/* Sticky Top Bar */}
          <div className="bg-white dark:bg-neutral-900 border-b border-velaza-200 dark:border-neutral-800 px-3.5 py-3 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsMobileReportOpen(false);
                setShowMobileModalFilters(false);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-xs font-bold"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>

            <div className="text-center min-w-0 flex-1">
              <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                {activeReportMeta.label}
              </p>
              <p className="text-[10px] font-mono text-velaza-500 dark:text-neutral-400 truncate">
                {formatDisplayDate(startDate)} – {formatDisplayDate(endDate)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowMobileModalFilters(prev => !prev)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                showMobileModalFilters || activeFilterCount > 0
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-300'
                  : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Expandable In-Modal Filter Drawer (Report Type + Dates + Filters) */}
          {showMobileModalFilters && (
            <div className="bg-white dark:bg-neutral-900 border-b border-velaza-200 dark:border-neutral-800 p-3.5 max-h-[65vh] overflow-y-auto space-y-3 shadow-md shrink-0">
              <div>
                <label className="block text-[10px] font-bold text-velaza-400 uppercase tracking-wider mb-1">
                  Report Type
                </label>
                <CustomSelect
                  value={reportType}
                  onChange={val => {
                    setReportType(val as ReportType);
                    setSelectedDonorIdForStatement(null);
                    setSelectedBatchIdForSlip(null);
                  }}
                  options={reportTabs.map(t => ({
                    value: t.id,
                    label: t.label,
                  }))}
                  inline
                />
              </div>

              {renderFilterControls(true)}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowMobileModalFilters(false)}
                  className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold"
                >
                  Apply & View Sheet
                </button>
              </div>
            </div>
          )}

          {/* Scrollable Printable Sheet Container */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-5">
            {renderPrintableReportSheet()}
          </div>

          {/* Sticky Bottom Export & Print Bar */}
          <div className="bg-white dark:bg-neutral-900 border-t border-velaza-200 dark:border-neutral-800 p-3 flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex-1 py-2.5 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 py-2.5 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* INTERACTIVE TRANSACTION DRILL-DOWN MODAL                             */}
      {/* ==================================================================== */}
      {drillDown && (
        <div
          className="fixed inset-0 z-[70] bg-velaza-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 print:hidden"
          onClick={() => setDrillDown(null)}
        >
          <div
            className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-4 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white truncate">
                    {drillDown.title}
                  </h3>
                  {drillDown.badgeText && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {drillDown.badgeText}
                    </span>
                  )}
                </div>
                <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5">
                  {drillDown.subtitle}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    exportRowsToCsv(
                      `drilldown_${drillDown.title
                        .replace(/[^a-z0-9]/gi, '_')
                        .toLowerCase()}.csv`,
                      drillDown.transactions.map(t => ({
                        Date: t.date,
                        Type: t.type,
                        Category: t.category,
                        'Donor / Payee':
                          getMemberName(t.memberId) || t.payee || '',
                        Fund: getTxFund(t)?.name || 'General',
                        Account: getTxAccount(t)?.name || '',
                        'Payment Method': t.paymentMethod,
                        'Reference #': t.referenceNumber || '',
                        Description: t.description || '',
                        Amount: t.amount,
                      }))
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-velaza-100 hover:bg-velaza-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-xs font-semibold text-velaza-800 dark:text-neutral-200 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="hidden sm:inline">Export CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrillDown(null)}
                  className="p-1.5 rounded-xl text-velaza-400 hover:text-velaza-700 dark:hover:text-neutral-200 hover:bg-velaza-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {drillDown.transactions.length === 0 ? (
                <p className="text-center text-velaza-400 py-12 text-sm">
                  No underlying transactions for this row in the selected date
                  range.
                </p>
              ) : (
                <div className="overflow-x-auto border border-velaza-200 dark:border-neutral-800 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700 font-bold text-velaza-500 uppercase">
                        <th className="py-2.5 px-4">Date</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3">Donor / Payee</th>
                        <th className="py-2.5 px-3">Method & Account</th>
                        <th className="py-2.5 px-4">Memo</th>
                        <th className="py-2.5 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                      {drillDown.transactions.map(t => (
                        <tr
                          key={t.id}
                          className="hover:bg-velaza-50/80 dark:hover:bg-neutral-800/40"
                        >
                          <td className="py-2.5 px-4 font-mono tabular-nums text-velaza-600 dark:text-neutral-300 whitespace-nowrap">
                            {t.date}
                          </td>
                          <td className="py-2.5 px-3 font-semibold">
                            {t.type}
                          </td>
                          <td className="py-2.5 px-3 font-medium text-velaza-900 dark:text-neutral-100">
                            {t.category}
                          </td>
                          <td className="py-2.5 px-3 text-velaza-700 dark:text-neutral-300">
                            {getMemberName(t.memberId) || t.payee || '—'}
                          </td>
                          <td className="py-2.5 px-3 text-velaza-500">
                            {t.paymentMethod} •{' '}
                            {getTxAccount(t)?.name || 'Account'}
                          </td>
                          <td className="py-2.5 px-4 text-velaza-500 max-w-[200px] truncate">
                            {t.description || '—'}
                          </td>
                          <td
                            className={`py-2.5 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                              t.type === TransactionType.INCOME
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {t.type === TransactionType.INCOME ? '+' : '-'}
                            {currencySymbol}
                            {t.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;