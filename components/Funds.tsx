import React, { useState, useMemo, useRef } from 'react';
import {
  Fund,
  FundTransfer,
  Transaction,
  TransactionType,
  IncomeCategory,
  ExpenseCategory,
  CustomCategory,
  Member,
  BankAccount,
} from '../types';
import {
  Landmark,
  Plus,
  Search,
  ArrowLeftRight,
  ArrowUpRight,
  ArrowDownLeft,
  Edit,
  Trash2,
  X,
  AlertTriangle,
  Archive,
  RotateCcw,
  Check,
  ShieldCheck,
  Calendar,
  Tags,
  Layers,
  Lock,
  ChevronDown,
  Download,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FUND_COLOR_PALETTE,
  getFundColorPreset,
  getCategoryColor,
  ensureFundsHaveCategories,
  findFundForCategory,
} from '../constants';
import ActionMenu, { ActionMenuItem } from './ActionMenu';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import ColumnSelector, {
  ColumnOption,
  DraggableTableHeader,
} from './ColumnSelector';
import CustomSelect from './CustomSelect';
import CustomDatePicker from './CustomDatePicker';
import SwipeableBottomSheet from './SwipeableBottomSheet';
import ListPagination from './ListPagination';
import BankLogo from './BankLogo';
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

const FUND_COLUMNS: ColumnOption[] = [
  { id: 'name', label: 'Fund Name' },
  { id: 'categories', label: 'Connected Categories' },
  { id: 'tax', label: 'Tax Status' },
  { id: 'income', label: 'Income' },
  { id: 'expense', label: 'Expenses' },
  { id: 'transfers', label: 'Net Transfers' },
  { id: 'balance', label: 'Net Balance' },
  { id: 'options', label: 'Options' },
];

interface FundsProps {
  funds: Fund[];
  fundTransfers: FundTransfer[];
  transactions: Transaction[];
  members: Member[];
  bankAccounts?: BankAccount[];
  customCategories?: CustomCategory[];
  deletedDefaultCategories?: string[];
  onAddFund: (fund: Omit<Fund, 'id'>) => void;
  onUpdateFund: (fund: Fund) => void;
  onSaveAllFunds?: (nextFunds: Fund[]) => void;
  onDeleteFund: (id: string) => void;
  onAddTransfer: (transfer: Omit<FundTransfer, 'id'>) => void;
  onDeleteTransfer: (id: string) => void;
  currencySymbol: string;
}

interface FundComputedStats {
  fund: Fund;
  connectedCategories: string[];
  income: number;
  expense: number;
  transfersIn: number;
  transfersOut: number;
  netTransfers: number;
  currentBalance: number;
  txCount: number;
  fundTransactions: Transaction[];
  fundTransfersList: FundTransfer[];
  categoryBreakdown: {
    name: string;
    type: TransactionType;
    amount: number;
    txCount: number;
  }[];
}

const Funds: React.FC<FundsProps> = ({
  funds,
  fundTransfers,
  transactions,
  members,
  bankAccounts = [],
  customCategories = [],
  deletedDefaultCategories = [],
  onAddFund,
  onUpdateFund,
  onSaveAllFunds,
  onDeleteFund,
  onAddTransfer,
  onDeleteTransfer,
  currencySymbol,
}) => {
  const [viewMode, setViewMode] = useState<PageViewMode>('TITLE');
  const [visibleColumns, setVisibleColumns] = useState<string[]>(
    FUND_COLUMNS.map(c => c.id)
  );
  const [archiveMode, setArchiveMode] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [taxFilter, setTaxFilter] = useState<'ALL' | 'TAX_DEDUCTIBLE' | 'NON_DEDUCTIBLE'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Selected Fund Overview Modal
  const [selectedFundId, setSelectedFundId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'CATEGORIES' | 'TRANSACTIONS' | 'TRANSFERS'>('CATEGORIES');
  const [detailPage, setDetailPage] = useState(1);

  // Create / Edit Fund Modal
  const [isFundModalOpen, setIsFundModalOpen] = useState(false);
  const [editingFund, setEditingFund] = useState<Fund | null>(null);
  const [fundName, setFundName] = useState('');
  const [fundDescription, setFundDescription] = useState('');
  const [fundColor, setFundColor] = useState('emerald');
  const [fundIsTaxDeductible, setFundIsTaxDeductible] = useState(true);
  const [fundIsDefault, setFundIsDefault] = useState(false);
  const [fundBankAccountId, setFundBankAccountId] = useState<string>('');
  const [isFundBankDropdownOpen, setIsFundBankDropdownOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [fundFormError, setFundFormError] = useState('');

  // Inter-Fund Transfer Modal
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [fromFundId, setFromFundId] = useState('');
  const [toFundId, setToFundId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [transferDescription, setTransferDescription] = useState('');
  const [transferError, setTransferError] = useState('');
  const [transfersPage, setTransfersPage] = useState(1);

  // Delete Fund Confirmation
  const [deleteTargetFund, setDeleteTargetFund] = useState<Fund | null>(null);

  const hydratedFunds = useMemo(() => ensureFundsHaveCategories(funds), [funds]);
  const activeTransactions = useMemo(
    () => transactions.filter(t => !t.isArchived),
    [transactions]
  );

  // All available categories (Income + Expense) for connecting to a Fund
  const allAvailableCategories = useMemo(() => {
    const deletedSet = new Set(deletedDefaultCategories.map(d => d.toLowerCase()));
    const list: { name: string; type: TransactionType }[] = [];
    const seen = new Set<string>();

    Object.values(IncomeCategory).forEach(c => {
      if (
        !deletedSet.has(`${TransactionType.INCOME}::${c}`.toLowerCase()) &&
        !deletedSet.has(c.toLowerCase())
      ) {
        const key = `${TransactionType.INCOME}::${c.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({ name: c, type: TransactionType.INCOME });
        }
      }
    });

    Object.values(ExpenseCategory).forEach(c => {
      if (
        !deletedSet.has(`${TransactionType.EXPENSE}::${c}`.toLowerCase()) &&
        !deletedSet.has(c.toLowerCase())
      ) {
        const key = `${TransactionType.EXPENSE}::${c.toLowerCase()}`;
        if (!seen.has(key)) {
          seen.add(key);
          list.push({ name: c, type: TransactionType.EXPENSE });
        }
      }
    });

    customCategories.forEach(c => {
      const key = `${c.type}::${c.name.trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ name: c.name.trim(), type: c.type });
      }
    });

    return list;
  }, [customCategories, deletedDefaultCategories]);

  // Compute statistics per Fund based on connected categories + transfers
  const fundStatsList = useMemo<FundComputedStats[]>(() => {
    return hydratedFunds.map(fund => {
      const connected = fund.connectedCategories || [];
      const fundTxs = activeTransactions.filter(t => {
        const matchedFund = findFundForCategory(t.category, hydratedFunds, t.fundId);
        return matchedFund?.id === fund.id;
      });

      const income = fundTxs
        .filter(t => t.type === TransactionType.INCOME)
        .reduce((sum, t) => sum + t.amount, 0);
      const expense = fundTxs
        .filter(t => t.type === TransactionType.EXPENSE)
        .reduce((sum, t) => sum + t.amount, 0);

      const transfersIn = fundTransfers
        .filter(tr => tr.toFundId === fund.id)
        .reduce((sum, tr) => sum + tr.amount, 0);
      const transfersOut = fundTransfers
        .filter(tr => tr.fromFundId === fund.id)
        .reduce((sum, tr) => sum + tr.amount, 0);

      const netTransfers = transfersIn - transfersOut;
      const currentBalance = income - expense + netTransfers;

      const fundTransfersList = fundTransfers
        .filter(tr => tr.fromFundId === fund.id || tr.toFundId === fund.id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      // Category breakdown for this fund
      const catMap = new Map<
        string,
        { name: string; type: TransactionType; amount: number; txCount: number }
      >();

      connected.forEach(catName => {
        const known = allAvailableCategories.find(
          c => c.name.toLowerCase() === catName.toLowerCase()
        );
        catMap.set(catName.toLowerCase(), {
          name: catName,
          type: known?.type || TransactionType.INCOME,
          amount: 0,
          txCount: 0,
        });
      });

      fundTxs.forEach(tx => {
        const key = tx.category.toLowerCase();
        const existing = catMap.get(key);
        if (existing) {
          existing.amount += tx.amount;
          existing.txCount += 1;
        } else {
          catMap.set(key, {
            name: tx.category,
            type: tx.type,
            amount: tx.amount,
            txCount: 1,
          });
        }
      });

      const categoryBreakdown = Array.from(catMap.values()).sort((a, b) => {
        if (b.amount !== a.amount) return b.amount - a.amount;
        return a.name.localeCompare(b.name);
      });

      return {
        fund,
        connectedCategories: connected,
        income,
        expense,
        transfersIn,
        transfersOut,
        netTransfers,
        currentBalance,
        txCount: fundTxs.length,
        fundTransactions: fundTxs.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        ),
        fundTransfersList,
        categoryBreakdown,
      };
    });
  }, [hydratedFunds, activeTransactions, fundTransfers, allAvailableCategories]);

  const archivedFundsCount = useMemo(
    () => hydratedFunds.filter(f => Boolean(f.isArchived)).length,
    [hydratedFunds]
  );

  const filteredFundStats = useMemo(() => {
    return fundStatsList.filter(item => {
      const isArch = Boolean(item.fund.isArchived);
      if (archiveMode === 'ARCHIVED' ? !isArch : isArch) return false;

      if (taxFilter === 'TAX_DEDUCTIBLE' && item.fund.isTaxDeductible === false) {
        return false;
      }
      if (taxFilter === 'NON_DEDUCTIBLE' && item.fund.isTaxDeductible !== false) {
        return false;
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const catMatches = item.connectedCategories.some(c =>
          c.toLowerCase().includes(q)
        );
        return (
          item.fund.name.toLowerCase().includes(q) ||
          (item.fund.description || '').toLowerCase().includes(q) ||
          catMatches
        );
      }
      return true;
    });
  }, [fundStatsList, archiveMode, taxFilter, searchTerm]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [archiveMode, taxFilter, searchTerm, viewMode]);

  const paginatedFundStats = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredFundStats.slice(start, start + PAGE_SIZE);
  }, [filteredFundStats, currentPage]);

  // Bulk Selection & Modals
  const bulk = useBulkSelection(filteredFundStats, s => s.fund.id);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [isBulkCreateOpen, setIsBulkCreateOpen] = useState(false);

  const handleBulkEditApply = (changes: Record<string, string>) => {
    const selectedIds = new Set(bulk.selectedItems.map(s => s.fund.id));
    if (onSaveAllFunds) {
      const nextFunds = hydratedFunds.map(f => {
        if (!selectedIds.has(f.id)) return f;
        const next: Fund = { ...f };
        if (changes.isTaxDeductible !== undefined && changes.isTaxDeductible !== '') {
          next.isTaxDeductible = changes.isTaxDeductible === 'true';
        }
        if (changes.bankAccountId !== undefined) {
          next.bankAccountId =
            changes.bankAccountId === '__NONE__'
              ? undefined
              : changes.bankAccountId || undefined;
        }
        if (changes.color) {
          next.color = changes.color;
        }
        return next;
      });
      onSaveAllFunds(nextFunds);
    } else {
      bulk.selectedItems.forEach(s => {
        const next: Fund = { ...s.fund };
        if (changes.isTaxDeductible !== undefined && changes.isTaxDeductible !== '') {
          next.isTaxDeductible = changes.isTaxDeductible === 'true';
        }
        if (changes.bankAccountId !== undefined) {
          next.bankAccountId =
            changes.bankAccountId === '__NONE__'
              ? undefined
              : changes.bankAccountId || undefined;
        }
        if (changes.color) {
          next.color = changes.color;
        }
        onUpdateFund(next);
      });
    }
    bulk.clearSelection();
  };

  const handleBulkMultiCreate = (rows: Record<string, string>[]) => {
    const newFunds: Fund[] = [];
    rows.forEach((row, idx) => {
      const trimmedName = (row.name || '').trim();
      if (!trimmedName) return;
      const duplicate =
        hydratedFunds.some(
          f => f.name.trim().toLowerCase() === trimmedName.toLowerCase()
        ) ||
        newFunds.some(f => f.name.trim().toLowerCase() === trimmedName.toLowerCase());
      if (duplicate) return;

      const payload: Fund = {
        id: `fund_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        description: (row.description || '').trim(),
        color: row.color || 'emerald',
        connectedCategories: [],
        bankAccountId: row.bankAccountId || undefined,
        isTaxDeductible: row.isTaxDeductible !== 'false',
        isDefault: false,
      };
      newFunds.push(payload);
    });

    if (newFunds.length === 0) return;
    if (onSaveAllFunds) {
      onSaveAllFunds([...hydratedFunds, ...newFunds]);
    } else {
      newFunds.forEach(({ id: _id, ...rest }) => onAddFund(rest));
    }
  };

  const handleBulkExportCsv = () => {
    const headers = [
      'Fund Name',
      'Description',
      'Tax Status',
      'Connected Categories',
      'Total Income',
      'Total Expense',
      'Net Transfers',
      'Net Balance',
    ];
    const rows = bulk.selectedItems.map(s => [
      s.fund.name,
      s.fund.description || '',
      s.fund.isTaxDeductible !== false ? 'Tax-Deductible' : 'Non-Deductible',
      s.connectedCategories.join(' | '),
      s.income,
      s.expense,
      s.netTransfers,
      s.currentBalance,
    ]);
    exportRowsToCsv(
      `funds_selected_${new Date().toISOString().split('T')[0]}.csv`,
      headers,
      rows
    );
  };

  const handleBulkArchiveToggle = () => {
    const targetArchived = archiveMode === 'ACTIVE';
    const selectedIds = new Set(bulk.selectedItems.map(s => s.fund.id));
    if (onSaveAllFunds) {
      const nextFunds = hydratedFunds.map(f =>
        selectedIds.has(f.id)
          ? {
              ...f,
              isArchived: targetArchived,
              archivedAt: targetArchived ? new Date().toISOString() : undefined,
            }
          : f
      );
      onSaveAllFunds(nextFunds);
    } else {
      bulk.selectedItems.forEach(s =>
        onUpdateFund({
          ...s.fund,
          isArchived: targetArchived,
          archivedAt: targetArchived ? new Date().toISOString() : undefined,
        })
      );
    }
    bulk.clearSelection();
  };

  const handleBulkDelete = () => {
    bulk.selectedItems.forEach(s => onDeleteFund(s.fund.id));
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
      id: 'create',
      label: 'Bulk Add',
      icon: Plus,
      onClick: () => setIsBulkCreateOpen(true),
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
      icon: archiveMode === 'ARCHIVED' ? RotateCcw : Archive,
      variant: 'warning',
      onClick: handleBulkArchiveToggle,
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      variant: 'danger',
      requireConfirm: true,
      confirmTitle: `Delete ${bulk.selectedCount} Funds?`,
      confirmMessage:
        'Deleting these funds will not delete your recorded transactions or categories.',
      onClick: handleBulkDelete,
    },
  ];

  // Overall Church Fund Summary KPIs (Active Funds)
  const overallTotals = useMemo(() => {
    const activeStats = fundStatsList.filter(s => !s.fund.isArchived);
    const totalBalance = activeStats.reduce((sum, s) => sum + s.currentBalance, 0);
    const totalIncome = activeStats.reduce((sum, s) => sum + s.income, 0);
    const totalExpense = activeStats.reduce((sum, s) => sum + s.expense, 0);
    const taxDeductibleIncome = activeStats
      .filter(s => s.fund.isTaxDeductible !== false)
      .reduce((sum, s) => sum + s.income, 0);
    return {
      totalBalance,
      totalIncome,
      totalExpense,
      taxDeductibleIncome,
      activeCount: activeStats.length,
    };
  }, [fundStatsList]);

  const activeViewingStats = useMemo(() => {
    if (!selectedFundId) return null;
    return fundStatsList.find(s => s.fund.id === selectedFundId) || null;
  }, [selectedFundId, fundStatsList]);

  // Handlers for Create / Edit Fund
  const openCreateFundModal = () => {
    setEditingFund(null);
    setFundName('');
    setFundDescription('');
    setFundColor('emerald');
    setFundIsTaxDeductible(true);
    setFundIsDefault(hydratedFunds.filter(f => !f.isArchived).length === 0);
    setFundBankAccountId('');
    setIsFundBankDropdownOpen(false);
    setSelectedCategories([]);
    setFundFormError('');
    setIsFundModalOpen(true);
  };

  const openEditFundModal = (fund: Fund) => {
    setEditingFund(fund);
    setFundName(fund.name);
    setFundDescription(fund.description || '');
    setFundColor(fund.color || 'emerald');
    setFundIsTaxDeductible(fund.isTaxDeductible !== false);
    setFundIsDefault(Boolean(fund.isDefault));
    setFundBankAccountId(fund.bankAccountId || '');
    setIsFundBankDropdownOpen(false);
    setSelectedCategories([...(fund.connectedCategories || [])]);
    setFundFormError('');
    setIsFundModalOpen(true);
  };

  const toggleCategorySelection = (catName: string) => {
    const otherOwner = hydratedFunds.find(
      f =>
        f.id !== editingFund?.id &&
        !f.isArchived &&
        (f.connectedCategories || []).some(
          c => c.toLowerCase() === catName.toLowerCase()
        )
    );
    if (otherOwner) return;

    setSelectedCategories(prev => {
      const exists = prev.some(c => c.toLowerCase() === catName.toLowerCase());
      if (exists) {
        return prev.filter(c => c.toLowerCase() !== catName.toLowerCase());
      }
      return [...prev, catName];
    });
  };

  const handleSaveFund = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fundName.trim();
    if (!trimmedName) {
      setFundFormError('Please enter a fund name.');
      return;
    }

    const duplicate = hydratedFunds.some(
      f =>
        f.id !== editingFund?.id &&
        f.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      setFundFormError(`A fund named "${trimmedName}" already exists.`);
      return;
    }

    const selectedLowerSet = new Set(selectedCategories.map(c => c.toLowerCase()));

    const payload: Omit<Fund, 'id'> = {
      name: trimmedName,
      description: fundDescription.trim(),
      color: fundColor,
      connectedCategories: selectedCategories,
      bankAccountId: fundBankAccountId || undefined,
      isTaxDeductible: fundIsTaxDeductible,
      isDefault: fundIsDefault,
    };

    if (onSaveAllFunds) {
      if (editingFund) {
        const nextFunds = hydratedFunds.map(f => {
          if (f.id === editingFund.id) {
            return {
              ...editingFund,
              ...payload,
            };
          }
          return {
            ...f,
            ...(fundIsDefault ? { isDefault: false } : {}),
            connectedCategories: (f.connectedCategories || []).filter(
              c => !selectedLowerSet.has(c.toLowerCase())
            ),
          };
        });
        onSaveAllFunds(nextFunds);
      } else {
        const newFund: Fund = {
          ...payload,
          id: `fund_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        };
        const cleanedExisting = hydratedFunds.map(f => ({
          ...f,
          ...(fundIsDefault ? { isDefault: false } : {}),
          connectedCategories: (f.connectedCategories || []).filter(
            c => !selectedLowerSet.has(c.toLowerCase())
          ),
        }));
        onSaveAllFunds([...cleanedExisting, newFund]);
      }
    } else {
      // Fallback to individual handlers
      if (editingFund) {
        onUpdateFund({
          ...editingFund,
          ...payload,
        });
      } else {
        onAddFund(payload);
      }
    }

    setIsFundModalOpen(false);
    setEditingFund(null);
  };

  // Handlers for Inter-Fund Transfer
  const openTransferModal = (defaultFromId?: string) => {
    const activeFunds = hydratedFunds.filter(f => !f.isArchived);
    const first = defaultFromId || activeFunds[0]?.id || '';
    const second = activeFunds.find(f => f.id !== first)?.id || '';
    setFromFundId(first);
    setToFundId(second);
    setTransferAmount('');
    setTransferDate(new Date().toISOString().split('T')[0]);
    setTransferDescription('');
    setTransferError('');
    setIsTransferModalOpen(true);
  };

  const handleSaveTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromFundId || !toFundId) {
      setTransferError('Please select both source and destination funds.');
      return;
    }
    if (fromFundId === toFundId) {
      setTransferError('Source and destination funds must be different.');
      return;
    }
    const amt = parseFloat(transferAmount || '0');
    if (!amt || amt <= 0) {
      setTransferError('Please enter a valid transfer amount greater than 0.');
      return;
    }

    onAddTransfer({
      fromFundId,
      toFundId,
      amount: amt,
      date: transferDate,
      description: transferDescription.trim() || 'Inter-fund balance transfer',
      createdAt: new Date().toISOString(),
    });

    setTransferAmount('');
    setTransferDescription('');
    setTransferError('');
  };

  const getFundMenuItems = (stats: FundComputedStats): ActionMenuItem[] => {
    const { fund } = stats;
    return [
      {
        label: 'Transfer Funds',
        icon: ArrowLeftRight,
        onClick: () => openTransferModal(fund.id),
      },
      {
        label: 'Edit Fund & Categories',
        icon: Edit,
        onClick: () => openEditFundModal(fund),
      },
      {
        label: fund.isArchived ? 'Restore Fund' : 'Archive Fund',
        icon: fund.isArchived ? RotateCcw : Archive,
        onClick: () =>
          onUpdateFund({
            ...fund,
            isArchived: !fund.isArchived,
            archivedAt: !fund.isArchived ? new Date().toISOString() : undefined,
          }),
      },
      {
        label: 'Delete Fund',
        icon: Trash2,
        variant: 'danger',
        onClick: () => setDeleteTargetFund(fund),
      },
    ];
  };

  const activeFundTransferOptions = useMemo(
    () =>
      hydratedFunds
        .filter(f => !f.isArchived)
        .map(f => ({
          value: f.id,
          label: f.name,
        })),
    [hydratedFunds]
  );

  const sortedAllTransfers = useMemo(
    () =>
      [...fundTransfers].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [fundTransfers]
  );

  const paginatedAllTransfers = useMemo(() => {
    const start = (transfersPage - 1) * PAGE_SIZE;
    return sortedAllTransfers.slice(start, start + PAGE_SIZE);
  }, [sortedAllTransfers, transfersPage]);

  return (
    <div className="space-y-4 sm:space-y-6 pb-24">
      {/* Header Row */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            {archiveMode === 'ARCHIVED' ? 'Archived Funds' : 'Funds'}
          </h2>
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
            title="Search funds or connected categories"
            className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 ${
              isSearchOpen || Boolean(searchTerm)
                ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-sm'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => openTransferModal()}
            className="hidden sm:flex h-9 px-3 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-800 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-bold items-center gap-1.5 transition-colors shrink-0"
            title="Transfer balance between funds"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Transfer</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setArchiveMode(prev => (prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'))
            }
            className={`hidden sm:flex h-9 px-2.5 rounded-xl border text-xs font-semibold items-center gap-1.5 transition-all shrink-0 ${
              archiveMode === 'ARCHIVED'
                ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-sm'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>
              {archiveMode === 'ARCHIVED'
                ? `Archived (${archivedFundsCount})`
                : 'Archive'}
            </span>
          </button>

          {viewMode === 'TITLE' && (
            <ColumnSelector
              columns={FUND_COLUMNS}
              visibleColumns={visibleColumns}
              onChange={setVisibleColumns}
              storageKey="funds_v2"
            />
          )}

          <ViewSwitcher
            viewMode={viewMode}
            onChange={setViewMode}
            layoutId="fundsViewMode"
          />

          <BulkToolbarControls
            totalCount={filteredFundStats.length}
            selectedCount={bulk.selectedCount}
            allSelected={bulk.allSelected}
            isSelectionMode={bulk.isSelectionMode}
            onToggleSelectAll={bulk.toggleSelectAll}
            onClearSelection={bulk.clearSelection}
          />

          <button
            type="button"
            onClick={openCreateFundModal}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Fund</span>
          </button>

          <MobileHeaderMenu
            archiveMode={archiveMode}
            onToggleArchive={() =>
              setArchiveMode(prev => (prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'))
            }
            archivedCount={archivedFundsCount}
            columns={FUND_COLUMNS}
            visibleColumns={visibleColumns}
            onChangeColumns={setVisibleColumns}
            showColumns={viewMode === 'TITLE'}
            storageKey="funds_v2"
            extraItems={[
              {
                id: 'transfer',
                label: 'Transfer Between Funds',
                icon: ArrowLeftRight,
                variant: 'emerald',
                onClick: () => openTransferModal(),
              },
            ]}
          />
        </PageTopActions>
      </div>

      {/* Expandable Search Input */}
      {(isSearchOpen || Boolean(searchTerm)) && (
        <div className="relative animate-fade-in">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-velaza-400" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search fund name or connected category..."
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
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Simple Summary KPI Strip + Tax-Deductible Filter Bar */}
      {archiveMode === 'ACTIVE' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl p-3.5 sm:p-4 border border-velaza-200 dark:border-neutral-800 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                Net Fund Balance
              </p>
              <p className="text-base sm:text-xl font-extrabold font-mono tabular-nums text-velaza-900 dark:text-white mt-1">
                {currencySymbol}
                {overallTotals.totalBalance.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-velaza-400 dark:text-slate-500 mt-0.5">
                Across {overallTotals.activeCount} active funds
              </p>
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-2xl p-3.5 sm:p-4 border border-velaza-200 dark:border-neutral-800 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Total Fund Income
              </p>
              <p className="text-base sm:text-xl font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
                +{currencySymbol}
                {overallTotals.totalIncome.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-velaza-400 dark:text-slate-500 mt-0.5">
                From connected categories
              </p>
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-2xl p-3.5 sm:p-4 border border-velaza-200 dark:border-neutral-800 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                Total Fund Expenses
              </p>
              <p className="text-base sm:text-xl font-extrabold font-mono tabular-nums text-red-600 dark:text-red-400 mt-1">
                -{currencySymbol}
                {overallTotals.totalExpense.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-velaza-400 dark:text-slate-500 mt-0.5">
                Ministry &amp; operational spend
              </p>
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-2xl p-3.5 sm:p-4 border border-velaza-200 dark:border-neutral-800 shadow-xs">
              <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Tax-Deductible Giving</span>
              </p>
              <p className="text-base sm:text-xl font-extrabold font-mono tabular-nums text-velaza-900 dark:text-white mt-1">
                {currencySymbol}
                {overallTotals.taxDeductibleIncome.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-velaza-400 dark:text-slate-500 mt-0.5">
                Eligible for donor statements
              </p>
            </div>
          </div>

          {/* Segmented Tax-Deductible Filter */}
          <div className="grid grid-cols-3 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full gap-1">
            {(
              [
                { id: 'ALL', label: 'All Funds' },
                { id: 'TAX_DEDUCTIBLE', label: 'Tax-Deductible' },
                { id: 'NON_DEDUCTIBLE', label: 'Non-Deductible' },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTaxFilter(tab.id)}
                className={`w-full py-2 sm:py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center justify-center touch-manipulation cursor-pointer ${
                  taxFilter === tab.id
                    ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                    : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Fund List / Cards */}
      {filteredFundStats.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-10 text-center border border-velaza-200 dark:border-neutral-800">
          <Landmark className="w-9 h-9 text-velaza-300 dark:text-neutral-700 mx-auto mb-2.5" />
          <p className="text-sm font-bold text-velaza-800 dark:text-slate-200">
            {archiveMode === 'ARCHIVED'
              ? 'No archived funds'
              : 'No matching church funds'}
          </p>
          <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
            Tap the + button in the bottom-right to create a fund and connect categories.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 1. LIST TABLE VIEW (TITLE) */}
          {viewMode === 'TITLE' && (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs overflow-visible">
              <div className="overflow-x-auto rounded-2xl">
                <table className="w-full text-xs sm:text-sm text-left border-collapse">
                  <thead className="text-[11px] uppercase text-velaza-500 dark:text-slate-400 bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-800">
                    <tr>
                      <th className="w-10 px-3 py-3.5 text-center">
                        <BulkCheckbox
                          checked={bulk.allSelected}
                          indeterminate={bulk.someSelected}
                          onChange={() => bulk.toggleSelectAll()}
                          alwaysVisible
                          ariaLabel="Select all funds"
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
                                className="px-4 py-3.5 font-bold whitespace-nowrap"
                              >
                                Fund Name
                              </DraggableTableHeader>
                            );
                          case 'categories':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                className="px-4 py-3.5 font-bold whitespace-nowrap"
                              >
                                Connected Categories
                              </DraggableTableHeader>
                            );
                          case 'tax':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                className="px-4 py-3.5 font-bold whitespace-nowrap"
                              >
                                Tax Status
                              </DraggableTableHeader>
                            );
                          case 'income':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                className="px-4 py-3.5 text-right font-bold text-emerald-600 dark:text-emerald-400 whitespace-nowrap"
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
                                className="px-4 py-3.5 text-right font-bold text-red-600 dark:text-red-400 whitespace-nowrap"
                              >
                                Expenses
                              </DraggableTableHeader>
                            );
                          case 'transfers':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                className="px-4 py-3.5 text-right font-bold whitespace-nowrap"
                              >
                                Net Transfers
                              </DraggableTableHeader>
                            );
                          case 'balance':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                className="px-4 py-3.5 text-right font-bold whitespace-nowrap"
                              >
                                Net Balance
                              </DraggableTableHeader>
                            );
                          case 'options':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                className="px-4 py-3.5 text-right font-bold whitespace-nowrap"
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
                    {paginatedFundStats.map(stats => {
                      const { fund } = stats;
                      const preset = getFundColorPreset(fund.color);
                      const isSelected = bulk.isSelected(fund.id);
                      const selProps = bulk.getItemSelectionProps(fund.id);
                      return (
                        <tr
                          key={fund.id}
                          onTouchStart={selProps.onTouchStart}
                          onTouchMove={selProps.onTouchMove}
                          onTouchEnd={selProps.onTouchEnd}
                          onClick={e => {
                            if (selProps.handleRowClick(e)) return;
                            setSelectedFundId(fund.id);
                            setDetailTab('CATEGORIES');
                            setDetailPage(1);
                          }}
                          className={`transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/40'
                              : 'hover:bg-velaza-50 dark:hover:bg-neutral-800/60'
                          }`}
                        >
                          <td
                            className="w-10 px-3 py-4 align-middle text-center"
                            onClick={e => e.stopPropagation()}
                          >
                            <BulkCheckbox
                              checked={isSelected}
                              onChange={() => bulk.toggleOne(fund.id)}
                              isSelectionMode={bulk.isSelectionMode}
                              ariaLabel={`Select ${fund.name}`}
                            />
                          </td>
                          {visibleColumns.map(colId => {
                            switch (colId) {
                              case 'name':
                                return (
                                  <td key={colId} className="px-4 py-4 align-middle max-w-[260px]">
                                    <div className="flex items-center gap-2.5">
                                      <span
                                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${preset.dot}`}
                                      />
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="font-bold text-velaza-900 dark:text-white">
                                            {fund.name}
                                          </span>
                                          {fund.isDefault && (
                                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                              · Main
                                            </span>
                                          )}
                                        </div>
                                        {fund.description && (
                                          <p className="text-[11px] text-velaza-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                            {fund.description}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                );
                              case 'categories':
                                return (
                                  <td
                                    key={colId}
                                    className="px-4 py-4 align-middle text-xs text-velaza-600 dark:text-slate-300 max-w-[280px]"
                                  >
                                    {stats.connectedCategories.length > 0 ? (
                                      <div className="line-clamp-2 leading-snug">
                                        {stats.connectedCategories.join(' · ')}
                                      </div>
                                    ) : (
                                      <span className="text-velaza-400 dark:text-slate-500 italic">
                                        No categories connected
                                      </span>
                                    )}
                                  </td>
                                );
                              case 'tax':
                                return (
                                  <td
                                    key={colId}
                                    className="px-4 py-4 align-middle whitespace-nowrap text-xs"
                                  >
                                    {fund.isTaxDeductible !== false ? (
                                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                        <span>Tax-Deductible</span>
                                      </span>
                                    ) : (
                                      <span className="text-velaza-500 dark:text-slate-400">
                                        Non-Deductible
                                      </span>
                                    )}
                                  </td>
                                );
                              case 'income':
                                return (
                                  <td
                                    key={colId}
                                    className="px-4 py-4 align-middle text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap"
                                  >
                                    +{currencySymbol}
                                    {stats.income.toLocaleString('en-IN')}
                                  </td>
                                );
                              case 'expense':
                                return (
                                  <td
                                    key={colId}
                                    className="px-4 py-4 align-middle text-right font-mono tabular-nums font-semibold text-red-600 dark:text-red-400 whitespace-nowrap"
                                  >
                                    -{currencySymbol}
                                    {stats.expense.toLocaleString('en-IN')}
                                  </td>
                                );
                              case 'transfers':
                                return (
                                  <td
                                    key={colId}
                                    className={`px-4 py-4 align-middle text-right font-mono tabular-nums whitespace-nowrap ${
                                      stats.netTransfers > 0
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : stats.netTransfers < 0
                                        ? 'text-red-600 dark:text-red-400'
                                        : 'text-velaza-400 dark:text-slate-500'
                                    }`}
                                  >
                                    {stats.netTransfers === 0
                                      ? '—'
                                      : `${stats.netTransfers > 0 ? '+' : '-'}${currencySymbol}${Math.abs(
                                          stats.netTransfers
                                        ).toLocaleString('en-IN')}`}
                                  </td>
                                );
                              case 'balance':
                                return (
                                  <td
                                    key={colId}
                                    className={`px-4 py-4 align-middle text-right font-extrabold font-mono tabular-nums whitespace-nowrap ${
                                      stats.currentBalance < 0
                                        ? 'text-red-600 dark:text-red-400'
                                        : 'text-velaza-900 dark:text-white'
                                    }`}
                                  >
                                    {currencySymbol}
                                    {stats.currentBalance.toLocaleString('en-IN')}
                                  </td>
                                );
                              case 'options':
                                return (
                                  <td
                                    key={colId}
                                    className="px-4 py-4 align-middle text-right whitespace-nowrap"
                                    onClick={e => e.stopPropagation()}
                                  >
                                    <ActionMenu items={getFundMenuItems(stats)} />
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

          {/* 2. COMPACT CARDS VIEW (SMALL) */}
          {viewMode === 'SMALL' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {paginatedFundStats.map(stats => {
                const { fund } = stats;
                const preset = getFundColorPreset(fund.color);
                const isSelected = bulk.isSelected(fund.id);
                const selProps = bulk.getItemSelectionProps(fund.id);
                return (
                  <div
                    key={fund.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      setSelectedFundId(fund.id);
                      setDetailTab('CATEGORIES');
                      setDetailPage(1);
                    }}
                    className={`bg-white dark:bg-neutral-900 rounded-2xl p-4 border shadow-xs transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <BulkCheckbox
                          checked={isSelected}
                          onChange={() => bulk.toggleOne(fund.id)}
                          isSelectionMode={bulk.isSelectionMode}
                          className="mt-0.5"
                          ariaLabel={`Select ${fund.name}`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${preset.dot}`} />
                            <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                              {fund.name}
                            </h4>
                          </div>
                          <p className="text-[11px] text-velaza-500 dark:text-slate-400 mt-1 line-clamp-1">
                            {stats.connectedCategories.length > 0
                              ? stats.connectedCategories.join(' · ')
                              : 'No connected categories'}
                          </p>
                        </div>
                      </div>
                      <div onClick={e => e.stopPropagation()} className="shrink-0">
                        <ActionMenu items={getFundMenuItems(stats)} />
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800 flex items-baseline justify-between gap-2">
                      <span className="text-[11px] text-velaza-500 dark:text-slate-400">
                        {fund.isTaxDeductible !== false ? 'Tax-Deductible' : 'Non-Deductible'}
                      </span>
                      <span
                        className={`text-sm sm:text-base font-extrabold font-mono tabular-nums ${
                          stats.currentBalance < 0
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-velaza-900 dark:text-white'
                        }`}
                      >
                        {currencySymbol}
                        {stats.currentBalance.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 3. -INSPIRED FUND CARDS VIEW (MEDIUM) */}
          {viewMode === 'MEDIUM' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {paginatedFundStats.map(stats => {
                const { fund } = stats;
                const preset = getFundColorPreset(fund.color);
                const isSelected = bulk.isSelected(fund.id);
                const selProps = bulk.getItemSelectionProps(fund.id);

                return (
                  <div
                    key={fund.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      setSelectedFundId(fund.id);
                      setDetailTab('CATEGORIES');
                      setDetailPage(1);
                    }}
                    className={`bg-white dark:bg-neutral-900 rounded-2xl p-5 border shadow-xs transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    {/* Top Row: Name + Tax-Deductible Indicator + Balance */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <BulkCheckbox
                          checked={isSelected}
                          onChange={() => bulk.toggleOne(fund.id)}
                          isSelectionMode={bulk.isSelectionMode}
                          className="mt-2"
                          ariaLabel={`Select ${fund.name}`}
                        />
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${preset.iconBg}`}
                        >
                          <Landmark className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                              {fund.name}
                            </h3>
                            <span className="text-[11px] font-semibold text-velaza-500 dark:text-slate-400">
                              ·{' '}
                              {fund.isTaxDeductible !== false
                                ? 'Tax-Deductible'
                                : 'Non-Deductible'}
                            </span>
                          </div>
                          {fund.description && (
                            <p className="text-xs text-velaza-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                              {fund.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="text-right mr-1">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500">
                            Net Balance
                          </span>
                          <span
                            className={`text-base sm:text-lg font-extrabold font-mono tabular-nums ${
                              stats.currentBalance < 0
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-velaza-900 dark:text-white'
                            }`}
                          >
                            {currencySymbol}
                            {stats.currentBalance.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div onClick={e => e.stopPropagation()}>
                          <ActionMenu items={getFundMenuItems(stats)} />
                        </div>
                      </div>
                    </div>

                    {/* Connected Sub-Categories Line */}
                    <div className="text-xs text-velaza-600 dark:text-slate-300 bg-velaza-50/70 dark:bg-neutral-800/50 rounded-xl px-3 py-2 border border-velaza-100 dark:border-neutral-800">
                      <span className="font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider text-[10px] block mb-0.5">
                        Connected Categories ({stats.connectedCategories.length})
                      </span>
                      {stats.connectedCategories.length > 0 ? (
                        <p className="line-clamp-2 leading-relaxed">
                          {stats.connectedCategories.join(' · ')}
                        </p>
                      ) : (
                        <p className="italic text-velaza-400 dark:text-slate-500">
                          No categories connected yet — click Edit to connect categories
                        </p>
                      )}
                    </div>

                    {/* Income, Expense, and Net Transfers Breakdown */}
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800 text-xs">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500 block">
                          Income
                        </span>
                        <span className="font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          +{currencySymbol}
                          {stats.income.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500 block">
                          Expenses
                        </span>
                        <span className="font-bold font-mono tabular-nums text-red-600 dark:text-red-400">
                          -{currencySymbol}
                          {stats.expense.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500 block">
                          Transfers
                        </span>
                        <span className="font-bold font-mono tabular-nums text-velaza-700 dark:text-slate-300">
                          {stats.netTransfers === 0
                            ? `${currencySymbol}0`
                            : `${stats.netTransfers > 0 ? '+' : '-'}${currencySymbol}${Math.abs(
                                stats.netTransfers
                              ).toLocaleString('en-IN')}`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <ListPagination
            currentPage={currentPage}
            totalItems={filteredFundStats.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* --- FUND DETAIL MODAL (Category Breakdown, Transactions & Transfers) --- */}
      <SwipeableBottomSheet
        isOpen={Boolean(activeViewingStats)}
        onClose={() => setSelectedFundId(null)}
        maxWidthClass="sm:max-w-3xl"
        variant="overview"
      >
        {activeViewingStats && (
          <div className="flex flex-col max-h-[85vh]">
            <div className="p-4 sm:p-5 bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-100 dark:border-neutral-800 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`w-3 h-3 rounded-full ${
                      getFundColorPreset(activeViewingStats.fund.color).dot
                    }`}
                  />
                  <h3 className="text-base sm:text-xl font-bold text-velaza-900 dark:text-white">
                    {activeViewingStats.fund.name}
                  </h3>
                  <span className="text-xs font-semibold text-velaza-500 dark:text-slate-400">
                    ·{' '}
                    {activeViewingStats.fund.isTaxDeductible !== false
                      ? 'Tax-Deductible Fund'
                      : 'Non-Deductible Fund'}
                  </span>
                </div>
                {activeViewingStats.fund.description && (
                  <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
                    {activeViewingStats.fund.description}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditFundModal(activeViewingStats.fund)}
                  className="px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-800 dark:text-slate-200 hover:bg-velaza-100 dark:hover:bg-neutral-700 flex items-center gap-1.5"
                >
                  <Edit className="w-3.5 h-3.5" />
                  <span>Edit Fund</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedFundId(null)}
                  className="p-1.5 rounded-full hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Summary KPI Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4 bg-white dark:bg-neutral-900 border-b border-velaza-100 dark:border-neutral-800 shrink-0">
              <div className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-800/70">
                <span className="text-[10px] font-bold uppercase text-velaza-400 block">
                  Net Balance
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-velaza-900 dark:text-white">
                  {currencySymbol}
                  {activeViewingStats.currentBalance.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30">
                <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
                  Total Income
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                  +{currencySymbol}
                  {activeViewingStats.income.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-red-50/70 dark:bg-red-950/30">
                <span className="text-[10px] font-bold uppercase text-red-700 dark:text-red-400 block">
                  Total Expenses
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-red-600 dark:text-red-400">
                  -{currencySymbol}
                  {activeViewingStats.expense.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-800/70">
                <span className="text-[10px] font-bold uppercase text-velaza-400 block">
                  Net Transfers
                </span>
                <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-velaza-900 dark:text-white">
                  {activeViewingStats.netTransfers === 0
                    ? `${currencySymbol}0`
                    : `${activeViewingStats.netTransfers > 0 ? '+' : '-'}${currencySymbol}${Math.abs(
                        activeViewingStats.netTransfers
                      ).toLocaleString('en-IN')}`}
                </span>
              </div>
            </div>

            {/* Sub-Tabs: Connected Categories | Transactions | Transfers */}
            <div className="px-4 pt-3 bg-white dark:bg-neutral-900 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setDetailTab('CATEGORIES');
                    setDetailPage(1);
                  }}
                  className={`pb-2.5 text-xs font-bold border-b-2 transition-colors ${
                    detailTab === 'CATEGORIES'
                      ? 'border-velaza-800 dark:border-emerald-500 text-velaza-900 dark:text-white'
                      : 'border-transparent text-velaza-400 hover:text-velaza-700'
                  }`}
                >
                  Connected Categories ({activeViewingStats.categoryBreakdown.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDetailTab('TRANSACTIONS');
                    setDetailPage(1);
                  }}
                  className={`pb-2.5 text-xs font-bold border-b-2 transition-colors ${
                    detailTab === 'TRANSACTIONS'
                      ? 'border-velaza-800 dark:border-emerald-500 text-velaza-900 dark:text-white'
                      : 'border-transparent text-velaza-400 hover:text-velaza-700'
                  }`}
                >
                  Transactions ({activeViewingStats.fundTransactions.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDetailTab('TRANSFERS');
                    setDetailPage(1);
                  }}
                  className={`pb-2.5 text-xs font-bold border-b-2 transition-colors ${
                    detailTab === 'TRANSFERS'
                      ? 'border-velaza-800 dark:border-emerald-500 text-velaza-900 dark:text-white'
                      : 'border-transparent text-velaza-400 hover:text-velaza-700'
                  }`}
                >
                  Transfers ({activeViewingStats.fundTransfersList.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const id = activeViewingStats.fund.id;
                  setSelectedFundId(null);
                  openTransferModal(id);
                }}
                className="mb-2 px-2.5 py-1.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Transfer</span>
              </button>
            </div>

            {/* Tab Content */}
            <div className="flex-1 overflow-y-auto bg-white dark:bg-neutral-900 custom-scrollbar">
              {detailTab === 'CATEGORIES' && (
                <div>
                  {activeViewingStats.categoryBreakdown.length === 0 ? (
                    <div className="p-8 text-center text-xs text-velaza-400">
                      <p>No categories are connected to this fund yet.</p>
                      <button
                        type="button"
                        onClick={() => openEditFundModal(activeViewingStats.fund)}
                        className="mt-3 px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white font-bold text-xs"
                      >
                        Connect Categories
                      </button>
                    </div>
                  ) : (
                    <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                      {activeViewingStats.categoryBreakdown.map(cat => {
                        const isInc = cat.type === TransactionType.INCOME;
                        return (
                          <div
                            key={`${cat.type}-${cat.name}`}
                            className="px-4 py-3.5 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                  isInc
                                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                                    : 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                                }`}
                              >
                                {isInc ? (
                                  <ArrowDownLeft className="w-4 h-4" />
                                ) : (
                                  <ArrowUpRight className="w-4 h-4" />
                                )}
                              </div>
                              <div>
                                <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                                  {cat.name}
                                </p>
                                <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                                  {isInc ? 'Income Category' : 'Expense Category'} ·{' '}
                                  {cat.txCount} {cat.txCount === 1 ? 'record' : 'records'}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`font-extrabold font-mono tabular-nums text-xs sm:text-sm ${
                                isInc
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {isInc ? '+' : '-'}
                              {currencySymbol}
                              {cat.amount.toLocaleString('en-IN')}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {detailTab === 'TRANSACTIONS' && (
                <div>
                  {activeViewingStats.fundTransactions.length === 0 ? (
                    <div className="p-8 text-center text-xs text-velaza-400">
                      No transactions recorded under this fund&apos;s categories yet.
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                        {activeViewingStats.fundTransactions
                          .slice((detailPage - 1) * PAGE_SIZE, detailPage * PAGE_SIZE)
                          .map(tx => {
                            const isInc = tx.type === TransactionType.INCOME;
                            const party = isInc
                              ? members.find(m => m.id === tx.memberId)?.name || 'Anonymous'
                              : tx.payee || tx.category;
                            return (
                              <div
                                key={tx.id}
                                className="px-4 py-3 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                                    {party}
                                  </p>
                                  <p className="text-[11px] text-velaza-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                                    <span className="font-mono">
                                      {new Date(tx.date).toLocaleDateString()}
                                    </span>
                                    <span>·</span>
                                    <span>{tx.category}</span>
                                    <span>·</span>
                                    <span>{tx.paymentMethod}</span>
                                  </p>
                                </div>
                                <span
                                  className={`font-extrabold font-mono tabular-nums text-xs sm:text-sm shrink-0 ${
                                    isInc
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-red-600 dark:text-red-400'
                                  }`}
                                >
                                  {isInc ? '+' : '-'}
                                  {currencySymbol}
                                  {tx.amount.toLocaleString('en-IN')}
                                </span>
                              </div>
                            );
                          })}
                      </div>
                      <ListPagination
                        currentPage={detailPage}
                        totalItems={activeViewingStats.fundTransactions.length}
                        pageSize={PAGE_SIZE}
                        onPageChange={setDetailPage}
                      />
                    </>
                  )}
                </div>
              )}

              {detailTab === 'TRANSFERS' && (
                <div>
                  {activeViewingStats.fundTransfersList.length === 0 ? (
                    <div className="p-8 text-center text-xs text-velaza-400">
                      No inter-fund transfers for this fund yet.
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                        {activeViewingStats.fundTransfersList
                          .slice((detailPage - 1) * PAGE_SIZE, detailPage * PAGE_SIZE)
                          .map(tr => {
                            const isIncoming = tr.toFundId === activeViewingStats.fund.id;
                            const otherFundName =
                              hydratedFunds.find(
                                f => f.id === (isIncoming ? tr.fromFundId : tr.toFundId)
                              )?.name || 'Other Fund';
                            return (
                              <div
                                key={tr.id}
                                className="px-4 py-3 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                                    {isIncoming
                                      ? `Transferred from ${otherFundName}`
                                      : `Transferred to ${otherFundName}`}
                                  </p>
                                  <p className="text-[11px] text-velaza-500 dark:text-slate-400 font-mono">
                                    {new Date(tr.date).toLocaleDateString()} ·{' '}
                                    {tr.description || 'Fund transfer'}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span
                                    className={`font-extrabold font-mono tabular-nums text-xs sm:text-sm ${
                                      isIncoming
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-red-600 dark:text-red-400'
                                    }`}
                                  >
                                    {isIncoming ? '+' : '-'}
                                    {currencySymbol}
                                    {tr.amount.toLocaleString('en-IN')}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteTransfer(tr.id)}
                                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                                    title="Delete transfer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                      <ListPagination
                        currentPage={detailPage}
                        totalItems={activeViewingStats.fundTransfersList.length}
                        pageSize={PAGE_SIZE}
                        onPageChange={setDetailPage}
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </SwipeableBottomSheet>

      {/* --- CREATE / EDIT FUND MODAL (With Connected Categories Checklist & Tax-Deductible Toggle) --- */}
      <SwipeableBottomSheet
        isOpen={isFundModalOpen}
        onClose={() => setIsFundModalOpen(false)}
        maxWidthClass="sm:max-w-lg"
      >
        <div className="px-4 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400 flex items-center justify-center">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white">
                {editingFund ? 'Edit Church Fund' : 'Create Church Fund'}
              </h3>
              <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                Connect income &amp; expense categories under this main fund
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsFundModalOpen(false)}
            className="p-1.5 rounded-full hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSaveFund}
          className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 min-h-0 sm:max-h-[80vh] custom-scrollbar"
        >
          {fundFormError && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400">
              {fundFormError}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
              Fund Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={fundName}
              onChange={e => {
                setFundName(e.target.value);
                setFundFormError('');
              }}
              placeholder="e.g. General Fund, Missions Fund, Building Fund"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-velaza-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              value={fundDescription}
              onChange={e => setFundDescription(e.target.value)}
              placeholder="Short description of this fund's purpose"
              className="w-full px-3.5 py-2 text-xs sm:text-sm bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-velaza-500"
            />
          </div>

          {/* Color Swatch Picker */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1.5">
              Fund Color
            </label>
            <div className="flex flex-wrap gap-2">
              {FUND_COLOR_PALETTE.map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFundColor(c.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                    fundColor === c.id
                      ? 'border-velaza-800 dark:border-white bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-xs'
                      : 'border-velaza-200 dark:border-neutral-800 text-velaza-600 dark:text-slate-400'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${c.dot}`} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tax-Deductible Toggle  */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-velaza-50 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-700">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-velaza-900 dark:text-white">
                  Tax-Deductible Contributions
                </p>
                <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                  Include gifts to this fund in tax-deductible member statements
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={fundIsTaxDeductible}
              onClick={() => setFundIsTaxDeductible(prev => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                fundIsTaxDeductible
                  ? 'bg-emerald-600'
                  : 'bg-velaza-200 dark:bg-neutral-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  fundIsTaxDeductible ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Designated Bank Account for Multi-Account Routing */}
          {bankAccounts.filter(a => !a.isArchived && a.accountKind === 'BANK').length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                Designated Bank Account (Multi-Account Routing)
              </label>
              <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                When you have multiple bank accounts (e.g., Account 1 for Tithe/Offering and Account 2 for Missions), UPI/Bank/Check entries in this Fund automatically route to this Bank Account while Cash goes to your Cash Safe.
              </p>

              <button
                type="button"
                onClick={() => setIsFundBankDropdownOpen(prev => !prev)}
                className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {fundBankAccountId ? (
                    <>
                      <BankLogo
                        bankCode={
                          bankAccounts.find(a => a.id === fundBankAccountId)?.bankCode
                        }
                        accountKind="BANK"
                        size="xs"
                      />
                      <span className="truncate">
                        {bankAccounts.find(a => a.id === fundBankAccountId)?.name ||
                          'Selected Bank Account'}
                      </span>
                    </>
                  ) : (
                    <span className="text-velaza-500 dark:text-slate-400">
                      Default (Follow Payment Method&apos;s Connected Account)
                    </span>
                  )}
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-velaza-400 transition-transform shrink-0 ${
                    isFundBankDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {isFundBankDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-1 mt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setFundBankAccountId('');
                          setIsFundBankDropdownOpen(false);
                        }}
                        className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between ${
                          fundBankAccountId === ''
                            ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                            : 'text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <span>Default (Follow Payment Method&apos;s Account)</span>
                        {fundBankAccountId === '' && <Check className="w-3.5 h-3.5" />}
                      </button>

                      {bankAccounts
                        .filter(a => !a.isArchived && a.accountKind === 'BANK')
                        .map(acc => {
                          const isSelected = fundBankAccountId === acc.id;
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() => {
                                setFundBankAccountId(acc.id);
                                setIsFundBankDropdownOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between gap-2 ${
                                isSelected
                                  ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                                  : 'text-velaza-800 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <BankLogo
                                  bankCode={acc.bankCode}
                                  accountKind={acc.accountKind}
                                  size="xs"
                                />
                                <div className="min-w-0">
                                  <p className="truncate">{acc.name}</p>
                                  <p className="text-[10px] opacity-75 truncate">
                                    {acc.bankName}
                                  </p>
                                </div>
                              </div>
                              {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Connected Sub-Categories Checklist */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                Connect Categories to this Fund ({selectedCategories.length} selected)
              </label>
            </div>
            <p className="text-[11px] text-velaza-500 dark:text-slate-400">
              Any income or expense recorded in these categories will automatically go to
              this fund. Categories already connected to another fund are locked.
            </p>

            <div className="border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 space-y-3 bg-velaza-50/40 dark:bg-neutral-900">
              {/* Income Categories */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1.5">
                  Income Categories
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {allAvailableCategories
                    .filter(c => c.type === TransactionType.INCOME)
                    .map(cat => {
                      const isChecked = selectedCategories.some(
                        s => s.toLowerCase() === cat.name.toLowerCase()
                      );
                      const otherOwner = hydratedFunds.find(
                        f =>
                          f.id !== editingFund?.id &&
                          !f.isArchived &&
                          (f.connectedCategories || []).some(
                            c => c.toLowerCase() === cat.name.toLowerCase()
                          )
                      );
                      const isLocked = Boolean(otherOwner) && !isChecked;
                      return (
                        <button
                          key={`inc-${cat.name}`}
                          type="button"
                          disabled={isLocked}
                          onClick={() => toggleCategorySelection(cat.name)}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left text-xs font-semibold transition-all ${
                            isChecked
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                              : isLocked
                              ? 'opacity-55 cursor-not-allowed bg-velaza-100/60 dark:bg-neutral-800/40 border-velaza-200/70 dark:border-neutral-800 text-velaza-400 dark:text-slate-500'
                              : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate">{cat.name}</p>
                            {isLocked && otherOwner && (
                              <p className="text-[10px] text-velaza-400 dark:text-slate-500 truncate">
                                Locked · In {otherOwner.name}
                              </p>
                            )}
                          </div>
                          {isLocked ? (
                            <Lock className="w-3.5 h-3.5 shrink-0 text-velaza-400 dark:text-slate-500" />
                          ) : (
                            <div
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                isChecked
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-velaza-300 dark:border-neutral-600'
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Expense Categories */}
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400 mb-1.5">
                  Expense Categories
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {allAvailableCategories
                    .filter(c => c.type === TransactionType.EXPENSE)
                    .map(cat => {
                      const isChecked = selectedCategories.some(
                        s => s.toLowerCase() === cat.name.toLowerCase()
                      );
                      const otherOwner = hydratedFunds.find(
                        f =>
                          f.id !== editingFund?.id &&
                          !f.isArchived &&
                          (f.connectedCategories || []).some(
                            c => c.toLowerCase() === cat.name.toLowerCase()
                          )
                      );
                      const isLocked = Boolean(otherOwner) && !isChecked;
                      return (
                        <button
                          key={`exp-${cat.name}`}
                          type="button"
                          disabled={isLocked}
                          onClick={() => toggleCategorySelection(cat.name)}
                          className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left text-xs font-semibold transition-all ${
                            isChecked
                              ? 'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-900 dark:text-red-200'
                              : isLocked
                              ? 'opacity-55 cursor-not-allowed bg-velaza-100/60 dark:bg-neutral-800/40 border-velaza-200/70 dark:border-neutral-800 text-velaza-400 dark:text-slate-500'
                              : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate">{cat.name}</p>
                            {isLocked && otherOwner && (
                              <p className="text-[10px] text-velaza-400 dark:text-slate-500 truncate">
                                Locked · In {otherOwner.name}
                              </p>
                            )}
                          </div>
                          {isLocked ? (
                            <Lock className="w-3.5 h-3.5 shrink-0 text-velaza-400 dark:text-slate-500" />
                          ) : (
                            <div
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                isChecked
                                  ? 'bg-red-600 border-red-600 text-white'
                                  : 'border-velaza-300 dark:border-neutral-600'
                              }`}
                            >
                              {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 flex gap-2.5">
            <button
              type="button"
              onClick={() => setIsFundModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm"
            >
              {editingFund ? 'Save Fund' : 'Create Fund'}
            </button>
          </div>
        </form>
      </SwipeableBottomSheet>

      {/* --- INTER-FUND TRANSFER MODAL --- */}
      <SwipeableBottomSheet
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        maxWidthClass="sm:max-w-lg"
      >
        <div className="px-4 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white">
                Transfer Between Funds
              </h3>
              <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                Move balance from one church fund to another
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsTransferModalOpen(false)}
            className="p-1.5 rounded-full hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1 min-h-0 sm:max-h-[80vh] custom-scrollbar">
          <form onSubmit={handleSaveTransfer} className="space-y-3.5">
            {transferError && (
              <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400">
                {transferError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                  From Fund
                </label>
                <CustomSelect
                  value={fromFundId}
                  onChange={setFromFundId}
                  options={activeFundTransferOptions}
                  placeholder="Select source fund"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                  To Fund
                </label>
                <CustomSelect
                  value={toFundId}
                  onChange={setToFundId}
                  options={activeFundTransferOptions}
                  placeholder="Select destination fund"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                  Amount ({currencySymbol})
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={transferAmount}
                  onChange={e => setTransferAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 text-sm font-mono font-bold bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white rounded-xl outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                  Date
                </label>
                <CustomDatePicker value={transferDate} onChange={setTransferDate} />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1">
                Note (Optional)
              </label>
              <input
                type="text"
                value={transferDescription}
                onChange={e => setTransferDescription(e.target.value)}
                placeholder="Reason for fund transfer..."
                className="w-full px-3.5 py-2 text-xs sm:text-sm bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white rounded-xl outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors"
            >
              Record Fund Transfer
            </button>
          </form>

          {/* Recent Transfers History */}
          {sortedAllTransfers.length > 0 && (
            <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                Transfer History ({sortedAllTransfers.length})
              </h4>
              <div className="divide-y divide-velaza-100 dark:divide-neutral-800 border border-velaza-200 dark:border-neutral-800 rounded-xl overflow-hidden">
                {paginatedAllTransfers.map(tr => {
                  const fromName =
                    hydratedFunds.find(f => f.id === tr.fromFundId)?.name || 'Source';
                  const toName =
                    hydratedFunds.find(f => f.id === tr.toFundId)?.name || 'Destination';
                  return (
                    <div
                      key={tr.id}
                      className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs bg-white dark:bg-neutral-900"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-velaza-900 dark:text-white truncate">
                          {fromName} → {toName}
                        </p>
                        <p className="text-[10px] text-velaza-500 dark:text-slate-400 font-mono">
                          {new Date(tr.date).toLocaleDateString()} · {tr.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold font-mono tabular-nums text-velaza-900 dark:text-white">
                          {currencySymbol}
                          {tr.amount.toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteTransfer(tr.id)}
                          className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <ListPagination
                currentPage={transfersPage}
                totalItems={sortedAllTransfers.length}
                pageSize={PAGE_SIZE}
                onPageChange={setTransfersPage}
              />
            </div>
          )}
        </div>
      </SwipeableBottomSheet>

      {/* --- DELETE FUND CONFIRMATION --- */}
      <SwipeableBottomSheet
        isOpen={Boolean(deleteTargetFund)}
        onClose={() => setDeleteTargetFund(null)}
        maxWidthClass="sm:max-w-sm"
        variant="overview"
      >
        {deleteTargetFund && (
          <div className="p-5 text-center space-y-3">
            <div className="w-11 h-11 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center text-red-600 dark:text-red-400 mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                Delete &ldquo;{deleteTargetFund.name}&rdquo;?
              </h3>
              <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
                Deleting this fund will not delete your transactions or categories.
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTargetFund(null)}
                className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteFund(deleteTargetFund.id);
                  if (selectedFundId === deleteTargetFund.id) {
                    setSelectedFundId(null);
                  }
                  setDeleteTargetFund(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </SwipeableBottomSheet>

      {/* Bottom-Right Circular + FAB (Mobile Only) */}
      <div className="sm:hidden fixed bottom-20 right-4 z-50 no-print">
        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          onClick={openCreateFundModal}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xl shadow-velaza-900/40 ring-4 ring-white/85 dark:ring-neutral-900/90 transition-colors"
          title="New Church Fund"
          aria-label="New Church Fund"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </motion.button>
      </div>

      {/* Floating Bulk Action Bar & Modals */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={filteredFundStats.length}
        allSelected={bulk.allSelected}
        itemLabel="fund"
        pluralLabel="funds"
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        actions={bulkActions}
      />

      <BulkEditModal
        isOpen={isBulkEditOpen}
        onClose={() => setIsBulkEditOpen(false)}
        title={`Bulk Edit ${bulk.selectedCount} Funds`}
        subtitle="Update tax-deductible status, designated bank account, or color theme across selected funds."
        selectedCount={bulk.selectedCount}
        fields={[
          {
            key: 'isTaxDeductible',
            label: 'Tax-Deductible Status',
            type: 'select',
            options: [
              { value: 'true', label: 'Tax-Deductible' },
              { value: 'false', label: 'Non-Deductible' },
            ],
          },
          {
            key: 'bankAccountId',
            label: 'Designated Bank Account',
            type: 'select',
            options: [
              { value: '__NONE__', label: 'Default (Follow Payment Method)' },
              ...bankAccounts
                .filter(a => !a.isArchived && a.accountKind === 'BANK')
                .map(a => ({ value: a.id, label: a.name })),
            ],
          },
          {
            key: 'color',
            label: 'Fund Color Theme',
            type: 'select',
            options: FUND_COLOR_PALETTE.map(c => ({ value: c.id, label: c.label })),
          },
        ]}
        onApply={handleBulkEditApply}
      />

      <BulkMultiCreateModal
        isOpen={isBulkCreateOpen}
        onClose={() => setIsBulkCreateOpen(false)}
        title="Multi-Row Rapid Fund Creation"
        subtitle="Create multiple church funds at once"
        submitLabel="Create Funds"
        initialRowCount={3}
        columns={[
          {
            key: 'name',
            label: 'Fund Name',
            type: 'text',
            placeholder: 'e.g. Benevolence Fund, Youth Missions',
            required: true,
          },
          {
            key: 'description',
            label: 'Description',
            type: 'text',
            placeholder: 'Purpose of this fund',
          },
          {
            key: 'isTaxDeductible',
            label: 'Tax Status',
            type: 'select',
            defaultValue: 'true',
            options: [
              { value: 'true', label: 'Tax-Deductible' },
              { value: 'false', label: 'Non-Deductible' },
            ],
          },
          {
            key: 'bankAccountId',
            label: 'Designated Bank',
            type: 'select',
            defaultValue: '',
            options: [
              { value: '', label: 'Default' },
              ...bankAccounts
                .filter(a => !a.isArchived && a.accountKind === 'BANK')
                .map(a => ({ value: a.id, label: a.name })),
            ],
          },
          {
            key: 'color',
            label: 'Color',
            type: 'select',
            defaultValue: 'emerald',
            options: FUND_COLOR_PALETTE.map(c => ({ value: c.id, label: c.label })),
          },
        ]}
        onSubmit={handleBulkMultiCreate}
      />
    </div>
  );
};

export default Funds;
