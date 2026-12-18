import React, { useState, useMemo, useRef } from 'react';
import {
  Batch,
  Transaction,
  TransactionType,
  Member,
  CustomCategory,
  IncomeCategory,
  ExpenseCategory,
  Fund,
  BankAccount,
  AccountTransfer,
  Payee,
  PaymentMethodConfig,
  Budget,
} from '../types';
import {
  buildUnifiedPaymentMethods,
  findFundForCategory,
  resolveTransactionBankAccount,
} from '../constants';
import {
  Layers,
  Plus,
  Search,
  Printer,
  Edit,
  Trash2,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  Archive,
  RotateCcw,
  Link2,
  AlertTriangle,
  Landmark,
  Lock,
  Unlock,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { View } from './Sidebar';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import ColumnSelector, {
  ColumnOption,
  DraggableTableHeader,
  loadPersistedVisibleColumns,
} from './ColumnSelector';
import ActionMenu from './ActionMenu';
import Filter from './Filter';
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

const PAGE_SIZE = 20;

const BATCH_COLUMNS: ColumnOption[] = [
  { id: 'name', label: 'Batch' },
  { id: 'type', label: 'Type' },
  { id: 'status', label: 'Status' },
  { id: 'items', label: 'Transactions' },
  { id: 'cash', label: 'Cash in Batch' },
  { id: 'total', label: 'Total' },
  { id: 'options', label: 'Options' },
];

interface BatchesProps {
  batches: Batch[];
  transactions: Transaction[];
  members: Member[];
  payees: Payee[];
  categories?: CustomCategory[];
  customCategories?: CustomCategory[];
  deletedDefaultCategories?: string[];
  funds: Fund[];
  bankAccounts: BankAccount[];
  accountTransfers?: AccountTransfer[];
  paymentMethods?: PaymentMethodConfig[];
  customPaymentMethods?: PaymentMethodConfig[];
  deletedDefaultPaymentMethods?: string[];
  budgets: Budget[];
  currency?: string;
  currencySymbol?: string;
  churchName?: string;
  userRole?: string;
  onAddBatch: (batch: Omit<Batch, 'id'>) => Promise<any> | void;
  onUpdateBatch: (batch: Batch) => Promise<void> | void;
  onDeleteBatch: (id: string) => Promise<void> | void;
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => Promise<any> | void;
  onUpdateTransaction: (tx: Transaction) => Promise<void> | void;
  onDeleteTransaction: (id: string) => Promise<void> | void;
  onAddAccountTransfer?: (transfer: Omit<AccountTransfer, 'id'>) => Promise<void> | void;
  onAddMember?: (member: Omit<Member, 'id'>) => Promise<any> | void;
  onAddPayee?: (payee: Omit<Payee, 'id'>) => Promise<any> | void;
  onNavigate?: (view: View) => void;
}

export const Batches: React.FC<BatchesProps> = ({
  batches,
  transactions,
  members,
  payees,
  categories: propCategories,
  customCategories = [],
  deletedDefaultCategories = [],
  funds,
  bankAccounts,
  accountTransfers = [],
  paymentMethods: propPaymentMethods,
  customPaymentMethods = [],
  deletedDefaultPaymentMethods = [],
  currency: propCurrency,
  currencySymbol,
  onAddBatch,
  onUpdateBatch,
  onDeleteBatch,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onAddAccountTransfer,
}) => {
  const currency = currencySymbol || propCurrency || '₹';

  // View & Filter State
  const [viewMode, setViewMode] = useState<PageViewMode>('MEDIUM');
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(BATCH_COLUMNS, 'batches')
  );
  const [archiveMode, setArchiveMode] = useState<'ACTIVE' | 'ARCHIVED'>('ACTIVE');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [filterYear, setFilterYear] = useState<string>('ALL');
  const [filterMonth, setFilterMonth] = useState<string>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [currentPage, setCurrentPage] = useState(1);

  // Selected Batch Detail Sheet
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [showAttachExisting, setShowAttachExisting] = useState(false);

  // Create / Edit Batch Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [batchName, setBatchName] = useState('');
  const [batchKindInput, setBatchKindInput] = useState<'INCOME' | 'EXPENSE'>('INCOME');
  const [batchDate, setBatchDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [batchNotes, setBatchNotes] = useState('');

  // Deposit Batch Cash to Bank Modal / Action
  const [depositModalBatch, setDepositModalBatch] = useState<Batch | null>(null);
  const [selectedTargetBankId, setSelectedTargetBankId] = useState<string>('');
  const [depositBanner, setDepositBanner] = useState<string | null>(null);

  // Quick Add Transaction inside a Batch (locked to the batch's type)
  const [entryType, setEntryType] = useState<TransactionType>(
    TransactionType.INCOME
  );
  const [entryMemberId, setEntryMemberId] = useState('');
  const [entryPayeeId, setEntryPayeeId] = useState('');
  const [entryCategory, setEntryCategory] = useState('');
  const [entryMethod, setEntryMethod] = useState('Cash');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryDescription, setEntryDescription] = useState('');
  const [isPostingEntry, setIsPostingEntry] = useState(false);

  // Delete Confirmation
  const [batchToDelete, setBatchToDelete] = useState<Batch | null>(null);

  // Active Categories & Payment Methods
  const categories = useMemo(() => {
    if (propCategories && propCategories.length > 0) return propCategories;
    const deletedSet = new Set(
      deletedDefaultCategories.map(d => d.toLowerCase())
    );
    const defaultIncome: CustomCategory[] = Object.values(IncomeCategory)
      .filter(
        name =>
          !deletedSet.has(name.toLowerCase()) &&
          !deletedSet.has(`${TransactionType.INCOME}::${name}`.toLowerCase())
      )
      .map(name => ({
        id: `def_inc_${name}`,
        name,
        type: TransactionType.INCOME,
      }));
    const defaultExpense: CustomCategory[] = Object.values(ExpenseCategory)
      .filter(
        name =>
          !deletedSet.has(name.toLowerCase()) &&
          !deletedSet.has(`${TransactionType.EXPENSE}::${name}`.toLowerCase())
      )
      .map(name => ({
        id: `def_exp_${name}`,
        name,
        type: TransactionType.EXPENSE,
      }));
    return [...defaultIncome, ...defaultExpense, ...customCategories];
  }, [propCategories, customCategories, deletedDefaultCategories]);

  const activeFunds = useMemo(() => funds.filter(f => !f.isArchived), [funds]);
  const activeAccounts = useMemo(
    () => bankAccounts.filter(a => !a.isArchived),
    [bankAccounts]
  );
  const cashAccount = useMemo(
    () => activeAccounts.find(a => a.accountKind === 'CASH') || null,
    [activeAccounts]
  );
  const bankOnlyAccounts = useMemo(
    () => activeAccounts.filter(a => a.accountKind === 'BANK'),
    [activeAccounts]
  );

  const activeMethods = useMemo(() => {
    if (propPaymentMethods && propPaymentMethods.length > 0) {
      return propPaymentMethods.filter(m => m.isActive !== false);
    }
    const unified = buildUnifiedPaymentMethods(
      customPaymentMethods,
      deletedDefaultPaymentMethods
    ).filter(m => m.isActive !== false);
    return unified.length > 0
      ? unified
      : [
          { id: 'pm_cash', name: 'Cash', iconType: 'CASH' as const },
          { id: 'pm_upi', name: 'UPI', iconType: 'UPI' as const },
          { id: 'pm_bank', name: 'Bank Transfer', iconType: 'BANK' as const },
          { id: 'pm_cheque', name: 'Check', iconType: 'CHECK' as const },
        ];
  }, [propPaymentMethods, customPaymentMethods, deletedDefaultPaymentMethods]);

  const activeTransactions = useMemo(
    () => transactions.filter(t => !t.isArchived),
    [transactions]
  );

  // Resolve whether a batch is strictly INCOME or EXPENSE
  const resolveBatchKind = (b: Batch): 'INCOME' | 'EXPENSE' => {
    if (b.type === 'EXPENSE' || b.batchType === 'EXPENSE') return 'EXPENSE';
    if (b.type === 'INCOME' || b.batchType === 'INCOME') return 'INCOME';
    const bTxs = activeTransactions.filter(t => t.batchId === b.id);
    if (bTxs.length > 0 && bTxs.every(t => t.type === TransactionType.EXPENSE)) {
      return 'EXPENSE';
    }
    return 'INCOME';
  };

  // Map each batch to a stable sequential "Batch 1", "Batch 2" number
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

  // Compute live statistics per batch (including Cash Total & Deposit Status)
  const batchStatsMap = useMemo(() => {
    const map: Record<
      string,
      {
        txs: Transaction[];
        incomeTotal: number;
        expenseTotal: number;
        cashTotal: number;
        netTotal: number;
        isCashDeposited: boolean;
        depositedToBankName?: string;
      }
    > = {};

    batches.forEach(b => {
      const seqLabel = batchNumberMap[b.id] || b.batchNumber || b.name;
      const matchedTransfer = accountTransfers.find(
        tr =>
          tr.referenceNumber === b.id ||
          (tr.description &&
            tr.description.toLowerCase().includes(seqLabel.toLowerCase()) &&
            tr.description.toLowerCase().includes('deposit'))
      );
      const targetBank = matchedTransfer
        ? bankAccounts.find(a => a.id === matchedTransfer.toAccountId)
        : undefined;

      map[b.id] = {
        txs: [],
        incomeTotal: 0,
        expenseTotal: 0,
        cashTotal: 0,
        netTotal: 0,
        isCashDeposited: Boolean(matchedTransfer),
        depositedToBankName: targetBank?.name,
      };
    });

    activeTransactions.forEach(tx => {
      if (!tx.batchId || !map[tx.batchId]) return;
      const entry = map[tx.batchId];
      entry.txs.push(tx);
      if (tx.type === TransactionType.INCOME) {
        entry.incomeTotal += tx.amount;
        entry.netTotal += tx.amount;
        if ((tx.paymentMethod || '').toLowerCase() === 'cash') {
          entry.cashTotal += tx.amount;
        }
      } else {
        entry.expenseTotal += tx.amount;
        entry.netTotal -= tx.amount;
      }
    });

    return map;
  }, [batches, activeTransactions, accountTransfers, batchNumberMap, bankAccounts]);

  const archivedCount = useMemo(
    () => batches.filter(b => Boolean(b.isArchived)).length,
    [batches]
  );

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

  const handleToggleBatchStatus = async (batch: Batch, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const nextStatus = batch.status === 'CLOSED' ? 'OPEN' : 'CLOSED';
    await onUpdateBatch({
      ...batch,
      status: nextStatus,
    });
  };

  // One-Step Deposit Batch Cash to Bank & Close Batch
  const executeDepositBatchCashAndClose = async (
    batch: Batch,
    targetBankId: string
  ) => {
    const st = batchStatsMap[batch.id];
    const cashAmt = st?.cashTotal || 0;
    const seqLabel = batchNumberMap[batch.id] || batch.batchNumber || batch.name;
    const targetBank =
      bankOnlyAccounts.find(a => a.id === targetBankId) || bankOnlyAccounts[0];

    if (cashAmt > 0 && onAddAccountTransfer && cashAccount && targetBank) {
      await onAddAccountTransfer({
        fromAccountId: cashAccount.id,
        toAccountId: targetBank.id,
        amount: cashAmt,
        date: new Date().toISOString().split('T')[0],
        referenceNumber: batch.id,
        description: `${seqLabel} Cash Deposit to ${targetBank.name}`,
      });
    }

    await onUpdateBatch({
      ...batch,
      status: 'CLOSED',
    });

    setDepositModalBatch(null);
    if (targetBank && cashAmt > 0) {
      setDepositBanner(
        `Deposited ${currency}${cashAmt.toLocaleString('en-IN')} cash from ${seqLabel} into ${targetBank.name} and closed ${seqLabel}.`
      );
    }
  };

  const handleDepositBatchCashClick = async (
    batch: Batch,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    const defaultBank =
      bankOnlyAccounts.find(a => a.isDefault) || bankOnlyAccounts[0];
    if (!defaultBank) return;

    if (bankOnlyAccounts.length === 1) {
      await executeDepositBatchCashAndClose(batch, defaultBank.id);
    } else {
      setSelectedTargetBankId(defaultBank.id);
      setDepositModalBatch(batch);
    }
  };

  const filteredBatches = useMemo(() => {
    return batches
      .filter(b => {
        const isArchived = Boolean(b.isArchived);
        if (archiveMode === 'ACTIVE' && isArchived) return false;
        if (archiveMode === 'ARCHIVED' && !isArchived) return false;

        if (filterYear !== 'ALL' && !b.date.startsWith(filterYear)) return false;
        if (filterMonth !== 'ALL') {
          const m = parseInt(b.date.slice(5, 7), 10) - 1;
          if (String(m) !== filterMonth) return false;
        }
        if (startDate && b.date < startDate) return false;
        if (endDate && b.date > endDate) return false;

        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          const bNum = (batchNumberMap[b.id] || b.batchNumber || '').toLowerCase();
          const kindStr = resolveBatchKind(b).toLowerCase();
          return (
            b.name.toLowerCase().includes(q) ||
            bNum.includes(q) ||
            kindStr.includes(q) ||
            (b.notes || '').toLowerCase().includes(q) ||
            (b.status || 'OPEN').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const aOpen = a.status !== 'CLOSED' ? 1 : 0;
        const bOpen = b.status !== 'CLOSED' ? 1 : 0;
        if (aOpen !== bOpen) return bOpen - aOpen;
        const aNum = parseInt((batchNumberMap[a.id] || '').replace(/\D+/g, '') || '0', 10);
        const bNum = parseInt((batchNumberMap[b.id] || '').replace(/\D+/g, '') || '0', 10);
        return bNum - aNum;
      });
  }, [
    batches,
    batchNumberMap,
    archiveMode,
    filterYear,
    filterMonth,
    startDate,
    endDate,
    searchTerm,
    activeTransactions,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredBatches.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedBatches = useMemo(() => {
    const start = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredBatches.slice(start, start + PAGE_SIZE);
  }, [filteredBatches, safeCurrentPage]);

  // Bulk Selection Hook (Desktop Checkboxes + Mobile Long-Press)
  const bulk = useBulkSelection(filteredBatches, b => b.id);
  const [showBulkEditModal, setShowBulkEditModal] = useState(false);
  const [showBulkCreateModal, setShowBulkCreateModal] = useState(false);

  const overallSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    let txCount = 0;
    filteredBatches.forEach(b => {
      const st = batchStatsMap[b.id];
      if (st) {
        income += st.incomeTotal;
        expense += st.expenseTotal;
        txCount += st.txs.length;
      }
    });
    return { income, expense, txCount };
  }, [filteredBatches, batchStatsMap]);

  const selectedBatch = useMemo(
    () => batches.find(b => b.id === selectedBatchId) || null,
    [batches, selectedBatchId]
  );
  const selectedBatchStats = selectedBatch
    ? batchStatsMap[selectedBatch.id]
    : null;
  const selectedBatchKind = selectedBatch ? resolveBatchKind(selectedBatch) : 'INCOME';

  // Initialize quick-entry defaults when opening a batch (locked to batch type)
  const openBatchSheet = (batchId: string) => {
    const targetBatch = batches.find(b => b.id === batchId);
    const kind = targetBatch ? resolveBatchKind(targetBatch) : 'INCOME';
    const txType =
      kind === 'EXPENSE' ? TransactionType.EXPENSE : TransactionType.INCOME;

    setSelectedBatchId(batchId);
    setShowAttachExisting(false);
    setEntryType(txType);
    const matchingCats = categories.filter(c => c.type === txType);
    setEntryCategory(
      matchingCats[0]?.name || (txType === TransactionType.INCOME ? 'Tithe' : 'Utilities')
    );
    setEntryMethod(activeMethods[0]?.name || 'Cash');
    setEntryMemberId('');
    setEntryPayeeId('');
    setEntryAmount('');
    setEntryDescription('');
  };

  const openCreateModal = () => {
    const nextLabel = getNextSequentialBatchLabel();
    setEditingBatch(null);
    setBatchName(nextLabel);
    setBatchKindInput('INCOME');
    setBatchDate(new Date().toISOString().split('T')[0]);
    setBatchNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (batch: Batch) => {
    setEditingBatch(batch);
    setBatchName(batch.name || batchNumberMap[batch.id] || 'Batch 1');
    setBatchKindInput(resolveBatchKind(batch));
    setBatchDate(batch.date);
    setBatchNotes(batch.notes || '');
    setIsModalOpen(true);
  };

  const handleSaveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextLabel = editingBatch
      ? batchNumberMap[editingBatch.id] || editingBatch.batchNumber || getNextSequentialBatchLabel()
      : getNextSequentialBatchLabel();
    const finalName = batchName.trim() || nextLabel;

    const payload: Omit<Batch, 'id'> = {
      name: finalName,
      batchNumber: nextLabel,
      date: batchDate || new Date().toISOString().split('T')[0],
      batchType: batchKindInput,
      type: batchKindInput,
      status: editingBatch?.status || 'OPEN',
      notes: batchNotes.trim() || undefined,
      createdAt: editingBatch?.createdAt || new Date().toISOString(),
    };

    if (editingBatch) {
      await onUpdateBatch({ ...editingBatch, ...payload });
      setIsModalOpen(false);
    } else {
      const created = await onAddBatch(payload);
      setIsModalOpen(false);
      const createdId = typeof created === 'string' ? created : created?.id;
      if (createdId) {
        openBatchSheet(createdId);
      }
    }
  };

  const handleQuickAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatch) return;
    const numAmount = parseFloat(entryAmount);
    if (!numAmount || numAmount <= 0 || !entryCategory) return;

    const lockedType =
      resolveBatchKind(selectedBatch) === 'EXPENSE'
        ? TransactionType.EXPENSE
        : TransactionType.INCOME;

    setIsPostingEntry(true);
    try {
      const memberObj = members.find(m => m.id === entryMemberId);
      const payeeObj = payees.find(p => p.id === entryPayeeId);
      const matchedFund = findFundForCategory(entryCategory, activeFunds);
      const tempTx: Transaction = {
        id: 'temp',
        date: selectedBatch.date,
        type: lockedType,
        category: entryCategory,
        amount: numAmount,
        description: '',
        paymentMethod: entryMethod,
        fundId: matchedFund?.id,
      };
      const matchedAcc = resolveTransactionBankAccount(
        tempTx,
        activeAccounts,
        activeFunds
      );

      const defaultDesc =
        entryDescription.trim() ||
        (lockedType === TransactionType.INCOME
          ? `${entryCategory}${memberObj ? ` - ${memberObj.name}` : ''}`
          : `${entryCategory}${payeeObj ? ` - ${payeeObj.name}` : ''}`);

      await onAddTransaction({
        date: selectedBatch.date,
        type: lockedType,
        category: entryCategory,
        amount: numAmount,
        description: defaultDesc,
        paymentMethod: entryMethod,
        memberId:
          lockedType === TransactionType.INCOME && entryMemberId
            ? entryMemberId
            : undefined,
        payee:
          lockedType === TransactionType.EXPENSE && payeeObj
            ? payeeObj.name
            : undefined,
        payeeId:
          lockedType === TransactionType.EXPENSE && entryPayeeId
            ? entryPayeeId
            : undefined,
        fundId: matchedFund?.id,
        bankAccountId: matchedAcc?.id,
        batchId: selectedBatch.id,
        batchName:
          batchNumberMap[selectedBatch.id] ||
          selectedBatch.batchNumber ||
          selectedBatch.name,
      });

      setEntryAmount('');
      setEntryDescription('');
      setEntryMemberId('');
      setEntryPayeeId('');
    } finally {
      setIsPostingEntry(false);
    }
  };

  // Only show unbatched transactions matching the selected batch's type (Income vs Expense)
  const unbatchedTransactions = useMemo(() => {
    if (!selectedBatch) return [];
    const targetTxType =
      resolveBatchKind(selectedBatch) === 'EXPENSE'
        ? TransactionType.EXPENSE
        : TransactionType.INCOME;
    return activeTransactions
      .filter(tx => !tx.batchId && tx.type === targetTxType)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 25);
  }, [activeTransactions, selectedBatch]);

  const getBatchActionItems = (batch: Batch) => {
    const st = batchStatsMap[batch.id];
    const isIncome = resolveBatchKind(batch) === 'INCOME';
    const canDepositCash =
      isIncome &&
      Boolean(onAddAccountTransfer) &&
      (st?.cashTotal || 0) > 0 &&
      !st?.isCashDeposited &&
      bankOnlyAccounts.length > 0;

    return [
      {
        label: 'Open Batch Transactions',
        icon: Layers,
        onClick: () => openBatchSheet(batch.id),
      },
      ...(canDepositCash
        ? [
            {
              label: `Deposit Cash (${currency}${(st?.cashTotal || 0).toLocaleString('en-IN')}) & Close`,
              icon: Landmark,
              onClick: () => handleDepositBatchCashClick(batch),
            },
          ]
        : []),
      {
        label: batch.status === 'CLOSED' ? 'Reopen Batch' : 'Close Batch',
        icon: batch.status === 'CLOSED' ? Unlock : Lock,
        onClick: () => handleToggleBatchStatus(batch),
      },
      {
        label: 'Edit Batch',
        icon: Edit,
        onClick: () => openEditModal(batch),
      },
      {
        label: batch.isArchived ? 'Restore Batch' : 'Archive Batch',
        icon: batch.isArchived ? RotateCcw : Archive,
        onClick: () =>
          onUpdateBatch({
            ...batch,
            isArchived: !batch.isArchived,
            archivedAt: !batch.isArchived ? new Date().toISOString() : undefined,
          }),
      },
      {
        label: 'Delete Batch',
        icon: Trash2,
        variant: 'danger' as const,
        onClick: () => setBatchToDelete(batch),
      },
    ];
  };

  const entryCategories = useMemo(
    () => categories.filter(c => c.type === entryType),
    [categories, entryType]
  );

  return (
    <div className="space-y-4 sm:space-y-5 pb-24">
      {/* Clean Page Header */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            {archiveMode === 'ARCHIVED' ? 'Archived Batches' : 'Batches'}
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
            title="Search batches"
            aria-label="Search batches"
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
            year={filterYear}
            onYearChange={setFilterYear}
            month={filterMonth}
            onMonthChange={setFilterMonth}
            startDate={startDate}
            onStartDateChange={setStartDate}
            endDate={endDate}
            onEndDateChange={setEndDate}
            allowAllYears={true}
            iconOnly={true}
            onReset={() => {
              setFilterYear('ALL');
              setFilterMonth('ALL');
              setStartDate('');
              setEndDate('');
              setSearchTerm('');
            }}
          />

          {archivedCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setArchiveMode(prev =>
                  prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'
                )
              }
              className={`hidden sm:flex px-3 py-2 rounded-xl border text-xs font-bold items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                archiveMode === 'ARCHIVED'
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>
                {archiveMode === 'ARCHIVED'
                  ? 'Back to Active'
                  : `Archived (${archivedCount})`}
              </span>
            </button>
          )}

          {viewMode === 'TITLE' && (
            <ColumnSelector
              columns={BATCH_COLUMNS}
              visibleColumns={visibleColumns}
              onChange={setVisibleColumns}
              storageKey="batches"
            />
          )}

          <ViewSwitcher
            viewMode={viewMode}
            onChange={setViewMode}
            layoutId="batches"
          />

          <BulkToolbarControls
            selectedCount={bulk.selectedCount}
            totalCount={bulk.totalCount}
            isAllSelected={bulk.isAllSelected}
            onToggleSelectAll={bulk.toggleSelectAll}
          />

          <button
            type="button"
            onClick={openCreateModal}
            className="hidden sm:inline-flex items-center gap-1.5 bg-velaza-800 dark:bg-emerald-600 text-white px-3.5 py-2 rounded-xl hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-all shadow-sm font-semibold text-xs whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Batch</span>
          </button>

          <MobileHeaderMenu
            archiveMode={archiveMode}
            onToggleArchive={() =>
              setArchiveMode(prev => (prev === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE'))
            }
            archivedCount={archivedCount}
            columns={BATCH_COLUMNS}
            visibleColumns={visibleColumns}
            onChangeColumns={setVisibleColumns}
            showColumns={viewMode === 'TITLE'}
            storageKey="batches"
          />
        </PageTopActions>
      </div>

      {/* Confirmation Banner when Cash is Deposited to Bank & Batch Closed */}
      {depositBanner && (
        <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{depositBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setDepositBanner(null)}
            className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Expandable Search Input */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search batch number, income/expense type, or notes..."
                className="w-full pl-10 pr-9 py-2.5 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Simple 3-Card Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-white dark:bg-neutral-900 p-3 sm:p-4 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-xs">
          <p className="text-[10px] sm:text-xs font-bold text-velaza-400 dark:text-slate-400 uppercase tracking-wider truncate">
            Batches
          </p>
          <p className="text-base sm:text-2xl font-bold font-mono tabular-nums text-velaza-800 dark:text-white mt-0.5">
            {filteredBatches.length}
          </p>
          <p className="text-[10px] sm:text-xs text-velaza-500 dark:text-slate-400 mt-0.5 truncate">
            {overallSummary.txCount} transactions
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 p-3 sm:p-4 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-xs">
          <p className="text-[10px] sm:text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider truncate">
            Income Batches
          </p>
          <p className="text-base sm:text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5 truncate">
            +{currency}
            {overallSummary.income.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] sm:text-xs text-velaza-500 dark:text-slate-400 mt-0.5 truncate">
            Tithes &amp; offerings
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 p-3 sm:p-4 rounded-2xl border border-velaza-100 dark:border-neutral-800 shadow-xs">
          <p className="text-[10px] sm:text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wider truncate">
            Expense Batches
          </p>
          <p className="text-base sm:text-2xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400 mt-0.5 truncate">
            -{currency}
            {overallSummary.expense.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] sm:text-xs text-velaza-500 dark:text-slate-400 mt-0.5 truncate">
            Vendor payments
          </p>
        </div>
      </div>

      {/* Batches List / Grid / Table */}
      {filteredBatches.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <Layers className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-bold text-velaza-800 dark:text-white">
              No batches found
            </h3>
            <p className="text-xs text-velaza-500 dark:text-slate-400 max-w-md mx-auto">
              Income batches open automatically when all income batches are closed, or you can open a new batch manually anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Batch</span>
          </button>
        </div>
      ) : viewMode === 'TITLE' ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-100 dark:border-neutral-800 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-velaza-50/70 dark:bg-neutral-800/70 border-b border-velaza-100 dark:border-neutral-800 text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                  <th className="py-3 px-3 w-9 text-center">
                    <BulkCheckbox
                      checked={bulk.isAllSelected}
                      onChange={() => bulk.toggleSelectAll()}
                      isSelectionMode={bulk.isSelectionMode}
                      title="Select all batches"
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
                            storageKey="batches"
                            className="py-3 px-3.5 whitespace-nowrap"
                          >
                            Batch
                          </DraggableTableHeader>
                        );
                      case 'type':
                        return (
                          <DraggableTableHeader
                            key={colId}
                            colId={colId}
                            visibleColumns={visibleColumns}
                            onReorderColumns={setVisibleColumns}
                            storageKey="batches"
                            className="w-px py-3 px-3 whitespace-nowrap"
                          >
                            Type
                          </DraggableTableHeader>
                        );
                      case 'status':
                        return (
                          <DraggableTableHeader
                            key={colId}
                            colId={colId}
                            visibleColumns={visibleColumns}
                            onReorderColumns={setVisibleColumns}
                            storageKey="batches"
                            className="w-px py-3 px-3 whitespace-nowrap"
                          >
                            Status
                          </DraggableTableHeader>
                        );
                      case 'items':
                        return (
                          <DraggableTableHeader
                            key={colId}
                            colId={colId}
                            visibleColumns={visibleColumns}
                            onReorderColumns={setVisibleColumns}
                            storageKey="batches"
                            align="right"
                            className="w-px py-3 px-3 text-right whitespace-nowrap"
                          >
                            Transactions
                          </DraggableTableHeader>
                        );
                      case 'cash':
                        return (
                          <DraggableTableHeader
                            key={colId}
                            colId={colId}
                            visibleColumns={visibleColumns}
                            onReorderColumns={setVisibleColumns}
                            storageKey="batches"
                            align="right"
                            className="w-px py-3 px-3 text-right whitespace-nowrap"
                          >
                            Cash Deposit
                          </DraggableTableHeader>
                        );
                      case 'total':
                        return (
                          <DraggableTableHeader
                            key={colId}
                            colId={colId}
                            visibleColumns={visibleColumns}
                            onReorderColumns={setVisibleColumns}
                            storageKey="batches"
                            align="right"
                            className="w-px py-3 px-3 text-right whitespace-nowrap"
                          >
                            Batch Total
                          </DraggableTableHeader>
                        );
                      case 'options':
                        return (
                          <DraggableTableHeader
                            key={colId}
                            colId={colId}
                            visibleColumns={visibleColumns}
                            onReorderColumns={setVisibleColumns}
                            storageKey="batches"
                            align="right"
                            className="w-px py-3 px-3 text-right whitespace-nowrap"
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
              <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                {paginatedBatches.map(batch => {
                  const st = batchStatsMap[batch.id] || {
                    txs: [],
                    incomeTotal: 0,
                    expenseTotal: 0,
                    cashTotal: 0,
                    netTotal: 0,
                    isCashDeposited: false,
                  };
                  const seqNum = batchNumberMap[batch.id] || batch.batchNumber || batch.name;
                  const isClosed = batch.status === 'CLOSED';
                  const batchKind = resolveBatchKind(batch);
                  const isExpenseBatch = batchKind === 'EXPENSE';
                  const batchTotalAmt = isExpenseBatch ? st.expenseTotal : st.incomeTotal;

                  const isRowSelected = bulk.isSelected(batch.id);

                  return (
                    <tr
                      key={batch.id}
                      {...bulk.getItemSelectionProps(batch.id, () => openBatchSheet(batch.id))}
                      className={`cursor-pointer transition-colors ${
                        isRowSelected
                          ? 'bg-velaza-50/90 dark:bg-emerald-950/35'
                          : 'hover:bg-velaza-50/60 dark:hover:bg-neutral-800/50'
                      }`}
                    >
                      <td
                        className="py-3 px-3 text-center w-9"
                        onClick={e => e.stopPropagation()}
                      >
                        <BulkCheckbox
                          checked={isRowSelected}
                          onChange={() => bulk.toggleSelect(batch.id)}
                          isSelectionMode={bulk.isSelectionMode}
                        />
                      </td>
                      {visibleColumns.map(colId => {
                        switch (colId) {
                          case 'name':
                            return (
                              <td key={colId} className="py-3 px-3.5 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <span className="px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-300 font-mono text-[11px] font-bold">
                                    {seqNum}
                                  </span>
                                  {batch.name &&
                                    batch.name.toLowerCase() !== seqNum.toLowerCase() && (
                                      <span className="font-bold text-velaza-900 dark:text-white">
                                        {batch.name}
                                      </span>
                                    )}
                                </div>
                                {batch.notes && (
                                  <div className="text-[11px] text-velaza-500 dark:text-slate-400 truncate max-w-xs mt-0.5">
                                    {batch.notes}
                                  </div>
                                )}
                              </td>
                            );
                          case 'type':
                            return (
                              <td key={colId} className="w-px py-3 px-3 whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                    isExpenseBatch
                                      ? 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                                      : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                  }`}
                                >
                                  {isExpenseBatch ? 'Expense' : 'Income'}
                                </span>
                              </td>
                            );
                          case 'status':
                            return (
                              <td key={colId} className="w-px py-3 px-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={e => handleToggleBatchStatus(batch, e)}
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-colors ${
                                    isClosed
                                      ? 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-slate-400 hover:bg-emerald-50 hover:text-emerald-700'
                                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 hover:bg-amber-50 hover:text-amber-700'
                                  }`}
                                  title={isClosed ? 'Click to Reopen Batch' : 'Click to Close Batch'}
                                >
                                  {isClosed ? (
                                    <>
                                      <Lock className="w-3 h-3" />
                                      <span>Closed · Reopen</span>
                                    </>
                                  ) : (
                                    <>
                                      <Unlock className="w-3 h-3" />
                                      <span>Open · Close</span>
                                    </>
                                  )}
                                </button>
                              </td>
                            );
                          case 'items':
                            return (
                              <td key={colId} className="w-px py-3 px-3 text-right font-mono tabular-nums font-semibold text-velaza-700 dark:text-slate-300 whitespace-nowrap">
                                {st.txs.length}
                              </td>
                            );
                          case 'cash':
                            return (
                              <td key={colId} className="w-px py-3 px-3 text-right whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                {isExpenseBatch || st.cashTotal <= 0 ? (
                                  <span className="text-velaza-400 dark:text-slate-500 font-mono">—</span>
                                ) : st.isCashDeposited ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                                    <Check className="w-3 h-3" />
                                    <span>
                                      Deposited ({currency}
                                      {st.cashTotal.toLocaleString('en-IN')})
                                    </span>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={e => handleDepositBatchCashClick(batch, e)}
                                    className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold inline-flex items-center gap-1 transition-colors"
                                    title="Deposit Batch Cash from Cash Safe to Bank Account and Close Batch"
                                  >
                                    <Landmark className="w-3 h-3" />
                                    <span>
                                      Deposit {currency}
                                      {st.cashTotal.toLocaleString('en-IN')} &amp; Close
                                    </span>
                                  </button>
                                )}
                              </td>
                            );
                          case 'total':
                            return (
                              <td
                                key={colId}
                                className={`w-px py-3 px-3 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                                  isExpenseBatch
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {isExpenseBatch ? '-' : '+'}
                                {currency}
                                {batchTotalAmt.toLocaleString('en-IN')}
                              </td>
                            );
                          case 'options':
                            return (
                              <td
                                key={colId}
                                className="w-px py-3 px-3 text-right whitespace-nowrap"
                                onClick={e => e.stopPropagation()}
                              >
                                <ActionMenu items={getBatchActionItems(batch)} />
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
          <ListPagination
            currentPage={safeCurrentPage}
            totalItems={filteredBatches.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      ) : (
        <>
          <div
            className={
              viewMode === 'SMALL'
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5'
                : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4'
            }
          >
            {paginatedBatches.map(batch => {
              const st = batchStatsMap[batch.id] || {
                txs: [],
                incomeTotal: 0,
                expenseTotal: 0,
                cashTotal: 0,
                netTotal: 0,
                isCashDeposited: false,
              };
              const batchKind = resolveBatchKind(batch);
              const isExpenseOnly = batchKind === 'EXPENSE';
              const displayTotal = isExpenseOnly ? st.expenseTotal : st.incomeTotal;
              const seqNum = batchNumberMap[batch.id] || batch.batchNumber || batch.name;
              const isClosed = batch.status === 'CLOSED';

              const isCardSelected = bulk.isSelected(batch.id);

              if (viewMode === 'SMALL') {
                return (
                  <div
                    key={batch.id}
                    {...bulk.getItemSelectionProps(batch.id, () => openBatchSheet(batch.id))}
                    className={`bg-white dark:bg-neutral-900 px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-all shadow-2xs ${
                      isCardSelected
                        ? 'border-velaza-800 dark:border-emerald-500 ring-2 ring-velaza-800/20 dark:ring-emerald-500/30 bg-velaza-50/40 dark:bg-emerald-950/20'
                        : 'border-velaza-100 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <BulkCheckbox
                        checked={isCardSelected}
                        onChange={() => bulk.toggleSelect(batch.id)}
                        isSelectionMode={bulk.isSelectionMode}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-velaza-900 dark:text-white truncate">
                            {seqNum}
                          </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                            isExpenseOnly
                              ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {isExpenseOnly ? 'Expense' : 'Income'}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                            isClosed
                              ? 'bg-slate-100 dark:bg-neutral-800 text-slate-500'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {isClosed ? 'Closed' : 'Open'}
                        </span>
                      </div>
                        <div className="text-[11px] font-mono tabular-nums text-velaza-500 dark:text-slate-400 mt-0.5">
                          {st.txs.length} {st.txs.length === 1 ? 'item' : 'items'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-bold font-mono tabular-nums ${
                          isExpenseOnly
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isExpenseOnly ? '-' : '+'}
                        {currency}
                        {Math.abs(displayTotal).toLocaleString('en-IN')}
                      </span>
                      <div onClick={e => e.stopPropagation()}>
                        <ActionMenu items={getBatchActionItems(batch)} />
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={batch.id}
                  {...bulk.getItemSelectionProps(batch.id, () => openBatchSheet(batch.id))}
                  className={`bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-2xl border cursor-pointer transition-all shadow-xs flex flex-col justify-between gap-3 ${
                    isCardSelected
                      ? 'border-velaza-800 dark:border-emerald-500 ring-2 ring-velaza-800/20 dark:ring-emerald-500/30 bg-velaza-50/40 dark:bg-emerald-950/20'
                      : 'border-velaza-100 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <BulkCheckbox
                        checked={isCardSelected}
                        onChange={() => bulk.toggleSelect(batch.id)}
                        isSelectionMode={bulk.isSelectionMode}
                        className="mt-1"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                          <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white truncate">
                            {seqNum}
                          </h3>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            isExpenseOnly
                              ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {isExpenseOnly ? 'Expense' : 'Income'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            isClosed
                              ? 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-slate-400'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                          }`}
                        >
                          {isClosed ? 'Closed' : 'Open'}
                        </span>
                      </div>
                      {batch.name &&
                        batch.name.toLowerCase() !== seqNum.toLowerCase() && (
                          <p className="text-xs font-semibold text-velaza-700 dark:text-slate-300 truncate">
                            {batch.name}
                          </p>
                        )}
                      <div className="flex items-center gap-2 text-xs text-velaza-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                        <span>
                          {st.txs.length}{' '}
                          {st.txs.length === 1 ? 'transaction' : 'transactions'}
                        </span>
                          {!isExpenseOnly && st.cashTotal > 0 && (
                            <span>
                              · Cash: {currency}
                              {st.cashTotal.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className="shrink-0"
                      onClick={e => e.stopPropagation()}
                    >
                      <ActionMenu items={getBatchActionItems(batch)} />
                    </div>
                  </div>

                  {batch.notes && (
                    <p className="text-xs text-velaza-500 dark:text-slate-400 line-clamp-2">
                      {batch.notes}
                    </p>
                  )}

                  {/* Cash Deposit Action Bar on Card */}
                  {!isExpenseOnly && st.cashTotal > 0 && (
                    <div
                      onClick={e => e.stopPropagation()}
                      className="px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/50 flex items-center justify-between gap-2"
                    >
                      <div className="text-[11px] font-semibold text-blue-900 dark:text-blue-200 truncate">
                        Batch Cash:{' '}
                        <span className="font-mono font-bold">
                          {currency}
                          {st.cashTotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                      {st.isCashDeposited ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 dark:text-blue-300 shrink-0">
                          <Check className="w-3 h-3" />
                          <span>Deposited to Bank</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={e => handleDepositBatchCashClick(batch, e)}
                          className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                        >
                          <Landmark className="w-3 h-3" />
                          <span>Deposit Cash &amp; Close</span>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-400">
                        Batch Total
                      </p>
                      <p
                        className={`text-base sm:text-lg font-bold font-mono tabular-nums ${
                          isExpenseOnly
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {isExpenseOnly ? '-' : '+'}
                        {currency}
                        {Math.abs(displayTotal).toLocaleString('en-IN')}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={e => handleToggleBatchStatus(batch, e)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                          isClosed
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100'
                        }`}
                      >
                        {isClosed ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Open Batch</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Close Batch</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          openBatchSheet(batch.id);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-800 dark:text-white text-xs font-bold transition-colors"
                      >
                        View
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <ListPagination
            currentPage={safeCurrentPage}
            totalItems={filteredBatches.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </>
      )}

      {/* =====================================================================
          BATCH TRANSACTIONS DETAIL SHEET
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={Boolean(selectedBatch && selectedBatchStats)}
        onClose={() => setSelectedBatchId(null)}
        maxWidthClass="sm:max-w-3xl"
        variant="overview"
      >
        {selectedBatch && selectedBatchStats && (
          <div className="flex flex-col max-h-[88vh]">
            {/* Sheet Header */}
            <div className="shrink-0 p-4 sm:p-5 bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-100 dark:border-neutral-800 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-xl font-bold text-velaza-900 dark:text-white truncate">
                    {batchNumberMap[selectedBatch.id] || selectedBatch.batchNumber || selectedBatch.name}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      selectedBatchKind === 'EXPENSE'
                        ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                        : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                    }`}
                  >
                    {selectedBatchKind === 'EXPENSE' ? 'Expense Batch' : 'Income Batch'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      selectedBatch.status === 'CLOSED'
                        ? 'bg-slate-200 dark:bg-neutral-700 text-slate-700 dark:text-slate-300'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {selectedBatch.status === 'CLOSED' ? 'Closed' : 'Open'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-velaza-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums flex-wrap">
                  <span>
                    {selectedBatchStats.txs.length}{' '}
                    {selectedBatchStats.txs.length === 1
                      ? 'transaction'
                      : 'transactions'}
                  </span>
                  <span>·</span>
                  <span
                    className={`font-bold ${
                      selectedBatchKind === 'EXPENSE'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    Total: {currency}
                    {(selectedBatchKind === 'EXPENSE'
                      ? selectedBatchStats.expenseTotal
                      : selectedBatchStats.incomeTotal
                    ).toLocaleString('en-IN')}
                  </span>
                  {selectedBatchKind === 'INCOME' && selectedBatchStats.cashTotal > 0 && (
                    <>
                      <span>·</span>
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        Cash: {currency}
                        {selectedBatchStats.cashTotal.toLocaleString('en-IN')}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                {selectedBatchKind === 'INCOME' &&
                  selectedBatchStats.cashTotal > 0 &&
                  !selectedBatchStats.isCashDeposited && (
                    <button
                      type="button"
                      onClick={e => handleDepositBatchCashClick(selectedBatch, e)}
                      className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Landmark className="w-3.5 h-3.5" />
                      <span>Deposit Cash to Bank &amp; Close</span>
                    </button>
                  )}

                <button
                  type="button"
                  onClick={e => handleToggleBatchStatus(selectedBatch, e)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    selectedBatch.status === 'CLOSED'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-amber-600 hover:bg-amber-700 text-white'
                  }`}
                >
                  {selectedBatch.status === 'CLOSED' ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Open Batch</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Close Batch</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-2 rounded-xl bg-white dark:bg-neutral-700 border border-velaza-200 dark:border-neutral-600 text-velaza-700 dark:text-slate-200 hover:bg-velaza-100"
                  title="Print Batch"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(selectedBatch)}
                  className="p-2 rounded-xl bg-white dark:bg-neutral-700 border border-velaza-200 dark:border-neutral-600 text-velaza-700 dark:text-slate-200 hover:bg-velaza-100"
                  title="Edit Batch"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBatchId(null)}
                  className="p-2 rounded-xl text-velaza-500 hover:bg-velaza-200 dark:hover:bg-neutral-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {selectedBatch.status === 'CLOSED' && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-center justify-between gap-2 text-xs font-semibold text-amber-800 dark:text-amber-200">
                  <span>This batch is closed. Reopen it to add or attach transactions.</span>
                  <button
                    type="button"
                    onClick={e => handleToggleBatchStatus(selectedBatch, e)}
                    className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold shrink-0"
                  >
                    Open Batch
                  </button>
                </div>
              )}

              {/* Quick-Add Transaction Form (Strictly Locked to Batch Type) */}
              <form
                onSubmit={handleQuickAddTransaction}
                className="p-3.5 sm:p-4 rounded-2xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 space-y-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                        selectedBatchKind === 'EXPENSE'
                          ? 'bg-red-600 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {selectedBatchKind === 'EXPENSE' ? (
                        <>
                          <ArrowDownRight className="w-3.5 h-3.5" />
                          <span>Expense Batch Only</span>
                        </>
                      ) : (
                        <>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          <span>Income Batch Only</span>
                        </>
                      )}
                    </span>
                  </div>

                  {unbatchedTransactions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAttachExisting(p => !p)}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-velaza-100"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>
                        Attach Unbatched {selectedBatchKind === 'EXPENSE' ? 'Expenses' : 'Income'} ({unbatchedTransactions.length})
                      </span>
                    </button>
                  )}
                </div>

                {/* Attach Existing Unbatched Transactions Drawer */}
                {showAttachExisting && (
                  <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-1.5 max-h-44 overflow-y-auto">
                    {unbatchedTransactions.map(tx => (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg hover:bg-velaza-50 dark:hover:bg-neutral-800 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-velaza-800 dark:text-white">
                            {tx.category}
                          </span>
                          <span className="text-velaza-500 dark:text-slate-400">
                            {' '}
                            · {tx.description} ({tx.date})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono tabular-nums font-bold text-velaza-900 dark:text-white">
                            {currency}
                            {tx.amount.toLocaleString('en-IN')}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateTransaction({
                                ...tx,
                                batchId: selectedBatch.id,
                                batchName:
                                  batchNumberMap[selectedBatch.id] ||
                                  selectedBatch.batchNumber ||
                                  selectedBatch.name,
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white font-bold"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* Member or Payee */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      {selectedBatchKind === 'INCOME' ? 'Member' : 'Payee'}
                    </label>
                    {selectedBatchKind === 'INCOME' ? (
                      <select
                        value={entryMemberId}
                        onChange={e => setEntryMemberId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white"
                      >
                        <option value="">Anonymous / Loose</option>
                        {members
                          .filter(m => !m.isArchived)
                          .map(m => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                      </select>
                    ) : (
                      <select
                        value={entryPayeeId}
                        onChange={e => setEntryPayeeId(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white"
                      >
                        <option value="">General Payee</option>
                        {payees
                          .filter(p => !p.isArchived)
                          .map(p => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                      </select>
                    )}
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Category
                    </label>
                    <select
                      value={entryCategory}
                      onChange={e => setEntryCategory(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white"
                    >
                      {entryCategories.map(c => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Payment Method */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Method
                    </label>
                    <select
                      value={entryMethod}
                      onChange={e => setEntryMethod(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white"
                    >
                      {activeMethods.map(m => (
                        <option key={m.id} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Amount */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Amount ({currency}) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="0.00"
                      value={entryAmount}
                      onChange={e => setEntryAmount(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-bold font-mono tabular-nums text-velaza-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Optional note or check/UPI reference..."
                    value={entryDescription}
                    onChange={e => setEntryDescription(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs text-velaza-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={isPostingEntry || !entryAmount || selectedBatch.status === 'CLOSED'}
                    className={`px-4 py-2 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50 ${
                      selectedBatchKind === 'INCOME'
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add to Batch</span>
                  </button>
                </div>
              </form>

              {/* Transactions Table inside Batch */}
              {selectedBatchStats.txs.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-dashed border-velaza-200 dark:border-neutral-800 text-xs text-velaza-500 dark:text-slate-400">
                  No transactions in this batch yet. Use the form above to add entries.
                </div>
              ) : (
                <div className="rounded-2xl border border-velaza-100 dark:border-neutral-800 overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-velaza-50/70 dark:bg-neutral-800/70 border-b border-velaza-100 dark:border-neutral-800 text-[10px] font-bold uppercase text-velaza-500 dark:text-slate-400">
                        <th className="py-2.5 px-3">
                          {selectedBatchKind === 'INCOME' ? 'Contributor' : 'Payee'}
                        </th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3">Method</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 bg-white dark:bg-neutral-900">
                      {selectedBatchStats.txs.map(tx => {
                        const member = members.find(m => m.id === tx.memberId);
                        const payee = payees.find(p => p.id === tx.payeeId);
                        const personLabel =
                          member?.name ||
                          payee?.name ||
                          tx.payee ||
                          tx.description;
                        return (
                          <tr
                            key={tx.id}
                            className="hover:bg-velaza-50/50 dark:hover:bg-neutral-800/40"
                          >
                            <td className="py-2.5 px-3 font-semibold text-velaza-900 dark:text-white">
                              {personLabel}
                            </td>
                            <td className="py-2.5 px-3 text-velaza-600 dark:text-slate-300">
                              {tx.category}
                            </td>
                            <td className="py-2.5 px-3 text-velaza-500 dark:text-slate-400">
                              {tx.paymentMethod}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-right font-mono tabular-nums font-bold ${
                                tx.type === TransactionType.INCOME
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {tx.type === TransactionType.INCOME ? '+' : '-'}
                              {currency}
                              {tx.amount.toLocaleString('en-IN')}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated: Transaction = { ...tx };
                                    delete updated.batchId;
                                    delete updated.batchName;
                                    onUpdateTransaction(updated);
                                  }}
                                  title="Remove from batch"
                                  className="p-1 rounded-lg text-velaza-400 hover:text-amber-600 hover:bg-velaza-100 dark:hover:bg-neutral-800"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteTransaction(tx.id)}
                                  title="Delete transaction"
                                  className="p-1 rounded-lg text-velaza-400 hover:text-red-600 hover:bg-velaza-100 dark:hover:bg-neutral-800"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </SwipeableBottomSheet>

      {/* =====================================================================
          CREATE / EDIT BATCH SHEET
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidthClass="sm:max-w-md"
      >
        <div className="p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-3">
            <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
              {editingBatch ? 'Edit Batch' : 'New Batch'}
            </h3>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="p-1.5 rounded-full text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveBatch} className="space-y-3.5">
            <div>
              <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                Batch Type (Income or Expense)
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-velaza-100 dark:bg-neutral-800">
                <button
                  type="button"
                  onClick={() => setBatchKindInput('INCOME')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    batchKindInput === 'INCOME'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-velaza-600 dark:text-slate-400'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Income Batch</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBatchKindInput('EXPENSE')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    batchKindInput === 'EXPENSE'
                      ? 'bg-red-600 text-white shadow-xs'
                      : 'text-velaza-600 dark:text-slate-400'
                  }`}
                >
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  <span>Expense Batch</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                Batch Number / Label *
              </label>
              <input
                type="text"
                required
                value={batchName}
                onChange={e => setBatchName(e.target.value)}
                placeholder="e.g., Batch 1"
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white outline-none focus:border-velaza-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={batchNotes}
                onChange={e => setBatchNotes(e.target.value)}
                placeholder="Optional note..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:border-velaza-500"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-3 rounded-xl font-bold text-xs sm:text-sm text-white shadow-md bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-colors"
              >
                {editingBatch ? 'Save Batch' : 'Open New Batch'}
              </button>
            </div>
          </form>
        </div>
      </SwipeableBottomSheet>

      {/* =====================================================================
          DEPOSIT BATCH CASH TO BANK & CLOSE MODAL (WHEN MULTIPLE BANK ACCOUNTS EXIST)
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={Boolean(depositModalBatch)}
        onClose={() => setDepositModalBatch(null)}
        maxWidthClass="sm:max-w-md"
      >
        {depositModalBatch && (
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-blue-600" />
                <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
                  Deposit Batch Cash to Bank
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDepositModalBatch(null)}
                className="p-1.5 rounded-full text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-300">
                  {batchNumberMap[depositModalBatch.id] || depositModalBatch.name} · Physical Cash
                </p>
                <p className="text-xs text-velaza-600 dark:text-slate-300 mt-0.5">
                  From: {cashAccount?.name || 'Church Cash Safe'}
                </p>
              </div>
              <span className="text-lg font-bold font-mono tabular-nums text-blue-700 dark:text-blue-300">
                {currency}
                {(batchStatsMap[depositModalBatch.id]?.cashTotal || 0).toLocaleString('en-IN')}
              </span>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1.5">
                Select Bank Account to Deposit Into
              </label>
              <select
                value={selectedTargetBankId}
                onChange={e => setSelectedTargetBankId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white outline-none focus:border-blue-500"
              >
                {bankOnlyAccounts.map(acc => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.bankName})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                executeDepositBatchCashAndClose(
                  depositModalBatch,
                  selectedTargetBankId
                )
              }
              className="w-full py-3 rounded-xl font-bold text-xs sm:text-sm text-white shadow-md bg-blue-600 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>
                Deposit {currency}
                {(batchStatsMap[depositModalBatch.id]?.cashTotal || 0).toLocaleString('en-IN')} &amp; Close Batch
              </span>
            </button>
          </div>
        )}
      </SwipeableBottomSheet>

      {/* Delete Confirmation Modal */}
      {batchToDelete && (
        <div className="fixed inset-0 z-50 bg-black/25 dark:bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-sm w-full p-5 border border-velaza-200 dark:border-neutral-800 shadow-2xl space-y-4">
            <div className="flex items-center gap-2.5 text-red-600">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white">
                Delete Batch?
              </h3>
            </div>
            <p className="text-xs text-velaza-600 dark:text-slate-300">
              Are you sure you want to delete <strong>{batchToDelete.name}</strong>? Any transactions inside it will remain in your Transactions list.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBatchToDelete(null)}
                className="px-3.5 py-2 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteBatch(batchToDelete.id);
                  if (selectedBatchId === batchToDelete.id) {
                    setSelectedBatchId(null);
                  }
                  setBatchToDelete(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Right Floating + Action Button (Mobile Only) */}
      <button
        type="button"
        onClick={openCreateModal}
        title="New Batch"
        aria-label="New Batch"
        className="sm:hidden fixed bottom-20 right-4 z-50 no-print w-12 h-12 rounded-full bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white shadow-xl flex items-center justify-center transition-transform active:scale-95"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* =====================================================================
          FLOATING BULK ACTION BAR & MODALS FOR BATCHES
      ===================================================================== */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={bulk.totalCount}
        isAllSelected={bulk.isAllSelected}
        onToggleSelectAll={bulk.toggleSelectAll}
        onClearSelection={bulk.clearSelection}
        entityLabel="batch"
        actions={[
          {
            id: 'bulk-deposit-close',
            label: 'Deposit Cash & Close',
            icon: Landmark,
            variant: 'blue',
            confirmTitle: 'Deposit Cash & Close Selected Batches?',
            confirmMessage: `Deposit physical cash from the selected open Income batches into your default Bank Account and mark them as Closed?`,
            onClick: async () => {
              const defaultBank =
                bankOnlyAccounts.find(a => a.isDefault) || bankOnlyAccounts[0];
              for (const b of bulk.selectedItems) {
                const st = batchStatsMap[b.id];
                const isInc = resolveBatchKind(b) === 'INCOME';
                if (isInc && st && st.cashTotal > 0 && !st.isCashDeposited && defaultBank) {
                  await executeDepositBatchCashAndClose(b, defaultBank.id);
                } else if (b.status !== 'CLOSED') {
                  await onUpdateBatch({ ...b, status: 'CLOSED' });
                }
              }
              bulk.clearSelection();
            },
          },
          {
            id: 'bulk-close',
            label: 'Close Selected',
            icon: Lock,
            variant: 'amber',
            onClick: async () => {
              for (const b of bulk.selectedItems) {
                if (b.status !== 'CLOSED') {
                  await onUpdateBatch({ ...b, status: 'CLOSED' });
                }
              }
              bulk.clearSelection();
            },
          },
          {
            id: 'bulk-reopen',
            label: 'Reopen Selected',
            icon: Unlock,
            variant: 'emerald',
            onClick: async () => {
              for (const b of bulk.selectedItems) {
                if (b.status === 'CLOSED') {
                  await onUpdateBatch({ ...b, status: 'OPEN' });
                }
              }
              bulk.clearSelection();
            },
          },
          {
            id: 'bulk-edit',
            label: 'Bulk Edit',
            icon: Edit,
            variant: 'default',
            onClick: () => setShowBulkEditModal(true),
          },
          {
            id: 'bulk-export',
            label: 'Export CSV',
            icon: Printer,
            variant: 'default',
            onClick: () => {
              exportRowsToCsv(
                `batches_export_${new Date().toISOString().slice(0, 10)}.csv`,
                ['Batch Number', 'Name', 'Type', 'Status', 'Date', 'Transactions Count', 'Cash Total', 'Batch Total'],
                bulk.selectedItems.map(b => {
                  const st = batchStatsMap[b.id];
                  const kind = resolveBatchKind(b);
                  return [
                    batchNumberMap[b.id] || b.batchNumber || b.name,
                    b.name,
                    kind,
                    b.status || 'OPEN',
                    b.date,
                    st?.txs.length || 0,
                    st?.cashTotal || 0,
                    kind === 'EXPENSE' ? st?.expenseTotal || 0 : st?.incomeTotal || 0,
                  ];
                })
              );
            },
          },
          {
            id: 'bulk-archive',
            label: archiveMode === 'ARCHIVED' ? 'Restore' : 'Archive',
            icon: archiveMode === 'ARCHIVED' ? RotateCcw : Archive,
            variant: 'default',
            onClick: async () => {
              const targetArchive = archiveMode !== 'ARCHIVED';
              for (const b of bulk.selectedItems) {
                await onUpdateBatch({
                  ...b,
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
            confirmTitle: 'Delete Selected Batches?',
            confirmMessage: `Delete ${bulk.selectedCount} selected batches? Transactions inside them will remain in your ledger.`,
            confirmButtonLabel: 'Delete Batches',
            onClick: async () => {
              for (const b of bulk.selectedItems) {
                await onDeleteBatch(b.id);
              }
              bulk.clearSelection();
            },
          },
        ]}
      />

      <BulkEditModal
        isOpen={showBulkEditModal}
        onClose={() => setShowBulkEditModal(false)}
        title="Bulk Edit Selected Batches"
        selectedCount={bulk.selectedCount}
        fields={[
          {
            key: 'status',
            label: 'Batch Status',
            type: 'select',
            options: [
              { value: 'OPEN', label: 'Open' },
              { value: 'CLOSED', label: 'Closed' },
            ],
          },
          {
            key: 'batchType',
            label: 'Batch Type',
            type: 'select',
            options: [
              { value: 'INCOME', label: 'Income Batch' },
              { value: 'EXPENSE', label: 'Expense Batch' },
            ],
          },
          {
            key: 'date',
            label: 'Batch Date',
            type: 'date',
            defaultValue: new Date().toISOString().split('T')[0],
          },
        ]}
        onApply={async updates => {
          for (const b of bulk.selectedItems) {
            const nextBatch: Batch = { ...b };
            if ('status' in updates && (updates.status === 'OPEN' || updates.status === 'CLOSED')) {
              nextBatch.status = updates.status;
            }
            if (
              'batchType' in updates &&
              (updates.batchType === 'INCOME' || updates.batchType === 'EXPENSE')
            ) {
              nextBatch.batchType = updates.batchType;
              nextBatch.type = updates.batchType;
            }
            if ('date' in updates && updates.date) {
              nextBatch.date = updates.date;
            }
            await onUpdateBatch(nextBatch);
          }
          bulk.clearSelection();
        }}
      />

      <BulkMultiCreateModal
        isOpen={showBulkCreateModal}
        onClose={() => setShowBulkCreateModal(false)}
        title="Multi-Row Rapid Batch Creation"
        subtitle="Create multiple Income or Expense batches in one step"
        entitySingular="Batch"
        initialRowCount={3}
        columns={[
          {
            key: 'name',
            label: 'Batch Name / Label',
            type: 'text',
            required: true,
            placeholder: 'e.g. Sunday Service Batch',
          },
          {
            key: 'batchType',
            label: 'Batch Type',
            type: 'select',
            required: true,
            defaultValue: 'INCOME',
            options: [
              { value: 'INCOME', label: 'Income Batch' },
              { value: 'EXPENSE', label: 'Expense Batch' },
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
            key: 'notes',
            label: 'Notes',
            type: 'text',
            placeholder: 'Optional note...',
          },
        ]}
        onCreateAll={async rows => {
          for (const row of rows) {
            const bType = row.batchType === 'EXPENSE' ? 'EXPENSE' : 'INCOME';
            await onAddBatch({
              name: row.name.trim(),
              batchNumber: row.name.trim(),
              date: row.date || new Date().toISOString().split('T')[0],
              batchType: bType,
              type: bType,
              status: 'OPEN',
              notes: row.notes?.trim() || undefined,
              createdAt: new Date().toISOString(),
            });
          }
        }}
      />
    </div>
  );
};

export default Batches;
