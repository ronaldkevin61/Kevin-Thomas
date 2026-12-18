import React, { useState, useMemo, useRef } from 'react';
import {
  Transaction,
  TransactionType,
  IncomeCategory,
  ExpenseCategory,
  CustomCategory,
  Member,
  Fund,
} from '../types';
import {
  Plus,
  Search,
  Tags,
  ArrowDownLeft,
  ArrowUpRight,
  Edit,
  Trash2,
  X,
  AlertTriangle,
  Layers,
  History,
  Eye,
  Calendar,
  Landmark,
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
import { motion } from 'framer-motion';
import { getCategoryColor, findFundForCategory } from '../constants';
import Filter from './Filter';
import ActionMenu, { ActionMenuItem } from './ActionMenu';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import ColumnSelector, {
  ColumnOption,
  DraggableTableHeader,
  loadPersistedVisibleColumns,
} from './ColumnSelector';
import CustomSelect from './CustomSelect';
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

interface CategoriesProps {
  transactions: Transaction[];
  members: Member[];
  funds?: Fund[];
  customCategories: CustomCategory[];
  deletedDefaultCategories?: string[];
  onSaveCustomCategories: (
    categories: CustomCategory[],
    deletedDefaults?: string[]
  ) => void;
  onAssignCategoryToFund?: (
    categoryName: string,
    fundId: string,
    oldCategoryName?: string
  ) => void;
  onRenameCategoryInTransactions?: (
    oldName: string,
    newName: string,
    type: TransactionType
  ) => void;
  onViewCategoryTransactions?: (categoryName: string) => void;
  onQuickAddTransaction?: (type: TransactionType, categoryName: string) => void;
  currencySymbol: string;
}

interface UnifiedCategoryItem {
  id: string;
  name: string;
  type: TransactionType;
  isCustom: boolean;
  customId?: string;
  color?: string;
  defaultAnonymous?: boolean;
  description?: string;
  totalAmount: number;
  txCount: number;
  transactions: Transaction[];
}

const CATEGORY_COLUMNS: ColumnOption[] = [
  { id: 'category', label: 'Category' },
  { id: 'type', label: 'Type' },
  { id: 'fund', label: 'Connected Fund' },
  { id: 'records', label: 'Records' },
  { id: 'amount', label: 'Total Amount' },
  { id: 'options', label: 'Options' },
];

const EMPTY_ARRAY: never[] = [];

const Categories: React.FC<CategoriesProps> = ({
  transactions,
  members,
  funds = EMPTY_ARRAY,
  customCategories,
  deletedDefaultCategories = EMPTY_ARRAY,
  onSaveCustomCategories,
  onAssignCategoryToFund,
  onRenameCategoryInTransactions,
  onQuickAddTransaction,
  currencySymbol,
}) => {
  // Type Filter Tab: ALL | INCOME | EXPENSE
  const [activeTab, setActiveTab] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');

  // Default View Mode is List View ('TITLE')
  const [viewMode, setViewMode] = useState<PageViewMode>('TITLE');
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(CATEGORY_COLUMNS, 'categories')
  );

  // Time & Search Filters
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Overview Modal & Full Screen Transactions Viewer States
  const [viewingCategory, setViewingCategory] = useState<UnifiedCategoryItem | null>(null);
  const [fullScreenCategory, setFullScreenCategory] =
    useState<UnifiedCategoryItem | null>(null);

  // Add / Edit Category Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<UnifiedCategoryItem | null>(null);
  const [catName, setCatName] = useState('');
  const [catType, setCatType] = useState<TransactionType | ''>('');
  const [catFundId, setCatFundId] = useState<string>('');
  const [formError, setFormError] = useState('');

  // Delete Category Confirmation
  const [deleteTarget, setDeleteTarget] = useState<UnifiedCategoryItem | null>(null);

  // Year Options
  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const startYear = 2020;
    const endYear = currentYear + 5;
    const opts = [{ value: 'ALL', label: 'All Years' }];
    for (let y = endYear; y >= startYear; y--) {
      opts.push({ value: y.toString(), label: y.toString() });
    }
    return opts;
  }, []);

  // Filter Transactions by Period (Year, Month, or Custom Date Range)
  const periodTransactions = useMemo(() => {
    return transactions.filter(t => {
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

  // Build Unified Category List (Default + Custom, excluding deleted defaults)
  const unifiedCategories = useMemo<UnifiedCategoryItem[]>(() => {
    const deletedSet = new Set(deletedDefaultCategories.map(d => d.toLowerCase()));
    const map = new Map<string, UnifiedCategoryItem>();

    // 1. Built-in Income Categories (unless deleted)
    Object.values(IncomeCategory).forEach(catName => {
      const key = `${TransactionType.INCOME}::${catName}`;
      if (deletedSet.has(key.toLowerCase()) || deletedSet.has(catName.toLowerCase())) {
        return;
      }
      map.set(key, {
        id: `builtin-inc-${catName}`,
        name: catName,
        type: TransactionType.INCOME,
        isCustom: false,
        defaultAnonymous: catName === IncomeCategory.LOOSE_OFFERING,
        totalAmount: 0,
        txCount: 0,
        transactions: [],
      });
    });

    // 2. Built-in Expense Categories (unless deleted)
    Object.values(ExpenseCategory).forEach(catName => {
      const key = `${TransactionType.EXPENSE}::${catName}`;
      if (deletedSet.has(key.toLowerCase()) || deletedSet.has(catName.toLowerCase())) {
        return;
      }
      map.set(key, {
        id: `builtin-exp-${catName}`,
        name: catName,
        type: TransactionType.EXPENSE,
        isCustom: false,
        defaultAnonymous: false,
        totalAmount: 0,
        txCount: 0,
        transactions: [],
      });
    });

    // 3. Custom / Edited Categories
    customCategories.forEach(c => {
      const key = `${c.type}::${c.name}`;
      map.set(key, {
        id: c.id,
        customId: c.id,
        name: c.name,
        type: c.type,
        isCustom: true,
        color: c.type === TransactionType.INCOME ? 'emerald' : 'rose',
        defaultAnonymous: false,
        description: c.description,
        totalAmount: 0,
        txCount: 0,
        transactions: [],
      });
    });

    // 4. Aggregate Transactions
    periodTransactions.forEach(tx => {
      const key = `${tx.type}::${tx.category}`;
      const existing = map.get(key);
      if (existing) {
        existing.totalAmount += tx.amount;
        existing.txCount += 1;
        existing.transactions.push(tx);
      } else if (
        !deletedSet.has(key.toLowerCase()) &&
        !deletedSet.has(tx.category.toLowerCase())
      ) {
        map.set(key, {
          id: `legacy-${tx.type}-${tx.category}`,
          name: tx.category,
          type: tx.type,
          isCustom: false,
          totalAmount: tx.amount,
          txCount: 1,
          transactions: [tx],
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      if (b.totalAmount !== a.totalAmount) return b.totalAmount - a.totalAmount;
      return a.name.localeCompare(b.name);
    });
  }, [customCategories, deletedDefaultCategories, periodTransactions]);

  // Filtered Categories by Type Tab and Search Term
  const filteredCategories = useMemo(() => {
    return unifiedCategories.filter(cat => {
      if (activeTab === 'INCOME' && cat.type !== TransactionType.INCOME) return false;
      if (activeTab === 'EXPENSE' && cat.type !== TransactionType.EXPENSE) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        return cat.name.toLowerCase().includes(q);
      }
      return true;
    });
  }, [unifiedCategories, activeTab, searchTerm]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchTerm, selectedYear, selectedMonth, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedCategories = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredCategories.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredCategories, safeCurrentPage]);

  // Bulk Selection & Bulk Modals
  const bulk = useBulkSelection(filteredCategories, c => c.id);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [isBulkCreateOpen, setIsBulkCreateOpen] = useState(false);

  const handleBulkEditApply = (changes: Record<string, string>) => {
    if (changes.fundId !== undefined && onAssignCategoryToFund) {
      bulk.selectedItems.forEach(item => {
        onAssignCategoryToFund(item.name, changes.fundId);
      });
    }
    if (changes.type) {
      const nextType = changes.type as TransactionType;
      const defaultColor = nextType === TransactionType.INCOME ? 'emerald' : 'rose';
      let nextCustom = [...customCategories];
      const nextDeletedDefaults = [...deletedDefaultCategories];

      bulk.selectedItems.forEach(item => {
        if (item.type === nextType) return;
        if (!item.isCustom) {
          const oldKey = `${item.type}::${item.name}`;
          if (!nextDeletedDefaults.includes(oldKey)) {
            nextDeletedDefaults.push(oldKey);
          }
        }
        if (item.customId) {
          nextCustom = nextCustom.map(c =>
            c.id === item.customId ? { ...c, type: nextType, color: defaultColor } : c
          );
        } else {
          nextCustom.push({
            id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: item.name,
            type: nextType,
            color: defaultColor,
            defaultAnonymous: false,
          });
        }
      });

      onSaveCustomCategories(nextCustom, nextDeletedDefaults);
    }
    bulk.clearSelection();
  };

  const handleBulkMultiCreate = (rows: Record<string, string>[]) => {
    let nextCustom = [...customCategories];
    let nextDeletedDefaults = [...deletedDefaultCategories];

    rows.forEach((row, idx) => {
      const trimmedName = (row.name || '').trim();
      if (!trimmedName) return;
      const rowType =
        row.type === TransactionType.EXPENSE
          ? TransactionType.EXPENSE
          : TransactionType.INCOME;
      const defaultColor = rowType === TransactionType.INCOME ? 'emerald' : 'rose';
      const newKeyLower = `${rowType}::${trimmedName}`.toLowerCase();
      nextDeletedDefaults = nextDeletedDefaults.filter(
        d => d.toLowerCase() !== newKeyLower && d.toLowerCase() !== trimmedName.toLowerCase()
      );

      const duplicate =
        unifiedCategories.some(
          u => u.type === rowType && u.name.toLowerCase() === trimmedName.toLowerCase()
        ) ||
        nextCustom.some(
          c => c.type === rowType && c.name.toLowerCase() === trimmedName.toLowerCase()
        );
      if (duplicate) return;

      nextCustom.push({
        id: `cat-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        name: trimmedName,
        type: rowType,
        color: defaultColor,
        defaultAnonymous: false,
        fundId: row.fundId || undefined,
      });

      if (row.fundId && onAssignCategoryToFund) {
        onAssignCategoryToFund(trimmedName, row.fundId);
      }
    });

    onSaveCustomCategories(nextCustom, nextDeletedDefaults);
  };

  const handleBulkExportCsv = () => {
    const headers = ['Category Name', 'Type', 'Connected Fund', 'Records', 'Total Amount'];
    const rows = bulk.selectedItems.map(cat => {
      const parentFund = findFundForCategory(cat.name, funds);
      return [
        cat.name,
        cat.type,
        parentFund?.name || 'Unassigned',
        cat.txCount,
        cat.totalAmount,
      ];
    });
    exportRowsToCsv(
      `categories_selected_${new Date().toISOString().split('T')[0]}.csv`,
      headers,
      rows
    );
  };

  const handleBulkDelete = () => {
    const selectedSet = new Set(bulk.selectedItems.map(i => i.id));
    const nextCustom = customCategories.filter(
      c =>
        !bulk.selectedItems.some(
          sel =>
            sel.customId === c.id ||
            (sel.type === c.type && sel.name.toLowerCase() === c.name.toLowerCase())
        )
    );
    const nextDeletedDefaults = [...deletedDefaultCategories];
    bulk.selectedItems.forEach(sel => {
      const targetKey = `${sel.type}::${sel.name}`;
      if (!nextDeletedDefaults.includes(targetKey)) {
        nextDeletedDefaults.push(targetKey);
      }
    });
    onSaveCustomCategories(nextCustom, nextDeletedDefaults);
    if (viewingCategory && selectedSet.has(viewingCategory.id)) {
      setViewingCategory(null);
    }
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
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      variant: 'danger',
      requireConfirm: true,
      confirmTitle: `Delete ${bulk.selectedCount} Categories?`,
      confirmMessage:
        'Selected categories will be removed from your category list. Existing transactions remain intact.',
      onClick: handleBulkDelete,
    },
  ];

  // Keep active viewingCategory synced if transactions/categories update
  const activeViewingCategory = useMemo(() => {
    if (!viewingCategory) return null;
    return (
      unifiedCategories.find(
        c => c.id === viewingCategory.id || (c.name === viewingCategory.name && c.type === viewingCategory.type)
      ) || viewingCategory
    );
  }, [viewingCategory, unifiedCategories]);

  // Monthly Activity Chart Data for Category Overview Modal
  const getCategoryMonthlyChartData = (cat: UnifiedCategoryItem) => {
    const months = Array.from({ length: 12 }, (_, i) =>
      new Date(0, i).toLocaleString('default', { month: 'short' })
    );
    const data = months.map(m => ({ name: m, Amount: 0 }));
    cat.transactions.forEach(t => {
      const mIdx = new Date(t.date).getMonth();
      data[mIdx].Amount += t.amount;
    });
    return data;
  };

  const findExplicitFundForCategory = (categoryName: string) => {
    const lower = categoryName.toLowerCase();
    return funds.find(
      f =>
        !f.isArchived &&
        (f.connectedCategories || []).some(c => c.toLowerCase() === lower)
    );
  };

  const currentExplicitFund = useMemo(
    () => (catFundId ? funds.find(f => f.id === catFundId) : undefined),
    [catFundId, funds]
  );

  const fundSelectOptions = useMemo(() => {
    const activeFunds = funds.filter(f => !f.isArchived);
    return [
      {
        value: '',
        label: catFundId ? 'None (Disconnect from Fund)' : 'None (Unassigned)',
      },
      ...activeFunds.map(f => ({
        value: f.id,
        label: f.name,
        sublabel:
          f.isTaxDeductible !== false
            ? 'Tax-Deductible Fund'
            : 'Non-Deductible Fund',
      })),
    ];
  }, [funds, catFundId]);

  // --- Handlers for Creating / Editing / Deleting Any Category ---
  const handleOpenCreateModal = () => {
    setEditingItem(null);
    setCatName('');
    // Mandatory: Category Type and Fund start unselected ('') when creating a new category
    setCatType('');
    setCatFundId('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (item: UnifiedCategoryItem) => {
    setEditingItem(item);
    setCatName(item.name);
    setCatType(item.type);
    const parentFund =
      findExplicitFundForCategory(item.name) ||
      findFundForCategory(item.name, funds);
    setCatFundId(parentFund ? parentFund.id : '');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveCategoryForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catType) {
      setFormError('Please select a Category Type (Income or Expense).');
      return;
    }

    const trimmedName = catName.trim();
    if (!trimmedName) {
      setFormError('Please enter a category name.');
      return;
    }

    const duplicate = unifiedCategories.some(
      u =>
        u.id !== editingItem?.id &&
        u.type === catType &&
        u.name.toLowerCase() === trimmedName.toLowerCase()
    );

    if (duplicate) {
      setFormError(`A category named "${trimmedName}" already exists.`);
      return;
    }

    const defaultColor = catType === TransactionType.INCOME ? 'emerald' : 'rose';
    let nextDeletedDefaults = [...deletedDefaultCategories];

    const newKeyLower = `${catType}::${trimmedName}`.toLowerCase();
    nextDeletedDefaults = nextDeletedDefaults.filter(
      d => d.toLowerCase() !== newKeyLower && d.toLowerCase() !== trimmedName.toLowerCase()
    );

    if (editingItem) {
      const oldName = editingItem.name;
      const oldType = editingItem.type;

      if (!editingItem.isCustom && (oldName !== trimmedName || oldType !== catType)) {
        const oldKey = `${oldType}::${oldName}`;
        if (!nextDeletedDefaults.includes(oldKey)) {
          nextDeletedDefaults.push(oldKey);
        }
      }

      if (editingItem.customId) {
        const updatedList = customCategories.map(c =>
          c.id === editingItem.customId
            ? {
                ...c,
                name: trimmedName,
                type: catType,
                color: defaultColor,
                defaultAnonymous: false,
                fundId: catFundId || undefined,
              }
            : c
        );
        onSaveCustomCategories(updatedList, nextDeletedDefaults);
      } else if (oldName !== trimmedName || oldType !== catType) {
        const newCustom: CustomCategory = {
          id: `cat-${Date.now()}`,
          name: trimmedName,
          type: catType,
          color: defaultColor,
          defaultAnonymous: false,
          fundId: catFundId || undefined,
        };
        onSaveCustomCategories([...customCategories, newCustom], nextDeletedDefaults);
      }

      if (oldName && oldName !== trimmedName && onRenameCategoryInTransactions) {
        onRenameCategoryInTransactions(oldName, trimmedName, oldType);
      }

      onAssignCategoryToFund?.(trimmedName, catFundId, oldName);
    } else {
      const newCategory: CustomCategory = {
        id: `cat-${Date.now()}`,
        name: trimmedName,
        type: catType,
        color: defaultColor,
        defaultAnonymous: false,
        fundId: catFundId || undefined,
      };
      onSaveCustomCategories([...customCategories, newCategory], nextDeletedDefaults);
      onAssignCategoryToFund?.(trimmedName, catFundId);
    }

    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleConfirmDeleteCategory = () => {
    if (!deleteTarget) return;

    const nextCustom = customCategories.filter(
      c =>
        c.id !== deleteTarget.customId &&
        !(
          c.type === deleteTarget.type &&
          c.name.toLowerCase() === deleteTarget.name.toLowerCase()
        )
    );

    const nextDeletedDefaults = [...deletedDefaultCategories];
    const targetKey = `${deleteTarget.type}::${deleteTarget.name}`;
    if (!nextDeletedDefaults.includes(targetKey)) {
      nextDeletedDefaults.push(targetKey);
    }

    onSaveCustomCategories(nextCustom, nextDeletedDefaults);
    if (viewingCategory?.id === deleteTarget.id) {
      setViewingCategory(null);
    }
    setDeleteTarget(null);
  };

  const getCategoryMenuItems = (cat: UnifiedCategoryItem): ActionMenuItem[] => [
    {
      label: 'Category Overview',
      icon: Eye,
      onClick: () => setViewingCategory(cat),
    },
    ...(onQuickAddTransaction
      ? [
          {
            label:
              cat.type === TransactionType.INCOME ? 'Add Income' : 'Add Expense',
            icon: Plus,
            onClick: () => onQuickAddTransaction(cat.type, cat.name),
          },
        ]
      : []),
    {
      label: 'View Transactions',
      icon: History,
      onClick: () => setFullScreenCategory(cat),
    },
    {
      label: 'Edit Category',
      icon: Edit,
      onClick: () => handleOpenEditModal(cat),
    },
    {
      label: 'Delete Category',
      icon: Trash2,
      variant: 'danger',
      onClick: () => setDeleteTarget(cat),
    },
  ];

  const isColVisible = (id: string) => visibleColumns.includes(id);

  return (
    <div className="space-y-4 sm:space-y-5 pb-24">
      {/* Compact Header: Title Only on left, Search Icon + Filter + Columns + 3-View Switcher on right */}
      <div className="flex items-center justify-between gap-2">
        <div className="hidden xl:block min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            Categories
          </h2>
        </div>

        <PageTopActions
          viewMode={viewMode}
          onViewModeChange={m => setViewMode(m as PageViewMode)}
        >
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
            title="Search categories"
            aria-label="Search categories"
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
            <div className="hidden sm:inline-flex">
              <ColumnSelector
                columns={CATEGORY_COLUMNS}
                visibleColumns={visibleColumns}
                onChange={setVisibleColumns}
                storageKey="categories"
              />
            </div>
          )}

          <ViewSwitcher
            viewMode={viewMode}
            onChange={setViewMode}
            layoutId="categoriesViewMode"
          />

          <BulkToolbarControls
            totalCount={filteredCategories.length}
            selectedCount={bulk.selectedCount}
            allSelected={bulk.allSelected}
            isSelectionMode={bulk.isSelectionMode}
            onToggleSelectAll={bulk.toggleSelectAll}
            onClearSelection={bulk.clearSelection}
          />

          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Category</span>
          </button>

          <MobileHeaderMenu
            columns={CATEGORY_COLUMNS}
            visibleColumns={visibleColumns}
            onChangeColumns={setVisibleColumns}
            showColumns={viewMode === 'TITLE'}
            storageKey="categories"
            viewMode={viewMode}
            onViewModeChange={m => setViewMode(m as PageViewMode)}
            extraItems={
              deletedDefaultCategories.length > 0
                ? [
                    {
                      id: 'restore-defaults',
                      label: `Restore Default Categories (${deletedDefaultCategories.length})`,
                      icon: History,
                      onClick: () => onSaveCustomCategories(customCategories, []),
                    },
                  ]
                : []
            }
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
            placeholder="Search categories..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-800 dark:text-white rounded-xl outline-none focus:border-velaza-500 transition-colors"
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

      {/* Type Switcher (All | Income | Expenses) */}
      <div className="grid grid-cols-3 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full transition-colors relative">
        {(
          [
            { id: 'ALL', label: 'All', icon: Layers },
            { id: 'INCOME', label: 'Income', icon: ArrowDownLeft },
            { id: 'EXPENSE', label: 'Expenses', icon: ArrowUpRight },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-semibold transition-all relative z-10 ${
                active
                  ? 'bg-white dark:bg-neutral-700 text-velaza-900 dark:text-white shadow-sm'
                  : 'text-velaza-500 dark:text-slate-400 hover:text-velaza-700 dark:hover:text-slate-200'
              }`}
            >
              <span className="flex items-center gap-1.5 justify-center whitespace-nowrap">
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Categories Display with Smooth 3-View Transitions */}
      {filteredCategories.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-8 text-center border border-velaza-100 dark:border-neutral-800">
          <Tags className="w-8 h-8 text-velaza-300 dark:text-neutral-700 mx-auto mb-2" />
          <p className="text-sm font-bold text-velaza-700 dark:text-slate-300">
            No matching categories found
          </p>
        </div>
      ) : (
        <div>
          {viewMode === 'TITLE' && (
            <div
              key="categories-title"
              className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 overflow-visible shadow-sm animate-fade-in"
            >
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse">
                  <thead className="bg-velaza-50 dark:bg-neutral-800 text-[11px] uppercase text-velaza-500 dark:text-slate-400 border-b border-velaza-200 dark:border-neutral-800">
                    <tr>
                      <th className="w-10 px-3 py-2.5 text-center">
                        <BulkCheckbox
                          checked={bulk.allSelected}
                          indeterminate={bulk.someSelected}
                          onChange={() => bulk.toggleSelectAll()}
                          alwaysVisible
                          ariaLabel="Select all categories"
                        />
                      </th>
                      {visibleColumns.map(colId => {
                        switch (colId) {
                          case 'category':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="categories"
                                className="px-3 py-2.5 font-bold whitespace-nowrap"
                              >
                                Category
                              </DraggableTableHeader>
                            );
                          case 'type':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="categories"
                                className="w-px px-3 py-2.5 font-bold whitespace-nowrap"
                              >
                                Type
                              </DraggableTableHeader>
                            );
                          case 'fund':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="categories"
                                className="px-3 py-2.5 font-bold whitespace-nowrap"
                              >
                                Connected Fund
                              </DraggableTableHeader>
                            );
                          case 'records':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="categories"
                                className="w-px px-3 py-2.5 text-right font-bold whitespace-nowrap"
                              >
                                Records
                              </DraggableTableHeader>
                            );
                          case 'amount':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="categories"
                                className="w-px px-3 py-2.5 text-right font-bold whitespace-nowrap"
                              >
                                Total Amount
                              </DraggableTableHeader>
                            );
                          case 'options':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="categories"
                                className="w-px px-2.5 py-2.5 text-right font-bold whitespace-nowrap"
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
                    {paginatedCategories.map(cat => {
                      const isInc = cat.type === TransactionType.INCOME;
                      const parentFund = findFundForCategory(cat.name, funds);
                      const isSelected = bulk.isSelected(cat.id);
                      const selProps = bulk.getItemSelectionProps(cat.id);
                      return (
                        <tr
                          key={cat.id}
                          onTouchStart={selProps.onTouchStart}
                          onTouchMove={selProps.onTouchMove}
                          onTouchEnd={selProps.onTouchEnd}
                          onClick={e => {
                            if (selProps.handleRowClick(e)) return;
                            setViewingCategory(cat);
                          }}
                          className={`transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/40'
                              : 'hover:bg-velaza-50 dark:hover:bg-neutral-800/60'
                          }`}
                        >
                          <td
                            className="w-10 px-3 py-2.5 align-middle text-center"
                            onClick={e => e.stopPropagation()}
                          >
                            <BulkCheckbox
                              checked={isSelected}
                              onChange={() => bulk.toggleOne(cat.id)}
                              isSelectionMode={bulk.isSelectionMode}
                              ariaLabel={`Select ${cat.name}`}
                            />
                          </td>
                          {visibleColumns.map(colId => {
                            switch (colId) {
                              case 'category':
                                return (
                                  <td
                                    key={colId}
                                    className="px-3 py-2.5 align-middle font-bold text-velaza-900 dark:text-white max-w-[260px]"
                                  >
                                    <div className="flex items-center gap-2">
                                      <div
                                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                          isInc
                                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                                            : 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                                        }`}
                                      >
                                        {isInc ? (
                                          <ArrowDownLeft className="w-3.5 h-3.5" />
                                        ) : (
                                          <ArrowUpRight className="w-3.5 h-3.5" />
                                        )}
                                      </div>
                                      <span className="truncate leading-snug">
                                        {cat.name}
                                      </span>
                                    </div>
                                  </td>
                                );
                              case 'type':
                                return (
                                  <td
                                    key={colId}
                                    className="w-px px-3 py-2.5 align-middle whitespace-nowrap"
                                  >
                                    <span
                                      className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${getCategoryColor(
                                        cat.name,
                                        cat.type
                                      )}`}
                                    >
                                      {isInc ? 'Income' : 'Expense'}
                                    </span>
                                  </td>
                                );
                              case 'fund':
                                return (
                                  <td
                                    key={colId}
                                    className="px-3 py-2.5 align-middle text-xs text-velaza-600 dark:text-slate-300 whitespace-nowrap"
                                  >
                                    {parentFund ? (
                                      <span className="font-semibold text-velaza-800 dark:text-slate-200">
                                        {parentFund.name}
                                      </span>
                                    ) : (
                                      <span className="text-velaza-400 dark:text-slate-500">
                                        —
                                      </span>
                                    )}
                                  </td>
                                );
                              case 'records':
                                return (
                                  <td
                                    key={colId}
                                    className="w-px px-3 py-2.5 align-middle text-right font-mono tabular-nums text-velaza-600 dark:text-slate-300 whitespace-nowrap"
                                  >
                                    {cat.txCount}
                                  </td>
                                );
                              case 'amount':
                                return (
                                  <td
                                    key={colId}
                                    className={`w-px px-3 py-2.5 align-middle text-right font-extrabold font-mono tabular-nums whitespace-nowrap ${
                                      isInc
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-red-600 dark:text-red-400'
                                    }`}
                                  >
                                    {currencySymbol}
                                    {cat.totalAmount.toLocaleString('en-IN')}
                                  </td>
                                );
                              case 'options':
                                return (
                                  <td
                                    key={colId}
                                    className="w-px px-2.5 py-2.5 align-middle text-right whitespace-nowrap"
                                    onClick={e => e.stopPropagation()}
                                  >
                                    <ActionMenu items={getCategoryMenuItems(cat)} />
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
              key="categories-small"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5 items-stretch animate-fade-in"
            >
              {paginatedCategories.map(cat => {
                const isInc = cat.type === TransactionType.INCOME;
                const isSelected = bulk.isSelected(cat.id);
                const selProps = bulk.getItemSelectionProps(cat.id);
                return (
                  <div
                    key={cat.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      setViewingCategory(cat);
                    }}
                    className={`min-h-[104px] h-full bg-white dark:bg-neutral-900 rounded-2xl p-3.5 border shadow-sm transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : 'border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5 min-w-0">
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <BulkCheckbox
                          checked={isSelected}
                          onChange={() => bulk.toggleOne(cat.id)}
                          isSelectionMode={bulk.isSelectionMode}
                          className="mt-0.5"
                          ariaLabel={`Select ${cat.name}`}
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white line-clamp-2 whitespace-normal break-words leading-snug">
                            {cat.name}
                          </h4>
                          <span
                            className={`inline-block mt-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${getCategoryColor(
                              cat.name,
                              cat.type
                            )}`}
                          >
                            {isInc ? 'Income' : 'Expense'}
                          </span>
                        </div>
                      </div>
                      <div onClick={e => e.stopPropagation()} className="shrink-0">
                        <ActionMenu items={getCategoryMenuItems(cat)} />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 flex items-baseline justify-between gap-1">
                      <span className="text-[10px] font-mono tabular-nums text-velaza-400 dark:text-slate-500 shrink-0">
                        {cat.txCount} {cat.txCount === 1 ? 'tx' : 'txs'}
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-extrabold font-mono tabular-nums truncate ${
                          isInc
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {currencySymbol}
                        {cat.totalAmount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {viewMode === 'MEDIUM' && (
            <div
              key="categories-medium"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 items-stretch animate-fade-in"
            >
              {paginatedCategories.map(cat => {
                const isInc = cat.type === TransactionType.INCOME;
                const isSelected = bulk.isSelected(cat.id);
                const selProps = bulk.getItemSelectionProps(cat.id);
                return (
                  <div
                    key={cat.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      setViewingCategory(cat);
                    }}
                    className={`min-h-[84px] h-full bg-white dark:bg-neutral-900 rounded-2xl px-4 py-3.5 border shadow-sm transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : 'border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(cat.id)}
                        isSelectionMode={bulk.isSelectionMode}
                        className="mt-2"
                        ariaLabel={`Select ${cat.name}`}
                      />
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isInc
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                            : 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                        }`}
                      >
                        {isInc ? (
                          <ArrowDownLeft className="w-5 h-5" />
                        ) : (
                          <ArrowUpRight className="w-5 h-5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <h4 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white line-clamp-2 whitespace-normal break-words leading-snug">
                            {cat.name}
                          </h4>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold ${getCategoryColor(
                              cat.name,
                              cat.type
                            )}`}
                          >
                            {isInc ? 'Income' : 'Expense'}
                          </span>
                        </div>
                        <p className="text-xs font-mono tabular-nums text-velaza-500 dark:text-slate-400 mt-1 truncate">
                          {cat.txCount} {cat.txCount === 1 ? 'record' : 'records'}
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2 shrink-0"
                      onClick={e => e.stopPropagation()}
                    >
                      <span
                        className={`text-sm sm:text-base font-extrabold font-mono tabular-nums ${
                          isInc
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {currencySymbol}
                        {cat.totalAmount.toLocaleString('en-IN')}
                      </span>

                      <ActionMenu items={getCategoryMenuItems(cat)} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <ListPagination
            currentPage={safeCurrentPage}
            totalItems={filteredCategories.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* --- CATEGORY OVERVIEW MODAL (With BarChart + Add Income/Expense + View Transactions) --- */}
      <SwipeableBottomSheet
        isOpen={Boolean(activeViewingCategory)}
        onClose={() => setViewingCategory(null)}
        maxWidthClass="sm:max-w-4xl"
        variant="overview"
      >
        {activeViewingCategory && (
          <>
            {/* Header */}
            <div className="shrink-0 p-4 sm:p-5 bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-100 dark:border-neutral-800 flex justify-between items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-xl font-bold text-velaza-900 dark:text-white line-clamp-2 whitespace-normal break-words">
                    {activeViewingCategory.name}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${getCategoryColor(
                      activeViewingCategory.name,
                      activeViewingCategory.type
                    )}`}
                  >
                    {activeViewingCategory.type === TransactionType.INCOME
                      ? 'Income Category'
                      : 'Expense Category'}
                  </span>
                </div>
                <p className="text-xs text-velaza-500 dark:text-slate-400 mt-0.5">
                  Category Performance &amp; Monthly Activity
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <ActionMenu items={getCategoryMenuItems(activeViewingCategory)} />
                <button
                  onClick={() => setViewingCategory(null)}
                  className="inline-flex p-1.5 hover:bg-velaza-200 dark:hover:bg-neutral-700 rounded-full text-velaza-500"
                  title="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Dedicated Action Bar: View Transactions + Quick Add Income / Expense */}
            <div className="shrink-0 px-4 sm:px-5 py-3 bg-white dark:bg-neutral-900 border-b border-velaza-100 dark:border-neutral-800 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFullScreenCategory(activeViewingCategory)}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-white text-xs font-bold shadow-sm transition-colors"
              >
                <History className="w-3.5 h-3.5" />
                <span>View Transactions</span>
              </button>

              {onQuickAddTransaction && (
                <button
                  type="button"
                  onClick={() => {
                    const target = activeViewingCategory;
                    setViewingCategory(null);
                    onQuickAddTransaction(target.type, target.name);
                  }}
                  className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-bold shadow-sm transition-colors ${
                    activeViewingCategory.type === TransactionType.INCOME
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {activeViewingCategory.type === TransactionType.INCOME
                      ? 'Add Income'
                      : 'Add Expense'}
                  </span>
                </button>
              )}
            </div>

            {/* KPI Cards & Monthly Bar Chart */}
            <div className="shrink-0 p-4 sm:p-5 bg-white dark:bg-neutral-900 border-b border-velaza-100 dark:border-neutral-800">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4 mb-4">
                <div
                  className={`p-3 rounded-xl border ${
                    activeViewingCategory.type === TransactionType.INCOME
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200/70 dark:border-emerald-900/40'
                      : 'bg-red-50 dark:bg-red-950/30 border-red-200/70 dark:border-red-900/40'
                  }`}
                >
                  <p
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      activeViewingCategory.type === TransactionType.INCOME
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    Total{' '}
                    {activeViewingCategory.type === TransactionType.INCOME
                      ? 'Received'
                      : 'Spent'}
                  </p>
                  <p
                    className={`text-sm sm:text-lg font-bold font-mono tabular-nums mt-0.5 ${
                      activeViewingCategory.type === TransactionType.INCOME
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-red-700 dark:text-red-300'
                    }`}
                  >
                    {currencySymbol}
                    {activeViewingCategory.totalAmount.toLocaleString('en-IN')}
                  </p>
                </div>

                <div className="bg-velaza-50 dark:bg-neutral-800 p-3 rounded-xl border border-velaza-100 dark:border-neutral-700">
                  <p className="text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider">
                    Transactions
                  </p>
                  <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                    {activeViewingCategory.txCount}
                  </p>
                </div>

                <div className="bg-velaza-50 dark:bg-neutral-800 p-3 rounded-xl border border-velaza-100 dark:border-neutral-700">
                  <p className="text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider">
                    Average Record
                  </p>
                  <p className="text-sm sm:text-lg font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                    {currencySymbol}
                    {activeViewingCategory.txCount > 0
                      ? Math.round(
                          activeViewingCategory.totalAmount /
                            activeViewingCategory.txCount
                        ).toLocaleString('en-IN')
                      : '0'}
                  </p>
                </div>
              </div>

              {/* Rounded Rectangle Bar Chart */}
              <div className="h-40 sm:h-48 w-full mt-2">
                <h4 className="text-[10px] font-bold text-velaza-400 uppercase tracking-wider mb-1.5">
                  Monthly Activity ({activeViewingCategory.name})
                </h4>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={getCategoryMonthlyChartData(activeViewingCategory)}
                    margin={{ top: 5, right: 5, left: -18, bottom: 0 }}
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
                      dataKey="Amount"
                      name={
                        activeViewingCategory.type === TransactionType.INCOME
                          ? 'Income'
                          : 'Expense'
                      }
                      fill={
                        activeViewingCategory.type === TransactionType.INCOME
                          ? '#10b981'
                          : '#EF4444'
                      }
                      radius={[6, 6, 0, 0]}
                      maxBarSize={26}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Transactions Preview + Full Screen Button */}
            <div className="flex-1 overflow-y-auto bg-white dark:bg-neutral-900">
              <div className="px-4 sm:px-5 py-2.5 bg-velaza-50/60 dark:bg-neutral-800/50 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                  Recent Records ({activeViewingCategory.transactions.length})
                </span>
                <button
                  type="button"
                  onClick={() => setFullScreenCategory(activeViewingCategory)}
                  className="text-xs font-bold text-velaza-800 dark:text-emerald-400 hover:underline flex items-center gap-1"
                >
                  <span>Open Full-Screen Ledger</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeViewingCategory.transactions.length > 0 ? (
                <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                  {[...activeViewingCategory.transactions]
                    .sort(
                      (a, b) =>
                        new Date(b.date).getTime() - new Date(a.date).getTime()
                    )
                    .slice(0, 10)
                    .map(t => {
                      const isInc = t.type === TransactionType.INCOME;
                      const partyName = isInc
                        ? members.find(m => m.id === t.memberId)?.name || 'Anonymous'
                        : t.payee || '-';
                      return (
                        <div
                          key={t.id}
                          className="p-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-velaza-50 dark:hover:bg-neutral-800/40"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white line-clamp-2 whitespace-normal break-words">
                              {partyName}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-velaza-500 dark:text-slate-400">
                              <span className="font-mono tabular-nums flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {new Date(t.date).toLocaleDateString()}
                              </span>
                              <span>•</span>
                              <span>{t.paymentMethod}</span>
                            </div>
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
                            {t.amount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="p-8 text-center text-velaza-500 dark:text-slate-400 text-xs">
                  No transactions recorded under this category yet.
                </div>
              )}
            </div>
          </>
        )}
      </SwipeableBottomSheet>

      {/* --- FULL-SCREEN VIEW TRANSACTIONS WINDOW --- */}
      <FullScreenTransactionsModal
        isOpen={Boolean(fullScreenCategory)}
        onClose={() => setFullScreenCategory(null)}
        title={fullScreenCategory ? `${fullScreenCategory.name} Transactions` : ''}
        subtitle={
          fullScreenCategory
            ? `${
                fullScreenCategory.type === TransactionType.INCOME
                  ? 'Income'
                  : 'Expense'
              } Category Ledger`
            : ''
        }
        transactions={fullScreenCategory ? fullScreenCategory.transactions : []}
        members={members}
        currencySymbol={currencySymbol}
      />

      {/* --- CREATE / EDIT CATEGORY MODAL (Strict Green/Red, No Anonymous Toggle, Mandatory Type Selection) --- */}
      <SwipeableBottomSheet
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidthClass="sm:max-w-md"
      >
        <div className="px-4 py-3.5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-white flex items-center justify-center">
              <Tags className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white">
                {editingItem ? 'Edit Category' : 'New Category'}
              </h3>
              <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                Select category type and enter name
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsModalOpen(false)}
            className="inline-flex p-1.5 rounded-full hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSaveCategoryForm} className="p-4 space-y-4 overflow-y-auto">
          {formError && (
            <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400">
              {formError}
            </div>
          )}

          {/* Mandatory Category Type Selection (Not selected by default on Create) */}
          <div>
            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Category Type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCatType(TransactionType.INCOME);
                  setFormError('');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  catType === TransactionType.INCOME
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                    : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 hover:border-emerald-400'
                }`}
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                <span>Income (Green)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCatType(TransactionType.EXPENSE);
                  setFormError('');
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                  catType === TransactionType.EXPENSE
                    ? 'bg-red-600 border-red-600 text-white shadow-sm'
                    : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 hover:border-red-400'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Expense (Red)</span>
              </button>
            </div>
          </div>

          {/* Category Name */}
          <div>
            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1">
              Category Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={catName}
              onChange={e => {
                setCatName(e.target.value);
                setFormError('');
              }}
              placeholder={
                catType === TransactionType.EXPENSE
                  ? 'e.g. Sound System, Choir Ministry'
                  : 'e.g. Building Offering, Sunday School'
              }
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-velaza-500"
            />
          </div>

          {/* Connected Parent Church Fund */}
          <div>
            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-velaza-500" />
              <span>Connected Church Fund</span>
            </label>
            <CustomSelect
              value={catFundId}
              onChange={setCatFundId}
              options={fundSelectOptions}
              placeholder="Select Parent Church Fund"
            />
            <p className="text-[11px] text-velaza-400 dark:text-slate-500 mt-1">
              Transactions in this category will automatically flow into the selected fund.
            </p>
          </div>

          <div className="pt-1 flex gap-2.5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-md transition-colors"
            >
              {editingItem ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </SwipeableBottomSheet>

      {/* --- DELETE CATEGORY CONFIRMATION --- */}
      <SwipeableBottomSheet
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[100]"
        variant="overview"
      >
        {deleteTarget && (
          <div className="p-5 text-center space-y-3">
            <div className="w-11 h-11 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center text-red-600 dark:text-red-400 mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                Delete "{deleteTarget.name}"?
              </h3>
              <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
                This removes the category from your categories list. Existing transactions
                already recorded under this category will remain intact in your ledger.
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-700 dark:text-slate-300"
              >
                No
              </button>
              <button
                onClick={handleConfirmDeleteCategory}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-sm"
              >
                Yes
              </button>
            </div>
          </div>
        )}
      </SwipeableBottomSheet>

      {/* Smooth Compact Bottom-Right Circular + FAB (Mobile Only) */}
      <div className="sm:hidden fixed bottom-20 right-4 z-50 no-print">
        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 400, damping: 24 }}
          onClick={handleOpenCreateModal}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xl shadow-velaza-900/40 ring-4 ring-white/85 dark:ring-neutral-900/90 transition-colors"
          title="New Category"
          aria-label="New Category"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </motion.button>
      </div>

      {/* Floating Bulk Action Bar & Modals */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={filteredCategories.length}
        allSelected={bulk.allSelected}
        itemLabel="category"
        pluralLabel="categories"
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        actions={bulkActions}
      />

      <BulkEditModal
        isOpen={isBulkEditOpen}
        onClose={() => setIsBulkEditOpen(false)}
        title={`Bulk Edit ${bulk.selectedCount} Categories`}
        subtitle="Connect selected categories to a parent Church Fund or update their type."
        selectedCount={bulk.selectedCount}
        fields={[
          {
            key: 'fundId',
            label: 'Connected Church Fund',
            type: 'select',
            options: [
              { value: '', label: 'None (Disconnect from Fund)' },
              ...funds
                .filter(f => !f.isArchived)
                .map(f => ({ value: f.id, label: f.name })),
            ],
          },
          {
            key: 'type',
            label: 'Category Type',
            type: 'select',
            options: [
              { value: TransactionType.INCOME, label: 'Income (Green)' },
              { value: TransactionType.EXPENSE, label: 'Expense (Red)' },
            ],
          },
        ]}
        onApply={handleBulkEditApply}
      />

      <BulkMultiCreateModal
        isOpen={isBulkCreateOpen}
        onClose={() => setIsBulkCreateOpen(false)}
        title="Multi-Row Rapid Category Entry"
        subtitle="Create multiple Income and Expense categories at once"
        submitLabel="Create Categories"
        initialRowCount={3}
        columns={[
          {
            key: 'name',
            label: 'Category Name',
            type: 'text',
            placeholder: 'e.g. Choir Ministry, Building Offering',
            required: true,
          },
          {
            key: 'type',
            label: 'Type',
            type: 'select',
            defaultValue:
              activeTab === 'EXPENSE'
                ? TransactionType.EXPENSE
                : TransactionType.INCOME,
            options: [
              { value: TransactionType.INCOME, label: 'Income (Green)' },
              { value: TransactionType.EXPENSE, label: 'Expense (Red)' },
            ],
          },
          {
            key: 'fundId',
            label: 'Connected Fund',
            type: 'select',
            defaultValue: '',
            options: [
              { value: '', label: 'None (Unassigned)' },
              ...funds
                .filter(f => !f.isArchived)
                .map(f => ({ value: f.id, label: f.name })),
            ],
          },
        ]}
        onSubmit={handleBulkMultiCreate}
      />
    </div>
  );
};

export default Categories;
