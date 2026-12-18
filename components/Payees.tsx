import React, { useState, useMemo, useRef } from 'react';
import {
  Payee,
  Transaction,
  TransactionType,
  ExpenseCategory,
  CustomCategory,
} from '../types';
import {
  Building2,
  Phone,
  Mail,
  Plus,
  Search,
  X,
  History,
  Edit,
  Trash2,
  AlertTriangle,
  Tags,
  ArrowUpRight,
  FileText,
  Calendar,
  Archive,
  ArchiveRestore,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ActionMenu from './ActionMenu';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import Filter from './Filter';
import CustomSelect from './CustomSelect';
import { getCategoryColor } from '../constants';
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
  MobileHeaderMenu,
  PageTopActions,
  exportRowsToCsv,
} from './BulkActionSystem';
import { Download } from 'lucide-react';
import PhoneInputWithCountryCode from './PhoneInputWithCountryCode';

const PAGE_SIZE = 20;

const PAYEE_COLUMNS: ColumnOption[] = [
  { id: 'name', label: 'Payee Name' },
  { id: 'category', label: 'Category' },
  { id: 'phone', label: 'Phone' },
  { id: 'payments', label: 'Payments' },
  { id: 'totalPaid', label: 'Total Paid' },
  { id: 'options', label: 'Options' },
];

interface PayeesProps {
  payees: Payee[];
  transactions: Transaction[];
  customCategories?: CustomCategory[];
  deletedDefaultCategories?: string[];
  onAddPayee: (payee: Omit<Payee, 'id'>) => void;
  onUpdatePayee: (payee: Payee, oldName?: string) => void;
  onDeletePayee: (id: string, name?: string) => void;
  onQuickAddExpenseForPayee?: (payeeName: string, defaultCategory?: string) => void;
  currencySymbol: string;
}

interface UnifiedPayeeItem {
  id: string;
  name: string;
  category: string;
  mobile: string;
  email: string;
  notes: string;
  isSavedRecord: boolean;
  isArchived?: boolean;
  archivedAt?: string;
  totalPaid: number;
  txCount: number;
  lastPaidDate: string;
  transactions: Transaction[];
}

const getPayeeBadgeStyle = (name: string) => {
  const styles = [
    'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 border-rose-200 dark:border-rose-900/50',
    'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-900/50',
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50',
    'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400 border-sky-200 dark:border-sky-900/50',
    'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900/50',
    'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-900/50',
    'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400 border-teal-200 dark:border-teal-900/50',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return styles[Math.abs(hash) % styles.length];
};

const Payees: React.FC<PayeesProps> = ({
  payees,
  transactions,
  customCategories = [],
  deletedDefaultCategories = [],
  onAddPayee,
  onUpdatePayee,
  onDeletePayee,
  onQuickAddExpenseForPayee,
  currencySymbol,
}) => {
  const [viewMode, setViewMode] = useState<PageViewMode>('MEDIUM');
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(PAYEE_COLUMNS, 'payees')
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Period filters inside top-right Filter popover
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [archiveMode, setArchiveMode] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [currentPage, setCurrentPage] = useState(1);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayee, setEditingPayee] = useState<UnifiedPayeeItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UnifiedPayeeItem | null>(null);
  const [selectedPayee, setSelectedPayee] = useState<UnifiedPayeeItem | null>(null);
  const [fullScreenPayee, setFullScreenPayee] = useState<UnifiedPayeeItem | null>(
    null
  );
  const isColVisible = (id: string) => visibleColumns.includes(id);

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(ExpenseCategory.UTILITIES);
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');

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

  const expenseCategoryOptions = useMemo(() => {
    const deletedSet = new Set(deletedDefaultCategories.map(d => d.toLowerCase()));
    const defaults = Object.values(ExpenseCategory).filter(
      cat =>
        !deletedSet.has(`${TransactionType.EXPENSE}::${cat}`.toLowerCase()) &&
        !deletedSet.has(cat.toLowerCase())
    );
    const custom = customCategories
      .filter(c => c.type === TransactionType.EXPENSE)
      .map(c => c.name);
    const merged = Array.from(new Set([...defaults, ...custom]));
    return [
      { value: '', label: 'General / Unspecified' },
      ...merged.map(c => ({ value: c, label: c })),
    ];
  }, [customCategories, deletedDefaultCategories]);

  // Filter Expense transactions by selected period
  const filteredExpenses = useMemo(() => {
    return transactions.filter(t => {
      if (t.type !== TransactionType.EXPENSE) return false;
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
  }, [transactions, selectedYear, selectedMonth, startDate, endDate]);

  // Combine saved Payees + any Payee names entered in past Expense transactions
  const unifiedPayees = useMemo<UnifiedPayeeItem[]>(() => {
    const map = new Map<string, UnifiedPayeeItem>();

    // 1. Add explicitly saved Payee records
    payees.forEach(p => {
      const key = p.name.trim().toLowerCase();
      if (!key) return;
      map.set(key, {
        id: p.id,
        name: p.name.trim(),
        category: p.category || '',
        mobile: p.mobile || '',
        email: p.email || '',
        notes: p.notes || '',
        isSavedRecord: true,
        isArchived: p.isArchived,
        archivedAt: p.archivedAt,
        totalPaid: 0,
        txCount: 0,
        lastPaidDate: '',
        transactions: [],
      });
    });

    // 2. Also discover all unique payee names from all-time transactions so previously entered payees are always listed
    transactions.forEach(tx => {
      if (tx.type === TransactionType.EXPENSE && tx.payee && tx.payee.trim()) {
        const cleanName = tx.payee.trim();
        const key = cleanName.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            id: `auto-payee-${key}`,
            name: cleanName,
            category: tx.category || '',
            mobile: '',
            email: '',
            notes: '',
            isSavedRecord: false,
            isArchived: false,
            totalPaid: 0,
            txCount: 0,
            lastPaidDate: '',
            transactions: [],
          });
        } else {
          const existing = map.get(key)!;
          if (!existing.category && tx.category) {
            existing.category = tx.category;
          }
        }
      }
    });

    // 3. Aggregate period stats from filteredExpenses
    filteredExpenses.forEach(tx => {
      if (!tx.payee || !tx.payee.trim()) return;
      const key = tx.payee.trim().toLowerCase();
      const item = map.get(key);
      if (item) {
        item.totalPaid += tx.amount;
        item.txCount += 1;
        item.transactions.push(tx);
        if (!item.lastPaidDate || tx.date > item.lastPaidDate) {
          item.lastPaidDate = tx.date;
        }
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      if (b.totalPaid !== a.totalPaid) return b.totalPaid - a.totalPaid;
      return a.name.localeCompare(b.name);
    });
  }, [payees, transactions, filteredExpenses]);

  const archivedCount = useMemo(
    () => unifiedPayees.filter(p => Boolean(p.isArchived)).length,
    [unifiedPayees]
  );

  const displayedPayees = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return unifiedPayees.filter(p => {
      const isItemArchived = Boolean(p.isArchived);
      if (archiveMode === 'ACTIVE' && isItemArchived) return false;
      if (archiveMode === 'ARCHIVED' && !isItemArchived) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.mobile.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q)
      );
    });
  }, [unifiedPayees, searchTerm, archiveMode]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedYear, selectedMonth, startDate, endDate, archiveMode]);

  const totalPages = Math.max(1, Math.ceil(displayedPayees.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedPayees = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * PAGE_SIZE;
    return displayedPayees.slice(startIdx, startIdx + PAGE_SIZE);
  }, [displayedPayees, safeCurrentPage]);

  const bulk = useBulkSelection(displayedPayees, p => p.id);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [isBulkAddOpen, setIsBulkAddOpen] = useState(false);

  const handleToggleArchivePayee = (item: UnifiedPayeeItem) => {
    const nextArchived = !item.isArchived;
    onUpdatePayee(
      {
        id: item.id,
        name: item.name,
        category: item.category,
        mobile: item.mobile,
        email: item.email,
        notes: item.notes,
        isArchived: nextArchived,
        archivedAt: nextArchived ? new Date().toISOString() : undefined,
      },
      item.name
    );
    if (selectedPayee?.id === item.id) {
      setSelectedPayee(null);
    }
  };

  const openAddModal = () => {
    setEditingPayee(null);
    setName('');
    setCategory(ExpenseCategory.UTILITIES);
    setMobile('');
    setEmail('');
    setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: UnifiedPayeeItem) => {
    setEditingPayee(item);
    setName(item.name);
    setCategory(item.category || '');
    setMobile(item.mobile || '');
    setEmail(item.email || '');
    setNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    if (editingPayee) {
      if (editingPayee.isSavedRecord) {
        onUpdatePayee(
          {
            id: editingPayee.id,
            name: trimmedName,
            category,
            mobile: mobile.trim(),
            email: email.trim(),
            notes: notes.trim(),
          },
          editingPayee.name
        );
      } else {
        // Promote auto-discovered payee to a saved record and rename if needed
        onAddPayee({
          name: trimmedName,
          category,
          mobile: mobile.trim(),
          email: email.trim(),
          notes: notes.trim(),
        });
        if (editingPayee.name !== trimmedName) {
          onUpdatePayee(
            {
              id: editingPayee.id,
              name: trimmedName,
              category,
              mobile: mobile.trim(),
              email: email.trim(),
              notes: notes.trim(),
            },
            editingPayee.name
          );
        }
      }
    } else {
      onAddPayee({
        name: trimmedName,
        category,
        mobile: mobile.trim(),
        email: email.trim(),
        notes: notes.trim(),
      });
    }

    setIsModalOpen(false);
    setEditingPayee(null);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    onDeletePayee(deleteTarget.id, deleteTarget.name);
    if (selectedPayee && selectedPayee.name === deleteTarget.name) {
      setSelectedPayee(null);
    }
    setDeleteTarget(null);
  };

  const getMenuItems = (item: UnifiedPayeeItem) => [
    {
      label: 'View Transactions',
      icon: History,
      onClick: () => setFullScreenPayee(item),
    },
    ...(onQuickAddExpenseForPayee
      ? [
          {
            label: 'Record Expense',
            icon: ArrowUpRight,
            onClick: () => onQuickAddExpenseForPayee(item.name, item.category),
          },
        ]
      : []),
    {
      label: 'Edit Payee',
      icon: Edit,
      onClick: () => openEditModal(item),
    },
    {
      label: item.isArchived ? 'Restore Payee' : 'Archive Payee',
      icon: item.isArchived ? ArchiveRestore : Archive,
      onClick: () => handleToggleArchivePayee(item),
    },
    {
      label: 'Delete Payee',
      icon: Trash2,
      variant: 'danger' as const,
      onClick: () => setDeleteTarget(item),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 pb-24">
      {/* Compact Header: Title Only on left (desktop), Search Icon + Archive + Filter + Columns + 3-View Switcher on right */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="hidden lg:block min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
              {archiveMode === 'ARCHIVED' ? 'Archived Payees' : 'Payees & Vendors'}
            </h2>
            <span className="px-2 py-0.5 bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 text-xs font-semibold rounded-full border border-velaza-200 dark:border-neutral-700 font-mono shrink-0">
              {displayedPayees.length}
            </span>
          </div>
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
            title="Search payees"
            aria-label="Search payees"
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
                ? 'Show Active Payees'
                : `Show Archived Payees (${archivedCount})`
            }
            aria-label="Toggle Archived Payees"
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
            year={selectedYear}
            onYearChange={setSelectedYear}
            yearOptions={yearOptions}
            month={selectedMonth}
            onMonthChange={setSelectedMonth}
            startDate={startDate}
            onStartDateChange={setStartDate}
            endDate={endDate}
            onEndDateChange={setEndDate}
          />

          {viewMode === 'TITLE' && (
            <ColumnSelector
              columns={PAYEE_COLUMNS}
              visibleColumns={visibleColumns}
              onChange={setVisibleColumns}
              storageKey="payees"
            />
          )}

          <ViewSwitcher
            viewMode={viewMode}
            onChange={setViewMode}
            layoutId="payeesViewMode"
          />

          <BulkToolbarControls
            totalCount={displayedPayees.length}
            selectedCount={bulk.selectedCount}
            isAllSelected={bulk.isAllSelected}
            isSelectionMode={bulk.isSelectionMode}
            onSelectAll={bulk.selectAll}
            onClearSelection={bulk.clearSelection}
          />

          <button
            type="button"
            onClick={openAddModal}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Payee</span>
          </button>

          <MobileHeaderMenu
            archiveMode={archiveMode}
            onToggleArchive={() =>
              setArchiveMode(prev => (prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'))
            }
            archivedCount={archivedCount}
            columns={PAYEE_COLUMNS}
            visibleColumns={visibleColumns}
            onChangeColumns={setVisibleColumns}
            showColumns={viewMode === 'TITLE'}
            storageKey="payees"
          />
        </PageTopActions>
      </div>

      {/* Expandable Search Bar */}
      {(isSearchOpen || Boolean(searchTerm)) && (
        <div className="relative animate-fade-in">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-velaza-400" />
          <input
            ref={searchInputRef}
            placeholder="Search payee name, category, or phone..."
            className="w-full pl-9 pr-9 py-2 border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-800 dark:text-white rounded-xl text-xs sm:text-sm outline-none focus:border-velaza-500 transition-colors"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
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

      {/* Main Content: 3 Smooth Views (TITLE | SMALL | MEDIUM) */}
      {displayedPayees.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-8 text-center border border-velaza-200 dark:border-neutral-800">
          <Building2 className="w-8 h-8 text-velaza-300 dark:text-neutral-700 mx-auto mb-2" />
          <p className="text-sm font-bold text-velaza-700 dark:text-slate-300">
            No payees found
          </p>
          <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
            Payees entered when recording expenses appear here automatically, or tap + to add one.
          </p>
        </div>
      ) : (
        <motion.div
          key={viewMode}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
        >
          {viewMode === 'TITLE' && (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-sm border border-velaza-200 dark:border-neutral-800 overflow-visible">
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse">
                  <thead className="text-[11px] text-velaza-500 dark:text-slate-400 uppercase bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-800">
                    <tr>
                      <th className="w-9 px-3 py-3.5 text-center">
                        <BulkCheckbox
                          checked={bulk.isAllSelected}
                          indeterminate={bulk.isPartiallySelected}
                          onChange={() =>
                            bulk.isAllSelected ? bulk.clearSelection() : bulk.selectAll()
                          }
                          isSelectionMode={bulk.isSelectionMode}
                          title="Select all payees"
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
                                storageKey="payees"
                                className="px-4 py-3.5 font-bold whitespace-nowrap"
                              >
                                Payee Name
                              </DraggableTableHeader>
                            );
                          case 'category':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="payees"
                                className="w-px px-3.5 py-3.5 font-bold whitespace-nowrap"
                              >
                                Category
                              </DraggableTableHeader>
                            );
                          case 'phone':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="payees"
                                className="w-px px-3.5 py-3.5 font-bold whitespace-nowrap"
                              >
                                Phone
                              </DraggableTableHeader>
                            );
                          case 'payments':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="payees"
                                className="w-px px-3.5 py-3.5 text-right font-bold whitespace-nowrap"
                              >
                                Payments
                              </DraggableTableHeader>
                            );
                          case 'totalPaid':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="payees"
                                className="w-px px-3.5 py-3.5 text-right font-bold whitespace-nowrap"
                              >
                                Total Paid
                              </DraggableTableHeader>
                            );
                          case 'options':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="payees"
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
                    {paginatedPayees.map(p => {
                      const isSelected = bulk.selectedIds.has(p.id);
                      const lp = bulk.getLongPressProps(p.id);
                      return (
                      <tr
                        key={p.id}
                        {...lp}
                        onClick={() => {
                          if (bulk.consumeLongPress() || bulk.isSelectionMode) {
                            if (bulk.isSelectionMode) bulk.toggleOne(p.id);
                            return;
                          }
                          setSelectedPayee(p);
                        }}
                        className={`hover:bg-velaza-50 dark:hover:bg-neutral-800/50 cursor-pointer transition-colors ${
                          isSelected ? 'bg-emerald-50/70 dark:bg-emerald-950/25' : ''
                        }`}
                      >
                        <td
                          className="w-9 px-3 py-4 align-middle text-center"
                          onClick={e => e.stopPropagation()}
                        >
                          <BulkCheckbox
                            checked={isSelected}
                            onChange={() => bulk.toggleOne(p.id)}
                            selectionMode={bulk.isSelectionMode}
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
                                  <div className="flex items-center gap-2.5">
                                    <div
                                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 border ${getPayeeBadgeStyle(
                                        p.name
                                      )}`}
                                    >
                                      {p.name.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="line-clamp-2 whitespace-normal break-words leading-snug">
                                      {p.name}
                                    </span>
                                  </div>
                                </td>
                              );
                            case 'category':
                              return (
                                <td key={colId} className="w-px px-3.5 py-4 align-middle whitespace-nowrap">
                                  {p.category ? (
                                    <span
                                      className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${getCategoryColor(
                                        p.category,
                                        TransactionType.EXPENSE
                                      )}`}
                                    >
                                      {p.category}
                                    </span>
                                  ) : (
                                    <span className="text-velaza-400">-</span>
                                  )}
                                </td>
                              );
                            case 'phone':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3.5 py-4 align-middle text-velaza-600 dark:text-slate-300 font-mono tabular-nums whitespace-nowrap"
                                >
                                  {p.mobile || '-'}
                                </td>
                              );
                            case 'payments':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3.5 py-4 align-middle text-right font-mono tabular-nums text-velaza-600 dark:text-slate-300 whitespace-nowrap"
                                >
                                  {p.txCount}
                                </td>
                              );
                            case 'totalPaid':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3.5 py-4 align-middle text-right font-extrabold font-mono tabular-nums text-red-600 dark:text-red-400 whitespace-nowrap"
                                >
                                  {currencySymbol}
                                  {p.totalPaid.toLocaleString('en-IN')}
                                </td>
                              );
                            case 'options':
                              return (
                                <td
                                  key={colId}
                                  className="w-px px-3 py-4 align-middle text-right whitespace-nowrap"
                                  onClick={e => e.stopPropagation()}
                                >
                                  <ActionMenu items={getMenuItems(p)} />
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
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
              {paginatedPayees.map(p => {
                const isSelected = bulk.selectedIds.has(p.id);
                const lp = bulk.getLongPressProps(p.id);
                return (
                <div
                  key={p.id}
                  {...lp}
                  onClick={() => {
                    if (bulk.consumeLongPress() || bulk.isSelectionMode) {
                      if (bulk.isSelectionMode) bulk.toggleOne(p.id);
                      return;
                    }
                    setSelectedPayee(p);
                  }}
                  className={`bg-white dark:bg-neutral-900 p-3.5 rounded-2xl shadow-sm border transition-all cursor-pointer flex flex-col justify-between gap-2.5 h-full ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/30 dark:bg-emerald-950/20'
                      : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(p.id)}
                        selectionMode={bulk.isSelectionMode}
                        className="mt-0.5"
                      />
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border ${getPayeeBadgeStyle(
                          p.name
                        )}`}
                      >
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-xs sm:text-sm text-velaza-900 dark:text-white line-clamp-2 whitespace-normal break-words leading-snug">
                          {p.name}
                        </h3>
                        <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate mt-0.5">
                          {p.category || 'Vendor'}
                        </p>
                      </div>
                    </div>
                    <div onClick={e => e.stopPropagation()} className="shrink-0">
                      <ActionMenu items={getMenuItems(p)} />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 flex items-baseline justify-between gap-1">
                    <span className="text-[10px] text-velaza-400 font-mono">
                      {p.txCount} {p.txCount === 1 ? 'bill' : 'bills'}
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold font-mono tabular-nums text-red-600 dark:text-red-400 truncate">
                      {currencySymbol}
                      {p.totalPaid.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
                );
              })}
            </div>
          )}

          {viewMode === 'MEDIUM' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {paginatedPayees.map(p => {
                const isSelected = bulk.selectedIds.has(p.id);
                const lp = bulk.getLongPressProps(p.id);
                return (
                <div
                  key={p.id}
                  {...lp}
                  onClick={() => {
                    if (bulk.consumeLongPress() || bulk.isSelectionMode) {
                      if (bulk.isSelectionMode) bulk.toggleOne(p.id);
                      return;
                    }
                    setSelectedPayee(p);
                  }}
                  className={`relative bg-white dark:bg-neutral-900 p-4 rounded-2xl shadow-sm border transition-all cursor-pointer flex flex-col justify-between gap-3 h-full ${
                    isSelected
                      ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/30 dark:bg-emerald-950/20'
                      : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(p.id)}
                        selectionMode={bulk.isSelectionMode}
                        className="mt-1"
                      />
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-base shrink-0 border ${getPayeeBadgeStyle(
                          p.name
                        )}`}
                      >
                        {p.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-sm sm:text-base text-velaza-900 dark:text-white line-clamp-2 whitespace-normal break-words leading-snug">
                          {p.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {p.category && (
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${getCategoryColor(
                                p.category
                              )}`}
                            >
                              {p.category}
                            </span>
                          )}
                          {p.mobile && (
                            <span className="text-[11px] text-velaza-500 dark:text-slate-400 flex items-center gap-1 font-mono">
                              <Phone className="w-3 h-3" /> {p.mobile}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div onClick={e => e.stopPropagation()} className="shrink-0">
                      <ActionMenu items={getMenuItems(p)} />
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
                    <div className="text-xs text-velaza-500 dark:text-slate-400">
                      <span className="font-semibold text-velaza-700 dark:text-slate-300 font-mono">
                        {p.txCount}
                      </span>{' '}
                      {p.txCount === 1 ? 'payment' : 'payments'}
                      {p.lastPaidDate && (
                        <span className="ml-1.5 text-[11px] text-velaza-400">
                          · Last {new Date(p.lastPaidDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="text-sm sm:text-base font-extrabold font-mono tabular-nums text-red-600 dark:text-red-400">
                        {currencySymbol}
                        {p.totalPaid.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}

          <ListPagination
            currentPage={safeCurrentPage}
            totalItems={displayedPayees.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </motion.div>
      )}

      {/* Create / Edit Payee Modal */}
      <SwipeableBottomSheet
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidthClass="sm:max-w-md"
      >
        <div className="px-4 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex justify-between items-center bg-velaza-50/50 dark:bg-neutral-900 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-velaza-800 text-white flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-velaza-900 dark:text-white">
                {editingPayee ? 'Edit Payee' : 'New Payee / Vendor'}
              </h3>
              <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                Save vendor or staff details for quick expense entry
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsModalOpen(false)}
            className="inline-flex p-1.5 hover:bg-velaza-200 dark:hover:bg-neutral-800 rounded-full text-velaza-500"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto">
          <div>
            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
              Payee / Vendor Name <span className="text-red-500">*</span>
            </label>
            <input
              required
              placeholder="e.g. Electricity Board, Pastor Salary, Sound Vendor"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white text-xs sm:text-sm rounded-xl focus:ring-2 focus:ring-velaza-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
              Default Expense Category
            </label>
            <CustomSelect
              value={category}
              onChange={setCategory}
              options={expenseCategoryOptions}
              placeholder="Select default category"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                Phone / Mobile
              </label>
              <PhoneInputWithCountryCode
                value={mobile}
                onChange={setMobile}
                placeholder="98765 43210"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                Email
              </label>
              <input
                type="email"
                placeholder="Optional"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white text-xs sm:text-sm rounded-xl focus:ring-2 focus:ring-velaza-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
              Account / Notes
            </label>
            <input
              placeholder="e.g. Consumer #12345 or bank details"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white text-xs sm:text-sm rounded-xl focus:ring-2 focus:ring-velaza-500 outline-none"
            />
          </div>

          <div className="pt-2 flex gap-2.5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 text-white rounded-xl font-bold text-xs sm:text-sm shadow-md transition-colors"
            >
              {editingPayee ? 'Save Changes' : 'Save Payee'}
            </button>
          </div>
        </form>
      </SwipeableBottomSheet>

      {/* Payee Payment History / Overview Modal */}
      <SwipeableBottomSheet
        isOpen={Boolean(selectedPayee)}
        onClose={() => setSelectedPayee(null)}
        maxWidthClass="sm:max-w-2xl"
        variant="overview"
      >
        {selectedPayee && (
          <>
            <div className="p-4 sm:p-5 bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-100 dark:border-neutral-800 flex justify-between items-start gap-3 shrink-0">
              <div className="flex gap-3 items-start min-w-0 flex-1">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold shrink-0 border ${getPayeeBadgeStyle(
                    selectedPayee.name
                  )}`}
                >
                  {selectedPayee.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base sm:text-xl font-bold text-velaza-900 dark:text-white line-clamp-2 whitespace-normal break-words leading-snug">
                    {selectedPayee.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-velaza-500 dark:text-slate-400 mt-1">
                    {selectedPayee.category && (
                      <span className="flex items-center gap-1">
                        <Tags className="w-3 h-3" /> {selectedPayee.category}
                      </span>
                    )}
                    {selectedPayee.mobile && (
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3" /> {selectedPayee.mobile}
                      </span>
                    )}
                    {selectedPayee.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {selectedPayee.email}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ActionMenu items={getMenuItems(selectedPayee)} />
                <button
                  onClick={() => setSelectedPayee(null)}
                  className="inline-flex p-1.5 hover:bg-velaza-200 dark:hover:bg-neutral-700 rounded-full text-velaza-500"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Dedicated Action Bar (Prevents Header Overlap on Mobile & Desktop) */}
            <div className="px-4 sm:px-5 py-3 bg-white dark:bg-neutral-900 border-b border-velaza-100 dark:border-neutral-800 flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setFullScreenPayee(selectedPayee)}
                className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
              >
                <History className="w-3.5 h-3.5" />
                <span>View Transactions</span>
              </button>
              {onQuickAddExpenseForPayee && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedPayee;
                    setSelectedPayee(null);
                    onQuickAddExpenseForPayee(target.name, target.category);
                  }}
                  className="flex-1 sm:flex-initial px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Expense</span>
                </button>
              )}
            </div>

            <div className="p-4 sm:p-5 grid grid-cols-2 gap-3 border-b border-velaza-100 dark:border-neutral-800 shrink-0">
              <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-xl border border-red-100 dark:border-red-900/30">
                <p className="text-[10px] font-bold text-red-700 dark:text-red-400 uppercase tracking-wider">
                  Total Paid
                </p>
                <p className="text-base sm:text-xl font-bold font-mono tabular-nums text-red-700 dark:text-red-300 mt-0.5">
                  {currencySymbol}
                  {selectedPayee.totalPaid.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="bg-velaza-50 dark:bg-neutral-800 p-3 rounded-xl border border-velaza-200 dark:border-neutral-700">
                <p className="text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider">
                  Payments Recorded
                </p>
                <p className="text-base sm:text-xl font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                  {selectedPayee.txCount}
                </p>
              </div>
            </div>

            {selectedPayee.notes && (
              <div className="px-4 sm:px-5 py-2.5 bg-velaza-50/50 dark:bg-neutral-800/40 border-b border-velaza-100 dark:border-neutral-800 text-xs text-velaza-600 dark:text-slate-300 flex items-center gap-2 shrink-0">
                <FileText className="w-3.5 h-3.5 text-velaza-400 shrink-0" />
                <span>{selectedPayee.notes}</span>
              </div>
            )}

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="p-3 sm:p-4 bg-velaza-50/80 dark:bg-neutral-800/80 sticky top-0 border-b border-velaza-100 dark:border-neutral-800 backdrop-blur-sm">
                <h4 className="font-bold text-velaza-700 dark:text-slate-300 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                  <History className="w-3.5 h-3.5" /> Expense Payment History
                </h4>
              </div>
              {selectedPayee.transactions.length > 0 ? (
                <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {selectedPayee.transactions.map(t => (
                    <div
                      key={t.id}
                      className="p-3.5 sm:p-4 hover:bg-velaza-50 dark:hover:bg-neutral-800/50 flex justify-between items-center gap-3 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-slate-200 line-clamp-2 whitespace-normal break-words">
                            {t.description || t.category}
                          </p>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${getCategoryColor(
                              t.category
                            )}`}
                          >
                            {t.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-velaza-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                          <Calendar className="w-3 h-3" />
                          <span className="font-mono tabular-nums">
                            {new Date(t.date).toLocaleDateString()}
                          </span>
                          <span>·</span>
                          <span>{t.paymentMethod}</span>
                        </p>
                      </div>
                      <span className="font-extrabold font-mono tabular-nums text-xs sm:text-sm text-red-600 dark:text-red-400 shrink-0">
                        -{currencySymbol}
                        {t.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-velaza-500 dark:text-slate-400 text-xs">
                  <p>No payments recorded for this payee in the selected period.</p>
                </div>
              )}
            </div>
          </>
        )}
      </SwipeableBottomSheet>

      {/* Delete Confirmation Modal */}
      <SwipeableBottomSheet
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[100]"
      >
        {deleteTarget && (
          <div className="p-5 text-center space-y-3">
            <div className="w-11 h-11 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center text-red-600 dark:text-red-400 mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-velaza-800 dark:text-white">
                Remove "{deleteTarget.name}"?
              </h3>
              <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
                This removes the payee from your saved directory. Past expense records in your ledger will remain intact.
              </p>
            </div>
            <div className="flex gap-2.5 w-full pt-1">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 text-xs font-semibold"
              >
                No
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Yes
              </button>
            </div>
          </div>
        )}
      </SwipeableBottomSheet>

      {/* Full-Screen Payee Transactions Modal */}
      <FullScreenTransactionsModal
        isOpen={Boolean(fullScreenPayee)}
        onClose={() => setFullScreenPayee(null)}
        title={fullScreenPayee ? `${fullScreenPayee.name} — Payments` : ''}
        subtitle={
          fullScreenPayee
            ? `Vendor / Payee Expense Ledger (${fullScreenPayee.category || 'General'})`
            : ''
        }
        transactions={fullScreenPayee ? fullScreenPayee.transactions : []}
        currencySymbol={currencySymbol}
      />

      {/* Smooth Compact Bottom-Right Circular + FAB (Mobile Only) */}
      <div className="sm:hidden fixed bottom-20 right-4 z-50 no-print">
        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 400, damping: 24 }}
          onClick={openAddModal}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xl shadow-velaza-900/40 ring-4 ring-white/85 dark:ring-neutral-900/90 transition-colors"
          title="Add Payee"
          aria-label="Add Payee"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </motion.button>
      </div>

      {/* Floating Bulk Action Bar */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={displayedPayees.length}
        isAllSelected={bulk.isAllSelected}
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        entityLabel="payees"
        actions={[
          {
            id: 'bulk-edit',
            label: 'Bulk Edit',
            icon: Edit,
            variant: 'primary',
            onClick: () => setIsBulkEditOpen(true),
          },
          {
            id: 'bulk-add',
            label: 'Bulk Add',
            icon: Plus,
            onClick: () => setIsBulkAddOpen(true),
          },
          {
            id: 'export-csv',
            label: 'Export CSV',
            icon: Download,
            onClick: () => {
              const rows = bulk.selectedItems.map(p => ({
                Name: p.name,
                Category: p.category || '',
                Phone: p.mobile || '',
                Email: p.email || '',
                Notes: p.notes || '',
                PaymentsCount: p.txCount,
                TotalPaid: p.totalPaid,
              }));
              exportRowsToCsv('church-payees-export.csv', rows);
            },
          },
          {
            id: 'bulk-archive',
            label: archiveMode === 'ARCHIVED' ? 'Restore' : 'Archive',
            icon: archiveMode === 'ARCHIVED' ? ArchiveRestore : Archive,
            onClick: () => {
              bulk.selectedItems.forEach(p => handleToggleArchivePayee(p));
              bulk.clearSelection();
            },
          },
          {
            id: 'bulk-delete',
            label: 'Delete',
            icon: Trash2,
            variant: 'danger',
            confirmMessage:
              'Selected payees will be removed from your saved directory. Past expense records in your ledger will remain intact.',
            onClick: () => {
              bulk.selectedItems.forEach(p => onDeletePayee(p.id, p.name));
              bulk.clearSelection();
            },
          },
        ]}
      />

      <BulkEditModal
        isOpen={isBulkEditOpen}
        onClose={() => setIsBulkEditOpen(false)}
        title="Bulk Edit Payees & Vendors"
        subtitle="Update default expense category or notes across selected payees"
        selectedCount={bulk.selectedCount}
        fields={[
          {
            key: 'category',
            label: 'Default Expense Category',
            type: 'select',
            options: expenseCategoryOptions,
          },
          {
            key: 'notes',
            label: 'Account / Notes',
            type: 'text',
            placeholder: 'e.g. Vendor Contract 2026',
          },
        ]}
        onApply={updates => {
          bulk.selectedItems.forEach(p => {
            if (p.isSavedRecord) {
              onUpdatePayee(
                {
                  id: p.id,
                  name: p.name,
                  category: updates.category !== undefined ? updates.category : p.category,
                  mobile: p.mobile,
                  email: p.email,
                  notes: updates.notes !== undefined ? updates.notes : p.notes,
                  isArchived: p.isArchived,
                  archivedAt: p.archivedAt,
                },
                p.name
              );
            } else {
              onAddPayee({
                name: p.name,
                category: updates.category !== undefined ? updates.category : p.category,
                mobile: p.mobile,
                email: p.email,
                notes: updates.notes !== undefined ? updates.notes : p.notes,
              });
            }
          });
          bulk.clearSelection();
        }}
      />

      <BulkMultiCreateModal
        isOpen={isBulkAddOpen}
        onClose={() => setIsBulkAddOpen(false)}
        title="Bulk Add Payees & Vendors"
        subtitle="Rapidly enter multiple vendors, utility providers, or staff payees"
        entitySingular="Payee"
        initialRows={4}
        columns={[
          {
            key: 'name',
            label: 'Payee / Vendor Name',
            type: 'text',
            placeholder: 'e.g. City Power Board',
            required: true,
            widthClass: 'min-w-[190px]',
          },
          {
            key: 'category',
            label: 'Default Category',
            type: 'select',
            options: expenseCategoryOptions,
            defaultValue: ExpenseCategory.UTILITIES,
            widthClass: 'min-w-[170px]',
          },
          {
            key: 'mobile',
            label: 'Phone / Mobile',
            type: 'tel',
            placeholder: 'Optional',
            widthClass: 'min-w-[140px]',
          },
          {
            key: 'email',
            label: 'Email',
            type: 'email',
            placeholder: 'Optional',
            widthClass: 'min-w-[160px]',
          },
          {
            key: 'notes',
            label: 'Account / Notes',
            type: 'text',
            placeholder: 'e.g. Consumer ID',
            widthClass: 'min-w-[160px]',
          },
        ]}
        onSaveRows={rows => {
          rows.forEach(r => {
            if (!r.name?.trim()) return;
            onAddPayee({
              name: r.name.trim(),
              category: r.category || '',
              mobile: (r.mobile || '').trim(),
              email: (r.email || '').trim(),
              notes: (r.notes || '').trim(),
            });
          });
        }}
      />
    </div>
  );
};

export default Payees;
