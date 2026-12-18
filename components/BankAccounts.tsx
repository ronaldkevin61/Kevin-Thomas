import React, { useState, useMemo, useRef } from 'react';
import {
  BankAccount,
  BankCode,
  BankAccountType,
  AccountTransfer,
  Transaction,
  TransactionType,
  Fund,
  PaymentMethodConfig,
} from '../types';
import {
  INDIAN_BANKS,
  getIndianBankMeta,
  ensureAccountsHavePaymentMethods,
  resolveTransactionBankAccount,
  findFundForCategory,
  getFundColorPreset,
  buildUnifiedPaymentMethods,
} from '../constants';
import {
  Plus,
  Search,
  Landmark,
  Wallet,
  ArrowLeftRight,
  CheckCircle2,
  Edit,
  Trash2,
  X,
  Lock,
  Check,
  ChevronDown,
  Building2,
  QrCode,
  Copy,
  BookOpen,
  PieChart,
  ShieldCheck,
  ArrowUpRight,
  AlertTriangle,
  Camera,
  Sparkles,
  Loader2,
  Image as ImageIcon,
  Download,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
import SwipeableBottomSheet from './SwipeableBottomSheet';
import ListPagination from './ListPagination';
import { getPaymentMethodIcon } from './PaymentMethods';
import BankLogo from './BankLogo';
import CustomDatePicker from './CustomDatePicker';
import { scanDepositSlip } from '../services/geminiService';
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

interface BankAccountsProps {
  bankAccounts: BankAccount[];
  accountTransfers: AccountTransfer[];
  transactions: Transaction[];
  funds: Fund[];
  customPaymentMethods: PaymentMethodConfig[];
  deletedDefaultPaymentMethods?: string[];
  onAddBankAccount: (account: Omit<BankAccount, 'id'>, assignedFundIds?: string[]) => void;
  onUpdateBankAccount: (account: BankAccount, assignedFundIds?: string[]) => void;
  onSaveAllBankAccounts: (accounts: BankAccount[]) => void;
  onDeleteBankAccount: (id: string) => void;
  onAddAccountTransfer: (transfer: Omit<AccountTransfer, 'id'>) => void;
  onDeleteAccountTransfer: (id: string) => void;
  onOpenReconciliation?: (accountId: string) => void;
  currencySymbol: string;
}

interface PassbookEntry {
  id: string;
  date: string;
  createdAt?: string;
  kind: 'INCOME' | 'EXPENSE' | 'TRANSFER_IN' | 'TRANSFER_OUT';
  title: string;
  subtitle: string;
  paymentMethod?: string;
  fundName?: string;
  fundColor?: string;
  reference?: string;
  credit: number;
  debit: number;
  runningBalance: number;
  isReconciled: boolean;
  rawTx?: Transaction;
  rawTransfer?: AccountTransfer;
}

const ACCOUNT_TYPE_LABELS: Record<BankAccountType, string> = {
  SAVINGS: 'Savings A/C',
  CURRENT: 'Current A/C',
  FCRA: 'FCRA A/C',
  FD: 'Fixed Deposit',
  CASH: 'Cash Safe',
};

const maskAccountNumber = (accNum?: string) => {
  if (!accNum || !accNum.trim()) return '';
  const cleaned = accNum.replace(/\s+/g, '');
  if (cleaned.length <= 4) return cleaned;
  return `•••• ${cleaned.slice(-4)}`;
};

const BankAccounts: React.FC<BankAccountsProps> = ({
  bankAccounts,
  accountTransfers,
  transactions,
  funds,
  customPaymentMethods,
  deletedDefaultPaymentMethods = [],
  onAddBankAccount,
  onUpdateBankAccount,
  onDeleteBankAccount,
  onAddAccountTransfer,
  onDeleteAccountTransfer,
  onOpenReconciliation,
  currencySymbol,
}) => {
  const [viewMode, setViewMode] = useState<PageViewMode>('MEDIUM');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedUpiId, setCopiedUpiId] = useState<string | null>(null);

  // Create / Edit Account Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccount | null>(null);
  const [accountKind, setAccountKind] = useState<'BANK' | 'CASH'>('BANK');
  const [bankCode, setBankCode] = useState<BankCode>('SBI');
  const [bankName, setBankName] = useState('State Bank of India');
  const [accountName, setAccountName] = useState('');
  const [accountType, setAccountType] = useState<BankAccountType>('SAVINGS');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [openingBalance, setOpeningBalance] = useState('');
  const [connectedMethods, setConnectedMethods] = useState<string[]>([]);
  const [connectedFundIds, setConnectedFundIds] = useState<string[]>([]);
  const [isBankPickerOpen, setIsBankPickerOpen] = useState(false);
  const [bankSearchQuery, setBankSearchQuery] = useState('');
  const [isAccountTypeDropdownOpen, setIsAccountTypeDropdownOpen] = useState(false);
  const [formError, setFormError] = useState('');

  // Deposit Cash / Transfer Modal State
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [fromAccountId, setFromAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDate, setTransferDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [transferRef, setTransferRef] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferSlipImageUrl, setTransferSlipImageUrl] = useState('');
  const [isScanningSlip, setIsScanningSlip] = useState(false);
  const slipFileInputRef = useRef<HTMLInputElement>(null);
  const [transferError, setTransferError] = useState('');
  const [isFromAccDropdownOpen, setIsFromAccDropdownOpen] = useState(false);
  const [isToAccDropdownOpen, setIsToAccDropdownOpen] = useState(false);

  // Account Detail Drawer (Passbook & Fund Breakdown)
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<'PASSBOOK' | 'FUNDS'>('PASSBOOK');
  const [ledgerFilter, setLedgerFilter] = useState<'ALL' | 'CREDIT' | 'DEBIT' | 'TRANSFER'>('ALL');
  const [ledgerSearch, setLedgerSearch] = useState('');

  // Delete Confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState<BankAccount | null>(null);

  const hydratedAccounts = useMemo(
    () => ensureAccountsHavePaymentMethods(bankAccounts),
    [bankAccounts]
  );

  const activeAccounts = useMemo(
    () => hydratedAccounts.filter(a => !a.isArchived),
    [hydratedAccounts]
  );

  const activeFunds = useMemo(
    () => funds.filter(f => !f.isArchived),
    [funds]
  );

  const activeTransactions = useMemo(
    () => transactions.filter(t => !t.isArchived),
    [transactions]
  );

  const unifiedPaymentMethods = useMemo(
    () => buildUnifiedPaymentMethods(customPaymentMethods, deletedDefaultPaymentMethods),
    [customPaymentMethods, deletedDefaultPaymentMethods]
  );

  // Compute live statistics and passbook entries per account using multi-account Fund + PaymentMethod routing
  const accountStatsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        opening: number;
        totalIncome: number;
        totalExpense: number;
        transfersIn: number;
        transfersOut: number;
        currentBalance: number;
        clearedBalance: number;
        txCount: number;
        unreconciledCount: number;
        passbook: PassbookEntry[];
        fundBalances: {
          fundId: string;
          fundName: string;
          color: string;
          income: number;
          expense: number;
          net: number;
        }[];
      }
    >();

    activeAccounts.forEach(acc => {
      map.set(acc.id, {
        opening: Number(acc.openingBalance) || 0,
        totalIncome: 0,
        totalExpense: 0,
        transfersIn: 0,
        transfersOut: 0,
        currentBalance: Number(acc.openingBalance) || 0,
        clearedBalance: Number(acc.openingBalance) || 0,
        txCount: 0,
        unreconciledCount: 0,
        passbook: [],
        fundBalances: [],
      });
    });

    const rawEventsByAccount = new Map<
      string,
      Omit<PassbookEntry, 'runningBalance'>[]
    >();
    const fundTrackerByAccount = new Map<
      string,
      Map<
        string,
        { fundId: string; fundName: string; color: string; income: number; expense: number }
      >
    >();

    activeAccounts.forEach(acc => {
      rawEventsByAccount.set(acc.id, []);
      fundTrackerByAccount.set(acc.id, new Map());
    });

    activeTransactions.forEach(tx => {
      const matchedAcc = resolveTransactionBankAccount(tx, activeAccounts, funds);
      if (!matchedAcc) return;
      const stat = map.get(matchedAcc.id);
      const events = rawEventsByAccount.get(matchedAcc.id);
      const fundTracker = fundTrackerByAccount.get(matchedAcc.id);
      if (!stat || !events || !fundTracker) return;

      const amt = Number(tx.amount) || 0;
      const isIncome = tx.type === TransactionType.INCOME;
      if (isIncome) {
        stat.totalIncome += amt;
        stat.currentBalance += amt;
        if (tx.isReconciled) stat.clearedBalance += amt;
      } else {
        stat.totalExpense += amt;
        stat.currentBalance -= amt;
        if (tx.isReconciled) stat.clearedBalance -= amt;
      }

      stat.txCount += 1;
      if (!tx.isReconciled) stat.unreconciledCount += 1;

      const matchedFund = findFundForCategory(tx.category, funds, tx.fundId);
      const fundId = matchedFund?.id || 'unassigned';
      const fundName = matchedFund?.name || 'General / Unassigned';
      const fundColor = matchedFund?.color || 'emerald';

      const existingFundStat = fundTracker.get(fundId) || {
        fundId,
        fundName,
        color: fundColor,
        income: 0,
        expense: 0,
      };
      if (isIncome) {
        existingFundStat.income += amt;
      } else {
        existingFundStat.expense += amt;
      }
      fundTracker.set(fundId, existingFundStat);

      events.push({
        id: `tx_${tx.id}`,
        date: tx.date,
        createdAt: tx.date,
        kind: isIncome ? 'INCOME' : 'EXPENSE',
        title: tx.description || tx.category || (isIncome ? 'Income' : 'Expense'),
        subtitle: tx.payee
          ? `${tx.category} · Payee: ${tx.payee}`
          : tx.category,
        paymentMethod: tx.paymentMethod,
        fundName,
        fundColor,
        credit: isIncome ? amt : 0,
        debit: isIncome ? 0 : amt,
        isReconciled: Boolean(tx.isReconciled),
        rawTx: tx,
      });
    });

    // Process Account Transfers (Cash Deposits & Inter-Bank Transfers)
    accountTransfers.forEach(tr => {
      const amt = Number(tr.amount) || 0;
      if (amt <= 0) return;
      const fromAcc = activeAccounts.find(a => a.id === tr.fromAccountId);
      const toAcc = activeAccounts.find(a => a.id === tr.toAccountId);

      if (fromAcc) {
        const fromStat = map.get(fromAcc.id);
        const fromEvents = rawEventsByAccount.get(fromAcc.id);
        if (fromStat && fromEvents) {
          fromStat.transfersOut += amt;
          fromStat.currentBalance -= amt;
          if (tr.isReconciled) fromStat.clearedBalance -= amt;
          else fromStat.unreconciledCount += 1;

          fromEvents.push({
            id: `tr_out_${tr.id}`,
            date: tr.date,
            createdAt: tr.createdAt || tr.date,
            kind: 'TRANSFER_OUT',
            title:
              tr.description ||
              `Deposited / Transferred to ${toAcc?.name || 'Bank Account'}`,
            subtitle: `To: ${toAcc?.name || 'Account'}${
              tr.referenceNumber ? ` · Ref: ${tr.referenceNumber}` : ''
            }`,
            paymentMethod: 'Transfer / Deposit',
            reference: tr.referenceNumber,
            credit: 0,
            debit: amt,
            isReconciled: Boolean(tr.isReconciled),
            rawTransfer: tr,
          });
        }
      }

      if (toAcc) {
        const toStat = map.get(toAcc.id);
        const toEvents = rawEventsByAccount.get(toAcc.id);
        if (toStat && toEvents) {
          toStat.transfersIn += amt;
          toStat.currentBalance += amt;
          if (tr.isReconciled) toStat.clearedBalance += amt;
          else toStat.unreconciledCount += 1;

          toEvents.push({
            id: `tr_in_${tr.id}`,
            date: tr.date,
            createdAt: tr.createdAt || tr.date,
            kind: 'TRANSFER_IN',
            title:
              tr.description ||
              `Cash Deposit / Transfer from ${fromAcc?.name || 'Cash Safe'}`,
            subtitle: `From: ${fromAcc?.name || 'Account'}${
              tr.referenceNumber ? ` · Ref: ${tr.referenceNumber}` : ''
            }`,
            paymentMethod: 'Deposit / Transfer',
            reference: tr.referenceNumber,
            credit: amt,
            debit: 0,
            isReconciled: Boolean(tr.isReconciled),
            rawTransfer: tr,
          });
        }
      }
    });

    activeAccounts.forEach(acc => {
      const stat = map.get(acc.id);
      const events = rawEventsByAccount.get(acc.id);
      const fundTracker = fundTrackerByAccount.get(acc.id);
      if (!stat || !events || !fundTracker) return;

      const chronological = [...events].sort((a, b) => {
        const cmp = a.date.localeCompare(b.date);
        if (cmp !== 0) return cmp;
        return a.id.localeCompare(b.id);
      });

      let running = stat.opening;
      const withRunning: PassbookEntry[] = chronological.map(ev => {
        running = running + ev.credit - ev.debit;
        return {
          ...ev,
          runningBalance: running,
        };
      });

      stat.passbook = withRunning.reverse();

      stat.fundBalances = Array.from(fundTracker.values())
        .map(f => ({
          ...f,
          net: f.income - f.expense,
        }))
        .sort((a, b) => b.net - a.net);
    });

    return map;
  }, [activeAccounts, activeTransactions, accountTransfers, funds]);

  // Overall KPI Totals
  const treasuryTotals = useMemo(() => {
    let bankBalance = 0;
    let cashBalance = 0;
    let bankCount = 0;
    let cashCount = 0;
    let reconciledAccounts = 0;

    activeAccounts.forEach(acc => {
      const st = accountStatsMap.get(acc.id);
      const bal = st?.currentBalance ?? (Number(acc.openingBalance) || 0);
      if (acc.accountKind === 'CASH') {
        cashBalance += bal;
        cashCount += 1;
      } else {
        bankBalance += bal;
        bankCount += 1;
      }
      if (acc.lastReconciledDate) {
        reconciledAccounts += 1;
      }
    });

    return {
      bankBalance,
      cashBalance,
      totalBalance: bankBalance + cashBalance,
      bankCount,
      cashCount,
      reconciledAccounts,
    };
  }, [activeAccounts, accountStatsMap]);

  // Filtered accounts
  const displayedAccounts = useMemo(() => {
    if (!searchTerm.trim()) return activeAccounts;
    const q = searchTerm.toLowerCase();
    return activeAccounts.filter(
      a =>
        a.name.toLowerCase().includes(q) ||
        a.bankName.toLowerCase().includes(q) ||
        (a.ifscCode || '').toLowerCase().includes(q) ||
        (a.accountNumber || '').toLowerCase().includes(q) ||
        (a.upiId || '').toLowerCase().includes(q) ||
        (a.connectedPaymentMethods || []).some(pm => pm.toLowerCase().includes(q))
    );
  }, [activeAccounts, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(displayedAccounts.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedAccounts = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * PAGE_SIZE;
    return displayedAccounts.slice(startIdx, startIdx + PAGE_SIZE);
  }, [displayedAccounts, safeCurrentPage]);

  // Bulk Selection & Modals
  const bulk = useBulkSelection(displayedAccounts, a => a.id);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [isBulkCreateOpen, setIsBulkCreateOpen] = useState(false);

  const handleBulkEditApply = (changes: Record<string, string>) => {
    bulk.selectedItems.forEach(acc => {
      if (acc.accountKind === 'CASH') return;
      const next: BankAccount = { ...acc };
      if (changes.accountType) {
        next.accountType = changes.accountType as BankAccountType;
      }
      if (changes.paymentMethod) {
        const methods = new Set(next.connectedPaymentMethods || []);
        methods.add(changes.paymentMethod);
        next.connectedPaymentMethods = Array.from(methods);
      }
      onUpdateBankAccount(next);
    });
    bulk.clearSelection();
  };

  const handleBulkMultiCreate = (rows: Record<string, string>[]) => {
    rows.forEach(row => {
      const trimmedName = (row.name || '').trim();
      if (!trimmedName) return;
      if (
        activeAccounts.some(a => a.name.toLowerCase() === trimmedName.toLowerCase())
      ) {
        return;
      }
      const code = (row.bankCode as BankCode) || 'SBI';
      const isCash = code === 'CASH';
      const meta = getIndianBankMeta(code);
      onAddBankAccount({
        name: trimmedName,
        accountKind: isCash ? 'CASH' : 'BANK',
        bankCode: code,
        bankName: isCash ? 'Church Cash Safe' : meta.name,
        accountType: isCash
          ? 'CASH'
          : ((row.accountType as BankAccountType) || 'SAVINGS'),
        accountNumber: isCash ? undefined : (row.accountNumber || '').trim() || undefined,
        ifscCode: isCash
          ? undefined
          : (row.ifscCode || '').trim().toUpperCase() || undefined,
        openingBalance: Number(row.openingBalance) || 0,
        connectedPaymentMethods: isCash ? ['Cash'] : [],
        isDefault: false,
      });
    });
  };

  const handleBulkExportCsv = () => {
    const headers = [
      'Account Name',
      'Bank / Safe',
      'Account Type',
      'Account Number',
      'IFSC Code',
      'Opening Balance',
      'Current Balance',
      'Connected Payment Methods',
    ];
    const rows = bulk.selectedItems.map(acc => {
      const stat = accountStatsMap.get(acc.id);
      const balance = stat?.currentBalance ?? (Number(acc.openingBalance) || 0);
      return [
        acc.name,
        acc.bankName,
        acc.accountType,
        acc.accountNumber || '',
        acc.ifscCode || '',
        acc.openingBalance || 0,
        balance,
        (acc.connectedPaymentMethods || []).join(' | '),
      ];
    });
    exportRowsToCsv(
      `bank_accounts_selected_${new Date().toISOString().split('T')[0]}.csv`,
      headers,
      rows
    );
  };

  const handleBulkDelete = () => {
    bulk.selectedItems.forEach(acc => onDeleteBankAccount(acc.id));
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
      id: 'delete',
      label: 'Remove',
      icon: Trash2,
      variant: 'danger',
      requireConfirm: true,
      confirmTitle: `Remove ${bulk.selectedCount} Accounts?`,
      confirmMessage:
        'Selected bank or cash accounts will be removed and their connected payment methods and funds unlocked.',
      onClick: handleBulkDelete,
    },
  ];

  const selectedAccount = useMemo(
    () => activeAccounts.find(a => a.id === selectedAccountId) || null,
    [activeAccounts, selectedAccountId]
  );

  const selectedAccountStats = useMemo(
    () => (selectedAccount ? accountStatsMap.get(selectedAccount.id) || null : null),
    [selectedAccount, accountStatsMap]
  );

  // Open Create Account Modal
  const openAddModal = (defaultKind: 'BANK' | 'CASH' = 'BANK') => {
    setEditingAccount(null);
    setAccountKind(defaultKind);
    if (defaultKind === 'CASH') {
      setBankCode('CASH');
      setBankName('Church Cash Safe');
      setAccountType('CASH');
    } else {
      setBankCode('SBI');
      setBankName('State Bank of India');
      setAccountType('SAVINGS');
    }
    setAccountName('');
    setAccountNumber('');
    setIfscCode('');
    setBranchName('');
    setUpiId('');
    setOpeningBalance('');
    setConnectedMethods(defaultKind === 'CASH' ? ['Cash'] : []);
    setConnectedFundIds([]);
    setIsBankPickerOpen(false);
    setBankSearchQuery('');
    setIsAccountTypeDropdownOpen(false);
    setFormError('');
    setIsModalOpen(true);
  };

  // Open Edit Account Modal
  const openEditModal = (acc: BankAccount) => {
    setEditingAccount(acc);
    setAccountKind(acc.accountKind);
    setBankCode(acc.bankCode || (acc.accountKind === 'CASH' ? 'CASH' : 'SBI'));
    setBankName(acc.bankName || '');
    setAccountName(acc.name);
    setAccountType(acc.accountType || (acc.accountKind === 'CASH' ? 'CASH' : 'SAVINGS'));
    setAccountNumber(acc.accountNumber || '');
    setIfscCode(acc.ifscCode || '');
    setBranchName(acc.branchName || '');
    setUpiId(acc.upiId || '');
    setOpeningBalance(acc.openingBalance ? String(acc.openingBalance) : '');
    setConnectedMethods(
      acc.accountKind === 'CASH'
        ? ['Cash']
        : (acc.connectedPaymentMethods || []).filter(
            pm => pm.trim().toLowerCase() !== 'cash'
          )
    );
    setConnectedFundIds(
      activeFunds.filter(f => f.bankAccountId === acc.id).map(f => f.id)
    );
    setIsBankPickerOpen(false);
    setBankSearchQuery('');
    setIsAccountTypeDropdownOpen(false);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSelectIndianBank = (code: BankCode) => {
    const meta = getIndianBankMeta(code);
    setBankCode(code);
    if (code !== 'CUSTOM') {
      setBankName(meta.name);
      if (!accountName.trim()) {
        setAccountName(`${meta.shortName} Church Account`);
      }
      if (!ifscCode.trim() && meta.ifscPrefix) {
        setIfscCode(meta.ifscPrefix);
      }
    } else {
      setBankName('');
    }
    setIsBankPickerOpen(false);
  };

  const handleTogglePaymentMethod = (methodName: string) => {
    const isCashMethod = methodName.trim().toLowerCase() === 'cash';
    if (accountKind === 'BANK' && isCashMethod) return;
    if (accountKind === 'CASH' && !isCashMethod) return;

    setConnectedMethods(prev => {
      const exists = prev.some(pm => pm.toLowerCase() === methodName.toLowerCase());
      if (exists) {
        return prev.filter(pm => pm.toLowerCase() !== methodName.toLowerCase());
      }
      return [...prev, methodName];
    });
  };

  const handleToggleFundAssignment = (fundId: string) => {
    const targetFund = activeFunds.find(f => f.id === fundId);
    if (!targetFund) return;
    const lockedByOtherBank =
      targetFund.bankAccountId &&
      targetFund.bankAccountId !== editingAccount?.id &&
      activeAccounts.some(a => a.id === targetFund.bankAccountId);
    if (lockedByOtherBank && !connectedFundIds.includes(fundId)) return;

    setConnectedFundIds(prev =>
      prev.includes(fundId) ? prev.filter(id => id !== fundId) : [...prev, fundId]
    );
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = accountName.trim();
    if (!trimmedName) {
      setFormError('Please enter an account name.');
      return;
    }

    const duplicate = activeAccounts.find(
      a =>
        a.name.toLowerCase() === trimmedName.toLowerCase() &&
        (!editingAccount || a.id !== editingAccount.id)
    );
    if (duplicate) {
      setFormError(`An account named "${trimmedName}" already exists.`);
      return;
    }

    const finalBankCode: BankCode = accountKind === 'CASH' ? 'CASH' : bankCode;
    const finalBankName =
      accountKind === 'CASH'
        ? 'Church Cash Safe'
        : bankName.trim() || getIndianBankMeta(bankCode).name;

    const payload: Omit<BankAccount, 'id'> = {
      name: trimmedName,
      accountKind,
      bankCode: finalBankCode,
      bankName: finalBankName,
      accountType: accountKind === 'CASH' ? 'CASH' : accountType,
      accountNumber: accountKind === 'CASH' ? undefined : accountNumber.trim() || undefined,
      ifscCode: accountKind === 'CASH' ? undefined : ifscCode.trim().toUpperCase() || undefined,
      branchName: accountKind === 'CASH' ? undefined : branchName.trim() || undefined,
      upiId: accountKind === 'CASH' ? undefined : upiId.trim() || undefined,
      openingBalance: Number(openingBalance) || 0,
      connectedPaymentMethods: connectedMethods,
      isDefault: editingAccount?.isDefault ?? false,
      lastReconciledDate: editingAccount?.lastReconciledDate,
      lastReconciledBalance: editingAccount?.lastReconciledBalance,
    };

    if (editingAccount) {
      onUpdateBankAccount(
        {
          ...editingAccount,
          ...payload,
        },
        accountKind === 'BANK' ? connectedFundIds : []
      );
    } else {
      onAddBankAccount(payload, accountKind === 'BANK' ? connectedFundIds : []);
    }

    setIsModalOpen(false);
    setEditingAccount(null);
  };

  // Open Deposit Cash / Transfer Modal
  const openDepositModal = (presetFromId?: string, presetToId?: string) => {
    const cashAcc = activeAccounts.find(a => a.accountKind === 'CASH');
    const bankAcc = activeAccounts.find(a => a.accountKind === 'BANK');
    setFromAccountId(presetFromId || cashAcc?.id || activeAccounts[0]?.id || '');
    setToAccountId(
      presetToId ||
        bankAcc?.id ||
        activeAccounts.find(a => a.id !== (presetFromId || cashAcc?.id))?.id ||
        ''
    );
    setTransferAmount('');
    setTransferDate(new Date().toISOString().split('T')[0]);
    setTransferRef('');
    setTransferNotes('');
    setTransferSlipImageUrl('');
    setIsScanningSlip(false);
    setTransferError('');
    setIsFromAccDropdownOpen(false);
    setIsToAccDropdownOpen(false);
    setIsTransferModalOpen(true);
  };

  const handleScanDepositSlipFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTransferError('');
    setIsScanningSlip(true);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const resultStr = reader.result as string;
      setTransferSlipImageUrl(resultStr);
      const base64Data = resultStr.split(',')[1];
      if (!base64Data) {
        setIsScanningSlip(false);
        return;
      }
      try {
        const extracted = await scanDepositSlip(base64Data, file.type || 'image/jpeg');
        if (extracted) {
          if (extracted.amount && Number(extracted.amount) > 0) {
            setTransferAmount(String(extracted.amount));
          }
          if (extracted.date && /^\d{4}-\d{2}-\d{2}$/.test(extracted.date)) {
            setTransferDate(extracted.date);
          }
          if (extracted.referenceNumber) {
            setTransferRef(extracted.referenceNumber);
          }
          if (extracted.description && !transferNotes.trim()) {
            setTransferNotes(extracted.description);
          }
        }
      } catch (err: any) {
        setTransferError(err?.message || 'Slip attached, but AI auto-fill could not read details.');
      } finally {
        setIsScanningSlip(false);
        if (slipFileInputRef.current) {
          slipFileInputRef.current.value = '';
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromAccountId || !toAccountId) {
      setTransferError('Please select both From and To accounts.');
      return;
    }
    if (fromAccountId === toAccountId) {
      setTransferError('Source and destination accounts must be different.');
      return;
    }
    const amt = Number(transferAmount);
    if (!amt || amt <= 0) {
      setTransferError('Please enter a valid deposit or transfer amount.');
      return;
    }

    onAddAccountTransfer({
      fromAccountId,
      toAccountId,
      amount: amt,
      date: transferDate,
      referenceNumber: transferRef.trim() || undefined,
      description: transferNotes.trim() || undefined,
      slipImageUrl: transferSlipImageUrl || undefined,
      isReconciled: false,
      createdAt: new Date().toISOString(),
    });

    setTransferAmount('');
    setTransferRef('');
    setTransferNotes('');
    setTransferSlipImageUrl('');
    setTransferError('');
    setIsTransferModalOpen(false);
  };

  // Open Account Details / Passbook Drawer
  const openAccountDetail = (
    acc: BankAccount,
    initialTab: 'PASSBOOK' | 'FUNDS' = 'PASSBOOK'
  ) => {
    setSelectedAccountId(acc.id);
    setDetailTab(initialTab);
    setLedgerFilter('ALL');
    setLedgerSearch('');
  };

  const filteredPassbook = useMemo(() => {
    if (!selectedAccountStats) return [];
    return selectedAccountStats.passbook.filter(entry => {
      if (ledgerFilter === 'CREDIT' && entry.credit <= 0) return false;
      if (ledgerFilter === 'DEBIT' && entry.debit <= 0) return false;
      if (
        ledgerFilter === 'TRANSFER' &&
        entry.kind !== 'TRANSFER_IN' &&
        entry.kind !== 'TRANSFER_OUT'
      ) {
        return false;
      }
      if (ledgerSearch.trim()) {
        const q = ledgerSearch.toLowerCase();
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.subtitle.toLowerCase().includes(q) ||
          (entry.fundName || '').toLowerCase().includes(q) ||
          (entry.paymentMethod || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [selectedAccountStats, ledgerFilter, ledgerSearch]);

  const filteredIndianBanks = useMemo(() => {
    if (!bankSearchQuery.trim()) return INDIAN_BANKS;
    const q = bankSearchQuery.toLowerCase();
    return INDIAN_BANKS.filter(
      b =>
        b.name.toLowerCase().includes(q) ||
        b.shortName.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q)
    );
  }, [bankSearchQuery]);

  const copyUpiToClipboard = (upi: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(upi);
    setCopiedUpiId(upi);
    setTimeout(() => setCopiedUpiId(null), 2000);
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-20">
      {/* Header Row */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            Bank &amp; Accounts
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
            title="Search bank accounts"
            aria-label="Search bank accounts"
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
            onClick={() => openDepositModal()}
            className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Deposit / Transfer</span>
          </button>

          <ViewSwitcher viewMode={viewMode} onChange={setViewMode} />

          <BulkToolbarControls
            totalCount={displayedAccounts.length}
            selectedCount={bulk.selectedCount}
            allSelected={bulk.allSelected}
            isSelectionMode={bulk.isSelectionMode}
            onToggleSelectAll={bulk.toggleSelectAll}
            onClearSelection={bulk.clearSelection}
          />

          <button
            type="button"
            onClick={() => openAddModal('BANK')}
            className="hidden sm:inline-flex items-center gap-1.5 bg-velaza-800 dark:bg-emerald-600 text-white px-3.5 py-2 rounded-xl hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-all shadow-sm font-semibold text-xs whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Account</span>
          </button>

          <MobileHeaderMenu
            extraItems={[
              {
                id: 'deposit-transfer',
                label: 'Deposit Cash / Transfer Between Accounts',
                icon: ArrowLeftRight,
                variant: 'emerald',
                onClick: () => openDepositModal(),
              },
            ]}
          />
        </PageTopActions>
      </div>

      {/* Collapsible Search Bar */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="relative">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search by bank name, IFSC, UPI ID, or payment method..."
                className="w-full pl-9 pr-9 py-2 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-xl focus:ring-2 focus:ring-velaza-500 outline-none text-xs sm:text-sm text-velaza-800 dark:text-white placeholder-velaza-400 shadow-xs"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setIsSearchOpen(false);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-velaza-400 hover:text-velaza-700 dark:hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Treasury Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-3.5 sm:p-4 border border-velaza-200/80 dark:border-neutral-800">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
              Bank Balance
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Landmark className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-base sm:text-xl font-bold text-velaza-900 dark:text-white tabular-nums">
            {currencySymbol}
            {treasuryTotals.bankBalance.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-velaza-400 dark:text-slate-500 mt-0.5">
            Across {treasuryTotals.bankCount} bank{' '}
            {treasuryTotals.bankCount === 1 ? 'account' : 'accounts'}
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-3.5 sm:p-4 border border-velaza-200/80 dark:border-neutral-800">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
              Cash in Hand
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Wallet className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-base sm:text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {currencySymbol}
            {treasuryTotals.cashBalance.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-velaza-400 dark:text-slate-500 mt-0.5">
            Church safe &amp; petty cash
          </p>
        </div>

        <div className="bg-white dark:bg-neutral-900 rounded-2xl p-3.5 sm:p-4 border border-velaza-200/80 dark:border-neutral-800">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
              Total Treasury
            </span>
            <div className="w-7 h-7 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-slate-200 flex items-center justify-center">
              <Building2 className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-base sm:text-xl font-bold text-velaza-900 dark:text-white tabular-nums">
            {currencySymbol}
            {treasuryTotals.totalBalance.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-velaza-400 dark:text-slate-500 mt-0.5">
            Combined Bank + Cash Safe
          </p>
        </div>

        <div
          onClick={() =>
            onOpenReconciliation &&
            activeAccounts[0] &&
            onOpenReconciliation(activeAccounts[0].id)
          }
          className="bg-white dark:bg-neutral-900 rounded-2xl p-3.5 sm:p-4 border border-velaza-200/80 dark:border-neutral-800 cursor-pointer hover:border-emerald-400 transition-colors"
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
              Reconciliation
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-base sm:text-xl font-bold text-velaza-900 dark:text-white tabular-nums">
            {treasuryTotals.reconciledAccounts} / {activeAccounts.length}
          </p>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">
            Open Statement Reconciliation →
          </p>
        </div>
      </div>

      {/* Accounts List / Grid */}
      {displayedAccounts.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Landmark className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-velaza-900 dark:text-white">
            No Bank or Cash Accounts Found
          </h3>
          <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Add your church bank account (SBI, HDFC, ICICI, Federal Bank, Indian Bank, etc.) or Cash Safe and connect Funds or Payment Methods.
          </p>
          <button
            type="button"
            onClick={() => openAddModal('BANK')}
            className="mt-4 px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Bank Account</span>
          </button>
        </div>
      ) : (
        <div>
          {viewMode === 'TITLE' ? (
            /* 1. SIMPLE LIST VIEW ('TITLE') */
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden">
              {paginatedAccounts.map(acc => {
                const stat = accountStatsMap.get(acc.id);
                const balance = stat?.currentBalance ?? (Number(acc.openingBalance) || 0);
                const linkedFunds = activeFunds.filter(f => f.bankAccountId === acc.id);
                const isSelected = bulk.isSelected(acc.id);
                const selProps = bulk.getItemSelectionProps(acc.id);
                return (
                  <div
                    key={acc.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      openAccountDetail(acc, 'PASSBOOK');
                    }}
                    className={`flex items-center justify-between gap-3 px-4 py-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/40'
                        : 'hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(acc.id)}
                        isSelectionMode={bulk.isSelectionMode}
                        ariaLabel={`Select ${acc.name}`}
                      />
                      <BankLogo
                        bankCode={acc.bankCode}
                        accountKind={acc.accountKind}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                            {acc.name}
                          </p>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400">
                            {ACCOUNT_TYPE_LABELS[acc.accountType] || acc.accountType}
                          </span>
                        </div>
                        <p className="text-xs text-velaza-500 dark:text-slate-400 truncate mt-0.5">
                          {acc.bankName}
                          {acc.accountNumber ? ` · ${maskAccountNumber(acc.accountNumber)}` : ''}
                          {linkedFunds.length > 0
                            ? ` · Funds: ${linkedFunds.map(f => f.name).join(', ')}`
                            : (acc.connectedPaymentMethods || []).length > 0
                            ? ` · Methods: ${acc.connectedPaymentMethods.join(', ')}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-sm font-bold text-velaza-900 dark:text-white tabular-nums">
                          {currencySymbol}
                          {balance.toLocaleString('en-IN')}
                        </p>
                        <p className="text-[10px] text-velaza-400 dark:text-slate-500">
                          {stat?.txCount || 0} entries
                        </p>
                      </div>

                      <div
                        className="flex items-center gap-1"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEditModal(acc)}
                          title="Edit account"
                          className="p-2 rounded-xl text-velaza-500 hover:text-velaza-900 dark:text-slate-400 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'SMALL' ? (
            /* 2. COMPACT CARD VIEW ('SMALL') */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {paginatedAccounts.map(acc => {
                const stat = accountStatsMap.get(acc.id);
                const balance = stat?.currentBalance ?? (Number(acc.openingBalance) || 0);
                const isSelected = bulk.isSelected(acc.id);
                const selProps = bulk.getItemSelectionProps(acc.id);
                return (
                  <div
                    key={acc.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      openAccountDetail(acc, 'PASSBOOK');
                    }}
                    className={`bg-white dark:bg-neutral-900 rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BulkCheckbox
                          checked={isSelected}
                          onChange={() => bulk.toggleOne(acc.id)}
                          isSelectionMode={bulk.isSelectionMode}
                          ariaLabel={`Select ${acc.name}`}
                        />
                        <BankLogo
                          bankCode={acc.bankCode}
                          accountKind={acc.accountKind}
                          size="md"
                        />
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                            {acc.name}
                          </h3>
                          <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                            {acc.bankName}
                            {acc.accountNumber ? ` · ${maskAccountNumber(acc.accountNumber)}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          openEditModal(acc);
                        }}
                        className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-800 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-end justify-between pt-2 border-t border-velaza-100 dark:border-neutral-800">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500">
                          Current Balance
                        </span>
                        <p className="text-base font-bold text-velaza-900 dark:text-white tabular-nums">
                          {currencySymbol}
                          {balance.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="flex flex-wrap justify-end gap-1 max-w-[55%]">
                        {(acc.connectedPaymentMethods || []).slice(0, 2).map(pm => (
                          <span
                            key={pm}
                            className="px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-[10px] font-semibold text-velaza-700 dark:text-slate-300 truncate"
                          >
                            {pm}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* 3. DETAILED PASSBOOK CARD VIEW ('MEDIUM') */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {paginatedAccounts.map(acc => {
                const bankMeta = getIndianBankMeta(acc.bankCode);
                const stat = accountStatsMap.get(acc.id);
                const balance = stat?.currentBalance ?? (Number(acc.openingBalance) || 0);
                const topFunds = (stat?.fundBalances || []).filter(f => f.net !== 0).slice(0, 3);
                const designatedFunds = activeFunds.filter(f => f.bankAccountId === acc.id);
                const isSelected = bulk.isSelected(acc.id);
                const selProps = bulk.getItemSelectionProps(acc.id);

                return (
                  <div
                    key={acc.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      openAccountDetail(acc, 'PASSBOOK');
                    }}
                    className={`bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-xs ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    {/* Top Row: Authentic Indian Bank Logo & Actions */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BulkCheckbox
                          checked={isSelected}
                          onChange={() => bulk.toggleOne(acc.id)}
                          isSelectionMode={bulk.isSelectionMode}
                          ariaLabel={`Select ${acc.name}`}
                        />
                        <BankLogo
                          bankCode={acc.bankCode}
                          accountKind={acc.accountKind}
                          size="lg"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-base font-bold text-velaza-900 dark:text-white truncate">
                              {acc.name}
                            </h3>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${bankMeta.badgeClass}`}
                            >
                              {ACCOUNT_TYPE_LABELS[acc.accountType] || acc.accountType}
                            </span>
                          </div>
                          <p className="text-xs text-velaza-500 dark:text-slate-400 truncate mt-0.5">
                            {acc.bankName}
                            {acc.branchName ? ` · ${acc.branchName}` : ''}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={e => e.stopPropagation()}
                      >
                        {acc.accountKind === 'CASH' && (
                          <button
                            type="button"
                            onClick={() => openDepositModal(acc.id)}
                            title="Deposit Cash to Bank"
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-[11px] font-bold hover:bg-emerald-100 transition-colors flex items-center gap-1"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>Deposit to Bank</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(acc)}
                          title="Edit account"
                          className="p-2 rounded-xl text-velaza-500 hover:text-velaza-900 dark:text-slate-400 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(acc)}
                          title="Remove account"
                          className="p-2 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Banking Metadata Strip (A/C Number, IFSC, UPI ID) */}
                    {acc.accountKind === 'BANK' &&
                      (acc.accountNumber || acc.ifscCode || acc.upiId) && (
                        <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-xl bg-velaza-50/80 dark:bg-neutral-800/60 border border-velaza-100 dark:border-neutral-800 text-[11px]">
                          {acc.accountNumber && (
                            <span className="font-mono font-semibold text-velaza-700 dark:text-slate-300">
                              A/C: {maskAccountNumber(acc.accountNumber)}
                            </span>
                          )}
                          {acc.ifscCode && (
                            <span className="font-mono text-velaza-600 dark:text-slate-400 border-l border-velaza-200 dark:border-neutral-700 pl-2">
                              IFSC: {acc.ifscCode}
                            </span>
                          )}
                          {acc.upiId && (
                            <button
                              type="button"
                              onClick={e => copyUpiToClipboard(acc.upiId!, e)}
                              className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold border-l border-velaza-200 dark:border-neutral-700 pl-2 hover:underline"
                              title="Copy UPI ID"
                            >
                              <QrCode className="w-3 h-3" />
                              <span>{acc.upiId}</span>
                              {copiedUpiId === acc.upiId ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3 opacity-70" />
                              )}
                            </button>
                          )}
                        </div>
                      )}

                    {/* Balance & Cashflow Summary */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div className="p-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/50">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500 block">
                          Current Balance
                        </span>
                        <span className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white tabular-nums mt-0.5 block">
                          {currencySymbol}
                          {balance.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600/80 dark:text-emerald-400/80 block">
                          Total Credits (+)
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5 block">
                          +{currencySymbol}
                          {(
                            (stat?.totalIncome || 0) + (stat?.transfersIn || 0)
                          ).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-red-50/50 dark:bg-red-950/20">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-red-600/80 dark:text-red-400/80 block">
                          Total Debits (-)
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-red-600 dark:text-red-400 tabular-nums mt-0.5 block">
                          -{currencySymbol}
                          {(
                            (stat?.totalExpense || 0) + (stat?.transfersOut || 0)
                          ).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    {/* Designated Funds & Fund Breakdown Preview */}
                    {(designatedFunds.length > 0 || topFunds.length > 0) && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500">
                          <span>
                            {designatedFunds.length > 0
                              ? 'Designated Church Funds'
                              : 'Funds Held in This Account'}
                          </span>
                          <span>Net Fund Share</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(topFunds.length > 0
                            ? topFunds
                            : designatedFunds.map(df => ({
                                fundId: df.id,
                                fundName: df.name,
                                color: df.color || 'emerald',
                                net: 0,
                              }))
                          ).map(fb => {
                            const preset = getFundColorPreset(fb.color);
                            return (
                              <span
                                key={fb.fundId}
                                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold border ${preset.badge}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${preset.dot}`} />
                                <span className="truncate max-w-[120px]">{fb.fundName}:</span>
                                <span className="font-bold tabular-nums">
                                  {currencySymbol}
                                  {fb.net.toLocaleString('en-IN')}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Connected Payment Methods & Quick Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-velaza-100 dark:border-neutral-800">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500 mr-0.5">
                          Routed via:
                        </span>
                        {(acc.connectedPaymentMethods || []).length === 0 &&
                        designatedFunds.length === 0 ? (
                          <span className="text-[11px] text-velaza-400 italic">
                            No payment method or fund connected
                          </span>
                        ) : (
                          <>
                            {designatedFunds.map(df => (
                              <span
                                key={df.id}
                                className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold"
                              >
                                {df.name}
                              </span>
                            ))}
                            {(acc.connectedPaymentMethods || []).map(pm => (
                              <span
                                key={pm}
                                className="px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-slate-200 text-[11px] font-semibold"
                              >
                                {pm}
                              </span>
                            ))}
                          </>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-1.5"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openAccountDetail(acc, 'PASSBOOK')}
                          className="px-2.5 py-1 rounded-lg bg-velaza-100/80 dark:bg-neutral-800 hover:bg-velaza-200/70 text-[11px] font-bold text-velaza-800 dark:text-slate-200 flex items-center gap-1 transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Passbook</span>
                        </button>
                        {onOpenReconciliation && (
                          <button
                            type="button"
                            onClick={() => onOpenReconciliation(acc.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1 transition-colors"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Reconcile</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <ListPagination
            currentPage={safeCurrentPage}
            totalItems={displayedAccounts.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* =====================================================================
          MODAL 1: CREATE / EDIT BANK OR CASH ACCOUNT
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidthClass="sm:max-w-lg"
        zIndexClass="z-[90]"
      >
        <div className="p-5 sm:p-6 flex-1 min-h-0 sm:max-h-[85vh] overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
                {editingAccount
                  ? accountKind === 'CASH'
                    ? 'Edit Cash Account'
                    : 'Edit Bank Account'
                  : 'Create Bank Account'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="inline-flex p-1.5 rounded-xl text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="mb-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400">
              {formError}
            </div>
          )}

          <form onSubmit={handleSaveAccount} className="space-y-4">
            {/* Account Kind Switch: Only show when creating a new account */}
            {!editingAccount && (
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-velaza-100 dark:bg-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    setAccountKind('BANK');
                    setConnectedMethods(prev =>
                      prev.filter(pm => pm.trim().toLowerCase() !== 'cash')
                    );
                    if (bankCode === 'CASH') {
                      setBankCode('SBI');
                      setBankName('State Bank of India');
                      setAccountType('SAVINGS');
                    }
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    accountKind === 'BANK'
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                      : 'text-velaza-600 dark:text-slate-400'
                  }`}
                >
                  <Landmark className="w-4 h-4" />
                  <span>Bank Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccountKind('CASH');
                    setBankCode('CASH');
                    setBankName('Church Cash Safe');
                    setAccountType('CASH');
                    setConnectedMethods(['Cash']);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    accountKind === 'CASH'
                      ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                      : 'text-velaza-600 dark:text-slate-400'
                  }`}
                >
                  <Wallet className="w-4 h-4" />
                  <span>Cash in Hand / Safe</span>
                </button>
              </div>
            )}

            {/* Bank Directory Picker (when BANK is selected) */}
            {accountKind === 'BANK' && (
              <div>
                <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  Select Bank <span className="text-red-500">*</span>
                </label>

                <button
                  type="button"
                  onClick={() => setIsBankPickerOpen(prev => !prev)}
                  className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl flex items-center justify-between gap-2 text-left hover:border-velaza-300 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BankLogo bankCode={bankCode} accountKind="BANK" size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                        {getIndianBankMeta(bankCode).name}
                      </p>
                      <p className="text-[10px] text-velaza-500 dark:text-slate-400">
                        Click to choose from SBI, HDFC, ICICI, Federal &amp; more
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-velaza-400 transition-transform ${
                      isBankPickerOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Inline Expandable Bank Directory */}
                <AnimatePresence>
                  {isBankPickerOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden mt-2"
                    >
                      <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-2.5">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={bankSearchQuery}
                            onChange={e => setBankSearchQuery(e.target.value)}
                            placeholder="Search SBI, HDFC, ICICI, Federal..."
                            className="w-full pl-8 pr-3 py-1.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-lg text-xs text-velaza-900 dark:text-white outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {filteredIndianBanks.map(b => {
                            const isSelected = bankCode === b.code;
                            return (
                              <button
                                key={b.code}
                                type="button"
                                onClick={() => handleSelectIndianBank(b.code)}
                                className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all ${
                                  isSelected
                                    ? 'border-velaza-800 bg-velaza-800/5 dark:border-emerald-500 dark:bg-emerald-950/30'
                                    : 'border-velaza-200/80 dark:border-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                                }`}
                              >
                                <BankLogo bankCode={b.code} accountKind="BANK" size="xs" />
                                <span className="text-[11px] font-bold text-velaza-900 dark:text-white leading-tight line-clamp-2">
                                  {b.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {bankCode === 'CUSTOM' && (
                  <div className="mt-2.5">
                    <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                      Custom Bank Name
                    </label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={e => setBankName(e.target.value)}
                      placeholder="e.g., Kerala Gramin Bank, Catholic Syrian Bank..."
                      className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Account Display Name & Account Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  Account Name / Nickname <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={accountName}
                  onChange={e => {
                    setAccountName(e.target.value);
                    setFormError('');
                  }}
                  placeholder={
                    accountKind === 'CASH'
                      ? 'e.g., Cash in Hand (Church Safe)'
                      : 'e.g., SBI Tithe & Offering A/C'
                  }
                  className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500"
                />
              </div>

              {accountKind === 'BANK' && (
                <div>
                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    Account Type
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAccountTypeDropdownOpen(prev => !prev)}
                    className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white flex items-center justify-between"
                  >
                    <span>{ACCOUNT_TYPE_LABELS[accountType]}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-velaza-400 transition-transform ${
                        isAccountTypeDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence>
                    {isAccountTypeDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden mt-1.5"
                      >
                        <div className="p-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-1">
                          {(['SAVINGS', 'CURRENT', 'FCRA', 'FD'] as BankAccountType[]).map(
                            t => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => {
                                  setAccountType(t);
                                  setIsAccountTypeDropdownOpen(false);
                                }}
                                className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between ${
                                  accountType === t
                                    ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                                    : 'text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                                }`}
                              >
                                <span>{ACCOUNT_TYPE_LABELS[t]}</span>
                                {accountType === t && <Check className="w-3.5 h-3.5" />}
                              </button>
                            )
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Banking Details (A/C No, IFSC, Branch, UPI ID) */}
            {accountKind === 'BANK' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                    Account Number
                  </label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={e => setAccountNumber(e.target.value)}
                    placeholder="e.g., 30948120941"
                    className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-mono text-velaza-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                    IFSC Code
                  </label>
                  <input
                    type="text"
                    value={ifscCode}
                    onChange={e => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="e.g., SBIN0004210"
                    className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-mono uppercase text-velaza-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                    Branch Name
                  </label>
                  <input
                    type="text"
                    value={branchName}
                    onChange={e => setBranchName(e.target.value)}
                    placeholder="e.g., MG Road Branch"
                    className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                    UPI ID / VPA
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={e => setUpiId(e.target.value)}
                    placeholder={`e.g., church${getIndianBankMeta(bankCode).upiHandle || '@upi'}`}
                    className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white outline-none"
                  />
                </div>
              </div>
            )}

            {/* Opening Balance */}
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                Opening Balance ({currencySymbol})
              </label>
              <input
                type="number"
                step="any"
                value={openingBalance}
                onChange={e => setOpeningBalance(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-bold tabular-nums text-velaza-900 dark:text-white outline-none"
              />
            </div>

            {/* Multi-Fund Routing (One Bank Account can hold multiple Funds; each Fund is locked to 1 Bank) */}
            {accountKind === 'BANK' && activeFunds.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider">
                    Connected Church Funds (1 Bank per Fund · Multiple Funds Allowed)
                  </label>
                  <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {connectedFundIds.length} linked
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {activeFunds.map(fund => {
                    const isSelected = connectedFundIds.includes(fund.id);
                    const lockedByOtherBank =
                      fund.bankAccountId &&
                      fund.bankAccountId !== editingAccount?.id
                        ? activeAccounts.find(
                            a => a.id === fund.bankAccountId && a.accountKind !== 'CASH'
                          )
                        : undefined;
                    const isLocked = Boolean(lockedByOtherBank) && !isSelected;
                    const preset = getFundColorPreset(fund.color);

                    return (
                      <button
                        key={fund.id}
                        type="button"
                        disabled={isLocked}
                        onClick={() => handleToggleFundAssignment(fund.id)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                          isLocked
                            ? 'bg-velaza-50/50 dark:bg-neutral-900/40 border-velaza-200/50 dark:border-neutral-800 opacity-60 cursor-not-allowed'
                            : isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200 shadow-xs'
                            : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-slate-200 hover:border-velaza-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${preset.dot}`} />
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{fund.name}</p>
                            {isLocked && lockedByOtherBank ? (
                              <p className="text-[10px] font-semibold text-velaza-400 truncate">
                                Locked · In {lockedByOtherBank.name}
                              </p>
                            ) : (
                              <p className="text-[10px] opacity-75 truncate">
                                {(fund.connectedCategories || []).slice(0, 3).join(', ') ||
                                  'No categories'}
                              </p>
                            )}
                          </div>
                        </div>
                        {isLocked ? (
                          <Lock className="w-3.5 h-3.5 text-velaza-400 shrink-0" />
                        ) : isSelected ? (
                          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cash Safe Info Banner when accountKind === 'CASH' */}
            {accountKind === 'CASH' && (
              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                    Connected to All Church Funds &amp; Cash Payment Method
                  </span>
                  <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                </div>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                  Cash Safe automatically holds physical cash across all Church Funds and is exclusively connected to the Cash payment method.
                </p>
              </div>
            )}

            {/* Connected Payment Methods (For Bank Accounts: Cash is locked to Cash Safe, others can connect to multiple Bank Accounts) */}
            {accountKind === 'BANK' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider">
                    Connected Payment Methods (Cash Locked · Others Multi-Bank)
                  </label>
                  <span className="text-[10px] font-semibold text-velaza-400">
                    {connectedMethods.length} selected
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {unifiedPaymentMethods.map(pm => {
                    const Icon = getPaymentMethodIcon(pm.iconType);
                    const isCashMethod =
                      pm.name.trim().toLowerCase() === 'cash' || pm.iconType === 'CASH';
                    const isSelected =
                      !isCashMethod &&
                      connectedMethods.some(
                        m => m.toLowerCase() === pm.name.toLowerCase()
                      );
                    const otherAccountsUsing = activeAccounts.filter(
                      a =>
                        a.accountKind !== 'CASH' &&
                        (!editingAccount || a.id !== editingAccount.id) &&
                        (a.connectedPaymentMethods || []).some(
                          m => m.toLowerCase() === pm.name.toLowerCase()
                        )
                    );
                    const isLocked = isCashMethod;

                    return (
                      <button
                        key={pm.id}
                        type="button"
                        disabled={isLocked}
                        onClick={() => handleTogglePaymentMethod(pm.name)}
                        className={`p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                          isLocked
                            ? 'bg-velaza-50/50 dark:bg-neutral-900/40 border-velaza-200/50 dark:border-neutral-800 opacity-60 cursor-not-allowed'
                            : isSelected
                            ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-xs'
                            : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-slate-200 hover:border-velaza-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{pm.name}</p>
                            {isLocked ? (
                              <p className="text-[10px] font-semibold text-velaza-500 dark:text-slate-400 truncate">
                                Locked · Cash Safe Only
                              </p>
                            ) : otherAccountsUsing.length > 0 ? (
                              <p
                                className={`text-[10px] font-semibold truncate ${
                                  isSelected
                                    ? 'text-velaza-200 dark:text-emerald-100'
                                    : 'text-velaza-400 dark:text-slate-400'
                                }`}
                              >
                                Also in {otherAccountsUsing[0].name}
                                {otherAccountsUsing.length > 1
                                  ? ` +${otherAccountsUsing.length - 1}`
                                  : ''}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        {isLocked ? (
                          <Lock className="w-3.5 h-3.5 text-velaza-400 shrink-0" />
                        ) : isSelected ? (
                          <Check className="w-4 h-4 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{editingAccount ? 'Save Changes' : 'Create Account'}</span>
              </button>
            </div>
          </form>
        </div>
      </SwipeableBottomSheet>

      {/* =====================================================================
          MODAL 2: DEPOSIT CASH TO BANK / INTER-ACCOUNT TRANSFER
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        maxWidthClass="sm:max-w-md"
        zIndexClass="z-[90]"
      >
        <div className="p-5 sm:p-6 flex-1 min-h-0 sm:max-h-[85vh] overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
                Deposit Cash to Bank / Transfer
              </h3>
              <p className="text-xs text-velaza-500 dark:text-slate-400">
                Move Sunday cash offerings into a Bank Account without altering Fund totals
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsTransferModalOpen(false)}
              className="inline-flex p-1.5 rounded-xl text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {transferError && (
            <div className="mb-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400">
              {transferError}
            </div>
          )}

          {/* AI Scan Bank Deposit Slip Banner */}
          <div className="mb-3.5 p-3 rounded-2xl bg-velaza-50/80 dark:bg-neutral-800/70 border border-velaza-200/80 dark:border-neutral-700 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                  Scan Bank Deposit Slip
                </p>
              </div>
              <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                Auto-extract amount, date &amp; slip reference + attach photo
              </p>
            </div>

            <input
              ref={slipFileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleScanDepositSlipFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={isScanningSlip}
              onClick={() => slipFileInputRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors shrink-0 disabled:opacity-60"
            >
              {isScanningSlip ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Scanning...</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5" />
                  <span>Scan Slip</span>
                </>
              )}
            </button>
          </div>

          {transferSlipImageUrl && (
            <div className="mb-3.5 p-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={transferSlipImageUrl}
                  alt="Deposit Slip"
                  className="w-10 h-10 rounded-lg object-cover border border-emerald-300 dark:border-emerald-700 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200 truncate">
                    Deposit Slip Attached
                  </p>
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-400 truncate">
                    Saved with this transfer record
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTransferSlipImageUrl('')}
                className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
                title="Remove slip image"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSaveTransfer} className="space-y-3.5">
            {/* From Account Inline Dropdown */}
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                From Account (Source)
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsFromAccDropdownOpen(prev => !prev);
                  setIsToAccDropdownOpen(false);
                }}
                className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white flex items-center justify-between"
              >
                <span className="truncate">
                  {activeAccounts.find(a => a.id === fromAccountId)?.name ||
                    'Select source account'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-velaza-400 transition-transform ${
                    isFromAccDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence>
                {isFromAccDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden mt-1.5"
                  >
                    <div className="p-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-1">
                      {activeAccounts.map(acc => {
                        const bal =
                          accountStatsMap.get(acc.id)?.currentBalance ??
                          (Number(acc.openingBalance) || 0);
                        const selected = fromAccountId === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              setFromAccountId(acc.id);
                              setIsFromAccDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between ${
                              selected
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
                              <span className="truncate">{acc.name}</span>
                            </div>
                            <span className="tabular-nums opacity-85 ml-2 shrink-0">
                              {currencySymbol}
                              {bal.toLocaleString('en-IN')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* To Account Inline Dropdown */}
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                To Account (Destination Bank / Safe)
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsToAccDropdownOpen(prev => !prev);
                  setIsFromAccDropdownOpen(false);
                }}
                className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white flex items-center justify-between"
              >
                <span className="truncate">
                  {activeAccounts.find(a => a.id === toAccountId)?.name ||
                    'Select destination account'}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-velaza-400 transition-transform ${
                    isToAccDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <AnimatePresence>
                {isToAccDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden mt-1.5"
                  >
                    <div className="p-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-1">
                      {activeAccounts.map(acc => {
                        const bal =
                          accountStatsMap.get(acc.id)?.currentBalance ??
                          (Number(acc.openingBalance) || 0);
                        const selected = toAccountId === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              setToAccountId(acc.id);
                              setIsToAccDropdownOpen(false);
                            }}
                            className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between ${
                              selected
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
                              <span className="truncate">{acc.name}</span>
                            </div>
                            <span className="tabular-nums opacity-85 ml-2 shrink-0">
                              {currencySymbol}
                              {bal.toLocaleString('en-IN')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                  Amount ({currencySymbol}) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={transferAmount}
                  onChange={e => setTransferAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-bold tabular-nums text-velaza-900 dark:text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                  Deposit Date
                </label>
                <CustomDatePicker
                  value={transferDate}
                  onChange={setTransferDate}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                  Slip / Reference / UTR No.
                </label>
                <input
                  type="text"
                  value={transferRef}
                  onChange={e => setTransferRef(e.target.value)}
                  placeholder="e.g., Slip #4092"
                  className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                  Particulars / Memo
                </label>
                <input
                  type="text"
                  value={transferNotes}
                  onChange={e => setTransferNotes(e.target.value)}
                  placeholder="e.g., Sunday Cash Offering Deposit"
                  className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white outline-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsTransferModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Record Deposit</span>
              </button>
            </div>
          </form>

          {/* Recent Deposits / Transfers Log */}
          {accountTransfers.length > 0 && (
            <div className="mt-5 pt-4 border-t border-velaza-100 dark:border-neutral-800">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-2">
                Recent Cash Deposits &amp; Account Transfers
              </h4>
              <div className="space-y-1.5 max-h-44 overflow-y-auto custom-scrollbar">
                {accountTransfers.slice(0, 10).map(tr => {
                  const fromName =
                    activeAccounts.find(a => a.id === tr.fromAccountId)?.name || 'Account';
                  const toName =
                    activeAccounts.find(a => a.id === tr.toAccountId)?.name || 'Account';
                  return (
                    <div
                      key={tr.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/50 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-velaza-900 dark:text-white truncate">
                          {fromName} → {toName}
                        </p>
                        <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate">
                          {tr.date}
                          {tr.description ? ` · ${tr.description}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {currencySymbol}
                          {Number(tr.amount).toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteAccountTransfer(tr.id)}
                          title="Delete transfer"
                          className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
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
        </div>
      </SwipeableBottomSheet>

      {/* =====================================================================
          MODAL 3: ACCOUNT PASSBOOK & FUND BREAKDOWN (Clean 2-Tab View)
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={Boolean(selectedAccount)}
        onClose={() => setSelectedAccountId(null)}
        maxWidthClass="sm:max-w-3xl"
        zIndexClass="z-[90]"
        variant="overview"
      >
        {selectedAccount && selectedAccountStats && (
          <div className="p-4 sm:p-6 max-h-[88vh] overflow-y-auto custom-scrollbar space-y-4">
            {/* Account Header Banner */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-velaza-100 dark:border-neutral-800">
              <div className="flex items-center gap-3 min-w-0">
                <BankLogo
                  bankCode={selectedAccount.bankCode}
                  accountKind={selectedAccount.accountKind}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white truncate">
                      {selectedAccount.name}
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300">
                      {ACCOUNT_TYPE_LABELS[selectedAccount.accountType]}
                    </span>
                  </div>
                  <p className="text-xs text-velaza-500 dark:text-slate-400 truncate">
                    {selectedAccount.bankName}
                    {selectedAccount.accountNumber
                      ? ` · A/C: ${selectedAccount.accountNumber}`
                      : ''}
                    {selectedAccount.ifscCode ? ` · IFSC: ${selectedAccount.ifscCode}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {onOpenReconciliation && (
                  <button
                    type="button"
                    onClick={() => {
                      const id = selectedAccount.id;
                      setSelectedAccountId(null);
                      onOpenReconciliation(id);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reconcile Statement</span>
                    <span className="sm:hidden">Reconcile</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedAccountId(null)}
                  className="p-2 rounded-xl text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 2-Tab Switcher: Passbook Ledger | Fund Breakdown */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-velaza-100 dark:bg-neutral-800">
              <button
                type="button"
                onClick={() => setDetailTab('PASSBOOK')}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  detailTab === 'PASSBOOK'
                    ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                    : 'text-velaza-600 dark:text-slate-400'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Passbook Ledger</span>
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('FUNDS')}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  detailTab === 'FUNDS'
                    ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                    : 'text-velaza-600 dark:text-slate-400'
                }`}
              >
                <PieChart className="w-3.5 h-3.5" />
                <span>Fund Breakdown</span>
              </button>
            </div>

            {/* TAB 1: PASSBOOK LEDGER WITH RUNNING BALANCE */}
            {detailTab === 'PASSBOOK' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 bg-velaza-50 dark:bg-neutral-800/70 p-1 rounded-xl">
                    {(['ALL', 'CREDIT', 'DEBIT', 'TRANSFER'] as const).map(f => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setLedgerFilter(f)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                          ledgerFilter === f
                            ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                            : 'text-velaza-600 dark:text-slate-400'
                        }`}
                      >
                        {f === 'ALL'
                          ? 'All'
                          : f === 'CREDIT'
                          ? 'Credits (+)'
                          : f === 'DEBIT'
                          ? 'Debits (-)'
                          : 'Deposits'}
                      </button>
                    ))}
                  </div>

                  <div className="relative flex-1 min-w-[180px] max-w-xs">
                    <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={ledgerSearch}
                      onChange={e => setLedgerSearch(e.target.value)}
                      placeholder="Filter passbook particulars..."
                      className="w-full pl-8 pr-3 py-1.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs text-velaza-900 dark:text-white outline-none"
                    />
                  </div>
                </div>

                {filteredPassbook.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-velaza-50/50 dark:bg-neutral-800/40 border border-velaza-100 dark:border-neutral-800">
                    <p className="text-xs font-semibold text-velaza-500 dark:text-slate-400">
                      No passbook entries found for this filter.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-velaza-200 dark:border-neutral-800 overflow-hidden">
                    <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-4 py-2.5 bg-velaza-50 dark:bg-neutral-800/80 text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                      <div className="col-span-2">Date</div>
                      <div className="col-span-4">Particulars &amp; Fund</div>
                      <div className="col-span-2 text-right">Debit (-)</div>
                      <div className="col-span-2 text-right">Credit (+)</div>
                      <div className="col-span-2 text-right">Balance</div>
                    </div>

                    <div className="divide-y divide-velaza-100 dark:divide-neutral-800 max-h-96 overflow-y-auto custom-scrollbar">
                      {filteredPassbook.map(entry => (
                        <div
                          key={entry.id}
                          className="p-3 sm:px-4 sm:py-3 hover:bg-velaza-50/60 dark:hover:bg-neutral-800/40 transition-colors"
                        >
                          <div className="hidden sm:grid sm:grid-cols-12 gap-2 items-center text-xs">
                            <div className="col-span-2 font-mono text-[11px] text-velaza-600 dark:text-slate-400">
                              {entry.date}
                            </div>
                            <div className="col-span-4 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="font-bold text-velaza-900 dark:text-white truncate">
                                  {entry.title}
                                </p>
                                {entry.isReconciled && (
                                  <span title="Reconciled with Bank Statement">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                                {entry.subtitle}
                                {entry.fundName ? ` · ${entry.fundName}` : ''}
                              </p>
                            </div>
                            <div className="col-span-2 text-right font-bold tabular-nums text-red-600 dark:text-red-400">
                              {entry.debit > 0
                                ? `-${currencySymbol}${entry.debit.toLocaleString('en-IN')}`
                                : '—'}
                            </div>
                            <div className="col-span-2 text-right font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                              {entry.credit > 0
                                ? `+${currencySymbol}${entry.credit.toLocaleString('en-IN')}`
                                : '—'}
                            </div>
                            <div className="col-span-2 text-right font-extrabold tabular-nums text-velaza-900 dark:text-white">
                              {currencySymbol}
                              {entry.runningBalance.toLocaleString('en-IN')}
                            </div>
                          </div>

                          <div className="sm:hidden flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                  {entry.title}
                                </p>
                                {entry.isReconciled && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                                {entry.date} · {entry.subtitle}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p
                                className={`text-xs font-bold tabular-nums ${
                                  entry.credit > 0
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-red-600 dark:text-red-400'
                                }`}
                              >
                                {entry.credit > 0
                                  ? `+${currencySymbol}${entry.credit.toLocaleString('en-IN')}`
                                  : `-${currencySymbol}${entry.debit.toLocaleString('en-IN')}`}
                              </p>
                              <p className="text-[10px] font-semibold text-velaza-500 tabular-nums">
                                Bal: {currencySymbol}
                                {entry.runningBalance.toLocaleString('en-IN')}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: FUND BREAKDOWN INSIDE THIS BANK ACCOUNT */}
            {detailTab === 'FUNDS' && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-velaza-50/80 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-800">
                  <p className="text-xs text-velaza-700 dark:text-slate-300 leading-relaxed">
                    <strong>How Multi-Account Fund Accounting Works:</strong> Physical money sits in{' '}
                    <strong>{selectedAccount.name}</strong>, while each rupee belongs to its respective Church Fund based on the category of each transaction.
                  </p>
                </div>

                {selectedAccountStats.fundBalances.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-velaza-50/40 dark:bg-neutral-800/40 border border-velaza-100 dark:border-neutral-800">
                    <p className="text-xs font-semibold text-velaza-500 dark:text-slate-400">
                      No fund transactions routed to this account yet.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedAccountStats.fundBalances.map(fb => {
                      const preset = getFundColorPreset(fb.color);
                      return (
                        <div
                          key={fb.fundId}
                          className="p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl ${preset.iconBg} flex items-center justify-center shrink-0`}
                            >
                              <Landmark className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                                {fb.fundName}
                              </h4>
                              <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                                In: +{currencySymbol}
                                {fb.income.toLocaleString('en-IN')} · Out: -{currencySymbol}
                                {fb.expense.toLocaleString('en-IN')}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400 block">
                              Net in Account
                            </span>
                            <span className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white tabular-nums">
                              {currencySymbol}
                              {fb.net.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </SwipeableBottomSheet>

      {/* Delete Account Confirmation Modal */}
      <SwipeableBottomSheet
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[95]"
        variant="overview"
      >
        {deleteTarget && (
          <div className="p-5 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                Remove "{deleteTarget.name}"?
              </h3>
              <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
                This account will be removed and its connected payment methods and funds will be unlocked.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteBankAccount(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors"
              >
                Remove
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
          onClick={() => openAddModal('BANK')}
          className="w-12 h-12 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xl shadow-velaza-900/40 ring-4 ring-white/85 dark:ring-neutral-900/90 transition-colors"
          title="Add Bank or Cash Account"
          aria-label="Add Bank or Cash Account"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </motion.button>
      </div>

      {/* Floating Bulk Action Bar & Modals */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={displayedAccounts.length}
        allSelected={bulk.allSelected}
        itemLabel="account"
        pluralLabel="accounts"
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        actions={bulkActions}
      />

      <BulkEditModal
        isOpen={isBulkEditOpen}
        onClose={() => setIsBulkEditOpen(false)}
        title={`Bulk Edit ${bulk.selectedCount} Bank Accounts`}
        subtitle="Update account type or connect a payment method across selected bank accounts."
        selectedCount={bulk.selectedCount}
        fields={[
          {
            key: 'accountType',
            label: 'Account Type',
            type: 'select',
            options: [
              { value: 'SAVINGS', label: 'Savings A/C' },
              { value: 'CURRENT', label: 'Current A/C' },
              { value: 'FCRA', label: 'FCRA A/C' },
              { value: 'FD', label: 'Fixed Deposit' },
            ],
          },
          {
            key: 'paymentMethod',
            label: 'Connect Payment Method',
            type: 'select',
            options: unifiedPaymentMethods
              .filter(
                pm =>
                  pm.name.trim().toLowerCase() !== 'cash' && pm.iconType !== 'CASH'
              )
              .map(pm => ({ value: pm.name, label: pm.name })),
          },
        ]}
        onApply={handleBulkEditApply}
      />

      <BulkMultiCreateModal
        isOpen={isBulkCreateOpen}
        onClose={() => setIsBulkCreateOpen(false)}
        title="Multi-Row Rapid Bank Account Entry"
        subtitle="Create multiple bank or cash accounts at once"
        submitLabel="Create Accounts"
        initialRowCount={2}
        columns={[
          {
            key: 'name',
            label: 'Account Nickname',
            type: 'text',
            placeholder: 'e.g. SBI General A/C, HDFC Missions A/C',
            required: true,
          },
          {
            key: 'bankCode',
            label: 'Bank',
            type: 'select',
            defaultValue: 'SBI',
            options: [
              ...INDIAN_BANKS.map(b => ({ value: b.code, label: b.name })),
              { value: 'CASH', label: 'Church Cash Safe' },
            ],
          },
          {
            key: 'accountType',
            label: 'Type',
            type: 'select',
            defaultValue: 'SAVINGS',
            options: [
              { value: 'SAVINGS', label: 'Savings A/C' },
              { value: 'CURRENT', label: 'Current A/C' },
              { value: 'FCRA', label: 'FCRA A/C' },
              { value: 'FD', label: 'Fixed Deposit' },
            ],
          },
          {
            key: 'accountNumber',
            label: 'A/C Number',
            type: 'text',
            placeholder: 'Optional',
          },
          {
            key: 'openingBalance',
            label: `Opening Balance (${currencySymbol})`,
            type: 'number',
            placeholder: '0',
          },
        ]}
        onSubmit={handleBulkMultiCreate}
      />
    </div>
  );
};

export default BankAccounts;
