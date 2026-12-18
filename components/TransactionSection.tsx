import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Transaction,
  TransactionType,
  IncomeCategory,
  ExpenseCategory,
  PaymentMethod,
  PaymentMethodConfig,
  PaymentMethodIconType,
  Member,
  Budget,
  Fund,
  CustomCategory,
  Payee,
  Batch,
} from '../types';
import {
  Plus,
  Search,
  Upload,
  Sparkles,
  Loader2,
  X,
  Eye,
  Calendar,
  UserPlus,
  Layers,
  Check,
  ChevronDown,
  Trash2,
  AlertTriangle,
  PieChart,
  Landmark,
  Archive,
  Edit,
  ArrowUpRight,
  ArrowDownRight,
  ArrowDownLeft,
  Camera,
  UserX,
  Tags,
  Building2,
  CreditCard,
  FileText,
  DollarSign,
  Users,
  ArrowLeft,
  Paperclip,
  RotateCcw,
  CheckCircle2,
  Lock,
  Unlock,
} from 'lucide-react';
import { scanReceipt } from '../services/geminiService';
import {
  getCategoryColor,
  buildUnifiedPaymentMethods,
  inferPaymentMethodIconType,
  findFundForCategory,
} from '../constants';
import { motion, AnimatePresence } from 'framer-motion';
import CustomSelect from './CustomSelect';
import CustomDatePicker from './CustomDatePicker';
import Filter from './Filter';
import ActionMenu, { ActionMenuItem } from './ActionMenu';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import ColumnSelector, {
  ColumnOption,
  DraggableTableHeader,
  loadPersistedVisibleColumns,
} from './ColumnSelector';
import SwipeableBottomSheet, { ModalAdaptiveContext } from './SwipeableBottomSheet';
import ListPagination from './ListPagination';
import { PAYMENT_ICON_OPTIONS } from './PaymentMethods';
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
  ConfirmArchiveRestoreModal,
  exportRowsToCsv,
} from './BulkActionSystem';

const TRANSACTION_COLUMNS: ColumnOption[] = [
  { id: 'date', label: 'Date' },
  { id: 'type', label: 'Type' },
  { id: 'party', label: 'Member / Payee' },
  { id: 'category', label: 'Category' },
  { id: 'method', label: 'Method' },
  { id: 'fund', label: 'Fund' },
  { id: 'batch', label: 'Batch' },
  { id: 'description', label: 'Description' },
  { id: 'receipt', label: 'Receipt' },
  { id: 'amount', label: 'Amount' },
  { id: 'options', label: 'Options' },
];

interface TransactionSectionProps {
  type?: TransactionType;
  initialFilter?: 'ALL' | 'INCOME' | 'EXPENSE';
  initialCategoryFilter?: string | null;
  onClearInitialCategoryFilter?: () => void;
  initialPaymentMethodFilter?: string | null;
  onClearInitialPaymentMethodFilter?: () => void;
  initialFundFilter?: string | null;
  onClearInitialFundFilter?: () => void;
  transactions: Transaction[];
  members: Member[];
  payees?: Payee[];
  budgets?: Budget[];
  funds?: Fund[];
  batches?: Batch[];
  customCategories?: CustomCategory[];
  deletedDefaultCategories?: string[];
  customPaymentMethods?: PaymentMethodConfig[];
  deletedDefaultPaymentMethods?: string[];
  onSavePaymentMethods?: (
    methods: PaymentMethodConfig[],
    deletedDefaults?: string[]
  ) => void;
  preselectedAdd?: {
    type: TransactionType;
    category?: string;
    payee?: string;
    budgetId?: string;
    fundId?: string;
    memberId?: string;
    paymentMethod?: string;
  } | null;
  onClearPreselectedAdd?: () => void;
  onNavigateCategories?: () => void;
  onNavigatePayees?: () => void;
  onNavigatePaymentMethods?: () => void;
  onAddTransaction: (transaction: Omit<Transaction, 'id'>) => Promise<Transaction | undefined> | void;
  onUpdateTransaction: (transaction: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onAddMember?: (member: Omit<Member, 'id'>) => Promise<Member | undefined> | Member | void;
  onAddPayee?: (payee: Omit<Payee, 'id'>) => void;
  onAddBatch?: (batch: Omit<Batch, 'id'>) => Promise<Batch | undefined> | void;
  onUpdateBatch?: (batch: Batch) => Promise<void> | void;
  currencySymbol: string;
  quickEntryOnly?: boolean;
  onViewAllTransactions?: () => void;
}

const QUICK_AMOUNTS = [100, 500, 1000, 2000, 5000];
const PAGE_SIZE = 20;

const TransactionSection: React.FC<TransactionSectionProps> = ({
  initialFilter = 'ALL',
  initialCategoryFilter = null,
  onClearInitialCategoryFilter,
  initialPaymentMethodFilter = null,
  onClearInitialPaymentMethodFilter,
  initialFundFilter = null,
  onClearInitialFundFilter,
  transactions,
  members,
  payees = [],
  budgets = [],
  funds = [],
  batches = [],
  customCategories = [],
  deletedDefaultCategories = [],
  customPaymentMethods = [],
  deletedDefaultPaymentMethods = [],
  onSavePaymentMethods,
  preselectedAdd = null,
  onClearPreselectedAdd,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onAddMember,
  onAddPayee,
  onAddBatch,
  onUpdateBatch,
  currencySymbol,
  quickEntryOnly = false,
  onViewAllTransactions,
}) => {
  // Bottom-Right FAB Speed-Dial Fan-Out State
  const [showFabMenu, setShowFabMenu] = useState(false);

  // Mobile detection for hiding Receipt column on mobile (< 640px)
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 640);
    checkViewport();
    window.addEventListener('resize', checkViewport, { passive: true });
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  // 3-Mode View Switcher: TITLE | SMALL | MEDIUM
  const [viewMode, setViewMode] = useState<PageViewMode>('TITLE');
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(TRANSACTION_COLUMNS, 'transactions')
  );
  const [formError, setFormError] = useState<string>('');

  const availableColumns = useMemo(
    () =>
      isMobile
        ? TRANSACTION_COLUMNS.filter(c => c.id !== 'receipt')
        : TRANSACTION_COLUMNS,
    [isMobile]
  );

  const isColVisible = (id: string) => {
    if (isMobile && id === 'receipt') return false;
    return visibleColumns.includes(id);
  };

  // Add / Edit Transaction Modal State
  const [isAdding, setIsAdding] = useState<boolean>(Boolean(quickEntryOnly));
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [isAddingPayee, setIsAddingPayee] = useState(false);
  const [isAddingPaymentMethod, setIsAddingPaymentMethod] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (quickEntryOnly) {
      setIsAdding(true);
    } else if (!preselectedAdd) {
      setIsAdding(false);
      setEditingId(null);
    }
  }, [quickEntryOnly, preselectedAdd]);

  // Continuous Batch Entry Session History State
  const [sessionAddedList, setSessionAddedList] = useState<Transaction[]>([]);
  const amountInputRef = useRef<HTMLInputElement>(null);

  // Active Transaction Type inside the Add/Edit Modal ("Income" or "Expense")
  const [formType, setFormType] = useState<TransactionType>(TransactionType.INCOME);

  // Anonymous Toggle for Income Transactions (Hides Member section when ON)
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Confirmation State
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [pendingSaveClose, setPendingSaveClose] = useState<boolean | null>(null);

  // Unified Ledger Tab State (Only ALL, INCOME, EXPENSE)
  const [ledgerTab, setLedgerTab] = useState<'ALL' | 'INCOME' | 'EXPENSE'>(initialFilter);

  useEffect(() => {
    setLedgerTab(initialFilter);
  }, [initialFilter]);

  // Filter States (Year, Month, Date Range, Category, Fund, Budget, Payment Method, Archive Status)
  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [filterBudgetId, setFilterBudgetId] = useState<string>('ALL');
  const [filterFundId, setFilterFundId] = useState<string>('ALL');
  const [filterBatchId, setFilterBatchId] = useState<string>('ALL');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>('ALL');
  const [archiveMode, setArchiveMode] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Apply category filter when navigated from Categories page ("View Transactions")
  useEffect(() => {
    if (initialCategoryFilter) {
      setFilterCategory(initialCategoryFilter);
      setLedgerTab('ALL');
      onClearInitialCategoryFilter?.();
    }
  }, [initialCategoryFilter, onClearInitialCategoryFilter]);

  // Apply payment method filter when navigated from Payment Methods page ("Open in Ledger")
  useEffect(() => {
    if (initialPaymentMethodFilter) {
      setFilterPaymentMethod(initialPaymentMethodFilter);
      setLedgerTab('ALL');
      onClearInitialPaymentMethodFilter?.();
    }
  }, [initialPaymentMethodFilter, onClearInitialPaymentMethodFilter]);

  // Apply fund filter when navigated from Funds page
  useEffect(() => {
    if (initialFundFilter) {
      setFilterFundId(initialFundFilter);
      setLedgerTab('ALL');
      onClearInitialFundFilter?.();
    }
  }, [initialFundFilter, onClearInitialFundFilter]);

  // Popup States
  const [viewingFile, setViewingFile] = useState<string | null>(null);

  // File Upload State
  const [tempFile, setTempFile] = useState<{ file: File; base64: string } | null>(null);
  const [showScanOption, setShowScanOption] = useState(false);

  // Form States
  const [amount, setAmount] = useState('');
  const [formattedAmount, setFormattedAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<string>('');
  const [payee, setPayee] = useState<string>('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<string>(PaymentMethod.CASH);
  const [memberId, setMemberId] = useState<string>('');
  const [selectedBudgetId, setSelectedBudgetId] = useState<string>('');
  const [selectedFundId, setSelectedFundId] = useState<string>('');
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [autoOpenedBatchBanner, setAutoOpenedBatchBanner] = useState<string | null>(null);
  const [showExpenseBatchConfirm, setShowExpenseBatchConfirm] = useState<boolean>(false);

  const [isScanning, setIsScanning] = useState(false);
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentBase64, setAttachmentBase64] = useState('');
  const [isDragOverReceipt, setIsDragOverReceipt] = useState(false);

  // Deductible Processing Fee States
  const [hasProcessingFee, setHasProcessingFee] = useState(false);
  const [feeMode, setFeeMode] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [feeInputValue, setFeeInputValue] = useState('');

  const grossAmountNum = parseFloat(amount || '0') || 0;
  const rawFeeVal = parseFloat(feeInputValue || '0') || 0;
  const computedFeeAmount = hasProcessingFee
    ? Math.min(
        grossAmountNum,
        feeMode === 'PERCENT'
          ? Math.round(((grossAmountNum * rawFeeVal) / 100) * 100) / 100
          : rawFeeVal
      )
    : 0;
  const netRecordedAmount = hasProcessingFee
    ? Math.max(0, Math.round((grossAmountNum - computedFeeAmount) * 100) / 100)
    : grossAmountNum;

  // Searchable Member Dropdown State
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const memberDropdownRef = useRef<HTMLDivElement>(null);

  // Searchable Payee Auto-Suggest Dropdown State
  const [showPayeeDropdown, setShowPayeeDropdown] = useState(false);
  const payeeDropdownRef = useRef<HTMLDivElement>(null);

  // Quick Add Member Form
  const [quickMemName, setQuickMemName] = useState('');
  const [quickMemMobile, setQuickMemMobile] = useState('');

  // Quick Add Payee Form
  const [quickPayeeName, setQuickPayeeName] = useState('');
  const [quickPayeeCategory, setQuickPayeeCategory] = useState<string>(ExpenseCategory.UTILITIES);
  const [quickPayeeMobile, setQuickPayeeMobile] = useState('');

  // Quick Add Payment Method Form (Only Name + Icon)
  const [quickPmName, setQuickPmName] = useState('');
  const [quickPmIcon, setQuickPmIcon] = useState<PaymentMethodIconType>('CASH');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Click outside listener for member & payee dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        memberDropdownRef.current &&
        !memberDropdownRef.current.contains(event.target as Node)
      ) {
        setShowMemberDropdown(false);
      }
      if (
        payeeDropdownRef.current &&
        !payeeDropdownRef.current.contains(event.target as Node)
      ) {
        setShowPayeeDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside, { passive: true });
    document.addEventListener('touchstart', handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Filter active members for dropdown
  const activeMembersList = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  // Filter members for dropdown ONLY when user types at least 1 character
  const filteredMembersForDropdown = useMemo(() => {
    const q = memberSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return activeMembersList.filter(
      m =>
        m.name.toLowerCase().includes(q) ||
        (m.mobile && m.mobile.toLowerCase().includes(q))
    );
  }, [activeMembersList, memberSearchQuery]);

  // Unified Payees Suggestions (Saved Payees + Past Expense Payees)
  const payeeSuggestions = useMemo(() => {
    const map = new Map<
      string,
      { name: string; category?: string; txCount: number; mobile?: string }
    >();

    payees.forEach(p => {
      const key = p.name.trim().toLowerCase();
      if (!key) return;
      map.set(key, {
        name: p.name.trim(),
        category: p.category,
        mobile: p.mobile,
        txCount: 0,
      });
    });

    transactions.forEach(tx => {
      if (tx.type !== TransactionType.EXPENSE || !tx.payee?.trim()) return;
      const rawName = tx.payee.trim();
      const key = rawName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.txCount += 1;
        if (!existing.category && tx.category) {
          existing.category = tx.category;
        }
      } else {
        map.set(key, {
          name: rawName,
          category: tx.category,
          txCount: 1,
        });
      }
    });

    const all = Array.from(map.values()).sort((a, b) => {
      if (b.txCount !== a.txCount) return b.txCount - a.txCount;
      return a.name.localeCompare(b.name);
    });

    if (!payee.trim()) return all;
    const q = payee.trim().toLowerCase();
    return all.filter(
      item =>
        item.name.toLowerCase().includes(q) ||
        (item.category && item.category.toLowerCase().includes(q))
    );
  }, [payees, transactions, payee]);

  // Filtering Logic for Unified Transaction List
  const filteredList = useMemo(() => {
    let filtered = transactions.filter(t =>
      archiveMode === 'ARCHIVED' ? Boolean(t.isArchived) : !t.isArchived
    );

    if (ledgerTab === 'INCOME') {
      filtered = filtered.filter(t => t.type === TransactionType.INCOME);
    } else if (ledgerTab === 'EXPENSE') {
      filtered = filtered.filter(t => t.type === TransactionType.EXPENSE);
    }

    if (selectedYear !== 'ALL') {
      filtered = filtered.filter(
        t => new Date(t.date).getFullYear().toString() === selectedYear
      );
    }
    if (selectedMonth !== 'ALL') {
      filtered = filtered.filter(
        t => new Date(t.date).getMonth().toString() === selectedMonth
      );
    }
    if (startDate) {
      filtered = filtered.filter(t => t.date >= startDate);
    }
    if (endDate) {
      filtered = filtered.filter(t => t.date <= endDate);
    }
    if (filterCategory !== 'ALL') {
      filtered = filtered.filter(t => t.category === filterCategory);
    }
    if (filterBudgetId !== 'ALL') {
      filtered = filtered.filter(t => t.budgetId === filterBudgetId);
    }
    if (filterFundId !== 'ALL') {
      filtered = filtered.filter(
        t => findFundForCategory(t.category, funds, t.fundId)?.id === filterFundId
      );
    }
    if (filterBatchId !== 'ALL') {
      filtered = filtered.filter(t => t.batchId === filterBatchId);
    }
    if (filterPaymentMethod !== 'ALL') {
      filtered = filtered.filter(
        t => (t.paymentMethod || '').toLowerCase() === filterPaymentMethod.toLowerCase()
      );
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(t => {
        const member = members.find(m => m.id === t.memberId);
        const memberName = member?.name.toLowerCase() || '';
        const payeeStr = (t.payee || '').toLowerCase();
        const desc = (t.description || '').toLowerCase();
        const cat = (t.category || '').toLowerCase();
        const pmStr = (t.paymentMethod || '').toLowerCase();
        const amt = t.amount.toString();
        const dateStr = t.date;
        const budgetName =
          budgets.find(b => b.id === t.budgetId)?.name.toLowerCase() || '';
        const fundName =
          findFundForCategory(t.category, funds, t.fundId)?.name.toLowerCase() || '';
        const batchName =
          (t.batchName || batches.find(b => b.id === t.batchId)?.name || '').toLowerCase();

        return (
          memberName.includes(term) ||
          payeeStr.includes(term) ||
          desc.includes(term) ||
          cat.includes(term) ||
          pmStr.includes(term) ||
          amt.includes(term) ||
          dateStr.includes(term) ||
          budgetName.includes(term) ||
          fundName.includes(term) ||
          batchName.includes(term)
        );
      });
    }

    return filtered.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [
    transactions,
    archiveMode,
    ledgerTab,
    selectedYear,
    selectedMonth,
    startDate,
    endDate,
    filterCategory,
    filterBudgetId,
    filterFundId,
    filterBatchId,
    filterPaymentMethod,
    searchTerm,
    members,
    budgets,
    funds,
    batches,
  ]);

  // Reset pagination to page 1 when filters/tabs change
  useEffect(() => {
    setCurrentPage(1);
  }, [
    archiveMode,
    ledgerTab,
    selectedYear,
    selectedMonth,
    startDate,
    endDate,
    filterCategory,
    filterBudgetId,
    filterFundId,
    filterPaymentMethod,
    searchTerm,
    viewMode,
  ]);

  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredList.slice(start, start + PAGE_SIZE);
  }, [filteredList, currentPage]);

  // Bulk Selection Hook (Desktop Checkboxes + Mobile Long-Press)
  const bulk = useBulkSelection(filteredList, t => t.id);
  const [showBulkEditModal, setShowBulkEditModal] = useState(false);
  const [showBulkCreateModal, setShowBulkCreateModal] = useState(false);

  const archivedTxCount = useMemo(
    () => transactions.filter(t => Boolean(t.isArchived)).length,
    [transactions]
  );

  // Summary Totals for Filtered View
  const summaryStats = useMemo(() => {
    const inc = filteredList
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((s, t) => s + t.amount, 0);
    const exp = filteredList
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((s, t) => s + t.amount, 0);
    return { inc, exp, net: inc - exp };
  }, [filteredList]);

  // Year & Month Options for CustomSelect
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

  const monthOptions = [
    { value: 'ALL', label: 'All Months' },
    { value: '0', label: 'January' },
    { value: '1', label: 'February' },
    { value: '2', label: 'March' },
    { value: '3', label: 'April' },
    { value: '4', label: 'May' },
    { value: '5', label: 'June' },
    { value: '6', label: 'July' },
    { value: '7', label: 'August' },
    { value: '8', label: 'September' },
    { value: '9', label: 'October' },
    { value: '10', label: 'November' },
    { value: '11', label: 'December' },
  ];

  // Custom category color map
  const customColorMap = useMemo(() => {
    const map: Record<string, string> = {};
    customCategories.forEach(c => {
      if (c.color) map[c.name] = c.color;
    });
    return map;
  }, [customCategories]);

  // Filter Popover Options for Category and Fund/Budget
  const filterCategoryOptions = useMemo(() => {
    const deletedSet = new Set(deletedDefaultCategories.map(d => d.toLowerCase()));
    const set = new Set<string>();

    if (ledgerTab === 'ALL' || ledgerTab === 'INCOME') {
      Object.values(IncomeCategory).forEach(c => {
        if (
          !deletedSet.has(`${TransactionType.INCOME}::${c}`.toLowerCase()) &&
          !deletedSet.has(c.toLowerCase())
        ) {
          set.add(c);
        }
      });
    }
    if (ledgerTab === 'ALL' || ledgerTab === 'EXPENSE') {
      Object.values(ExpenseCategory).forEach(c => {
        if (
          !deletedSet.has(`${TransactionType.EXPENSE}::${c}`.toLowerCase()) &&
          !deletedSet.has(c.toLowerCase())
        ) {
          set.add(c);
        }
      });
    }

    customCategories.forEach(c => {
      if (ledgerTab === 'ALL' || c.type === ledgerTab) {
        set.add(c.name);
      }
    });

    transactions.forEach(t => {
      if (ledgerTab === 'ALL' || t.type === ledgerTab) {
        set.add(t.category);
      }
    });

    return [
      { value: 'ALL', label: 'All Categories' },
      ...Array.from(set)
        .sort((a, b) => a.localeCompare(b))
        .map(c => ({ value: c, label: c })),
    ];
  }, [ledgerTab, customCategories, deletedDefaultCategories, transactions]);

  const filterBudgetOptions = useMemo(() => {
    return [
      { value: 'ALL', label: 'All Budgets' },
      ...budgets
        .filter(b => !b.isArchived)
        .map(b => ({
          value: b.id,
          label: b.name,
          sublabel: b.year ? `${b.year}` : undefined,
        })),
    ];
  }, [budgets]);

  const filterFundOptions = useMemo(() => {
    return [
      { value: 'ALL', label: 'All Church Funds' },
      ...funds
        .filter(f => !f.isArchived)
        .map(f => ({
          value: f.id,
          label: f.name,
        })),
    ];
  }, [funds]);

  // Map each batch to a stable sequential "Batch 1", "Batch 2" label
  const batchNumberMap = useMemo(() => {
    const map: Record<string, string> = {};
    const ordered = [...batches].sort((a, b) =>
      (a.createdAt || a.date || '').localeCompare(b.createdAt || b.date || '')
    );
    let maxSeq = 0;
    ordered.forEach((b, idx) => {
      const mBatch = `${b.batchNumber || ''} ${b.name || ''}`.match(/Batch\s*#?(\d+)/i);
      if (mBatch) {
        const num = parseInt(mBatch[1], 10);
        if (num > maxSeq) maxSeq = num;
        map[b.id] = `Batch ${num}`;
      } else {
        maxSeq = Math.max(maxSeq + 1, idx + 1);
        map[b.id] = `Batch ${maxSeq}`;
      }
    });
    return map;
  }, [batches]);

  const getNextSequentialBatchLabel = () => {
    const nums = batches
      .map(b => {
        const raw = `${batchNumberMap[b.id] || ''} ${b.batchNumber || ''} ${b.name || ''}`;
        const m = raw.match(/Batch\s*#?(\d+)/i);
        return m ? parseInt(m[1], 10) : 0;
      })
      .filter(n => !isNaN(n) && n > 0);
    const nextNum = nums.length > 0 ? Math.max(...nums) + 1 : batches.length + 1;
    return `Batch ${nextNum}`;
  };

  const filterBatchOptions = useMemo(() => {
    return [
      { value: 'ALL', label: 'All Batches' },
      ...batches
        .filter(b => !b.isArchived)
        .map(b => {
          const seqLabel = batchNumberMap[b.id] || b.batchNumber || b.name;
          return {
            value: b.id,
            label: seqLabel,
            sublabel: b.status === 'CLOSED' ? 'Closed' : 'Open',
          };
        }),
    ];
  }, [batches, batchNumberMap]);

  // Combined Built-in + Custom Category Options for CustomSelect inside Add/Edit Modal
  const categoryOptions = useMemo(() => {
    const deletedSet = new Set(deletedDefaultCategories.map(d => d.toLowerCase()));
    const builtIn = (
      formType === TransactionType.INCOME
        ? Object.values(IncomeCategory)
        : Object.values(ExpenseCategory)
    ).filter(
      c =>
        !deletedSet.has(`${formType}::${c}`.toLowerCase()) &&
        !deletedSet.has(c.toLowerCase())
    );

    const customNames = customCategories
      .filter(c => c.type === formType)
      .map(c => c.name)
      .filter(name => !builtIn.some(b => b.toLowerCase() === name.toLowerCase()));

    const allCats = [...builtIn, ...customNames];
    if (allCats.length === 0) {
      allCats.push('General');
    }
    return allCats.map(c => ({ value: c, label: c }));
  }, [formType, customCategories, deletedDefaultCategories]);

  const budgetOptions = useMemo(() => {
    return [
      { value: '', label: 'None (No Budget)' },
      ...budgets
        .filter(b => !b.isArchived)
        .map(b => ({
          value: b.id,
          label: `${b.name} (${b.year || 'All Time'})`,
        })),
    ];
  }, [budgets]);

  const activeFundOptions = useMemo(() => {
    return [
      { value: '', label: 'None (Unassigned)' },
      ...funds
        .filter(f => !f.isArchived && f.isVisible !== false)
        .map(f => ({
          value: f.id,
          label: f.name,
          sublabel: f.isDefault ? 'Default Church Fund' : undefined,
        })),
    ];
  }, [funds]);

  const resolveBatchKind = (b: Batch): 'INCOME' | 'EXPENSE' => {
    if (b.type === 'EXPENSE' || b.batchType === 'EXPENSE') return 'EXPENSE';
    if (b.type === 'INCOME' || b.batchType === 'INCOME') return 'INCOME';
    const bTxs = transactions.filter(t => !t.isArchived && t.batchId === b.id);
    if (bTxs.length > 0 && bTxs.every(t => t.type === TransactionType.EXPENSE)) {
      return 'EXPENSE';
    }
    return 'INCOME';
  };

  const batchOptions = useMemo(() => {
    const targetKind = formType === TransactionType.EXPENSE ? 'EXPENSE' : 'INCOME';
    const activeList = batches
      .filter(b => !b.isArchived && resolveBatchKind(b) === targetKind)
      .sort((a, b) => {
        const aOpen = a.status !== 'CLOSED' ? 1 : 0;
        const bOpen = b.status !== 'CLOSED' ? 1 : 0;
        if (aOpen !== bOpen) return bOpen - aOpen;
        const aNum = parseInt((batchNumberMap[a.id] || '').replace(/\D+/g, '') || '0', 10);
        const bNum = parseInt((batchNumberMap[b.id] || '').replace(/\D+/g, '') || '0', 10);
        return bNum - aNum;
      });
    return [
      { value: '', label: 'None (Unbatched)' },
      ...activeList.map(b => {
        const seqLabel = batchNumberMap[b.id] || b.batchNumber || b.name;
        const customSuffix =
          b.name && b.name.toLowerCase() !== seqLabel.toLowerCase()
            ? ` · ${b.name}`
            : '';
        return {
          value: b.id,
          label: `${seqLabel}${customSuffix} (${b.status === 'CLOSED' ? 'Closed' : 'Open'})`,
        };
      }),
    ];
  }, [batches, batchNumberMap, formType, transactions]);

  const selectedBatchObj = useMemo(
    () => (selectedBatchId ? batches.find(b => b.id === selectedBatchId) || null : null),
    [batches, selectedBatchId]
  );

  const handleCreateNewBatchInline = async (batchTypeForNew?: TransactionType) => {
    if (!onAddBatch) return;
    const nextLabel = getNextSequentialBatchLabel();
    const effectiveType = batchTypeForNew || formType;
    const created = await onAddBatch({
      name: nextLabel,
      batchNumber: nextLabel,
      date: date || new Date().toISOString().split('T')[0],
      batchType: effectiveType === TransactionType.EXPENSE ? 'EXPENSE' : 'INCOME',
      type: effectiveType === TransactionType.EXPENSE ? 'EXPENSE' : 'INCOME',
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    });
    setShowExpenseBatchConfirm(false);
    if (created && created.id) {
      setSelectedBatchId(created.id);
    }
    return created;
  };

  const handleToggleSelectedBatchStatus = async () => {
    if (!selectedBatchObj || !onUpdateBatch) return;
    const nextStatus = selectedBatchObj.status === 'CLOSED' ? 'OPEN' : 'CLOSED';
    await onUpdateBatch({
      ...selectedBatchObj,
      status: nextStatus,
    });
    if (nextStatus === 'CLOSED') {
      setAutoOpenedBatchBanner(null);
    }
  };

  // Unified Payment Methods (Built-in + Custom, minus Deleted Defaults)
  const unifiedPaymentMethods = useMemo(() => {
    return buildUnifiedPaymentMethods(
      customPaymentMethods,
      deletedDefaultPaymentMethods
    );
  }, [customPaymentMethods, deletedDefaultPaymentMethods]);

  const getDefaultPaymentMethodForType = (_type: TransactionType): string => {
    if (unifiedPaymentMethods.length > 0) return unifiedPaymentMethods[0].name;
    return PaymentMethod.CASH;
  };

  // Payment Method Options for CustomSelect inside Add/Edit Transaction Modal
  const paymentMethodOptions = useMemo(() => {
    const opts = unifiedPaymentMethods.map(m => ({
      value: m.name,
      label: m.name,
    }));

    // Ensure currently selected paymentMethod is always visible when editing
    if (
      paymentMethod &&
      !opts.some(o => o.value.toLowerCase() === paymentMethod.toLowerCase())
    ) {
      opts.push({
        value: paymentMethod,
        label: paymentMethod,
      });
    }

    if (opts.length === 0) {
      opts.push({ value: PaymentMethod.CASH, label: PaymentMethod.CASH });
    }

    return opts;
  }, [unifiedPaymentMethods, paymentMethod]);

  const filterPaymentMethodOptions = useMemo(() => {
    const set = new Set<string>();
    unifiedPaymentMethods.forEach(m => set.add(m.name));
    transactions.forEach(t => {
      if (t.paymentMethod) set.add(t.paymentMethod);
    });
    return [
      { value: 'ALL', label: 'All Payment Methods' },
      ...Array.from(set).map(m => ({ value: m, label: m })),
    ];
  }, [unifiedPaymentMethods, transactions]);

  const getDefaultFundId = (): string => {
    const def = funds.find(f => !f.isArchived && f.isDefault);
    if (def) return def.id;
    const firstActive = funds.find(f => !f.isArchived);
    return firstActive ? firstActive.id : '';
  };

  const applyBatchDefaultForType = async (chosenType: TransactionType) => {
    setShowExpenseBatchConfirm(false);
    if (chosenType === TransactionType.EXPENSE) {
      // Expense batches never auto-open; default to None (Unbatched) unless user selects or creates one manually
      setSelectedBatchId('');
      setAutoOpenedBatchBanner(null);
      return;
    }

    // For Income: check open INCOME batches; if all INCOME batches are CLOSED (or none exist), auto-open next sequential Batch N
    const activeIncomeBatches = batches.filter(
      b => !b.isArchived && resolveBatchKind(b) === 'INCOME'
    );
    const openIncomeBatches = activeIncomeBatches
      .filter(b => b.status !== 'CLOSED')
      .sort((a, b) => {
        const aNum = parseInt((batchNumberMap[a.id] || '').replace(/\D+/g, '') || '0', 10);
        const bNum = parseInt((batchNumberMap[b.id] || '').replace(/\D+/g, '') || '0', 10);
        return bNum - aNum;
      });

    if (openIncomeBatches.length > 0) {
      setSelectedBatchId(openIncomeBatches[0].id);
      setAutoOpenedBatchBanner(null);
    } else if (onAddBatch) {
      const nextLabel = getNextSequentialBatchLabel();
      const created = await onAddBatch({
        name: nextLabel,
        batchNumber: nextLabel,
        date: new Date().toISOString().split('T')[0],
        batchType: 'INCOME',
        type: 'INCOME',
        status: 'OPEN',
        createdAt: new Date().toISOString(),
      });
      if (created && created.id) {
        setSelectedBatchId(created.id);
        setAutoOpenedBatchBanner(created.batchNumber || created.name || nextLabel);
      } else {
        setSelectedBatchId('');
        setAutoOpenedBatchBanner(null);
      }
    } else {
      setSelectedBatchId('');
      setAutoOpenedBatchBanner(null);
    }
  };

  const handleOpenAddModal = async (
    chosenType: TransactionType,
    initialCat?: string,
    initialPayee?: string,
    initialBudgetId?: string,
    initialMemberId?: string,
    initialPaymentMethod?: string,
    initialFundId?: string
  ) => {
    setShowFabMenu(false);
    setEditingId(null);
    setSessionAddedList([]);
    setFormType(chosenType);
    setFormError('');
    setShowExpenseBatchConfirm(false);

    // Category is unselected ('') by default unless explicitly preselected
    const startCat = initialCat || '';
    setCategory(startCat);

    const matchedCustom = startCat
      ? customCategories.find(c => c.name === startCat && c.type === chosenType)
      : undefined;
    const shouldBeAnon =
      chosenType === TransactionType.INCOME &&
      !initialMemberId &&
      (startCat === IncomeCategory.LOOSE_OFFERING ||
        Boolean(matchedCustom?.defaultAnonymous));

    setIsAnonymous(shouldBeAnon);
    setMemberId(initialMemberId || '');
    const matchedMember = initialMemberId
      ? members.find(m => m.id === initialMemberId)
      : undefined;
    setMemberSearchQuery(matchedMember ? matchedMember.name : '');
    setPayee(initialPayee || '');
    setSelectedBudgetId(initialBudgetId || '');
    setSelectedFundId(initialFundId !== undefined ? initialFundId : getDefaultFundId());
    setAmount('');
    setFormattedAmount('');
    setDescription('');
    setPaymentMethod(
      initialPaymentMethod || getDefaultPaymentMethodForType(chosenType)
    );
    setAttachmentName('');
    setAttachmentBase64('');
    setIsAdding(true);

    await applyBatchDefaultForType(chosenType);
  };

  // Automatically open preselected transaction modal when navigated from Categories, Payees, Budgets, Funds, Members, or Payment Methods page
  useEffect(() => {
    if (preselectedAdd) {
      handleOpenAddModal(
        preselectedAdd.type,
        preselectedAdd.category,
        preselectedAdd.payee,
        preselectedAdd.budgetId,
        preselectedAdd.memberId,
        preselectedAdd.paymentMethod,
        preselectedAdd.fundId
      );
      onClearPreselectedAdd?.();
    } else if (quickEntryOnly) {
      handleOpenAddModal(TransactionType.INCOME);
    }
  }, [preselectedAdd, quickEntryOnly]);

  const handleEditClick = (t: Transaction) => {
    setFormType(t.type);
    setDate(t.date);
    const displayGross = t.grossAmount && t.grossAmount > 0 ? t.grossAmount : t.amount;
    setAmount(displayGross.toString());
    setFormattedAmount(displayGross.toLocaleString('en-IN'));
    if (t.feeDeductible || (t.processingFee && t.processingFee > 0)) {
      setHasProcessingFee(true);
      if (t.feePercentage && t.feePercentage > 0) {
        setFeeMode('PERCENT');
        setFeeInputValue(String(t.feePercentage));
      } else {
        setFeeMode('FIXED');
        setFeeInputValue(String(t.processingFee || ''));
      }
    } else {
      setHasProcessingFee(false);
      setFeeInputValue('');
    }
    setCategory(t.category);
    setPayee(t.payee || '');
    setDescription(t.description);
    setPaymentMethod(t.paymentMethod);
    setMemberId(t.memberId || '');
    setIsAnonymous(t.type === TransactionType.INCOME && !t.memberId);

    const member = members.find(m => m.id === t.memberId);
    setMemberSearchQuery(member ? member.name : '');

    setSelectedBudgetId(t.budgetId || '');
    setSelectedFundId(t.fundId || '');
    setSelectedBatchId(t.batchId || '');
    setAttachmentBase64(t.attachmentUrl || '');
    setAttachmentName(t.attachmentUrl ? 'Existing Attachment' : '');

    setEditingId(t.id);
    setIsAdding(true);
  };

  const handleSelectMember = (member: Member) => {
    setMemberId(member.id);
    setMemberSearchQuery(member.name);
    setShowMemberDropdown(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      setTempFile({
        file,
        base64: reader.result as string,
      });

      if (file.type.startsWith('image/')) {
        setShowScanOption(true);
      } else {
        setAttachmentName(file.name);
        setAttachmentBase64(reader.result as string);
        setTempFile(null);
      }
    };
    e.target.value = '';
  };

  const handleScanChoice = async (shouldScan: boolean) => {
    if (!tempFile) return;

    setAttachmentName(tempFile.file.name);
    setAttachmentBase64(tempFile.base64);
    setShowScanOption(false);

    if (shouldScan) {
      setIsScanning(true);
      try {
        const mimeType = tempFile.base64.match(/data:([^;]+);/)?.[1] || 'image/jpeg';
        const base64Data = tempFile.base64.split(',')[1];

        const result = await scanReceipt(base64Data, mimeType);

        if (result) {
          if (result.amount) {
            setAmount(result.amount.toString());
            setFormattedAmount(result.amount.toLocaleString('en-IN'));
          }
          if (result.date) setDate(result.date);
          if (result.description) setDescription(result.description);

          if (result.category) {
            const currentCategories =
              formType === TransactionType.INCOME
                ? Object.values(IncomeCategory)
                : Object.values(ExpenseCategory);

            const matchedCategory =
              currentCategories.find(
                c => c.toLowerCase() === result.category.toLowerCase()
              ) ||
              currentCategories.find(c =>
                result.category.toLowerCase().includes(c.toLowerCase())
              ) ||
              currentCategories.find(c =>
                c.toLowerCase().includes(result.category.toLowerCase())
              );

            if (matchedCategory) {
              setCategory(matchedCategory);
            }
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsScanning(false);
      }
    }
    setTempFile(null);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/,/g, '');
    if (raw === '' || /^\d+$/.test(raw)) {
      setAmount(raw);
      if (raw) {
        setFormattedAmount(parseInt(raw).toLocaleString('en-IN'));
      } else {
        setFormattedAmount('');
      }
    }
  };

  const handleQuickAmount = (val: number, e: React.MouseEvent) => {
    e.preventDefault();
    const currentVal = parseInt(amount || '0');
    const newVal = currentVal + val;
    setAmount(newVal.toString());
    setFormattedAmount(newVal.toLocaleString('en-IN'));
  };

  const saveTransaction = (closeAfterSave: boolean) => {
    if (!amount || parseFloat(amount) <= 0) {
      setFormError('Please enter a valid transaction amount.');
      return;
    }

    if (!category) {
      setFormError('Please select a category before saving.');
      return;
    }

    setFormError('');
    setPendingSaveClose(closeAfterSave);
  };

  const executeSaveTransaction = async (closeAfterSave: boolean) => {
    setFormError('');
    const effectiveCategory = category;
    const resolvedFund = findFundForCategory(effectiveCategory, funds);
    const matchedBatch = selectedBatchId
      ? batches.find(b => b.id === selectedBatchId)
      : undefined;

    const transactionData = {
      date,
      amount: netRecordedAmount,
      ...(hasProcessingFee && computedFeeAmount > 0
        ? {
            grossAmount: grossAmountNum,
            processingFee: computedFeeAmount,
            feeDeductible: true,
            ...(feeMode === 'PERCENT' && rawFeeVal > 0
              ? { feePercentage: rawFeeVal }
              : {}),
          }
        : {
            grossAmount: undefined,
            processingFee: undefined,
            feeDeductible: false,
            feePercentage: undefined,
          }),
      type: formType,
      category: effectiveCategory,
      description,
      paymentMethod,
      ...(formType === TransactionType.EXPENSE && payee.trim()
        ? { payee: payee.trim() }
        : {}),
      ...(formType === TransactionType.INCOME &&
      !isAnonymous &&
      (memberId ||
        (memberSearchQuery.trim()
          ? members.find(
              m =>
                m.name.trim().toLowerCase() ===
                memberSearchQuery.trim().toLowerCase()
            )?.id
          : undefined))
        ? {
            memberId:
              memberId ||
              members.find(
                m =>
                  m.name.trim().toLowerCase() ===
                  memberSearchQuery.trim().toLowerCase()
              )?.id,
          }
        : {}),
      ...(attachmentBase64 ? { attachmentUrl: attachmentBase64 } : {}),
      ...(selectedBudgetId ? { budgetId: selectedBudgetId } : {}),
      ...(resolvedFund ? { fundId: resolvedFund.id } : {}),
      ...(selectedBatchId
        ? {
            batchId: selectedBatchId,
            batchName:
              (matchedBatch && batchNumberMap[matchedBatch.id]) ||
              matchedBatch?.batchNumber ||
              matchedBatch?.name,
          }
        : {
            batchId: undefined,
            batchName: undefined,
          }),
    };

    if (editingId) {
      const existing = transactions.find(item => item.id === editingId);
      const updatedTx: Transaction = {
        ...existing,
        ...transactionData,
        id: editingId,
      };
      onUpdateTransaction(updatedTx);
      setSessionAddedList(prev =>
        prev.some(item => item.id === editingId)
          ? prev.map(item => (item.id === editingId ? updatedTx : item))
          : prev
      );
    } else {
      const created = await onAddTransaction(transactionData);
      if (created) {
        setSessionAddedList(prev => [created, ...prev]);
      }
    }

    if (closeAfterSave) {
      setAmount('');
      setFormattedAmount('');
      setDescription('');
      setPayee('');
      setCategory('');
      setAttachmentName('');
      setAttachmentBase64('');
      setMemberId('');
      setMemberSearchQuery('');
      setIsAnonymous(false);
      setSelectedBudgetId('');
      setSelectedFundId(getDefaultFundId());
      setSelectedBatchId('');
      setEditingId(null);
      if (quickEntryOnly) {
        setIsAdding(true);
        if (onViewAllTransactions) {
          onViewAllTransactions();
        }
      } else {
        setSessionAddedList([]);
        setIsAdding(false);
      }
    } else {
      // Save & Add Next: Keep ONLY Payment Method, Category, Budget/Fund, and Date; reset everything else to normal
      const matchedCustom = effectiveCategory
        ? customCategories.find(
            c => c.name === effectiveCategory && c.type === formType
          )
        : undefined;
      const defaultAnonForCategory =
        formType === TransactionType.INCOME &&
        (effectiveCategory === IncomeCategory.LOOSE_OFFERING ||
          Boolean(matchedCustom?.defaultAnonymous));

      setAmount('');
      setFormattedAmount('');
      setHasProcessingFee(false);
      setFeeInputValue('');
      setDescription('');
      setMemberId('');
      setMemberSearchQuery('');
      setIsAnonymous(defaultAnonForCategory);
      setPayee('');
      setAttachmentName('');
      setAttachmentBase64('');
      setEditingId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveTransaction(Boolean(editingId));
  };

  const handleQuickAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = quickMemName.trim();
    if (trimmedName && onAddMember) {
      const created = await onAddMember({
        name: trimmedName,
        mobile: quickMemMobile.trim(),
      });
      setIsAnonymous(false);
      setMemberSearchQuery(trimmedName);
      setShowMemberDropdown(false);
      if (created && typeof created === 'object' && 'id' in created) {
        setMemberId(created.id);
      }
      setQuickMemName('');
      setQuickMemMobile('');
      setIsAddingMember(false);
    }
  };

  const handleQuickAddPayee = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickPayeeName.trim();
    if (!trimmed) return;
    if (onAddPayee) {
      onAddPayee({
        name: trimmed,
        category: quickPayeeCategory || category || undefined,
        mobile: quickPayeeMobile.trim() || undefined,
      });
    }
    setPayee(trimmed);
    if (quickPayeeCategory && !category) {
      setCategory(quickPayeeCategory);
    }
    setQuickPayeeName('');
    setQuickPayeeCategory('');
    setQuickPayeeMobile('');
    setIsAddingPayee(false);
    setShowPayeeDropdown(false);
  };

  const handleQuickAddPaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickPmName.trim();
    if (!trimmed) return;

    if (onSavePaymentMethods) {
      const nextMethods: PaymentMethodConfig[] = unifiedPaymentMethods.map(m => ({
        id: m.id,
        name: m.name,
        iconType: m.iconType,
        isBuiltIn: m.isBuiltIn,
      }));

      if (!nextMethods.some(m => m.name.toLowerCase() === trimmed.toLowerCase())) {
        nextMethods.push({
          id: `pm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: trimmed,
          iconType: quickPmIcon || inferPaymentMethodIconType(trimmed),
        });
      }

      const nextDeleted = deletedDefaultPaymentMethods.filter(
        d => d.toLowerCase() !== trimmed.toLowerCase()
      );
      onSavePaymentMethods(nextMethods, nextDeleted);
    }

    setPaymentMethod(trimmed);
    setQuickPmName('');
    setQuickPmIcon('CASH');
    setIsAddingPaymentMethod(false);
  };

  const confirmDelete = () => {
    if (deleteId) {
      onDeleteTransaction(deleteId);
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5 relative pb-24">
      {!quickEntryOnly && !isAdding && (
        <>
      {/* Compact Header: Title Only on left, Search Icon + Filter + Columns + ViewSwitcher on right */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            Transactions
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
            title="Search transactions"
            aria-label="Search transactions"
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
            monthOptions={monthOptions}
            startDate={startDate}
            onStartDateChange={setStartDate}
            endDate={endDate}
            onEndDateChange={setEndDate}
            extraFilters={[
              {
                label: 'Category',
                value: filterCategory,
                defaultValue: 'ALL',
                options: filterCategoryOptions,
                onChange: setFilterCategory,
              },
              {
                label: 'Payment Method',
                value: filterPaymentMethod,
                defaultValue: 'ALL',
                options: filterPaymentMethodOptions,
                onChange: setFilterPaymentMethod,
              },
              {
                label: 'Church Fund',
                value: filterFundId,
                defaultValue: 'ALL',
                options: filterFundOptions,
                onChange: setFilterFundId,
              },
              {
                label: 'Budget',
                value: filterBudgetId,
                defaultValue: 'ALL',
                options: filterBudgetOptions,
                onChange: setFilterBudgetId,
              },
              {
                label: 'Batch',
                value: filterBatchId,
                defaultValue: 'ALL',
                options: filterBatchOptions,
                onChange: setFilterBatchId,
              },
            ]}
          />

          <button
            type="button"
            onClick={() =>
              setArchiveMode(prev => (prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'))
            }
            title={
              archiveMode === 'ARCHIVED'
                ? 'Viewing Archived Transactions (Click for Active)'
                : `View Archived Transactions (${archivedTxCount})`
            }
            className={`hidden sm:flex h-9 px-2.5 rounded-xl border text-xs font-semibold items-center gap-1.5 transition-all shrink-0 ${
              archiveMode === 'ARCHIVED'
                ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-sm'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>
              {archiveMode === 'ARCHIVED' ? `Archived (${archivedTxCount})` : 'Archive'}
            </span>
          </button>

          {viewMode === 'TITLE' && (
            <ColumnSelector
              columns={availableColumns}
              visibleColumns={visibleColumns}
              onChange={setVisibleColumns}
              storageKey="transactions_v2"
            />
          )}

          <ViewSwitcher
            viewMode={viewMode}
            onChange={setViewMode}
            layoutId="transactionsViewMode"
          />

          <BulkToolbarControls
            selectedCount={bulk.selectedCount}
            totalCount={bulk.totalCount}
            isAllSelected={bulk.isAllSelected}
            onToggleSelectAll={bulk.toggleSelectAll}
          />

          <button
            type="button"
            onClick={() => handleOpenAddModal(TransactionType.INCOME)}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Income</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAddModal(TransactionType.EXPENSE)}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>

          <MobileHeaderMenu
            archiveMode={archiveMode}
            onToggleArchive={() =>
              setArchiveMode(prev => (prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'))
            }
            archivedCount={archivedTxCount}
            columns={availableColumns}
            visibleColumns={visibleColumns}
            onChangeColumns={setVisibleColumns}
            showColumns={viewMode === 'TITLE'}
            storageKey="transactions_v2"
          />
        </PageTopActions>
      </div>

      {archiveMode === 'ARCHIVED' && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/60 animate-fade-in">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setArchiveMode('ACTIVE')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-slate-200 shadow-2xs transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Transactions</span>
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-black text-velaza-900 dark:text-white truncate flex items-center gap-2">
                <Archive className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Archived Records</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-mono tabular-nums">
                  {archivedTxCount}
                </span>
              </h2>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Search Input & Active Filter Chips */}
      {(isSearchOpen ||
        Boolean(searchTerm) ||
        filterCategory !== 'ALL' ||
        filterPaymentMethod !== 'ALL' ||
        filterBudgetId !== 'ALL' ||
        filterBatchId !== 'ALL' ||
        Boolean(startDate) ||
        Boolean(endDate)) && (
        <div className="space-y-2">
          {(isSearchOpen || Boolean(searchTerm)) && (
            <div className="relative animate-fade-in">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-velaza-400" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search member, payee, category, payment method, notes..."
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

          {(filterCategory !== 'ALL' ||
            filterPaymentMethod !== 'ALL' ||
            filterBudgetId !== 'ALL' ||
            filterBatchId !== 'ALL' ||
            Boolean(startDate) ||
            Boolean(endDate)) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-velaza-500 dark:text-slate-400 font-medium">
                Active filters:
              </span>
              {filterCategory !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setFilterCategory('ALL')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-slate-200 font-semibold hover:bg-velaza-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  <Tags className="w-3 h-3" />
                  <span>Category: {filterCategory}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filterPaymentMethod !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setFilterPaymentMethod('ALL')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-slate-200 font-semibold hover:bg-velaza-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  <CreditCard className="w-3 h-3" />
                  <span>Method: {filterPaymentMethod}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filterBudgetId !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setFilterBudgetId('ALL')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-slate-200 font-semibold hover:bg-velaza-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  <PieChart className="w-3 h-3" />
                  <span>
                    Budget: {budgets.find(b => b.id === filterBudgetId)?.name || 'Selected'}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {filterBatchId !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setFilterBatchId('ALL')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                >
                  <Layers className="w-3 h-3" />
                  <span>
                    Batch: {batches.find(b => b.id === filterBatchId)?.name || 'Selected'}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-slate-200 font-semibold hover:bg-velaza-200 dark:hover:bg-neutral-700 transition-colors"
                >
                  <Calendar className="w-3 h-3" />
                  <span>
                    {startDate || '...'} to {endDate || '...'}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Streamlined 3-Tab Filter Bar (All | Income | Expense) */}
      <div className="grid grid-cols-3 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full transition-colors relative">
        {(
          [
            { id: 'ALL', label: 'All', icon: Layers },
            { id: 'INCOME', label: 'Income', icon: ArrowDownLeft },
            { id: 'EXPENSE', label: 'Expenses', icon: ArrowUpRight },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = ledgerTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setLedgerTab(tab.id)}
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

      {/* Main Content Area: Smooth 3-View Switcher (TITLE | SMALL | MEDIUM) */}
      {filteredList.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-8 text-center border border-velaza-200 dark:border-neutral-800 text-velaza-500 dark:text-slate-400 text-xs">
          <p>No transactions found matching your filters. Tap the + button in the bottom-right to add one.</p>
        </div>
      ) : (
        <div>
          {viewMode === 'TITLE' && (
            <div key="tx-title" className="space-y-3 animate-fade-in">
              <div className="bg-white dark:bg-neutral-900 rounded-2xl shadow-card border border-velaza-200 dark:border-neutral-800 overflow-visible">
              {/* Unified Responsive List Table (Real-Time Columns on Mobile & Desktop) */}
              <div className="overflow-x-auto rounded-2xl">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="text-[11px] text-velaza-500 dark:text-slate-400 uppercase bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-800">
                    <tr>
                      <th className="w-9 px-3 py-3.5 text-center">
                        <BulkCheckbox
                          checked={bulk.isAllSelected}
                          onChange={() => bulk.toggleSelectAll()}
                          isSelectionMode={bulk.isSelectionMode}
                          title="Select all transactions"
                        />
                      </th>
                      {visibleColumns.map(colId => {
                        switch (colId) {
                          case 'date':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                className="w-px px-3 py-3 whitespace-nowrap font-bold"
                              >
                                Date
                              </DraggableTableHeader>
                            );
                          case 'type':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                className="w-px px-3 py-3 whitespace-nowrap font-bold"
                              >
                                Type
                              </DraggableTableHeader>
                            );
                          case 'party':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                className="px-3.5 py-3 whitespace-nowrap font-bold"
                              >
                                Member / Payee
                              </DraggableTableHeader>
                            );
                          case 'category':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                className="w-px px-3 py-3 whitespace-nowrap font-bold"
                              >
                                Category
                              </DraggableTableHeader>
                            );
                          case 'method':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                className="w-px px-3 py-3 whitespace-nowrap font-bold"
                              >
                                Method
                              </DraggableTableHeader>
                            );
                          case 'fund':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                className="px-3.5 py-3 whitespace-nowrap font-bold"
                              >
                                Fund
                              </DraggableTableHeader>
                            );
                          case 'batch':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                className="w-px px-3.5 py-3 font-bold whitespace-nowrap"
                              >
                                Batch
                              </DraggableTableHeader>
                            );
                          case 'description':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                className="px-3.5 py-3 font-bold"
                              >
                                Description
                              </DraggableTableHeader>
                            );
                          case 'receipt':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                align="center"
                                className="w-px px-3 py-3 text-center whitespace-nowrap font-bold"
                              >
                                Receipt
                              </DraggableTableHeader>
                            );
                          case 'amount':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                align="right"
                                className="w-px px-3 py-3 text-right whitespace-nowrap font-bold"
                              >
                                Amount
                              </DraggableTableHeader>
                            );
                          case 'options':
                            return (
                              <DraggableTableHeader
                                key={colId}
                                colId={colId}
                                visibleColumns={visibleColumns}
                                onReorderColumns={setVisibleColumns}
                                storageKey="transactions_v2"
                                align="right"
                                className="w-px px-3 py-3 text-right whitespace-nowrap font-bold"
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
                    {paginatedList.map(t => {
                      const isInc = t.type === TransactionType.INCOME;
                      const memberOrPayee = isInc
                        ? members.find(m => m.id === t.memberId)?.name || 'Anonymous'
                        : t.payee || '-';
                      const resolvedFund = findFundForCategory(t.category, funds, t.fundId);
                      const fundName = resolvedFund?.name;
                      const budgetName = budgets.find(b => b.id === t.budgetId)?.name;
                      const fundOrBudgetDisplay =
                        fundName && budgetName
                          ? `${fundName} · ${budgetName}`
                          : fundName || budgetName || '-';

                      const menuItems: ActionMenuItem[] = [];
                      if (t.attachmentUrl) {
                        menuItems.push({
                          label: 'View Receipt',
                          icon: Eye,
                          onClick: () => setViewingFile(t.attachmentUrl!),
                        });
                      }
                      menuItems.push(
                        {
                          label: 'Edit Transaction',
                          icon: Edit,
                          onClick: () => handleEditClick(t),
                        },
                        {
                          label: t.isArchived ? 'Restore Transaction' : 'Archive Transaction',
                          icon: t.isArchived ? RotateCcw : Archive,
                          onClick: () =>
                            onUpdateTransaction({
                              ...t,
                              isArchived: !t.isArchived,
                              archivedAt: !t.isArchived
                                ? new Date().toISOString()
                                : undefined,
                            }),
                        },
                        {
                          label: 'Delete Transaction',
                          icon: Trash2,
                          variant: 'danger',
                          onClick: () => setDeleteId(t.id),
                        }
                      );

                      const isRowSelected = bulk.isSelected(t.id);

                      return (
                        <tr
                          key={t.id}
                          {...bulk.getItemSelectionProps(t.id)}
                          className={`transition-colors ${
                            isRowSelected
                              ? 'bg-velaza-50/90 dark:bg-emerald-950/35'
                              : 'hover:bg-velaza-50 dark:hover:bg-neutral-800/50'
                          }`}
                        >
                          <td className="px-3 py-3 align-middle text-center w-9">
                            <BulkCheckbox
                              checked={isRowSelected}
                              onChange={() => bulk.toggleSelect(t.id)}
                              isSelectionMode={bulk.isSelectionMode}
                            />
                          </td>
                          {visibleColumns.map(colId => {
                            switch (colId) {
                              case 'date':
                                return (
                                  <td
                                    key={colId}
                                    className="w-px px-3 py-3 align-middle font-mono tabular-nums text-velaza-700 dark:text-slate-300 whitespace-nowrap text-xs"
                                  >
                                    {new Date(t.date).toLocaleDateString()}
                                  </td>
                                );
                              case 'type':
                                return (
                                  <td key={colId} className="w-px px-3 py-3 align-middle whitespace-nowrap">
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold ${
                                        isInc
                                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                          : 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                                      }`}
                                    >
                                      {isInc ? (
                                        <ArrowDownLeft className="w-3 h-3" />
                                      ) : (
                                        <ArrowUpRight className="w-3 h-3" />
                                      )}
                                      {isInc ? 'Income' : 'Expense'}
                                    </span>
                                  </td>
                                );
                              case 'party':
                                return (
                                  <td
                                    key={colId}
                                    className="px-3.5 py-3 align-middle font-semibold text-velaza-900 dark:text-white text-xs sm:text-sm whitespace-nowrap"
                                  >
                                    <div className="leading-snug">
                                      {memberOrPayee}
                                    </div>
                                  </td>
                                );
                              case 'category':
                                return (
                                  <td key={colId} className="w-px px-3 py-3 align-middle whitespace-nowrap">
                                    <span
                                      className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${getCategoryColor(
                                        t.category,
                                        t.type
                                      )}`}
                                    >
                                      {t.category}
                                    </span>
                                  </td>
                                );
                              case 'method':
                                return (
                                  <td
                                    key={colId}
                                    className="w-px px-3 py-3 align-middle text-velaza-600 dark:text-slate-400 whitespace-nowrap text-xs"
                                  >
                                    {t.paymentMethod}
                                  </td>
                                );
                              case 'fund':
                                return (
                                  <td
                                    key={colId}
                                    className="px-3.5 py-3 align-middle text-velaza-600 dark:text-slate-400 text-xs whitespace-nowrap"
                                  >
                                    <div>
                                      {fundOrBudgetDisplay}
                                    </div>
                                  </td>
                                );
                              case 'batch': {
                                const rowBatchName =
                                  t.batchName || batches.find(b => b.id === t.batchId)?.name;
                                return (
                                  <td
                                    key={colId}
                                    className="w-px px-3.5 py-3 align-middle text-xs whitespace-nowrap"
                                  >
                                    {rowBatchName ? (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200/70 dark:border-indigo-800/70">
                                        <Layers className="w-3 h-3 shrink-0" />
                                        <span>{rowBatchName}</span>
                                      </span>
                                    ) : (
                                      <span className="text-velaza-300 dark:text-neutral-700">—</span>
                                    )}
                                  </td>
                                );
                              }
                              case 'description':
                                return (
                                  <td
                                    key={colId}
                                    className="px-3.5 py-3 align-middle text-velaza-600 dark:text-slate-400 text-xs sm:text-sm max-w-[280px]"
                                  >
                                    <div className="line-clamp-2 whitespace-normal break-words leading-snug">
                                      {t.description || '—'}
                                    </div>
                                  </td>
                                );
                              case 'receipt':
                                return (
                                  <td
                                    key={colId}
                                    className="w-px px-3 py-3 align-middle text-center whitespace-nowrap"
                                  >
                                    {t.attachmentUrl ? (
                                      <button
                                        type="button"
                                        onClick={() => setViewingFile(t.attachmentUrl!)}
                                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-800 hover:text-white dark:hover:bg-emerald-600 text-velaza-700 dark:text-emerald-400 transition-colors"
                                        title="View Attached Receipt"
                                      >
                                        <Paperclip className="w-4 h-4 -rotate-45" />
                                      </button>
                                    ) : (
                                      <span className="text-velaza-300 dark:text-neutral-700">
                                        —
                                      </span>
                                    )}
                                  </td>
                                );
                              case 'amount':
                                return (
                                  <td
                                    key={colId}
                                    className={`w-px px-3 py-3 align-middle text-right font-extrabold font-mono tabular-nums whitespace-nowrap text-sm ${
                                      isInc
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-red-600 dark:text-red-400'
                                    }`}
                                  >
                                    {isInc ? '+' : '-'}
                                    {currencySymbol}
                                    {t.amount.toLocaleString('en-IN')}
                                  </td>
                                );
                              case 'options':
                                return (
                                  <td
                                    key={colId}
                                    className="w-px px-3 py-3 align-middle text-right whitespace-nowrap"
                                  >
                                    <ActionMenu items={menuItems} />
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
              <ListPagination
                currentPage={currentPage}
                totalItems={filteredList.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </div>
          )}

          {viewMode === 'SMALL' && (
            <div className="space-y-4">
              <div
                key="tx-small"
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5 animate-fade-in"
              >
                {paginatedList.map(t => {
                  const isInc = t.type === TransactionType.INCOME;
                  const memberName = members.find(m => m.id === t.memberId)?.name;

                  const menuItems: ActionMenuItem[] = [];
                  if (t.attachmentUrl) {
                    menuItems.push({
                      label: 'View Receipt',
                      icon: Eye,
                      onClick: () => setViewingFile(t.attachmentUrl!),
                    });
                  }
                  menuItems.push(
                    {
                      label: 'Edit Transaction',
                      icon: Edit,
                      onClick: () => handleEditClick(t),
                    },
                    {
                      label: t.isArchived ? 'Restore Transaction' : 'Archive Transaction',
                      icon: t.isArchived ? RotateCcw : Archive,
                      onClick: () =>
                        onUpdateTransaction({
                          ...t,
                          isArchived: !t.isArchived,
                          archivedAt: !t.isArchived
                            ? new Date().toISOString()
                            : undefined,
                        }),
                    },
                    {
                      label: 'Delete Transaction',
                      icon: Trash2,
                      variant: 'danger',
                      onClick: () => setDeleteId(t.id),
                    }
                  );

                  const isCardSelected = bulk.isSelected(t.id);

                  return (
                    <div
                      key={t.id}
                      {...bulk.getItemSelectionProps(t.id)}
                      className={`bg-white dark:bg-neutral-900 rounded-2xl p-3.5 border shadow-sm transition-all flex flex-col justify-between gap-2.5 h-full ${
                        isCardSelected
                          ? 'border-velaza-800 dark:border-emerald-500 ring-2 ring-velaza-800/20 dark:ring-emerald-500/30 bg-velaza-50/40 dark:bg-emerald-950/20'
                          : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <BulkCheckbox
                            checked={isCardSelected}
                            onChange={() => bulk.toggleSelect(t.id)}
                            isSelectionMode={bulk.isSelectionMode}
                            className="mt-0.5"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white line-clamp-2 whitespace-normal break-words leading-snug">
                              {isInc
                                ? memberName || t.description || t.category
                                : t.payee || t.description || t.category}
                            </p>
                            <span
                              className={`inline-block mt-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${getCategoryColor(
                                t.category,
                                t.type
                              )}`}
                            >
                              {t.category}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {t.attachmentUrl && !isMobile && (
                            <button
                              type="button"
                              onClick={() => setViewingFile(t.attachmentUrl!)}
                              className="w-7 h-7 rounded-lg bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-800 hover:text-white dark:hover:bg-emerald-600 text-velaza-700 dark:text-emerald-400 flex items-center justify-center transition-colors"
                              title="View Receipt"
                            >
                              <Paperclip className="w-3.5 h-3.5 -rotate-45" />
                            </button>
                          )}
                          <ActionMenu items={menuItems} />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 flex items-baseline justify-between gap-1">
                        <span className="text-[10px] font-mono tabular-nums text-velaza-400 dark:text-slate-500">
                          {new Date(t.date).toLocaleDateString()}
                        </span>
                        <span
                          className={`text-xs sm:text-sm font-extrabold font-mono tabular-nums truncate ${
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
                    </div>
                  );
                })}
              </div>
              <ListPagination
                currentPage={currentPage}
                totalItems={filteredList.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </div>
          )}

          {viewMode === 'MEDIUM' && (
            <div className="space-y-4">
              <div
                key="tx-medium"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 animate-fade-in"
              >
                {paginatedList.map(t => {
                  const isInc = t.type === TransactionType.INCOME;
                  const memberName =
                    members.find(m => m.id === t.memberId)?.name ||
                    (isInc ? 'Anonymous' : '-');
                  const fundName = findFundForCategory(t.category, funds, t.fundId)?.name;
                  const budgetName = budgets.find(b => b.id === t.budgetId)?.name;

                  const menuItems: ActionMenuItem[] = [];
                  if (t.attachmentUrl) {
                    menuItems.push({
                      label: 'View Receipt',
                      icon: Eye,
                      onClick: () => setViewingFile(t.attachmentUrl!),
                    });
                  }
                  menuItems.push(
                    {
                      label: 'Edit Transaction',
                      icon: Edit,
                      onClick: () => handleEditClick(t),
                    },
                    {
                      label: t.isArchived ? 'Restore Transaction' : 'Archive Transaction',
                      icon: t.isArchived ? RotateCcw : Archive,
                      onClick: () =>
                        onUpdateTransaction({
                          ...t,
                          isArchived: !t.isArchived,
                          archivedAt: !t.isArchived
                            ? new Date().toISOString()
                            : undefined,
                        }),
                    },
                    {
                      label: 'Delete Transaction',
                      icon: Trash2,
                      variant: 'danger',
                      onClick: () => setDeleteId(t.id),
                    }
                  );

                  const isCardSelected = bulk.isSelected(t.id);

                  return (
                    <div
                      key={t.id}
                      {...bulk.getItemSelectionProps(t.id)}
                      className={`bg-white dark:bg-neutral-900 rounded-2xl p-4 border shadow-sm transition-all flex flex-col justify-between gap-3 h-full ${
                        isCardSelected
                          ? 'border-velaza-800 dark:border-emerald-500 ring-2 ring-velaza-800/20 dark:ring-emerald-500/30 bg-velaza-50/40 dark:bg-emerald-950/20'
                          : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2.5 min-w-0 flex-1">
                          <BulkCheckbox
                            checked={isCardSelected}
                            onChange={() => bulk.toggleSelect(t.id)}
                            isSelectionMode={bulk.isSelectionMode}
                            className="mt-1"
                          />
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              isInc
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                                : 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                            }`}
                          >
                            {isInc ? (
                              <ArrowUpRight className="w-5 h-5" />
                            ) : (
                              <ArrowDownRight className="w-5 h-5" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-bold text-velaza-900 dark:text-white line-clamp-2 whitespace-normal break-words leading-snug">
                              {isInc ? memberName : t.payee || t.description || t.category}
                            </h4>
                            {t.description && (
                              <p className="text-xs text-velaza-600 dark:text-slate-300 line-clamp-2 whitespace-normal break-words mt-0.5">
                                {t.description}
                              </p>
                            )}
                            <p className="text-xs text-velaza-500 dark:text-slate-400 flex items-center gap-1.5 mt-1">
                              <Calendar className="w-3 h-3 shrink-0" />
                              <span className="font-mono tabular-nums">
                                {new Date(t.date).toLocaleDateString()}
                              </span>
                              <span>·</span>
                              <span>{t.paymentMethod}</span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {t.attachmentUrl && !isMobile && (
                            <button
                              type="button"
                              onClick={() => setViewingFile(t.attachmentUrl!)}
                              className="w-8 h-8 rounded-lg bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-800 hover:text-white dark:hover:bg-emerald-600 text-velaza-700 dark:text-emerald-400 flex items-center justify-center transition-colors"
                              title="View Receipt"
                            >
                              <Paperclip className="w-4 h-4 -rotate-45" />
                            </button>
                          )}
                          <ActionMenu items={menuItems} />
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${getCategoryColor(
                              t.category,
                              t.type
                            )}`}
                          >
                            {t.category}
                          </span>
                          {(fundName || budgetName) && (
                            <span className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                              · {fundName || budgetName}
                            </span>
                          )}
                          {(t.batchName || batches.find(b => b.id === t.batchId)?.name) && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold truncate max-w-[140px]">
                              <Layers className="w-2.5 h-2.5 shrink-0" />
                              <span className="truncate">
                                {t.batchName || batches.find(b => b.id === t.batchId)?.name}
                              </span>
                            </span>
                          )}
                        </div>

                        <span
                          className={`text-sm sm:text-base font-extrabold font-mono tabular-nums shrink-0 ${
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
                    </div>
                  );
                })}
              </div>
              <ListPagination
                currentPage={currentPage}
                totalItems={filteredList.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </div>
          )}
        </div>
      )}

      {/* FLOATING SPEED-DIAL BACKDROP SCRIM */}
      {/* BIG BOTTOM-RIGHT + BUTTON & FLOATING SPEED-DIAL FAN-OUT (Portaled to document.body so it stays fixed while scrolling) */}
      {typeof document !== 'undefined' &&
        bulk.selectedCount === 0 &&
        createPortal(
          <>
            <AnimatePresence>
              {showFabMenu && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setShowFabMenu(false)}
                  className="fixed inset-0 z-40 bg-black/25 dark:bg-black/45 backdrop-blur-[2px] no-print"
                />
              )}
            </AnimatePresence>
            <div className="sm:hidden fixed bottom-20 right-4 z-40 flex flex-col items-end gap-3 no-print">
              <AnimatePresence>
                {showFabMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 16, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 16, scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className="flex flex-col items-end gap-2.5 mb-1"
                  >
                    {/* Speed-Dial Action 1: Add Income */}
                    <motion.button
                      type="button"
                      initial={{ opacity: 0, y: 18, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 14, scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 440, damping: 28, delay: 0.03 }}
                      whileHover={{ scale: 1.02, x: -2 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleOpenAddModal(TransactionType.INCOME)}
                      className="group flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 border-2 border-emerald-500/40 dark:border-emerald-500/50 shadow-2xl shadow-emerald-950/25 hover:border-emerald-500 transition-all text-right"
                    >
                      <div>
                        <span className="block text-sm font-extrabold text-emerald-700 dark:text-emerald-300 leading-tight">
                          Add Income
                        </span>
                        <span className="block text-[11px] font-medium text-velaza-500 dark:text-slate-400">
                          Tithes, offerings &amp; donations
                        </span>
                      </div>
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-md shadow-emerald-600/30 shrink-0 group-hover:scale-105 transition-transform">
                        <ArrowDownLeft className="w-5 h-5 stroke-[2.5]" />
                      </div>
                    </motion.button>

                    {/* Speed-Dial Action 2: Add Expense */}
                    <motion.button
                      type="button"
                      initial={{ opacity: 0, y: 14, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.92 }}
                      transition={{ type: 'spring', stiffness: 440, damping: 28 }}
                      whileHover={{ scale: 1.02, x: -2 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleOpenAddModal(TransactionType.EXPENSE)}
                      className="group flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 border-2 border-red-500/40 dark:border-red-500/50 shadow-2xl shadow-red-950/25 hover:border-red-500 transition-all text-right"
                    >
                      <div>
                        <span className="block text-sm font-extrabold text-red-700 dark:text-red-300 leading-tight">
                          Add Expense
                        </span>
                        <span className="block text-[11px] font-medium text-velaza-500 dark:text-slate-400">
                          Bills, maintenance &amp; salaries
                        </span>
                      </div>
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-500 to-red-700 text-white flex items-center justify-center shadow-md shadow-red-600/30 shrink-0 group-hover:scale-105 transition-transform">
                        <ArrowUpRight className="w-5 h-5 stroke-[2.5]" />
                      </div>
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Smooth Compact Circular Plus Button */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                onClick={() => setShowFabMenu(prev => !prev)}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-white border-2 border-white dark:border-neutral-900 shadow-xl transition-colors cursor-pointer ${
                  showFabMenu
                    ? 'bg-neutral-900 dark:bg-neutral-700'
                    : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                }`}
                title="Add Income or Expense"
                aria-label="Add Transaction"
                aria-expanded={showFabMenu}
              >
                <Plus
                  className={`w-6 h-6 stroke-[2.5] transition-transform duration-300 ${
                    showFabMenu ? 'rotate-45' : 'rotate-0'
                  }`}
                />
              </motion.button>
            </div>
          </>,
          document.body
        )}
        </>
      )}

      {/* Receipt Image Preview Modal */}
      <SwipeableBottomSheet
        isOpen={Boolean(viewingFile)}
        onClose={() => setViewingFile(null)}
        maxWidthClass="sm:max-w-3xl"
        zIndexClass="z-[100]"
        variant="overview"
      >
        <div className="flex items-center justify-between p-4 border-b border-velaza-100 dark:border-neutral-800 shrink-0">
          <h4 className="font-bold text-velaza-800 dark:text-white text-sm">
            Receipt Attachment
          </h4>
          <button
            onClick={() => setViewingFile(null)}
            className="inline-flex p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 flex-1 overflow-auto flex items-center justify-center bg-velaza-50 dark:bg-black">
          {viewingFile && (
            <img
              src={viewingFile}
              alt="Attached Receipt"
              className="max-h-[72vh] w-auto object-contain rounded-lg"
            />
          )}
        </div>
      </SwipeableBottomSheet>

      {/* Delete Confirmation Modal */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(deleteId)}
        mode="DELETE"
        itemLabel="this transaction"
        onCancel={() => setDeleteId(null)}
        onConfirm={confirmDelete}
      />
      <ConfirmArchiveRestoreModal
        isOpen={pendingSaveClose !== null}
        mode={editingId ? 'EDIT' : 'SAVE'}
        itemLabel={`${category || 'Transaction'} (${currencySymbol}${formattedAmount || amount || '0'})`}
        onCancel={() => setPendingSaveClose(null)}
        onConfirm={() => {
          const closeFlag = Boolean(pendingSaveClose);
          setPendingSaveClose(null);
          executeSaveTransaction(closeFlag);
        }}
      />

      {/* Embedded 2-Column Add / Edit Income & Expense Workspace (No Outer Wrapper Box) */}
      <AnimatePresence>
        {(isAdding || quickEntryOnly) && (
          <ModalAdaptiveContext.Provider value={true}>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="space-y-4 sm:space-y-5 pb-20"
          >
                {/* Top Header Bar: Title strictly "Add Transaction" + Full-Width Income | Expenses Bar Below */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 shrink-0">
                      {!quickEntryOnly && (
                        <button
                          type="button"
                          onClick={() => setIsAdding(false)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors shrink-0 shadow-2xs cursor-pointer"
                          title="Back to Transactions"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Back</span>
                        </button>
                      )}
                      <h2 className="hidden lg:block text-lg sm:text-2xl font-extrabold text-velaza-900 dark:text-white tracking-tight truncate">
                        {editingId ? 'Edit Transaction' : 'Add Transaction'}
                      </h2>
                    </div>

                    <div className="hidden lg:flex items-center gap-2 shrink-0 ml-auto">
                      <MobileHeaderMenu />
                    </div>
                  </div>

                  {/* Full-Width Income | Expenses Segmented Tab Bar */}
                  <div className="w-full grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-velaza-100 dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-800 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => {
                        setFormType(TransactionType.INCOME);
                        if (!editingId) {
                          setCategory('');
                          setPaymentMethod(
                            getDefaultPaymentMethodForType(TransactionType.INCOME)
                          );
                          applyBatchDefaultForType(TransactionType.INCOME);
                        }
                        setFormError('');
                      }}
                      className={`w-full py-2 sm:py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        formType === TransactionType.INCOME
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                      }`}
                    >
                      <ArrowDownLeft className="w-4 h-4" />
                      <span>Income</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFormType(TransactionType.EXPENSE);
                        if (!editingId) {
                          setCategory('');
                          setPaymentMethod(
                            getDefaultPaymentMethodForType(TransactionType.EXPENSE)
                          );
                          applyBatchDefaultForType(TransactionType.EXPENSE);
                        }
                        setMemberId('');
                        setMemberSearchQuery('');
                        setFormError('');
                      }}
                      className={`w-full py-2 sm:py-2.5 px-3 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        formType === TransactionType.EXPENSE
                          ? 'bg-red-600 text-white shadow-sm'
                          : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                      }`}
                    >
                      <ArrowUpRight className="w-4 h-4" />
                      <span>Expenses</span>
                    </button>
                  </div>
                </div>

                {/* 2-Column Organized Workspace */}
                <form
                  id="full-screen-tx-form"
                  onSubmit={handleSubmit}
                  className="space-y-5"
                >
                  <div className="space-y-5">
                    {/* Continuous Batch Session History Strip */}
                    {sessionAddedList.length > 0 && (
                      <div className="bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl p-3.5 space-y-2.5 animate-fade-in">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                              Added in this session ({sessionAddedList.length})
                            </span>
                            <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                              · Total: {currencySymbol}
                              {sessionAddedList
                                .reduce((acc, item) => acc + item.amount, 0)
                                .toLocaleString('en-IN')}
                            </span>
                          </div>
                          <span className="text-[11px] text-emerald-700 dark:text-emerald-400 hidden sm:inline">
                            Amount &amp; Member/Payee reset after each save
                          </span>
                        </div>
                        <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                          {sessionAddedList.map(tx => {
                            const txMember = members.find(m => m.id === tx.memberId)?.name;
                            const txParty =
                              tx.type === TransactionType.INCOME
                                ? txMember || 'Anonymous'
                                : tx.payee || tx.category;
                            return (
                              <div
                                key={tx.id}
                                className="shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-emerald-200/80 dark:border-neutral-800 shadow-xs"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-velaza-900 dark:text-white truncate max-w-[140px]">
                                    {txParty}
                                  </p>
                                  <p className="text-[10px] text-velaza-500 dark:text-slate-400 font-mono tabular-nums">
                                    {currencySymbol}
                                    {tx.amount.toLocaleString('en-IN')} · {tx.category}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1 border-l border-velaza-100 dark:border-neutral-800 pl-2">
                                  <button
                                    type="button"
                                    onClick={() => handleEditClick(tx)}
                                    className="p-1 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-600 dark:text-slate-300"
                                    title="Edit this entry"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteTransaction(tx.id);
                                      setSessionAddedList(prev =>
                                        prev.filter(item => item.id !== tx.id)
                                      );
                                    }}
                                    className="p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-red-500"
                                    title="Undo / Delete this entry"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {formError && (
                      <div className="p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 rounded-2xl text-xs sm:text-sm font-semibold">
                        {formError}
                      </div>
                    )}

                    {isScanning && (
                      <div className="p-3.5 bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 rounded-2xl flex items-center gap-3 text-xs sm:text-sm animate-pulse">
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span className="font-semibold">
                          Analyzing receipt image and auto-filling details...
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 items-start">
                      {/* LEFT COLUMN: Card 1 (Amount & Date) + Card 2 (Category & Fund) */}
                      <div className="space-y-4 sm:space-y-5">
                        {/* Card 1: Amount & Date */}
                        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border border-velaza-200 dark:border-neutral-800 shadow-sm space-y-4">
                          <div className="flex items-center gap-2.5 pb-2.5 border-b border-velaza-100 dark:border-neutral-800">
                            <div
                              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                formType === TransactionType.INCOME
                                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                                  : 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                              }`}
                            >
                              <DollarSign className="w-4 h-4" />
                            </div>
                            <div>
                              <h3 className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                                Amount &amp; Transaction Date
                              </h3>
                              <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                                Enter total value and select date
                              </p>
                            </div>
                          </div>

                          {/* Amount Input & Quick Presets */}
                          <div>
                            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                              Amount <span className="text-red-500">*</span>
                            </label>
                            <div className="relative mb-2.5">
                              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-velaza-500 font-bold text-lg">
                                {currencySymbol}
                              </span>
                              <input
                                ref={amountInputRef}
                                type="text"
                                required
                                value={formattedAmount}
                                onChange={handleAmountChange}
                                className="w-full pl-9 pr-4 py-3 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white rounded-xl focus:ring-2 focus:ring-velaza-500 outline-none font-extrabold font-mono tabular-nums text-xl sm:text-2xl"
                                placeholder="0"
                              />
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {QUICK_AMOUNTS.map(amt => (
                                <button
                                  key={amt}
                                  type="button"
                                  onClick={e => handleQuickAmount(amt, e)}
                                  className="px-2.5 py-1.5 text-xs font-mono font-semibold bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-700 dark:text-slate-300 rounded-lg border border-velaza-200 dark:border-neutral-700 transition-colors active:scale-95"
                                >
                                  +{currencySymbol}
                                  {amt.toLocaleString('en-IN')}
                                </button>
                              ))}
                            </div>

                            {/* Deductible Processing Fee Option (Amount / % + Delete Option) */}
                            <div className="mt-3 pt-3 border-t border-velaza-100 dark:border-neutral-800 space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={hasProcessingFee}
                                    onClick={() => {
                                      setHasProcessingFee(prev => {
                                        const next = !prev;
                                        if (!next) setFeeInputValue('');
                                        return next;
                                      });
                                    }}
                                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer ${
                                      hasProcessingFee
                                        ? 'bg-emerald-600'
                                        : 'bg-velaza-200 dark:bg-neutral-700'
                                    }`}
                                  >
                                    <span
                                      className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                                        hasProcessingFee
                                          ? 'translate-x-4'
                                          : 'translate-x-0'
                                      }`}
                                    />
                                  </button>
                                  <span className="text-xs font-bold text-velaza-800 dark:text-slate-200">
                                    Deductible Processing Fee
                                  </span>
                                </div>

                                {hasProcessingFee && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setHasProcessingFee(false);
                                      setFeeInputValue('');
                                    }}
                                    title="Remove processing fee"
                                    className="px-2 py-1 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Remove Fee</span>
                                  </button>
                                )}
                              </div>

                              {hasProcessingFee && (
                                <div className="p-3 rounded-xl bg-velaza-50/80 dark:bg-neutral-800/70 border border-velaza-200 dark:border-neutral-700 space-y-2.5 animate-fade-in">
                                  <div className="flex items-center gap-2">
                                    <div className="inline-flex p-0.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => setFeeMode('FIXED')}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                                          feeMode === 'FIXED'
                                            ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                            : 'text-velaza-600 dark:text-slate-300'
                                        }`}
                                      >
                                        Fee ({currencySymbol})
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setFeeMode('PERCENT')}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                                          feeMode === 'PERCENT'
                                            ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                            : 'text-velaza-600 dark:text-slate-300'
                                        }`}
                                      >
                                        Fee (%)
                                      </button>
                                    </div>

                                    <div className="relative flex-1">
                                      <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={feeInputValue}
                                        onChange={e =>
                                          setFeeInputValue(e.target.value)
                                        }
                                        placeholder={
                                          feeMode === 'PERCENT'
                                            ? 'e.g. 2.9'
                                            : 'e.g. 25'
                                        }
                                        className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-bold font-mono text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {(feeMode === 'PERCENT'
                                      ? ['1.5', '2.0', '2.9', '3.5']
                                      : ['10', '25', '50', '100']
                                    ).map(preset => (
                                      <button
                                        key={preset}
                                        type="button"
                                        onClick={() => setFeeInputValue(preset)}
                                        className="px-2 py-0.5 rounded-md bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[10px] font-mono font-bold text-velaza-700 dark:text-slate-300 hover:border-emerald-500 cursor-pointer"
                                      >
                                        {feeMode === 'PERCENT'
                                          ? `${preset}%`
                                          : `${currencySymbol}${preset}`}
                                      </button>
                                    ))}
                                  </div>

                                  <div className="pt-2 border-t border-velaza-200/70 dark:border-neutral-700 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                                    <span className="text-velaza-600 dark:text-slate-400">
                                      Gross: {currencySymbol}
                                      {grossAmountNum.toLocaleString('en-IN')} − Fee:{' '}
                                      {currencySymbol}
                                      {computedFeeAmount.toLocaleString('en-IN')}
                                    </span>
                                    <span className="font-extrabold text-emerald-700 dark:text-emerald-400">
                                      Net Deposit: {currencySymbol}
                                      {netRecordedAmount.toLocaleString('en-IN')}
                                    </span>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Custom App-Themed Date Picker */}
                          <div>
                            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-velaza-500" />
                              <span>Date</span>
                            </label>
                            <CustomDatePicker
                              value={date}
                              onChange={setDate}
                              placeholder="Select transaction date"
                            />
                          </div>
                        </div>

                        {/* Card 2: Category & Budget Allocation (Fund option removed from Add/Edit window as requested) */}
                        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border border-velaza-200 dark:border-neutral-800 shadow-sm space-y-4">
                          <div className="flex items-center justify-between pb-2.5 border-b border-velaza-100 dark:border-neutral-800">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                <Tags className="w-4 h-4" />
                              </div>
                              <div>
                                <h3 className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                                  Category &amp; Budget
                                </h3>
                                <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                                  Classify this entry for accurate reporting
                                </p>
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                              Category <span className="text-red-500">*</span>
                            </label>
                            <CustomSelect
                              value={category}
                              onChange={val => {
                                setCategory(val);
                                setFormError('');
                                const matchedCustom = customCategories.find(
                                  c => c.name === val && c.type === formType
                                );
                                if (
                                  val === IncomeCategory.LOOSE_OFFERING ||
                                  matchedCustom?.defaultAnonymous
                                ) {
                                  setIsAnonymous(true);
                                  setMemberId('');
                                  setMemberSearchQuery('');
                                }
                              }}
                              options={categoryOptions}
                              placeholder="-- Select Category (Mandatory) --"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                              <PieChart className="w-3.5 h-3.5 text-velaza-500" />
                              <span>Budget (Optional)</span>
                            </label>
                            <CustomSelect
                              value={selectedBudgetId}
                              onChange={setSelectedBudgetId}
                              options={budgetOptions}
                              placeholder="None (No Budget)"
                            />
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                                <span>
                                  {formType === TransactionType.INCOME
                                    ? 'Income Batch'
                                    : 'Expense Batch (Optional)'}
                                </span>
                              </label>

                              <div className="flex items-center gap-1.5">
                                {selectedBatchObj && onUpdateBatch && (
                                  <button
                                    type="button"
                                    onClick={handleToggleSelectedBatchStatus}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-colors ${
                                      selectedBatchObj.status === 'CLOSED'
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-emerald-100'
                                        : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100'
                                    }`}
                                    title={
                                      selectedBatchObj.status === 'CLOSED'
                                        ? 'Open this batch'
                                        : 'Close this batch'
                                    }
                                  >
                                    {selectedBatchObj.status === 'CLOSED' ? (
                                      <>
                                        <Unlock className="w-3 h-3" />
                                        <span>Open Batch</span>
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="w-3 h-3" />
                                        <span>Close Batch</span>
                                      </>
                                    )}
                                  </button>
                                )}

                                {onAddBatch && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (formType === TransactionType.EXPENSE) {
                                        setShowExpenseBatchConfirm(true);
                                      } else {
                                        handleCreateNewBatchInline(TransactionType.INCOME);
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-800 dark:text-emerald-300 text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>New Batch ({getNextSequentialBatchLabel()})</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            {autoOpenedBatchBanner && formType === TransactionType.INCOME && (
                              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                                <span>
                                  All income batches were closed — automatically opened{' '}
                                  <strong>{autoOpenedBatchBanner}</strong> until you close it.
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setAutoOpenedBatchBanner(null)}
                                  className="p-0.5 rounded text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            {showExpenseBatchConfirm && (
                              <div className="p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 space-y-2">
                                <p className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
                                  Open {getNextSequentialBatchLabel()} as an Expense Batch?
                                </p>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCreateNewBatchInline(TransactionType.EXPENSE)
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>Yes, Open {getNextSequentialBatchLabel()}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setShowExpenseBatchConfirm(false)}
                                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-neutral-800 border border-indigo-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 text-[11px] font-bold"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}

                            <CustomSelect
                              value={selectedBatchId}
                              onChange={val => {
                                setSelectedBatchId(val);
                                setShowExpenseBatchConfirm(false);
                              }}
                              options={batchOptions}
                              placeholder="None (Unbatched)"
                            />
                          </div>
                        </div>
                      </div>

                      {/* RIGHT COLUMN: Card 3 (Donor/Payee & Payment Method) + Card 4 (Notes & Receipt) */}
                      <div className="space-y-4 sm:space-y-5">
                        {/* Card 3: Donor / Payee & Payment Method (Manage links removed as requested) */}
                        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border border-velaza-200 dark:border-neutral-800 shadow-sm space-y-4">
                          <div className="flex items-center justify-between pb-2.5 border-b border-velaza-100 dark:border-neutral-800">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                {formType === TransactionType.INCOME ? (
                                  <Users className="w-4 h-4" />
                                ) : (
                                  <Building2 className="w-4 h-4" />
                                )}
                              </div>
                              <div>
                                <h3 className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                                  {formType === TransactionType.INCOME
                                    ? 'Donor & Payment Method'
                                    : 'Payee & Payment Method'}
                                </h3>
                                <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                                  {formType === TransactionType.INCOME
                                    ? 'Select parish member or anonymous offering'
                                    : 'Select past payee or create a new vendor'}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* INCOME: Anonymous Toggle + Member Selector */}
                          {formType === TransactionType.INCOME && (
                            <div className="space-y-3">
                              <div className="flex items-center justify-between p-3 rounded-xl bg-velaza-50 dark:bg-neutral-800/70 border border-velaza-200/80 dark:border-neutral-700">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-lg bg-velaza-200/70 dark:bg-neutral-700 flex items-center justify-center text-velaza-700 dark:text-slate-300">
                                    <UserX className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <p className="text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white">
                                      Anonymous Contribution
                                    </p>
                                    <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                                      Record without linking to a parish member
                                    </p>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={isAnonymous}
                                  onClick={() => {
                                    const nextVal = !isAnonymous;
                                    setIsAnonymous(nextVal);
                                    if (nextVal) {
                                      setMemberId('');
                                      setMemberSearchQuery('');
                                    }
                                  }}
                                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none ${
                                    isAnonymous
                                      ? 'bg-emerald-600'
                                      : 'bg-velaza-200 dark:bg-neutral-700'
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                      isAnonymous ? 'translate-x-6' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </div>

                              {!isAnonymous && (
                                <div>
                                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                                    Member
                                  </label>
                                  <div className="flex items-start gap-2">
                                    <div className="relative flex-1" ref={memberDropdownRef}>
                                      <div className="flex items-center w-full px-3 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl cursor-text">
                                        <Search className="w-3.5 h-3.5 text-velaza-400 mr-2 shrink-0" />
                                        <input
                                          type="text"
                                          className="flex-1 bg-transparent border-none outline-none text-velaza-900 dark:text-white placeholder-velaza-400 text-xs sm:text-sm"
                                          placeholder="Type member name to search..."
                                          value={memberSearchQuery}
                                          onChange={e => {
                                            const val = e.target.value;
                                            setMemberSearchQuery(val);
                                            if (val.trim().length > 0) {
                                              setShowMemberDropdown(true);
                                            } else {
                                              setShowMemberDropdown(false);
                                              setMemberId('');
                                            }
                                          }}
                                          onFocus={() => {
                                            if (memberSearchQuery.trim().length > 0) {
                                              setShowMemberDropdown(true);
                                            }
                                          }}
                                        />
                                        {memberSearchQuery ? (
                                          <button
                                            type="button"
                                            onClick={e => {
                                              e.stopPropagation();
                                              setMemberSearchQuery('');
                                              setMemberId('');
                                              setShowMemberDropdown(false);
                                            }}
                                            className="p-0.5 rounded-full hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-400 shrink-0"
                                            title="Clear member"
                                          >
                                            <X className="w-3.5 h-3.5" />
                                          </button>
                                        ) : null}
                                      </div>

                                      {showMemberDropdown && memberSearchQuery.trim().length > 0 && (
                                        <div className="mt-1.5 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-xl shadow-sm p-1.5 space-y-0.5">
                                          {filteredMembersForDropdown.length > 0 ? (
                                            filteredMembersForDropdown.map(m => (
                                              <button
                                                key={m.id}
                                                type="button"
                                                className="w-full px-3 py-2 rounded-lg hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center justify-between text-left"
                                                onClick={() => handleSelectMember(m)}
                                              >
                                                <div className="min-w-0">
                                                  <p className="text-xs sm:text-sm font-medium text-velaza-900 dark:text-white truncate">
                                                    {m.name}
                                                  </p>
                                                  <p className="text-[10px] text-velaza-500 dark:text-slate-400">
                                                    {m.mobile}
                                                  </p>
                                                </div>
                                                {memberId === m.id && (
                                                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                )}
                                              </button>
                                            ))
                                          ) : (
                                            <div className="px-3 py-2.5 text-xs text-velaza-400 text-center">
                                              No matching members found
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => setIsAddingMember(true)}
                                      className="h-[42px] px-3.5 bg-velaza-800 dark:bg-emerald-600 text-white rounded-xl hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors flex items-center justify-center shrink-0"
                                      title="Add New Member"
                                    >
                                      <UserPlus className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* EXPENSE: Inline Adaptive Payee Dropdown + Quick Create Payee Button */}
                          {formType === TransactionType.EXPENSE && (
                            <div>
                              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                                Payee / Paid To
                              </label>
                              <div className="flex items-start gap-2">
                                <div ref={payeeDropdownRef} className="relative flex-1">
                                  <div
                                    className="flex items-center w-full px-3 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl cursor-text"
                                    onClick={() => setShowPayeeDropdown(true)}
                                  >
                                    <Building2 className="w-3.5 h-3.5 text-velaza-400 mr-2 shrink-0" />
                                    <input
                                      type="text"
                                      value={payee}
                                      onChange={e => {
                                        setPayee(e.target.value);
                                        setShowPayeeDropdown(true);
                                      }}
                                      onFocus={() => setShowPayeeDropdown(true)}
                                      className="flex-1 bg-transparent border-none outline-none text-velaza-900 dark:text-white placeholder-velaza-400 text-xs sm:text-sm"
                                      placeholder="Select previous payee or type name..."
                                    />
                                    {payee ? (
                                      <button
                                        type="button"
                                        onClick={e => {
                                          e.stopPropagation();
                                          setPayee('');
                                        }}
                                        className="p-0.5 rounded-full hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-400 mr-1"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    ) : null}
                                    <ChevronDown
                                      onClick={e => {
                                        e.stopPropagation();
                                        setShowPayeeDropdown(prev => !prev);
                                      }}
                                      className={`w-4 h-4 text-velaza-400 cursor-pointer transition-transform shrink-0 ${
                                        showPayeeDropdown ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </div>

                                  {/* Adaptive Inline Dropdown (Shows all contents cleanly inside card) */}
                                  {showPayeeDropdown && (
                                    <div className="mt-1.5 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-xl shadow-sm p-1.5 space-y-0.5">
                                      <div className="px-2.5 py-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500">
                                        <span>Saved &amp; Past Payees</span>
                                        <span>{payeeSuggestions.length} available</span>
                                      </div>
                                      {payeeSuggestions.length > 0 ? (
                                        payeeSuggestions.map(item => {
                                          const isSelected =
                                            payee.trim().toLowerCase() ===
                                            item.name.toLowerCase();
                                          return (
                                            <button
                                              key={item.name}
                                              type="button"
                                              onClick={() => {
                                                setPayee(item.name);
                                                if (item.category) {
                                                  setCategory(item.category);
                                                }
                                                setShowPayeeDropdown(false);
                                              }}
                                              className={`w-full px-3 py-2 rounded-lg flex items-center justify-between text-left transition-colors ${
                                                isSelected
                                                  ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                                                  : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-slate-200'
                                              }`}
                                            >
                                              <div className="min-w-0 pr-2">
                                                <p className="text-xs sm:text-sm font-semibold truncate">
                                                  {item.name}
                                                </p>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                  {item.category && (
                                                    <span
                                                      className={`text-[10px] ${
                                                        isSelected
                                                          ? 'text-velaza-200 dark:text-emerald-100'
                                                          : 'text-velaza-500 dark:text-slate-400'
                                                      }`}
                                                    >
                                                      Default: {item.category}
                                                    </span>
                                                  )}
                                                  {item.txCount > 0 && (
                                                    <span
                                                      className={`text-[10px] font-mono ${
                                                        isSelected
                                                          ? 'text-velaza-200 dark:text-emerald-100'
                                                          : 'text-velaza-400 dark:text-slate-500'
                                                      }`}
                                                    >
                                                      • {item.txCount}{' '}
                                                      {item.txCount === 1
                                                        ? 'payment'
                                                        : 'payments'}
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                              {isSelected && (
                                                <Check className="w-3.5 h-3.5 shrink-0" />
                                              )}
                                            </button>
                                          );
                                        })
                                      ) : (
                                        <div className="px-3 py-2.5 text-xs text-velaza-500 dark:text-slate-400">
                                          {payee.trim() ? (
                                            <span>
                                              New payee <strong>"{payee.trim()}"</strong> will
                                              be automatically saved when you submit.
                                            </span>
                                          ) : (
                                            <span>
                                              No saved payees yet. Click the + button to create
                                              one.
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuickPayeeName(payee);
                                    setQuickPayeeCategory(category);
                                    setIsAddingPayee(true);
                                  }}
                                  className="h-[42px] px-3.5 bg-velaza-800 dark:bg-emerald-600 text-white rounded-xl hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors flex items-center justify-center shrink-0"
                                  title="Create New Payee"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Payment Method Dropdown Selector + Quick Create Button (Manage Methods link removed as requested) */}
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <label className="text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                <CreditCard className="w-3.5 h-3.5 text-velaza-500" />
                                <span>Payment Method</span>
                              </label>
                            </div>
                            <div className="flex items-start gap-2">
                              <div className="flex-1 min-w-0">
                                <CustomSelect
                                  value={paymentMethod}
                                  onChange={setPaymentMethod}
                                  options={paymentMethodOptions}
                                  placeholder="Select Payment Method"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setQuickPmName('');
                                  setQuickPmIcon('CASH');
                                  setIsAddingPaymentMethod(true);
                                }}
                                className="h-[42px] px-3.5 bg-velaza-800 dark:bg-emerald-600 text-white rounded-xl hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors flex items-center justify-center shrink-0"
                                title="Create Payment Method"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Card 4: Notes & Receipt Attachment */}
                        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border border-velaza-200 dark:border-neutral-800 shadow-sm space-y-4">
                          <div className="flex items-center gap-2.5 pb-2.5 border-b border-velaza-100 dark:border-neutral-800">
                            <div className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div>
                              <h3 className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                                Notes &amp; Receipt Attachment
                              </h3>
                              <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                                Add memo details or attach a bill / receipt photo
                              </p>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                              Description / Notes
                            </label>
                            <textarea
                              rows={2}
                              value={description}
                              onChange={e => setDescription(e.target.value)}
                              className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white text-xs sm:text-sm rounded-xl outline-none focus:ring-2 focus:ring-velaza-500 transition-all resize-y"
                              placeholder="Optional memo, invoice number, or event reference..."
                            />
                          </div>

                          {/* File Upload / Camera Receipt Scanner with Drag-and-Drop Support */}
                          <div
                            onDragOver={e => {
                              e.preventDefault();
                              setIsDragOverReceipt(true);
                            }}
                            onDragLeave={() => setIsDragOverReceipt(false)}
                            onDrop={e => {
                              e.preventDefault();
                              setIsDragOverReceipt(false);
                              const droppedFile = e.dataTransfer.files?.[0];
                              if (!droppedFile) return;
                              if (droppedFile.size > 10 * 1024 * 1024) return;
                              const reader = new FileReader();
                              reader.readAsDataURL(droppedFile);
                              reader.onload = () => {
                                setTempFile({
                                  file: droppedFile,
                                  base64: reader.result as string,
                                });
                                if (droppedFile.type.startsWith('image/')) {
                                  setShowScanOption(true);
                                } else {
                                  setAttachmentName(droppedFile.name);
                                  setAttachmentBase64(reader.result as string);
                                  setTempFile(null);
                                }
                              };
                            }}
                            className={`border border-dashed rounded-xl p-3.5 text-center transition-colors ${
                              isDragOverReceipt
                                ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                                : 'border-velaza-300 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800/50'
                            }`}
                          >
                            <input
                              type="file"
                              ref={fileInputRef}
                              accept=".jpg,.jpeg,.png,.pdf"
                              className="hidden"
                              onChange={handleFileSelect}
                            />
                            <input
                              type="file"
                              ref={cameraInputRef}
                              accept="image/*"
                              capture="environment"
                              className="hidden"
                              onChange={handleFileSelect}
                            />
                            {isDragOverReceipt && (
                              <p className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 mb-2">
                                Drop / Paste receipt to upload
                              </p>
                            )}

                            <div className="flex items-center justify-center gap-6 py-1">
                              <button
                                type="button"
                                className="flex items-center gap-2 cursor-pointer group"
                                onClick={() => fileInputRef.current?.click()}
                              >
                                <div className="p-2 bg-white dark:bg-neutral-700 rounded-xl shadow-sm group-hover:scale-105 transition-transform">
                                  <Upload className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
                                </div>
                                <span className="text-xs text-velaza-700 dark:text-slate-300 font-semibold">
                                  Upload File
                                </span>
                              </button>

                              <div className="h-5 w-px bg-velaza-200 dark:bg-neutral-700"></div>

                              <button
                                type="button"
                                className="flex items-center gap-2 cursor-pointer group"
                                onClick={() => cameraInputRef.current?.click()}
                              >
                                <div className="p-2 bg-white dark:bg-neutral-700 rounded-xl shadow-sm group-hover:scale-105 transition-transform">
                                  <Camera className="w-4 h-4 text-velaza-600 dark:text-emerald-400" />
                                </div>
                                <span className="text-xs text-velaza-700 dark:text-slate-300 font-semibold">
                                  Take Photo
                                </span>
                              </button>
                            </div>

                            {attachmentName && (
                              <div className="mt-2.5 text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20 px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50">
                                <Check className="w-3.5 h-3.5" />
                                <span className="font-semibold truncate">{attachmentName}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAttachmentName('');
                                    setAttachmentBase64('');
                                  }}
                                  className="ml-1 text-velaza-400 hover:text-red-500"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {showScanOption && (
                            <div className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 space-y-2">
                              <p className="text-xs text-center font-medium text-velaza-700 dark:text-slate-300">
                                Auto-fill details from this receipt image?
                              </p>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleScanChoice(false)}
                                  className="flex-1 py-2 text-xs font-semibold border border-velaza-200 dark:border-neutral-700 rounded-lg text-velaza-600 dark:text-slate-300 hover:bg-white dark:hover:bg-neutral-700"
                                >
                                  No, Just Attach
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleScanChoice(true)}
                                  className="flex-1 py-2 text-xs font-semibold bg-velaza-800 dark:bg-emerald-600 text-white rounded-lg flex items-center justify-center gap-1.5"
                                >
                                  <Sparkles className="w-3.5 h-3.5" /> Yes, Scan Receipt
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </form>

                {/* Bottom Action Bar with Save + Save & Add Next */}
                <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 px-3 sm:px-5 py-3 shadow-xs">
                  <div className="flex flex-nowrap items-center justify-between sm:justify-end gap-1.5 sm:gap-3">
                    {quickEntryOnly ? (
                      <button
                        type="button"
                        onClick={() => handleOpenAddModal(formType)}
                        className="flex-1 sm:flex-initial px-2.5 sm:px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-[11px] sm:text-sm font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap text-center justify-center inline-flex items-center"
                      >
                        Reset Form
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsAdding(false)}
                        className="flex-1 sm:flex-initial px-2.5 sm:px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-[11px] sm:text-sm font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap text-center justify-center inline-flex items-center"
                      >
                        {sessionAddedList.length > 0 ? 'Done' : 'Cancel'}
                      </button>
                    )}

                    {!editingId && (
                      <button
                        type="button"
                        onClick={() => saveTransaction(true)}
                        className="flex-1 sm:flex-initial px-2.5 sm:px-4 py-2.5 rounded-xl border border-velaza-300 dark:border-neutral-700 bg-velaza-100 dark:bg-neutral-800 text-[11px] sm:text-sm font-bold text-velaza-900 dark:text-white hover:bg-velaza-200 dark:hover:bg-neutral-700 transition-colors whitespace-nowrap text-center justify-center inline-flex items-center"
                      >
                        {quickEntryOnly ? 'Save' : 'Save & Close'}
                      </button>
                    )}

                    <button
                      type="submit"
                      form="full-screen-tx-form"
                      className={`flex-1 sm:flex-initial px-3 sm:px-6 py-2.5 rounded-xl text-[11px] sm:text-sm font-bold text-white shadow-lg transition-all active:scale-95 whitespace-nowrap text-center justify-center inline-flex items-center ${
                        formType === TransactionType.INCOME
                          ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                          : 'bg-red-600 hover:bg-red-700 shadow-red-600/20'
                      } dark:shadow-none`}
                    >
                      {editingId
                        ? 'Update Transaction'
                        : 'Save & Add Next'}
                    </button>
                  </div>
                </div>
              </motion.div>
              </ModalAdaptiveContext.Provider>
            )}
          </AnimatePresence>

      {/* Quick Add Member Modal */}
      <SwipeableBottomSheet
        isOpen={isAddingMember}
        onClose={() => setIsAddingMember(false)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[95]"
      >
        <div className="p-5">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-base text-velaza-800 dark:text-white">
              Add New Member
            </h3>
            <button
              onClick={() => setIsAddingMember(false)}
              className="inline-flex p-1.5 hover:bg-velaza-100 dark:hover:bg-neutral-800 rounded-full text-velaza-500"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleQuickAddMember} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-velaza-500 dark:text-slate-400 mb-1 uppercase">
                Name *
              </label>
              <input
                required
                value={quickMemName}
                onChange={e => setQuickMemName(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl outline-none focus:ring-2 focus:ring-velaza-500 text-velaza-900 dark:text-white"
                placeholder="John Doe"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-velaza-500 dark:text-slate-400 mb-1 uppercase">
                Mobile
              </label>
              <input
                value={quickMemMobile}
                onChange={e => setQuickMemMobile(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl outline-none focus:ring-2 focus:ring-velaza-500 text-velaza-900 dark:text-white"
                placeholder="+91..."
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-velaza-800 dark:bg-emerald-600 text-white text-xs sm:text-sm rounded-xl font-semibold hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors"
            >
              Save Member
            </button>
          </form>
        </div>
      </SwipeableBottomSheet>

      {/* Quick Add Payee Modal */}
      <SwipeableBottomSheet
        isOpen={isAddingPayee}
        onClose={() => setIsAddingPayee(false)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[95]"
      >
        <div className="p-5">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-base text-velaza-800 dark:text-white">
              Create New Payee
            </h3>
            <button
              onClick={() => setIsAddingPayee(false)}
              className="inline-flex p-1.5 hover:bg-velaza-100 dark:hover:bg-neutral-800 rounded-full text-velaza-500"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleQuickAddPayee} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-velaza-500 dark:text-slate-400 mb-1 uppercase">
                Payee / Vendor Name *
              </label>
              <input
                required
                value={quickPayeeName}
                onChange={e => setQuickPayeeName(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl outline-none focus:ring-2 focus:ring-velaza-500 text-velaza-900 dark:text-white"
                placeholder="e.g. City Power Board"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-velaza-500 dark:text-slate-400 mb-1 uppercase">
                Default Category (Optional)
              </label>
              <CustomSelect
                value={quickPayeeCategory}
                onChange={setQuickPayeeCategory}
                options={[{ value: '', label: 'None' }, ...categoryOptions]}
                placeholder="Select default category"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-velaza-500 dark:text-slate-400 mb-1 uppercase">
                Contact / Phone (Optional)
              </label>
              <input
                value={quickPayeeMobile}
                onChange={e => setQuickPayeeMobile(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl outline-none focus:ring-2 focus:ring-velaza-500 text-velaza-900 dark:text-white"
                placeholder="+91..."
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-velaza-800 dark:bg-emerald-600 text-white text-xs sm:text-sm rounded-xl font-semibold hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors"
            >
              Save Payee
            </button>
          </form>
        </div>
      </SwipeableBottomSheet>

      {/* Quick Add Payment Method Modal (Only Name & Icon) */}
      <SwipeableBottomSheet
        isOpen={isAddingPaymentMethod}
        onClose={() => setIsAddingPaymentMethod(false)}
        maxWidthClass="sm:max-w-md"
        zIndexClass="z-[95]"
      >
        <div className="p-5">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-base text-velaza-800 dark:text-white">
              Create Payment Method
            </h3>
            <button
              type="button"
              onClick={() => setIsAddingPaymentMethod(false)}
              className="inline-flex p-1.5 hover:bg-velaza-100 dark:hover:bg-neutral-800 rounded-full text-velaza-500"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleQuickAddPaymentMethod} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-velaza-500 dark:text-slate-400 mb-1 uppercase">
                Method Name *
              </label>
              <input
                required
                value={quickPmName}
                onChange={e => {
                  setQuickPmName(e.target.value);
                  setQuickPmIcon(inferPaymentMethodIconType(e.target.value));
                }}
                className="w-full px-3 py-2 text-xs sm:text-sm bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl outline-none focus:ring-2 focus:ring-velaza-500 text-velaza-900 dark:text-white"
                placeholder="e.g., Cash, UPI, QR Code, Bank Transfer..."
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase">
                Select Icon
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {PAYMENT_ICON_OPTIONS.map(opt => {
                  const Icon = opt.icon;
                  const selected = quickPmIcon === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setQuickPmIcon(opt.value)}
                      className={`py-2 px-1.5 rounded-xl border text-[11px] font-semibold flex flex-col items-center justify-center gap-1 transition-all ${
                        selected
                          ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-xs'
                          : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="truncate max-w-full">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-velaza-800 dark:bg-emerald-600 text-white text-xs sm:text-sm rounded-xl font-semibold hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors"
            >
              Save Payment Method
            </button>
          </form>
        </div>
      </SwipeableBottomSheet>

      {/* =====================================================================
          FLOATING BULK ACTION BAR & MODALS FOR TRANSACTIONS
      ===================================================================== */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={bulk.totalCount}
        isAllSelected={bulk.isAllSelected}
        onToggleSelectAll={bulk.toggleSelectAll}
        onClearSelection={bulk.clearSelection}
        entityLabel="transaction"
        actions={[
          {
            id: 'bulk-edit',
            label: 'Bulk Edit',
            icon: Edit,
            variant: 'emerald',
            onClick: () => setShowBulkEditModal(true),
          },
          {
            id: 'bulk-export',
            label: 'Export CSV',
            icon: Upload,
            variant: 'default',
            onClick: () => {
              exportRowsToCsv(
                `transactions_export_${new Date().toISOString().slice(0, 10)}.csv`,
                ['Date', 'Type', 'Party', 'Category', 'Payment Method', 'Fund', 'Batch', 'Description', 'Amount'],
                bulk.selectedItems.map(t => {
                  const isInc = t.type === TransactionType.INCOME;
                  const party = isInc
                    ? members.find(m => m.id === t.memberId)?.name || 'Anonymous'
                    : t.payee || '';
                  const fName = findFundForCategory(t.category, funds, t.fundId)?.name || '';
                  const bName = t.batchName || batches.find(b => b.id === t.batchId)?.name || '';
                  return [
                    t.date,
                    t.type,
                    party,
                    t.category,
                    t.paymentMethod,
                    fName,
                    bName,
                    t.description || '',
                    t.amount,
                  ];
                })
              );
            },
          },
          {
            id: 'bulk-archive',
            label: archiveMode === 'ARCHIVED' ? 'Restore' : 'Archive',
            icon: archiveMode === 'ARCHIVED' ? RotateCcw : Archive,
            variant: 'amber',
            confirmTitle:
              archiveMode === 'ARCHIVED'
                ? 'Restore Selected Transactions?'
                : 'Archive Selected Transactions?',
            confirmMessage: `${
              archiveMode === 'ARCHIVED' ? 'Restore' : 'Move'
            } ${bulk.selectedCount} selected transactions ${
              archiveMode === 'ARCHIVED' ? 'back to active ledger' : 'to Archive Vault'
            }?`,
            onClick: async () => {
              const targetArchive = archiveMode !== 'ARCHIVED';
              for (const t of bulk.selectedItems) {
                onUpdateTransaction({
                  ...t,
                  isArchived: targetArchive,
                  archivedAt: targetArchive ? new Date().toISOString() : undefined,
                });
              }
              bulk.clearSelection();
            },
          },
          {
            id: 'bulk-delete',
            label: 'Delete',
            icon: Trash2,
            variant: 'danger',
            confirmTitle: 'Delete Selected Transactions?',
            confirmMessage: `Permanently delete ${bulk.selectedCount} selected transactions? This action cannot be undone.`,
            confirmButtonLabel: 'Delete All Selected',
            onClick: async () => {
              for (const t of bulk.selectedItems) {
                onDeleteTransaction(t.id);
              }
              bulk.clearSelection();
            },
          },
        ]}
      />

      <BulkEditModal
        isOpen={showBulkEditModal}
        onClose={() => setShowBulkEditModal(false)}
        title="Bulk Edit Transactions"
        selectedCount={bulk.selectedCount}
        fields={[
          {
            key: 'category',
            label: 'Category',
            type: 'select',
            options: filterCategoryOptions.filter(o => o.value !== 'ALL'),
          },
          {
            key: 'fundId',
            label: 'Church Fund',
            type: 'select',
            options: activeFundOptions.map(o => ({ value: o.value, label: o.label })),
          },
          {
            key: 'budgetId',
            label: 'Budget Allocation',
            type: 'select',
            options: budgetOptions,
          },
          {
            key: 'batchId',
            label: 'Batch Assignment',
            type: 'select',
            options: [
              { value: '', label: 'None (Unbatched)' },
              ...batches
                .filter(b => !b.isArchived)
                .map(b => ({
                  value: b.id,
                  label: `${batchNumberMap[b.id] || b.batchNumber || b.name} (${
                    resolveBatchKind(b) === 'EXPENSE' ? 'Expense' : 'Income'
                  })`,
                })),
            ],
          },
          {
            key: 'paymentMethod',
            label: 'Payment Method',
            type: 'select',
            options: paymentMethodOptions,
          },
          {
            key: 'date',
            label: 'Transaction Date',
            type: 'date',
            defaultValue: new Date().toISOString().split('T')[0],
          },
        ]}
        onApply={async updates => {
          for (const t of bulk.selectedItems) {
            const nextTx: Transaction = { ...t };
            if ('category' in updates && updates.category) {
              nextTx.category = updates.category;
            }
            if ('fundId' in updates) {
              nextTx.fundId = updates.fundId || undefined;
            }
            if ('budgetId' in updates) {
              nextTx.budgetId = updates.budgetId || undefined;
            }
            if ('batchId' in updates) {
              if (!updates.batchId) {
                nextTx.batchId = undefined;
                nextTx.batchName = undefined;
              } else {
                const matchedB = batches.find(b => b.id === updates.batchId);
                nextTx.batchId = updates.batchId;
                nextTx.batchName =
                  (matchedB && batchNumberMap[matchedB.id]) ||
                  matchedB?.batchNumber ||
                  matchedB?.name;
              }
            }
            if ('paymentMethod' in updates && updates.paymentMethod) {
              nextTx.paymentMethod = updates.paymentMethod;
            }
            if ('date' in updates && updates.date) {
              nextTx.date = updates.date;
            }
            onUpdateTransaction(nextTx);
          }
          bulk.clearSelection();
        }}
      />

      <BulkMultiCreateModal
        isOpen={showBulkCreateModal}
        onClose={() => setShowBulkCreateModal(false)}
        title="Multi-Row Rapid Transaction Entry"
        subtitle="Enter multiple Income or Expense records in one batch "
        entitySingular="Transaction"
        initialRowCount={4}
        columns={[
          {
            key: 'type',
            label: 'Type',
            type: 'select',
            required: true,
            defaultValue: ledgerTab === 'EXPENSE' ? TransactionType.EXPENSE : TransactionType.INCOME,
            options: [
              { value: TransactionType.INCOME, label: 'Income' },
              { value: TransactionType.EXPENSE, label: 'Expense' },
            ],
          },
          {
            key: 'date',
            label: 'Date',
            type: 'date',
            required: true,
            defaultValue: new Date().toISOString().split('T')[0],
          },
          {
            key: 'amount',
            label: `Amount (${currencySymbol})`,
            type: 'number',
            required: true,
            placeholder: '0.00',
          },
          {
            key: 'category',
            label: 'Category',
            type: 'select',
            required: true,
            options: filterCategoryOptions.filter(o => o.value !== 'ALL'),
          },
          {
            key: 'paymentMethod',
            label: 'Method',
            type: 'select',
            required: true,
            options: paymentMethodOptions,
          },
          {
            key: 'memberId',
            label: 'Member (For Income)',
            type: 'select',
            options: [
              { value: '', label: 'Anonymous / None' },
              ...members
                .filter(m => !m.isArchived)
                .map(m => ({ value: m.id, label: m.name })),
            ],
          },
          {
            key: 'payee',
            label: 'Payee (For Expense)',
            type: 'text',
            placeholder: 'Vendor / Payee name',
          },
          {
            key: 'description',
            label: 'Notes / Description',
            type: 'text',
            placeholder: 'Optional note...',
          },
        ]}
        onCreateAll={async rows => {
          for (const row of rows) {
            const txType =
              row.type === TransactionType.EXPENSE
                ? TransactionType.EXPENSE
                : TransactionType.INCOME;
            const resolvedFund = findFundForCategory(row.category, funds);
            await onAddTransaction({
              type: txType,
              date: row.date || new Date().toISOString().split('T')[0],
              amount: parseFloat(row.amount || '0'),
              category: row.category,
              paymentMethod: row.paymentMethod || PaymentMethod.CASH,
              description: row.description || '',
              ...(txType === TransactionType.INCOME && row.memberId
                ? { memberId: row.memberId }
                : {}),
              ...(txType === TransactionType.EXPENSE && row.payee
                ? { payee: row.payee }
                : {}),
              ...(resolvedFund ? { fundId: resolvedFund.id } : {}),
            });
          }
        }}
      />
    </div>
  );
};

export default TransactionSection;