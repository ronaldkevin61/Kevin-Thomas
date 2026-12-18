import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Budget,
  Transaction,
  TransactionType,
  CustomCategory,
  IncomeCategory,
  ExpenseCategory,
  Member,
  Fund,
} from '../types';
import { DEFAULT_FUNDS } from '../constants';
import {
  Plus,
  Trash2,
  X,
  AlertTriangle,
  Edit,
  Search,
  ArrowDownRight,
  ArrowUpRight,
  Eye,
  History,
  Check,
  Calendar,
  Calculator,
  Info,
  Archive,
  ArchiveRestore,
  Landmark,
  ArrowLeftRight,
  ChevronDown,
  Download,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import CustomSelect from './CustomSelect';
import CustomDatePicker from './CustomDatePicker';
import Filter from './Filter';
import ActionMenu from './ActionMenu';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import ColumnSelector, {
  ColumnOption,
  DraggableTableHeader,
  loadPersistedVisibleColumns,
} from './ColumnSelector';
import FullScreenTransactionsModal from './FullScreenTransactionsModal';
import SwipeableBottomSheet from './SwipeableBottomSheet';
import ListPagination from './ListPagination';
import {
  useBulkSelection,
  BulkCheckbox,
  BulkToolbarControls,
  BulkActionBar,
  BulkEditModal,
  BulkMultiCreateModal,
  BulkActionDescriptor,
  MobileHeaderMenu,
  PageTopActions,
  exportRowsToCsv,
} from './BulkActionSystem';

const PAGE_SIZE = 20;

interface BudgetsProps {
  budgets: Budget[];
  transactions: Transaction[];
  funds?: Fund[];
  customCategories?: CustomCategory[];
  deletedDefaultCategories?: string[];
  members?: Member[];
  onAddBudget: (budget: Omit<Budget, 'id'>) => void;
  onUpdateBudget: (budget: Budget) => void;
  onDeleteBudget: (id: string) => void;
  onQuickAddTransaction?: (
    type: TransactionType,
    budgetId: string,
    category?: string
  ) => void;
  currencySymbol: string;
}

const QUICK_AMOUNTS = [10000, 25000, 50000, 100000];

const BUDGET_COLUMNS: ColumnOption[] = [
  { id: 'name', label: 'Budget Name' },
  { id: 'period', label: 'Period / Dates' },
  { id: 'target', label: 'Target Type' },
  { id: 'limit', label: 'Goal / Limit' },
  { id: 'income', label: 'Income' },
  { id: 'expense', label: 'Expense' },
  { id: 'balance', label: 'Balance' },
  { id: 'options', label: 'Options' },
];

const Budgets: React.FC<BudgetsProps> = ({
  budgets,
  transactions,
  funds = DEFAULT_FUNDS,
  customCategories = [],
  deletedDefaultCategories = [],
  members = [],
  onAddBudget,
  onUpdateBudget,
  onDeleteBudget,
  onQuickAddTransaction,
  currencySymbol,
}) => {
  // View & Filter States
  const [viewMode, setViewMode] = useState<PageViewMode>('MEDIUM');
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(BUDGET_COLUMNS, 'budgets')
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [filterYear, setFilterYear] = useState<string>('ALL');
  const [filterMonth, setFilterMonth] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [archiveMode, setArchiveMode] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [currentPage, setCurrentPage] = useState(1);

  // Modal States
  const [isAdding, setIsAdding] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Drill down & Full-Screen Transactions states
  const [viewingBudget, setViewingBudget] = useState<Budget | null>(null);
  const [detailCategoryFilter, setDetailCategoryFilter] = useState<string | null>(null);
  const [detailTypeFilter, setDetailTypeFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>(
    'ALL'
  );
  const [fullScreenBudget, setFullScreenBudget] = useState<Budget | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [budgetStartDate, setBudgetStartDate] = useState('');
  const [budgetEndDate, setBudgetEndDate] = useState('');
  const [lastEditedTarget, setLastEditedTarget] = useState<'TOTAL' | 'MONTHLY'>('TOTAL');
  const [amount, setAmount] = useState('');
  const [formattedAmount, setFormattedAmount] = useState('');
  const [monthlyInput, setMonthlyInput] = useState('');
  const [formattedMonthlyInput, setFormattedMonthlyInput] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [formError, setFormError] = useState('');

  // Connected Categories from Categories Section
  const availableCategories = useMemo(() => {
    const deletedSet = new Set(deletedDefaultCategories.map(d => d.toLowerCase()));
    const expenseSet = new Set<string>();
    const incomeSet = new Set<string>();

    Object.values(ExpenseCategory).forEach(cat => {
      const key = `${TransactionType.EXPENSE}::${cat}`.toLowerCase();
      if (!deletedSet.has(key) && !deletedSet.has(cat.toLowerCase())) {
        expenseSet.add(cat);
      }
    });

    Object.values(IncomeCategory).forEach(cat => {
      const key = `${TransactionType.INCOME}::${cat}`.toLowerCase();
      if (!deletedSet.has(key) && !deletedSet.has(cat.toLowerCase())) {
        incomeSet.add(cat);
      }
    });

    customCategories.forEach(c => {
      if (c.type === TransactionType.EXPENSE) expenseSet.add(c.name);
      else incomeSet.add(c.name);
    });

    return {
      expense: Array.from(expenseSet).sort((a, b) => a.localeCompare(b)),
      income: Array.from(incomeSet).sort((a, b) => a.localeCompare(b)),
    };
  }, [customCategories, deletedDefaultCategories]);

  // Group Categories under their Parent Church Funds
  const fundCategoryGroups = useMemo(() => {
    const allActiveCategories = [
      ...availableCategories.expense.map(name => ({
        name,
        type: TransactionType.EXPENSE,
      })),
      ...availableCategories.income.map(name => ({
        name,
        type: TransactionType.INCOME,
      })),
    ];

    const assignedLower = new Set<string>();
    const activeFunds = funds.filter(f => !f.isArchived);

    const groups = activeFunds.map(fund => {
      const connectedLower = new Set(
        (fund.connectedCategories || []).map(c => c.toLowerCase())
      );
      const matched = allActiveCategories.filter(cat =>
        connectedLower.has(cat.name.toLowerCase())
      );
      matched.forEach(m => assignedLower.add(m.name.toLowerCase()));
      return {
        fundId: fund.id,
        fundName: fund.name,
        isDefault: Boolean(fund.isDefault),
        categories: matched,
      };
    });

    const unassigned = allActiveCategories.filter(
      cat => !assignedLower.has(cat.name.toLowerCase())
    );

    if (unassigned.length > 0) {
      groups.push({
        fundId: '__unassigned__',
        fundName: 'Other / Unassigned Categories',
        isDefault: false,
        categories: unassigned,
      });
    }

    return groups.filter(g => g.categories.length > 0);
  }, [funds, availableCategories]);

  const computeMonthsBetween = (startStr: string, endStr: string) => {
    if (startStr && endStr && endStr >= startStr) {
      const [sy, sm] = startStr.split('-').map(Number);
      const [ey, em] = endStr.split('-').map(Number);
      const diff = (ey - sy) * 12 + (em - sm) + 1;
      return Math.max(1, diff);
    }
    return 0;
  };

  // Calculate Month Count ONLY when both From Date and To Date are selected
  const calculatedMonthsCount = useMemo(
    () => computeMonthsBetween(budgetStartDate, budgetEndDate),
    [budgetStartDate, budgetEndDate]
  );

  const hasSelectedDates = calculatedMonthsCount > 0;

  const archivedCount = useMemo(
    () => budgets.filter(b => Boolean(b.isArchived)).length,
    [budgets]
  );

  // Filtering Logic for Main List
  const filteredBudgets = useMemo(() => {
    return budgets.filter(b => {
      const isItemArchived = Boolean(b.isArchived);
      if (archiveMode === 'ACTIVE' && isItemArchived) return false;
      if (archiveMode === 'ARCHIVED' && !isItemArchived) return false;

      const matchesSearch =
        b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.amount.toString().includes(searchTerm);
      const matchesYear =
        filterYear === 'ALL' || (b.year && b.year.toString() === filterYear);
      return matchesSearch && matchesYear;
    });
  }, [budgets, searchTerm, filterYear, archiveMode]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterYear, archiveMode]);

  const totalPages = Math.max(1, Math.ceil(filteredBudgets.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedBudgets = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredBudgets.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredBudgets, safeCurrentPage]);

  // Bulk Selection & Modals
  const bulk = useBulkSelection(filteredBudgets, b => b.id);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [isBulkCreateOpen, setIsBulkCreateOpen] = useState(false);

  const handleToggleArchiveBudget = (budget: Budget) => {
    const nextArchived = !budget.isArchived;
    onUpdateBudget({
      ...budget,
      isArchived: nextArchived,
      archivedAt: nextArchived ? new Date().toISOString() : undefined,
    });
    if (viewingBudget?.id === budget.id) {
      setViewingBudget(null);
    }
  };

  const handleBulkEditApply = (changes: Record<string, string>) => {
    bulk.selectedItems.forEach(budget => {
      const next: Budget = { ...budget };
      if (changes.amount && Number(changes.amount) > 0) {
        next.amount = Number(changes.amount);
      }
      if (changes.startDate) {
        next.startDate = changes.startDate;
        next.year = parseInt(changes.startDate.split('-')[0], 10);
      }
      if (changes.endDate) {
        next.endDate = changes.endDate;
      }
      if (changes.category) {
        const set = new Set(next.categories || []);
        set.add(changes.category);
        next.categories = Array.from(set);
      }
      onUpdateBudget(next);
    });
    bulk.clearSelection();
  };

  const handleBulkMultiCreate = (rows: Record<string, string>[]) => {
    rows.forEach(row => {
      const trimmedName = (row.name || '').trim();
      const amt = parseFloat(row.amount || '0');
      if (!trimmedName || !amt || amt <= 0) return;
      const sDate = row.startDate || '';
      const eDate = row.endDate || '';
      const derivedYear = sDate ? parseInt(sDate.split('-')[0], 10) : undefined;
      onAddBudget({
        name: trimmedName,
        amount: amt,
        categories: row.category ? [row.category] : [],
        ...(derivedYear ? { year: derivedYear } : {}),
        ...(sDate ? { startDate: sDate } : {}),
        ...(eDate ? { endDate: eDate } : {}),
        targetType: 'TOTAL',
      });
    });
  };

  const handleBulkExportCsv = () => {
    const headers = [
      'Budget Name',
      'Period',
      'Goal Amount',
      'Income Received',
      'Expenses Spent',
      'Net Balance',
      'Categories',
    ];
    const rows = bulk.selectedItems.map(b => {
      const st = getBudgetStats(b);
      return [
        b.name,
        b.startDate && b.endDate
          ? `${b.startDate} to ${b.endDate}`
          : b.year || 'All Time',
        b.amount,
        st.totalIncome,
        st.totalExpense,
        st.netBalance,
        (b.categories || []).join(' | '),
      ];
    });
    exportRowsToCsv(
      `budgets_selected_${new Date().toISOString().split('T')[0]}.csv`,
      headers,
      rows
    );
  };

  const handleBulkArchiveToggle = () => {
    const targetArchived = archiveMode === 'ACTIVE';
    bulk.selectedItems.forEach(b => {
      onUpdateBudget({
        ...b,
        isArchived: targetArchived,
        archivedAt: targetArchived ? new Date().toISOString() : undefined,
      });
    });
    bulk.clearSelection();
  };

  const handleBulkDelete = () => {
    bulk.selectedItems.forEach(b => onDeleteBudget(b.id));
    bulk.clearSelection();
  };

  const bulkActions: BulkActionDescriptor[] = [
    {
      id: 'edit',
      label: 'Bulk Edit',
      icon: Edit,
      variant: 'primary',
      onClick: () => setIsBulkEditOpen(true),
    },
    {
      id: 'export',
      label: 'Export CSV',
      icon: Download,
      onClick: handleBulkExportCsv,
    },
    {
      id: 'archive',
      label: archiveMode === 'ARCHIVED' ? 'Restore' : 'Archive',
      icon: archiveMode === 'ARCHIVED' ? ArchiveRestore : Archive,
      variant: 'warning',
      onClick: handleBulkArchiveToggle,
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      variant: 'danger',
      requireConfirm: true,
      confirmTitle: `Delete ${bulk.selectedCount} Budgets?`,
      confirmMessage:
        'Selected budget plans will be permanently deleted. Underlying transactions are not deleted.',
      onClick: handleBulkDelete,
    },
  ];

  const yearFilterOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const startYear = 2020;
    const endYear = currentYear + 5;
    const opts = [{ value: 'ALL', label: 'All Years' }];
    for (let i = endYear; i >= startYear; i--) {
      opts.push({ value: i.toString(), label: i.toString() });
    }
    return opts;
  }, []);

  // Stats Logic
  const getBudgetStats = (budget: Budget) => {
    const relatedTransactions = transactions.filter(t => {
      if (t.isArchived) return false;
      const txDate = new Date(t.date);

      // Apply global page filter if active
      if (startDate || endDate) {
        if (startDate && t.date < startDate) return false;
        if (endDate && t.date > endDate) return false;
      } else {
        if (filterYear !== 'ALL' && txDate.getFullYear().toString() !== filterYear) {
          return false;
        }
        if (filterMonth !== 'ALL' && txDate.getMonth().toString() !== filterMonth) {
          return false;
        }
      }

      if (t.budgetId === budget.id) return true;

      if (!t.budgetId) {
        const matchesCategory = budget.categories.includes(t.category);
        if (!matchesCategory) return false;

        if (budget.startDate || budget.endDate) {
          if (budget.startDate && t.date < budget.startDate) return false;
          if (budget.endDate && t.date > budget.endDate) return false;
          return true;
        }

        const matchesYear = budget.year
          ? txDate.getFullYear() === budget.year
          : true;
        return matchesYear;
      }

      return false;
    });

    const totalIncome = relatedTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = relatedTransactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + t.amount, 0);

    const netBalance = totalIncome - totalExpense;
    const percentage =
      budget.amount > 0 ? Math.min((totalExpense / budget.amount) * 100, 100) : 0;
    const isOverBudget = totalExpense > budget.amount;

    return {
      totalIncome,
      totalExpense,
      netBalance,
      percentage,
      isOverBudget,
      relatedTransactions,
    };
  };

  const getMonthlyChartData = (budget: Budget) => {
    const { relatedTransactions } = getBudgetStats(budget);
    const months = Array.from({ length: 12 }, (_, i) =>
      new Date(0, i).toLocaleString('default', { month: 'short' })
    );
    const data = months.map(month => ({ name: month, Income: 0, Expense: 0 }));

    relatedTransactions.forEach(t => {
      const date = new Date(t.date);
      const monthIndex = date.getMonth();
      if (t.type === TransactionType.INCOME) data[monthIndex].Income += t.amount;
      else data[monthIndex].Expense += t.amount;
    });
    return data;
  };

  // Form Handlers
  const handleOpenAdd = () => {
    setName('');
    setBudgetStartDate('');
    setBudgetEndDate('');
    setLastEditedTarget('TOTAL');
    setAmount('');
    setFormattedAmount('');
    setMonthlyInput('');
    setFormattedMonthlyInput('');
    setSelectedCategories([]);
    setFormError('');
    setIsEditing(false);
    setEditingId(null);
    setIsAdding(true);
  };

  const populateEditForm = (budget: Budget) => {
    const sDate = budget.startDate || '';
    const eDate = budget.endDate || '';
    const mCount = computeMonthsBetween(sDate, eDate);
    setName(budget.name);
    setBudgetStartDate(sDate);
    setBudgetEndDate(eDate);
    setLastEditedTarget(budget.targetType || 'TOTAL');
    setAmount(budget.amount.toString());
    setFormattedAmount(budget.amount.toLocaleString('en-IN'));
    if (mCount > 0) {
      const mTarget = budget.monthlyTarget || Math.round(budget.amount / mCount);
      setMonthlyInput(mTarget.toString());
      setFormattedMonthlyInput(mTarget.toLocaleString('en-IN'));
    } else {
      setMonthlyInput('');
      setFormattedMonthlyInput('');
    }
    setSelectedCategories(budget.categories || []);
    setFormError('');
    setIsEditing(true);
    setEditingId(budget.id);
    setIsAdding(true);
  };

  const syncTargetsWithMonths = (nextMonths: number, mode = lastEditedTarget) => {
    if (nextMonths <= 0) {
      setMonthlyInput('');
      setFormattedMonthlyInput('');
      setLastEditedTarget('TOTAL');
      return;
    }
    if (mode === 'TOTAL') {
      if (amount) {
        const totalVal = parseInt(amount, 10);
        const mVal = Math.round(totalVal / nextMonths);
        setMonthlyInput(mVal.toString());
        setFormattedMonthlyInput(mVal.toLocaleString('en-IN'));
      }
    } else {
      if (monthlyInput) {
        const mVal = parseInt(monthlyInput, 10);
        const totalVal = mVal * nextMonths;
        setAmount(totalVal.toString());
        setFormattedAmount(totalVal.toLocaleString('en-IN'));
      } else if (amount) {
        const totalVal = parseInt(amount, 10);
        const mVal = Math.round(totalVal / nextMonths);
        setMonthlyInput(mVal.toString());
        setFormattedMonthlyInput(mVal.toLocaleString('en-IN'));
      }
    }
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/,/g, '');
    if (raw === '' || /^\d+$/.test(raw)) {
      setLastEditedTarget('TOTAL');
      setAmount(raw);
      setFormError('');
      if (raw) {
        const totalVal = parseInt(raw, 10);
        setFormattedAmount(totalVal.toLocaleString('en-IN'));
        if (calculatedMonthsCount > 0) {
          const monthlyVal = Math.round(totalVal / calculatedMonthsCount);
          setMonthlyInput(monthlyVal.toString());
          setFormattedMonthlyInput(monthlyVal.toLocaleString('en-IN'));
        } else {
          setMonthlyInput('');
          setFormattedMonthlyInput('');
        }
      } else {
        setFormattedAmount('');
        setMonthlyInput('');
        setFormattedMonthlyInput('');
      }
    }
  };

  const handleMonthlyInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (calculatedMonthsCount <= 0) return;
    const raw = e.target.value.replace(/,/g, '');
    if (raw === '' || /^\d+$/.test(raw)) {
      setLastEditedTarget('MONTHLY');
      setMonthlyInput(raw);
      setFormError('');
      if (raw) {
        const monthlyVal = parseInt(raw, 10);
        setFormattedMonthlyInput(monthlyVal.toLocaleString('en-IN'));
        const totalVal = monthlyVal * calculatedMonthsCount;
        setAmount(totalVal.toString());
        setFormattedAmount(totalVal.toLocaleString('en-IN'));
      } else {
        setFormattedMonthlyInput('');
        setAmount('');
        setFormattedAmount('');
      }
    }
  };

  const handleQuickAmount = (val: number, e: React.MouseEvent) => {
    e.preventDefault();
    setFormError('');
    if (lastEditedTarget === 'MONTHLY' && calculatedMonthsCount > 0) {
      const currentMonthly = parseInt(monthlyInput || '0', 10);
      const nextMonthly = currentMonthly + val;
      setMonthlyInput(nextMonthly.toString());
      setFormattedMonthlyInput(nextMonthly.toLocaleString('en-IN'));
      const nextTotal = nextMonthly * calculatedMonthsCount;
      setAmount(nextTotal.toString());
      setFormattedAmount(nextTotal.toLocaleString('en-IN'));
    } else {
      const currentVal = parseInt(amount || '0', 10);
      const newVal = currentVal + val;
      setAmount(newVal.toString());
      setFormattedAmount(newVal.toLocaleString('en-IN'));
      if (calculatedMonthsCount > 0) {
        const nextMonthly = Math.round(newVal / calculatedMonthsCount);
        setMonthlyInput(nextMonthly.toString());
        setFormattedMonthlyInput(nextMonthly.toLocaleString('en-IN'));
      }
    }
  };

  const toggleCategorySelection = (catName: string) => {
    setFormError('');
    setSelectedCategories(prev =>
      prev.includes(catName) ? prev.filter(c => c !== catName) : [...prev, catName]
    );
  };

  const toggleFundCategoriesSelection = (catNames: string[]) => {
    setFormError('');
    setSelectedCategories(prev => {
      const allSelected = catNames.every(c => prev.includes(c));
      if (allSelected) {
        return prev.filter(c => !catNames.includes(c));
      }
      const next = new Set(prev);
      catNames.forEach(c => next.add(c));
      return Array.from(next);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter a budget name.');
      return;
    }

    const computedTotalAmount = parseFloat(amount || '0');
    const computedMonthlyAmount =
      calculatedMonthsCount > 0
        ? parseFloat(monthlyInput || '0') ||
          Math.round(computedTotalAmount / calculatedMonthsCount)
        : undefined;

    if (!computedTotalAmount || computedTotalAmount <= 0) {
      setFormError('Please enter a valid target amount.');
      return;
    }

    const derivedYear = budgetStartDate
      ? parseInt(budgetStartDate.split('-')[0], 10)
      : undefined;

    const budgetData: Omit<Budget, 'id'> = {
      name: name.trim(),
      amount: computedTotalAmount,
      categories: selectedCategories,
      ...(derivedYear ? { year: derivedYear } : {}),
      ...(budgetStartDate ? { startDate: budgetStartDate } : {}),
      ...(budgetEndDate ? { endDate: budgetEndDate } : {}),
      targetType: calculatedMonthsCount > 0 ? lastEditedTarget : 'TOTAL',
      ...(computedMonthlyAmount ? { monthlyTarget: computedMonthlyAmount } : {}),
    };

    if (isEditing && editingId) {
      onUpdateBudget({ ...budgetData, id: editingId });
    } else {
      onAddBudget(budgetData);
    }

    setIsAdding(false);
  };

  // Detail View Logic
  const getFilteredTransactions = (budget: Budget) => {
    const { relatedTransactions } = getBudgetStats(budget);
    let txs = relatedTransactions;

    if (detailTypeFilter !== 'ALL') {
      txs = txs.filter(t => t.type === detailTypeFilter);
    }

    if (detailCategoryFilter) {
      txs = txs.filter(t => t.category === detailCategoryFilter);
    }

    return txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const isColVisible = (id: string) => visibleColumns.includes(id);

  const formatBudgetPeriod = (b: Budget) => {
    if (b.startDate && b.endDate) {
      return `${b.startDate} → ${b.endDate}`;
    }
    return b.year ? b.year.toString() : 'All Time';
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-24 animate-fade-in transition-all duration-300 ease-in-out">
      {/* Compact Header: Title Only on left, Search Icon + Archive + Filter + Columns + 3-View Switcher on right */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            {archiveMode === 'ARCHIVED' ? 'Archived Budgets' : 'Budgets'}
          </h2>
          <span className="px-2 py-0.5 bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 text-xs font-semibold rounded-full border border-velaza-200 dark:border-neutral-700 font-mono shrink-0">
            {filteredBudgets.length}
          </span>
        </div>

        <PageTopActions>
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen(prev => {
                const next = !prev;
                if (next) {
                  setTimeout(() => searchInputRef.current?.focus(), 40);
                } else {
                  setSearchTerm('');
                }
                return next;
              });
            }}
            title="Search budgets"
            aria-label="Search budgets"
            className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 ${
              isSearchOpen || Boolean(searchTerm)
                ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-sm'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Search className="w-4 h-4" />
            {Boolean(searchTerm) && !isSearchOpen && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-neutral-900" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setArchiveMode(prev => (prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'))
            }
            title={
              archiveMode === 'ARCHIVED'
                ? 'Show Active Budgets'
                : `Show Archived Budgets (${archivedCount})`
            }
            aria-label="Toggle Archived Budgets"
            className={`hidden sm:flex relative h-9 px-2.5 rounded-xl border items-center gap-1.5 text-xs font-bold transition-all shrink-0 ${
              archiveMode === 'ARCHIVED'
                ? 'bg-amber-600 border-amber-600 text-white shadow-sm'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>
              {archiveMode === 'ARCHIVED' ? 'Archived' : 'Archive'}
            </span>
            {archivedCount > 0 && archiveMode === 'ACTIVE' && (
              <span className="px-1.5 py-0.2 rounded-full bg-velaza-100 dark:bg-neutral-800 text-[10px] font-mono tabular-nums text-velaza-700 dark:text-slate-300">
                {archivedCount}
              </span>
            )}
          </button>

          <Filter
            year={filterYear}
            onYearChange={setFilterYear}
            yearOptions={yearFilterOptions}
            month={filterMonth}
            onMonthChange={setFilterMonth}
            startDate={startDate}
            onStartDateChange={setStartDate}
            endDate={endDate}
            onEndDateChange={setEndDate}
          />

          {viewMode === 'TITLE' && (
            <ColumnSelector
              columns={BUDGET_COLUMNS}
              visibleColumns={visibleColumns}
              onChange={setVisibleColumns}
              storageKey="budgets"
            />
          )}

          <ViewSwitcher
            viewMode={viewMode}
            onChange={setViewMode}
            layoutId="budgetsViewMode"
          />

          <BulkToolbarControls
            totalCount={filteredBudgets.length}
            selectedCount={bulk.selectedCount}
            allSelected={bulk.allSelected}
            isSelectionMode={bulk.isSelectionMode}
            onToggleSelectAll={bulk.toggleSelectAll}
            onClearSelection={bulk.clearSelection}
          />

          <button
            type="button"
            onClick={handleOpenAdd}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Budget</span>
          </button>

          <MobileHeaderMenu
            archiveMode={archiveMode}
            onToggleArchive={() =>
              setArchiveMode(prev => (prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'))
            }
            archivedCount={archivedCount}
            columns={BUDGET_COLUMNS}
            visibleColumns={visibleColumns}
            onChangeColumns={setVisibleColumns}
            showColumns={viewMode === 'TITLE'}
            storageKey="budgets"
          />
        </PageTopActions>
      </div>

      {/* Expandable Search Bar */}
      {(isSearchOpen || Boolean(searchTerm)) && (
        <div className="relative animate-fade-in">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-velaza-400" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search budgets..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white rounded-xl outline-none focus:border-velaza-500 transition-colors"
          />
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setIsSearchOpen(false);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white transition-colors"
            title="Close search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content: Smooth 3-View Switcher (TITLE | SMALL | MEDIUM) */}
      <div>
        {viewMode === 'TITLE' && (
          <div
            key="budgets-title"
            className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm border border-velaza-200 dark:border-neutral-800 overflow-visible animate-fade-in"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left border-collapse">
                <thead className="bg-velaza-50 dark:bg-neutral-800 text-[11px] uppercase text-velaza-500 dark:text-slate-400 border-b border-velaza-200 dark:border-neutral-800">
                  <tr>
                    <th className="w-10 px-3 py-3.5 text-center">
                      <BulkCheckbox
                        checked={bulk.allSelected}
                        indeterminate={bulk.someSelected}
                        onChange={() => bulk.toggleSelectAll()}
                        alwaysVisible
                        ariaLabel="Select all budgets"
                      />
                    </th>
                    {visibleColumns.map(colId => {
                      switch (colId) {
                        case 'name':
                          return (
                            <DraggableTableHeader
                              key={colId}
                              colId={colId}
                              visibleColumns={visibleColumns}
                              onReorderColumns={setVisibleColumns}
                              storageKey="budgets"
                              className="px-4 py-3.5 font-bold whitespace-nowrap"
                            >
                              Budget Name
                            </DraggableTableHeader>
                          );
                        case 'period':
                          return (
                            <DraggableTableHeader
                              key={colId}
                              colId={colId}
                              visibleColumns={visibleColumns}
                              onReorderColumns={setVisibleColumns}
                              storageKey="budgets"
                              className="w-px px-3.5 py-3.5 font-bold whitespace-nowrap"
                            >
                              Period
                            </DraggableTableHeader>
                          );
                        case 'target':
                          return (
                            <DraggableTableHeader
                              key={colId}
                              colId={colId}
                              visibleColumns={visibleColumns}
                              onReorderColumns={setVisibleColumns}
                              storageKey="budgets"
                              className="w-px px-3.5 py-3.5 font-bold whitespace-nowrap"
                            >
                              Target Mode
                            </DraggableTableHeader>
                          );
                        case 'limit':
                          return (
                            <DraggableTableHeader
                              key={colId}
                              colId={colId}
                              visibleColumns={visibleColumns}
                              onReorderColumns={setVisibleColumns}
                              storageKey="budgets"
                              className="w-px px-3.5 py-3.5 text-right font-bold whitespace-nowrap"
                            >
                              Goal / Limit
                            </DraggableTableHeader>
                          );
                        case 'income':
                          return (
                            <DraggableTableHeader
                              key={colId}
                              colId={colId}
                              visibleColumns={visibleColumns}
                              onReorderColumns={setVisibleColumns}
                              storageKey="budgets"
                              className="w-px px-3.5 py-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap"
                            >
                              Income
                            </DraggableTableHeader>
                          );
                        case 'expense':
                          return (
                            <DraggableTableHeader
                              key={colId}
                              colId={colId}
                              visibleColumns={visibleColumns}
                              onReorderColumns={setVisibleColumns}
                              storageKey="budgets"
                              className="w-px px-3.5 py-3.5 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap"
                            >
                              Expense
                            </DraggableTableHeader>
                          );
                        case 'balance':
                          return (
                            <DraggableTableHeader
                              key={colId}
                              colId={colId}
                              visibleColumns={visibleColumns}
                              onReorderColumns={setVisibleColumns}
                              storageKey="budgets"
                              className="w-px px-3.5 py-3.5 text-right font-bold whitespace-nowrap"
                            >
                              Balance
                            </DraggableTableHeader>
                          );
                        case 'options':
                          return (
                            <DraggableTableHeader
                              key={colId}
                              colId={colId}
                              visibleColumns={visibleColumns}
                              onReorderColumns={setVisibleColumns}
                              storageKey="budgets"
                              className="w-px px-3 py-3.5 text-right font-bold whitespace-nowrap"
                            >
                              Options
                            </DraggableTableHeader>
                          );
                        default:
                          return null;
                      }
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {paginatedBudgets.map(budget => {
                    const { totalIncome, totalExpense, netBalance } =
                      getBudgetStats(budget);
                    const isSelected = bulk.isSelected(budget.id);
                    const selProps = bulk.getItemSelectionProps(budget.id);
                    return (
                      <tr
                        key={budget.id}
                        onTouchStart={selProps.onTouchStart}
                        onTouchMove={selProps.onTouchMove}
                        onTouchEnd={selProps.onTouchEnd}
                        onClick={e => {
                          if (selProps.handleRowClick(e)) return;
                          setDetailCategoryFilter(null);
                          setDetailTypeFilter('ALL');
                          setViewingBudget(budget);
                        }}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/40'
                            : 'hover:bg-velaza-50 dark:hover:bg-neutral-800/50'
                        }`}
                      >
                        <td
                          className="w-10 px-3 py-4 align-middle text-center"
                          onClick={e => e.stopPropagation()}
                        >
                          <BulkCheckbox
                            checked={isSelected}
                            onChange={() => bulk.toggleOne(budget.id)}
                            isSelectionMode={bulk.isSelectionMode}
                            ariaLabel={`Select ${budget.name}`}
                          />
                        </td>
                        {visibleColumns.map(colId => {
                          switch (colId) {
                            case 'name':
                              return (
                                <td
                                  key={colId}
                                  className="px-4 py-4 align-middle font-bold text-velaza-900 dark:text-white max-w-[240px]"
                                >
                                  <div className="line-clamp-2 whitespace-normal break-words leading-snug">
                                    {budget.name}
                                  </div>
                                </td>
                              );
                            case 'period':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3.5 py-4 align-middle font-mono tabular-nums text-xs text-velaza-500 dark:text-slate-400 whitespace-nowrap"
                                >
                                  {formatBudgetPeriod(budget)}
                                </td>
                              );
                            case 'target':
                              return (
                                <td key={colId} className="w-px px-3.5 py-4 align-middle whitespace-nowrap">
                                  {budget.targetType === 'MONTHLY' && budget.monthlyTarget ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-slate-300 text-[10px] font-mono tabular-nums font-bold">
                                      {currencySymbol}
                                      {budget.monthlyTarget.toLocaleString('en-IN')}/mo
                                    </span>
                                  ) : (
                                    <span className="text-xs text-velaza-500 dark:text-slate-400">
                                      Total Limit
                                    </span>
                                  )}
                                </td>
                              );
                            case 'limit':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3.5 py-4 align-middle text-right font-mono tabular-nums font-semibold text-velaza-900 dark:text-white whitespace-nowrap"
                                >
                                  {currencySymbol}
                                  {budget.amount.toLocaleString('en-IN')}
                                </td>
                              );
                            case 'income':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3.5 py-4 align-middle text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap"
                                >
                                  +{currencySymbol}
                                  {totalIncome.toLocaleString('en-IN')}
                                </td>
                              );
                            case 'expense':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3.5 py-4 align-middle text-right font-mono tabular-nums text-red-600 dark:text-red-400 whitespace-nowrap"
                                >
                                  -{currencySymbol}
                                  {totalExpense.toLocaleString('en-IN')}
                                </td>
                              );
                            case 'balance':
                              return (
                                <td
                                  key={colId}
                                  className={`w-px px-3.5 py-4 align-middle text-right font-mono tabular-nums font-extrabold whitespace-nowrap ${
                                    netBalance < 0
                                      ? 'text-red-600'
                                      : 'text-velaza-800 dark:text-slate-200'
                                  }`}
                                >
                                  {currencySymbol}
                                  {netBalance.toLocaleString('en-IN')}
                                </td>
                              );
                            case 'options':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3 py-4 align-middle text-right whitespace-nowrap"
                                  onClick={e => e.stopPropagation()}
                                >
                                  <ActionMenu
                                    items={[
                                      {
                                        label: 'Budget Overview',
                                        icon: Eye,
                                        onClick: () => {
                                          setDetailCategoryFilter(null);
                                          setDetailTypeFilter('ALL');
                                          setViewingBudget(budget);
                                        },
                                      },
                                      {
                                        label: 'View Transactions',
                                        icon: History,
                                        onClick: () => setFullScreenBudget(budget),
                                      },
                                      {
                                        label: 'Edit Budget',
                                        icon: Edit,
                                        onClick: () => populateEditForm(budget),
                                      },
                                      {
                                        label: budget.isArchived
                                          ? 'Restore Budget'
                                          : 'Archive Budget',
                                        icon: budget.isArchived ? ArchiveRestore : Archive,
                                        onClick: () => handleToggleArchiveBudget(budget),
                                      },
                                      {
                                        label: 'Delete Budget',
                                        icon: Trash2,
                                        variant: 'danger',
                                        onClick: () => setDeleteId(budget.id),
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
        )}

        {viewMode === 'SMALL' && (
          <div
            key="budgets-small"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5 items-stretch animate-fade-in"
          >
            {paginatedBudgets.map(budget => {
              const { netBalance, percentage, isOverBudget } = getBudgetStats(budget);
              const isSelected = bulk.isSelected(budget.id);
              const selProps = bulk.getItemSelectionProps(budget.id);
              return (
                <div
                  key={budget.id}
                  onTouchStart={selProps.onTouchStart}
                  onTouchMove={selProps.onTouchMove}
                  onTouchEnd={selProps.onTouchEnd}
                  onClick={e => {
                    if (selProps.handleRowClick(e)) return;
                    setDetailCategoryFilter(null);
                    setDetailTypeFilter('ALL');
                    setViewingBudget(budget);
                  }}
                  className={`bg-white dark:bg-neutral-900 border rounded-2xl p-3.5 shadow-sm cursor-pointer transition-all flex flex-col justify-between gap-2.5 h-full ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                      : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(budget.id)}
                        isSelectionMode={bulk.isSelectionMode}
                        className="mt-0.5"
                        ariaLabel={`Select ${budget.name}`}
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-xs sm:text-sm font-bold text-velaza-800 dark:text-white line-clamp-2 whitespace-normal break-words leading-snug">
                          {budget.name}
                        </h3>
                        <p className="text-[10px] text-velaza-500 dark:text-slate-400 font-mono tabular-nums mt-0.5 truncate">
                          Goal: {currencySymbol}
                          {budget.amount.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                    <div onClick={e => e.stopPropagation()} className="shrink-0">
                      <ActionMenu
                        items={[
                          {
                            label: 'Budget Overview',
                            icon: Eye,
                            onClick: () => {
                              setDetailCategoryFilter(null);
                              setDetailTypeFilter('ALL');
                              setViewingBudget(budget);
                            },
                          },
                          {
                            label: 'View Transactions',
                            icon: History,
                            onClick: () => setFullScreenBudget(budget),
                          },
                          {
                            label: 'Edit Budget',
                            icon: Edit,
                            onClick: () => populateEditForm(budget),
                          },
                          {
                            label: budget.isArchived
                              ? 'Restore Budget'
                              : 'Archive Budget',
                            icon: budget.isArchived ? ArchiveRestore : Archive,
                            onClick: () => handleToggleArchiveBudget(budget),
                          },
                          {
                            label: 'Delete Budget',
                            icon: Trash2,
                            variant: 'danger',
                            onClick: () => setDeleteId(budget.id),
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="w-full h-1.5 bg-velaza-200 dark:bg-neutral-800 rounded-full overflow-hidden mb-1.5">
                      <div
                        className={`h-full rounded-full ${
                          isOverBudget
                            ? 'bg-red-500'
                            : 'bg-velaza-700 dark:bg-emerald-500'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <div className="flex items-baseline justify-between gap-1">
                      <span className="text-[10px] font-mono tabular-nums text-velaza-400">
                        {percentage.toFixed(0)}% used
                      </span>
                      <span
                        className={`text-xs font-bold font-mono tabular-nums truncate ${
                          netBalance < 0
                            ? 'text-red-600'
                            : 'text-velaza-900 dark:text-white'
                        }`}
                      >
                        {currencySymbol}
                        {netBalance.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setFullScreenBudget(budget);
                      }}
                      className="mt-2 w-full py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-[10px] font-bold text-velaza-700 dark:text-slate-300 flex items-center justify-center gap-1 transition-colors"
                    >
                      <History className="w-3 h-3" />
                      <span>View Transactions</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {viewMode === 'MEDIUM' && (
          <div
            key="budgets-medium"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-5 items-stretch animate-fade-in"
          >
            {paginatedBudgets.map(budget => {
              const { totalIncome, totalExpense, netBalance, percentage, isOverBudget } =
                getBudgetStats(budget);
              const isSelected = bulk.isSelected(budget.id);
              const selProps = bulk.getItemSelectionProps(budget.id);
              return (
                <div
                  key={budget.id}
                  onTouchStart={selProps.onTouchStart}
                  onTouchMove={selProps.onTouchMove}
                  onTouchEnd={selProps.onTouchEnd}
                  onClick={e => {
                    if (selProps.handleRowClick(e)) return;
                    setDetailCategoryFilter(null);
                    setDetailTypeFilter('ALL');
                    setViewingBudget(budget);
                  }}
                  className={`bg-white dark:bg-neutral-900 border rounded-2xl p-4 sm:p-5 shadow-sm relative group cursor-pointer transition-all flex flex-col justify-between h-full ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                      : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div>
                    <div
                      className="absolute top-3.5 right-3.5 z-10"
                      onClick={e => e.stopPropagation()}
                    >
                      <ActionMenu
                        items={[
                          {
                            label: 'Budget Overview',
                            icon: Eye,
                            onClick: () => {
                              setDetailCategoryFilter(null);
                              setDetailTypeFilter('ALL');
                              setViewingBudget(budget);
                            },
                          },
                          {
                            label: 'View Transactions',
                            icon: History,
                            onClick: () => setFullScreenBudget(budget),
                          },
                          {
                            label: 'Edit Budget',
                            icon: Edit,
                            onClick: () => populateEditForm(budget),
                          },
                          {
                            label: budget.isArchived
                              ? 'Restore Budget'
                              : 'Archive Budget',
                            icon: budget.isArchived ? ArchiveRestore : Archive,
                            onClick: () => handleToggleArchiveBudget(budget),
                          },
                          {
                            label: 'Delete Budget',
                            icon: Trash2,
                            variant: 'danger',
                            onClick: () => setDeleteId(budget.id),
                          },
                        ]}
                      />
                    </div>

                    <div className="flex items-start gap-2.5 pr-10 mb-1">
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(budget.id)}
                        isSelectionMode={bulk.isSelectionMode}
                        className="mt-1"
                        ariaLabel={`Select ${budget.name}`}
                      />
                      <h3 className="text-base sm:text-lg font-bold text-velaza-800 dark:text-white line-clamp-2 whitespace-normal break-words leading-snug">
                        {budget.name}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-3">
                      <span className="px-2 py-0.5 bg-velaza-50 dark:bg-neutral-800 text-[10px] font-semibold font-mono tabular-nums text-velaza-500 dark:text-slate-400 rounded border border-velaza-100 dark:border-neutral-700">
                        {formatBudgetPeriod(budget)}
                      </span>
                      <span className="text-xs text-velaza-600 dark:text-slate-300 font-semibold font-mono tabular-nums">
                        Goal: {currencySymbol}
                        {budget.amount.toLocaleString('en-IN')}
                      </span>
                      {budget.targetType === 'MONTHLY' && budget.monthlyTarget && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono tabular-nums font-bold">
                          ({currencySymbol}
                          {budget.monthlyTarget.toLocaleString('en-IN')}/mo)
                        </span>
                      )}
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-2.5 mb-3.5">
                      <div className="bg-emerald-50 dark:bg-emerald-900/20 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                        <div className="flex items-center gap-1 mb-0.5 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider">
                          <ArrowUpRight className="w-3 h-3" /> Received
                        </div>
                        <p className="text-xs sm:text-sm font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-300 truncate">
                          {currencySymbol}
                          {totalIncome.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="bg-red-50 dark:bg-red-900/20 p-2.5 rounded-xl border border-red-100 dark:border-red-900/30">
                        <div className="flex items-center gap-1 mb-0.5 text-red-700 dark:text-red-400 text-[10px] font-bold uppercase tracking-wider">
                          <ArrowDownRight className="w-3 h-3" /> Spent
                        </div>
                        <p className="text-xs sm:text-sm font-bold font-mono tabular-nums text-red-600 dark:text-red-400 truncate">
                          {currencySymbol}
                          {totalExpense.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>

                    {/* Net Balance & Progress */}
                    <div className="mb-3">
                      <div className="flex justify-between items-end mb-1.5">
                        <div>
                          <p className="text-[10px] text-velaza-500 uppercase font-bold tracking-wider">
                            Net Balance
                          </p>
                          <p
                            className={`text-sm sm:text-base font-bold font-mono tabular-nums ${
                              netBalance < 0
                                ? 'text-red-600'
                                : 'text-velaza-900 dark:text-white'
                            }`}
                          >
                            {currencySymbol}
                            {netBalance.toLocaleString('en-IN')}
                          </p>
                        </div>
                        {isOverBudget && (
                          <span className="text-[10px] font-bold text-red-600 flex items-center gap-1 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-full">
                            <AlertTriangle className="w-3 h-3" /> Over Limit
                          </span>
                        )}
                      </div>

                      <div className="w-full h-1.5 bg-velaza-200 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          className={`h-full rounded-full ${
                            isOverBudget
                              ? 'bg-red-500'
                              : 'bg-velaza-700 dark:bg-emerald-500'
                          }`}
                        />
                      </div>
                      <p className="text-[10px] font-mono tabular-nums text-right text-velaza-400 mt-1">
                        {percentage.toFixed(0)}% of budget used
                      </p>
                    </div>
                  </div>

                  {/* Connected Categories + View Transactions Action */}
                  <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1 min-w-0">
                      {budget.categories.length > 0 ? (
                        <>
                          {budget.categories.slice(0, 2).map(cat => (
                            <span
                              key={cat}
                              className="px-2 py-0.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-100 dark:border-neutral-700 rounded text-[10px] text-velaza-600 dark:text-slate-300 truncate max-w-[110px]"
                            >
                              {cat}
                            </span>
                          ))}
                          {budget.categories.length > 2 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-mono tabular-nums text-velaza-400">
                              +{budget.categories.length - 2}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[10px] text-velaza-400 dark:text-slate-500">
                          Direct budget entries
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setFullScreenBudget(budget);
                      }}
                      className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-800 hover:text-white dark:hover:bg-emerald-600 text-velaza-800 dark:text-slate-200 text-[11px] font-bold transition-colors"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>View Transactions</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <ListPagination
          currentPage={safeCurrentPage}
          totalItems={filteredBudgets.length}
          pageSize={PAGE_SIZE}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Create / Edit Budget Modal (Blank Initial State + Side-by-Side Dates + Bidirectional Target Calculator + Fund-Grouped Categories) */}
      <SwipeableBottomSheet
        isOpen={isAdding}
        onClose={() => setIsAdding(false)}
        maxWidthClass="sm:max-w-xl"
      >
        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-velaza-100 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-900 shrink-0">
          <div>
            <h3 className="font-bold text-base sm:text-lg text-velaza-800 dark:text-white">
              {isEditing ? 'Edit Budget' : 'Create New Budget'}
            </h3>
            <p className="text-[11px] text-velaza-500 dark:text-slate-400">
              Set your target goal, date range, and optional fund/category connections
            </p>
          </div>
          <button
            onClick={() => setIsAdding(false)}
            className="inline-flex p-1.5 hover:bg-velaza-200 dark:hover:bg-neutral-800 rounded-full text-velaza-500 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 flex-1 custom-scrollbar">
          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400">
                {formError}
              </div>
            )}

            {/* Row 1: Budget Name (Clean, no pre-filled Year dropdown) */}
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                Budget Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Church Speakers, Youth Camp, Annual Utilities"
                value={name}
                onChange={e => {
                  setName(e.target.value);
                  setFormError('');
                }}
                className="w-full px-3 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white text-xs sm:text-sm rounded-xl focus:ring-2 focus:ring-velaza-500 outline-none transition-all"
              />
            </div>

            {/* Row 2: Side-by-Side Date Entry (From Date & To Date) */}
            <div className="p-3.5 rounded-2xl bg-velaza-50/70 dark:bg-neutral-800/50 border border-velaza-200/80 dark:border-neutral-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-velaza-500" />
                  <span>Budget Period (Select Dates for Monthly Division)</span>
                </span>
                <div className="flex items-center gap-2">
                  {(budgetStartDate || budgetEndDate) && (
                    <button
                      type="button"
                      onClick={() => {
                        setBudgetStartDate('');
                        setBudgetEndDate('');
                        syncTargetsWithMonths(0);
                      }}
                      className="text-[10px] font-semibold text-velaza-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
                    >
                      Clear dates
                    </button>
                  )}
                  <span className="text-[11px] font-mono tabular-nums font-semibold text-velaza-600 dark:text-emerald-400">
                    {hasSelectedDates
                      ? `${calculatedMonthsCount} ${
                          calculatedMonthsCount === 1 ? 'month' : 'months'
                        }`
                      : 'Select dates'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <CustomDatePicker
                  label="From Date"
                  value={budgetStartDate}
                  onChange={val => {
                    setBudgetStartDate(val);
                    const nextMonths = computeMonthsBetween(val, budgetEndDate);
                    syncTargetsWithMonths(nextMonths);
                  }}
                />
                <CustomDatePicker
                  label="To Date"
                  value={budgetEndDate}
                  onChange={val => {
                    setBudgetEndDate(val);
                    const nextMonths = computeMonthsBetween(budgetStartDate, val);
                    syncTargetsWithMonths(nextMonths);
                  }}
                />
              </div>
            </div>

            {/* Row 3: Side-by-Side Bidirectional Total & Monthly Target Calculator */}
            <div className="p-3.5 rounded-2xl bg-velaza-50/70 dark:bg-neutral-800/50 border border-velaza-200/80 dark:border-neutral-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-velaza-600 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-velaza-500" />
                  <span>Target Amount</span>
                </label>
                <span className="text-[10px] font-mono tabular-nums text-velaza-500 dark:text-slate-400 flex items-center gap-1">
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>
                    {hasSelectedDates
                      ? `${calculatedMonthsCount} mos`
                      : 'Pick From & To dates to divide'}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {/* Total Target Input */}
                <div>
                  <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                    Total Target <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-velaza-500 font-bold font-mono text-xs sm:text-sm">
                      {currencySymbol}
                    </span>
                    <input
                      type="text"
                      required
                      value={formattedAmount}
                      onChange={handleAmountChange}
                      className={`w-full pl-7 sm:pl-8 pr-2.5 py-2.5 bg-white dark:bg-neutral-900 border text-velaza-900 dark:text-white rounded-xl focus:ring-2 focus:ring-velaza-500 outline-none font-bold font-mono tabular-nums text-sm sm:text-base transition-colors ${
                        lastEditedTarget === 'TOTAL' && amount
                          ? 'border-velaza-600 dark:border-emerald-500'
                          : 'border-velaza-200 dark:border-neutral-700'
                      }`}
                      placeholder="e.g. 1,20,000"
                    />
                  </div>
                </div>

                {/* Monthly Target Input (Unlocked only after From & To dates are selected) */}
                <div>
                  <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                    {hasSelectedDates
                      ? `Monthly Target (${calculatedMonthsCount}m)`
                      : 'Monthly Target'}
                  </label>
                  <div className="relative">
                    {hasSelectedDates && (
                      <span className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-velaza-500 font-bold font-mono text-xs sm:text-sm">
                        {currencySymbol}
                      </span>
                    )}
                    <input
                      type="text"
                      disabled={!hasSelectedDates}
                      value={hasSelectedDates ? formattedMonthlyInput : ''}
                      onChange={handleMonthlyInputChange}
                      className={`w-full ${
                        hasSelectedDates ? 'pl-7 sm:pl-8 pr-9 sm:pr-11' : 'px-3'
                      } py-2.5 border rounded-xl outline-none font-bold font-mono tabular-nums text-xs sm:text-base transition-colors ${
                        !hasSelectedDates
                          ? 'bg-velaza-100/70 dark:bg-neutral-800/50 border-velaza-200/70 dark:border-neutral-800 text-velaza-400 dark:text-slate-500 cursor-not-allowed font-sans font-medium'
                          : lastEditedTarget === 'MONTHLY' && monthlyInput
                          ? 'bg-white dark:bg-neutral-900 border-velaza-600 dark:border-emerald-500 text-velaza-900 dark:text-white focus:ring-2 focus:ring-velaza-500'
                          : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white focus:ring-2 focus:ring-velaza-500'
                      }`}
                      placeholder={
                        hasSelectedDates ? 'e.g. 10,000' : 'Select dates first'
                      }
                    />
                    {hasSelectedDates && (
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-velaza-400">
                        /mo
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {hasSelectedDates && amount && parseInt(amount, 10) > 0 && (
                <div className="px-3 py-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/40 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-emerald-800 dark:text-emerald-200">
                    For{' '}
                    <strong className="font-mono tabular-nums">
                      {calculatedMonthsCount}{' '}
                      {calculatedMonthsCount === 1 ? 'month' : 'months'}
                    </strong>
                    , you need{' '}
                    <strong className="font-mono tabular-nums">
                      {currencySymbol}
                      {parseInt(monthlyInput || '0', 10).toLocaleString('en-IN')}/month
                    </strong>
                  </span>
                  <span className="text-xs font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 shrink-0">
                    {currencySymbol}
                    {parseInt(amount, 10).toLocaleString('en-IN')}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {QUICK_AMOUNTS.map(amt => (
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    key={amt}
                    type="button"
                    onClick={e => handleQuickAmount(amt, e)}
                    className="px-2.5 py-1 text-xs font-mono tabular-nums font-medium bg-white dark:bg-neutral-900 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-700 dark:text-slate-300 rounded-lg border border-velaza-200 dark:border-neutral-700 transition-colors"
                  >
                    +{amt.toLocaleString('en-IN')}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Row 4: Inline Expandable Multi-Select Dropdown for Funds & Categories */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] font-bold text-velaza-600 dark:text-slate-300 uppercase tracking-wider">
                  Connect Fund &amp; Categories (Multi-Select Dropdown)
                </label>
                {selectedCategories.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategories([])}
                    className="text-[10px] font-semibold text-velaza-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
                  >
                    Clear all ({selectedCategories.length})
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsCategoryDropdownOpen(prev => !prev)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-left flex items-center justify-between gap-2 hover:border-velaza-400 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  {selectedCategories.length === 0 ? (
                    <span className="text-xs sm:text-sm text-velaza-400 dark:text-slate-400">
                      Select Funds or Categories (Optional)...
                    </span>
                  ) : (
                    <span className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate block">
                      {selectedCategories.length}{' '}
                      {selectedCategories.length === 1 ? 'category' : 'categories'}{' '}
                      selected ({selectedCategories.slice(0, 3).join(', ')}
                      {selectedCategories.length > 3 ? '...' : ''})
                    </span>
                  )}
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-velaza-500 shrink-0 transition-transform ${
                    isCategoryDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {selectedCategories.length > 0 && !isCategoryDropdownOpen && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedCategories.map(cat => {
                    const isExpenseCat = availableCategories.expense.some(
                      ec => ec.toLowerCase() === cat.toLowerCase()
                    );
                    return (
                      <span
                        key={cat}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                          isExpenseCat
                            ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        <span>{cat}</span>
                        <button
                          type="button"
                          onClick={() => toggleCategorySelection(cat)}
                          className="opacity-70 hover:opacity-100"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}

              <AnimatePresence>
                {isCategoryDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-2.5 mt-1">
                      <div className="flex items-center justify-end gap-3 px-1 text-[10px] font-bold">
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" />
                          Income (Green)
                        </span>
                        <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                          <span className="w-2 h-2 rounded-full bg-red-500" />
                          Expense (Red)
                        </span>
                      </div>
                      {fundCategoryGroups.map(group => {
                        const groupCatNames = group.categories.map(c => c.name);
                        const selectedInGroupCount = groupCatNames.filter(c =>
                          selectedCategories.includes(c)
                        ).length;
                        const allGroupSelected =
                          groupCatNames.length > 0 &&
                          selectedInGroupCount === groupCatNames.length;

                        return (
                          <div
                            key={group.fundId}
                            className="p-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <Landmark className="w-3.5 h-3.5 text-velaza-600 dark:text-emerald-400 shrink-0" />
                                <span className="text-xs font-bold text-velaza-800 dark:text-white truncate">
                                  {group.fundName}
                                </span>
                                {selectedInGroupCount > 0 && (
                                  <span className="text-[10px] font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                                    · {selectedInGroupCount}/{groupCatNames.length}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleFundCategoriesSelection(groupCatNames)
                                }
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors shrink-0 ${
                                  allGroupSelected
                                    ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                                    : 'bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 hover:bg-velaza-100 dark:hover:bg-neutral-800'
                                }`}
                              >
                                {allGroupSelected ? 'All Selected' : 'Select All'}
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {group.categories.map(cat => {
                                const isSelected = selectedCategories.includes(
                                  cat.name
                                );
                                const isExpense =
                                  cat.type === TransactionType.EXPENSE;
                                return (
                                  <button
                                    key={`${group.fundId}-${cat.type}-${cat.name}`}
                                    type="button"
                                    onClick={() =>
                                      toggleCategorySelection(cat.name)
                                    }
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 border transition-all ${
                                      isSelected
                                        ? isExpense
                                          ? 'bg-red-600 border-red-600 text-white shadow-2xs'
                                          : 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                                        : isExpense
                                        ? 'bg-red-50/80 dark:bg-red-950/30 border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 hover:bg-red-100/80 dark:hover:bg-red-900/40 hover:border-red-400'
                                        : 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/40 hover:border-emerald-400'
                                    }`}
                                  >
                                    <span className="truncate flex items-center gap-1.5">
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                          isSelected
                                            ? 'bg-white'
                                            : isExpense
                                            ? 'bg-red-500'
                                            : 'bg-emerald-500'
                                        }`}
                                      />
                                      <span className="truncate">{cat.name}</span>
                                    </span>
                                    {isSelected && (
                                      <Check className="w-3.5 h-3.5 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="pt-2">
              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full py-3 rounded-xl font-bold text-xs sm:text-sm text-white shadow-lg bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors"
              >
                {isEditing ? 'Update Budget' : 'Save Budget'}
              </motion.button>
            </div>
          </form>
        </div>
      </SwipeableBottomSheet>

      {/* Detail View Modal (Drill Down with Quick Add Income/Expense + Type Toggle + View Transactions) */}
      <SwipeableBottomSheet
        isOpen={Boolean(viewingBudget)}
        onClose={() => setViewingBudget(null)}
        maxWidthClass="sm:max-w-4xl"
        variant="overview"
      >
        {viewingBudget && (
          <>
            {/* Detail Header */}
            <div className="shrink-0 p-4 sm:p-5 bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-100 dark:border-neutral-800 flex justify-between items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-xl font-bold text-velaza-800 dark:text-white line-clamp-2 whitespace-normal break-words">
                    {viewingBudget.name}
                  </h2>
                  <span className="px-2 py-0.5 bg-white dark:bg-neutral-700 rounded border border-velaza-200 dark:border-neutral-600 text-[10px] font-mono tabular-nums font-semibold text-velaza-500 dark:text-slate-300">
                    {formatBudgetPeriod(viewingBudget)}
                  </span>
                </div>
                <p className="text-xs text-velaza-500 dark:text-slate-400 mt-0.5">
                  Transaction History &amp; Fund Status
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <ActionMenu
                  items={[
                    {
                      label: 'View Transactions',
                      icon: History,
                      onClick: () => setFullScreenBudget(viewingBudget),
                    },
                    {
                      label: 'Edit Budget',
                      icon: Edit,
                      onClick: () => {
                        const b = viewingBudget;
                        setViewingBudget(null);
                        populateEditForm(b);
                      },
                    },
                    {
                      label: 'Delete Budget',
                      icon: Trash2,
                      variant: 'danger',
                      onClick: () => setDeleteId(viewingBudget.id),
                    },
                  ]}
                />
                <button
                  onClick={() => setViewingBudget(null)}
                  className="hidden sm:inline-flex p-1.5 hover:bg-velaza-200 dark:hover:bg-neutral-700 rounded-full text-velaza-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Dedicated Action Bar: View Transactions + Add Income + Add Expense */}
            <div className="shrink-0 px-4 sm:px-5 py-3 bg-white dark:bg-neutral-900 border-b border-velaza-100 dark:border-neutral-800 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFullScreenBudget(viewingBudget)}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <History className="w-3.5 h-3.5" />
                <span>View Transactions</span>
              </button>

              {onQuickAddTransaction && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const b = viewingBudget;
                      const firstIncomeCat = b.categories.find(c =>
                        availableCategories.income.includes(c)
                      );
                      setViewingBudget(null);
                      onQuickAddTransaction(
                        TransactionType.INCOME,
                        b.id,
                        firstIncomeCat
                      );
                    }}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Income</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const b = viewingBudget;
                      const firstExpenseCat = b.categories.find(c =>
                        availableCategories.expense.includes(c)
                      );
                      setViewingBudget(null);
                      onQuickAddTransaction(
                        TransactionType.EXPENSE,
                        b.id,
                        firstExpenseCat
                      );
                    }}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Expense</span>
                  </button>
                </>
              )}
            </div>

            {/* Stats Row */}
            <div className="shrink-0 p-4 sm:p-5 bg-white dark:bg-neutral-900 border-b border-velaza-100 dark:border-neutral-800">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mb-4">
                <div className="bg-velaza-50 dark:bg-neutral-800 p-3 rounded-xl border border-velaza-100 dark:border-neutral-700">
                  <p className="text-[10px] font-bold text-velaza-400 uppercase tracking-wider">
                    Goal / Limit
                  </p>
                  <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-velaza-800 dark:text-white mt-0.5">
                    {currencySymbol}
                    {viewingBudget.amount.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/20 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30">
                  <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                    Received
                  </p>
                  <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                    +{currencySymbol}
                    {getBudgetStats(viewingBudget).totalIncome.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-100 dark:border-red-900/30">
                  <p className="text-[10px] font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">
                    Spent
                  </p>
                  <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-red-700 dark:text-red-400 mt-0.5">
                    -{currencySymbol}
                    {getBudgetStats(viewingBudget).totalExpense.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-xl border border-blue-100 dark:border-blue-900/30">
                  <p className="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                    Net Balance
                  </p>
                  <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">
                    {currencySymbol}
                    {getBudgetStats(viewingBudget).netBalance.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Monthly Rounded Rectangle Bar Chart */}
              <div className="h-40 sm:h-48 w-full mt-2">
                <h4 className="text-[10px] font-bold text-velaza-400 uppercase tracking-wider mb-1.5">
                  Monthly Activity (Income vs Expenses)
                </h4>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={getMonthlyChartData(viewingBudget)}
                    margin={{ top: 5, right: 5, left: -18, bottom: 0 }}
                    barGap={4}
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
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                      tickFormatter={value => `${currencySymbol}${value}`}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                      contentStyle={{
                        backgroundColor: '#1F3B34',
                        border: 'none',
                        borderRadius: '10px',
                        color: '#fff',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: '#fff' }}
                      formatter={(value: number) =>
                        `${currencySymbol}${value.toLocaleString('en-IN')}`
                      }
                    />
                    <Bar
                      dataKey="Income"
                      name="Income"
                      fill="#10b981"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="Expense"
                      name="Expenses"
                      fill="#EF4444"
                      radius={[5, 5, 0, 0]}
                      maxBarSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Income / Expense Type Filter Toggle + Category Filter Chips */}
            <div className="shrink-0 px-4 sm:px-5 py-2.5 border-b border-velaza-100 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-800/50 flex flex-wrap items-center justify-between gap-2">
              {/* Type Filter Toggle (All | Income | Expense) */}
              <div className="inline-flex p-0.5 rounded-xl bg-velaza-200/70 dark:bg-neutral-900">
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'INCOME', label: 'Income' },
                    { id: 'EXPENSE', label: 'Expenses' },
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDetailTypeFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                      detailTypeFilter === tab.id
                        ? tab.id === 'INCOME'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : tab.id === 'EXPENSE'
                          ? 'bg-red-600 text-white shadow-xs'
                          : 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-xs'
                        : 'text-velaza-600 dark:text-slate-400'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Category Chips */}
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setDetailCategoryFilter(null)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                    !detailCategoryFilter
                      ? 'bg-velaza-800 border-velaza-800 text-white'
                      : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-slate-300'
                  }`}
                >
                  All Categories
                </button>
                {viewingBudget.categories.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setDetailCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                      detailCategoryFilter === cat
                        ? 'bg-velaza-800 border-velaza-800 text-white'
                        : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-slate-300 hover:border-velaza-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Transaction List */}
            <div className="flex-1 overflow-y-auto p-0 bg-white dark:bg-neutral-900">
              {getFilteredTransactions(viewingBudget).length > 0 ? (
                <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {getFilteredTransactions(viewingBudget).map(t => (
                    <div
                      key={t.id}
                      className="p-3.5 sm:p-4 hover:bg-velaza-50 dark:hover:bg-neutral-800/50"
                    >
                      <div className="flex justify-between items-center gap-2">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div
                            className={`p-2 rounded-lg shrink-0 ${
                              t.type === TransactionType.INCOME
                                ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30'
                                : 'bg-red-100 text-red-600 dark:bg-red-900/30'
                            }`}
                          >
                            {t.type === TransactionType.INCOME ? (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowDownRight className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-medium text-velaza-900 dark:text-slate-200 line-clamp-2 whitespace-normal break-words">
                              {t.description || t.category}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[11px] font-mono tabular-nums text-velaza-500 dark:text-slate-400">
                                {new Date(t.date).toLocaleDateString()}
                              </span>
                              <span className="text-[10px] px-1.5 py-0.5 bg-velaza-100 dark:bg-neutral-800 rounded text-velaza-600 dark:text-slate-400 border border-velaza-200 dark:border-neutral-700">
                                {t.category}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className={`font-bold font-mono tabular-nums text-xs sm:text-sm ${
                              t.type === TransactionType.INCOME
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {t.type === TransactionType.INCOME ? '+' : '-'}
                            {currencySymbol}
                            {t.amount.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-velaza-500 text-xs">
                  <Search className="w-8 h-8 mx-auto text-velaza-300 mb-2" />
                  <p>No transactions found for this budget/category.</p>
                </div>
              )}
            </div>
          </>
        )}
      </SwipeableBottomSheet>

      {/* --- FULL-SCREEN VIEW TRANSACTIONS WINDOW --- */}
      <FullScreenTransactionsModal
        isOpen={Boolean(fullScreenBudget)}
        onClose={() => setFullScreenBudget(null)}
        title={fullScreenBudget ? `${fullScreenBudget.name} Transactions` : ''}
        subtitle={
          fullScreenBudget
            ? `Budget Period: ${formatBudgetPeriod(fullScreenBudget)} • Goal: ${currencySymbol}${fullScreenBudget.amount.toLocaleString('en-IN')}`
            : ''
        }
        transactions={
          fullScreenBudget ? getBudgetStats(fullScreenBudget).relatedTransactions : []
        }
        members={members}
        budgets={budgets}
        currencySymbol={currencySymbol}
      />

      {/* Delete Confirmation Modal */}
      <SwipeableBottomSheet
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[100]"
      >
        <div className="p-5 flex flex-col items-center text-center gap-3">
          <div className="w-11 h-11 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center text-red-600 dark:text-red-400">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-velaza-800 dark:text-white">
              Delete Budget?
            </h3>
            <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
              Are you sure you want to delete this budget plan?
            </p>
          </div>
          <div className="flex gap-2.5 w-full mt-1">
            <button
              onClick={() => setDeleteId(null)}
              className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 text-xs font-semibold hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (deleteId) onDeleteBudget(deleteId);
                setDeleteId(null);
                setViewingBudget(null);
              }}
              className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 shadow-lg shadow-red-200 dark:shadow-none transition-colors"
            >
              Delete
            </button>
          </div>
        </div>
      </SwipeableBottomSheet>

      {/* Smooth Compact Bottom-Right Circular + FAB (Mobile Only, Portaled to document.body so it stays fixed while scrolling) */}
      {typeof document !== 'undefined' &&
        !isAdding &&
        !viewingBudget &&
        !fullScreenBudget &&
        createPortal(
          <div className="sm:hidden fixed bottom-20 right-4 z-40 no-print">
            <motion.button
              type="button"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: 'spring', stiffness: 400, damping: 24 }}
              onClick={handleOpenAdd}
              className="w-14 h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 border-2 border-white dark:border-neutral-900 shadow-xl transition-colors cursor-pointer"
              title="New Budget"
              aria-label="New Budget"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </motion.button>
          </div>,
          document.body
        )}

      {/* Floating Bulk Action Bar & Modals */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={filteredBudgets.length}
        allSelected={bulk.allSelected}
        itemLabel="budget"
        pluralLabel="budgets"
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        actions={bulkActions}
      />

      <BulkEditModal
        isOpen={isBulkEditOpen}
        onClose={() => setIsBulkEditOpen(false)}
        title={`Bulk Edit ${bulk.selectedCount} Budgets`}
        subtitle="Update target goal amount, period dates, or add a connected category across selected budgets."
        selectedCount={bulk.selectedCount}
        fields={[
          {
            key: 'amount',
            label: `Goal / Limit Amount (${currencySymbol})`,
            type: 'number',
            placeholder: 'e.g. 50000',
          },
          {
            key: 'startDate',
            label: 'Start Date',
            type: 'date',
          },
          {
            key: 'endDate',
            label: 'End Date',
            type: 'date',
          },
          {
            key: 'category',
            label: 'Add Connected Category',
            type: 'select',
            options: [
              ...availableCategories.expense.map(c => ({
                value: c,
                label: `${c} (Expense)`,
              })),
              ...availableCategories.income.map(c => ({
                value: c,
                label: `${c} (Income)`,
              })),
            ],
          },
        ]}
        onApply={handleBulkEditApply}
      />

      <BulkMultiCreateModal
        isOpen={isBulkCreateOpen}
        onClose={() => setIsBulkCreateOpen(false)}
        title="Multi-Row Rapid Budget Creation"
        subtitle="Create multiple ministry or annual budgets at once"
        submitLabel="Create Budgets"
        initialRowCount={3}
        columns={[
          {
            key: 'name',
            label: 'Budget Name',
            type: 'text',
            placeholder: 'e.g. Youth Ministry, Sound Upgrade',
            required: true,
          },
          {
            key: 'amount',
            label: `Goal Amount (${currencySymbol})`,
            type: 'number',
            placeholder: '0',
            required: true,
          },
          {
            key: 'category',
            label: 'Connected Category',
            type: 'select',
            defaultValue: '',
            options: [
              { value: '', label: 'None (Direct Entries)' },
              ...availableCategories.expense.map(c => ({
                value: c,
                label: `${c} (Expense)`,
              })),
              ...availableCategories.income.map(c => ({
                value: c,
                label: `${c} (Income)`,
              })),
            ],
          },
          {
            key: 'startDate',
            label: 'Start Date',
            type: 'date',
            defaultValue: `${new Date().getFullYear()}-01-01`,
          },
          {
            key: 'endDate',
            label: 'End Date',
            type: 'date',
            defaultValue: `${new Date().getFullYear()}-12-31`,
          },
        ]}
        onSubmit={handleBulkMultiCreate}
      />
    </div>
  );
};

export default Budgets;
