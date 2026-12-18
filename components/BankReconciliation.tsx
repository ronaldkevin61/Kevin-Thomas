import React, { useState, useMemo, useEffect } from 'react';
import {
  BankAccount,
  AccountTransfer,
  Transaction,
  TransactionType,
  Fund,
  ReconciliationRecord,
  PaymentMethodConfig,
  Batch,
} from '../types';
import {
  Check,
  Search,
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  X,
  CheckCircle2,
  ShieldCheck,
  Layers,
} from 'lucide-react';
import { resolveTransactionBankAccount } from '../constants';
import BankLogo from './BankLogo';
import CustomDatePicker from './CustomDatePicker';
import {
  useBulkSelection,
  BulkCheckbox,
  BulkToolbarControls,
  BulkActionBar,
  PageTopActions,
  exportRowsToCsv,
} from './BulkActionSystem';
import { Download } from 'lucide-react';

interface BankReconciliationProps {
  bankAccounts: BankAccount[];
  accountTransfers: AccountTransfer[];
  transactions: Transaction[];
  funds: Fund[];
  batches?: Batch[];
  reconciliationHistory: ReconciliationRecord[];
  initialAccountId?: string | null;
  customPaymentMethods?: PaymentMethodConfig[];
  deletedDefaultPaymentMethods?: string[];
  onSaveReconciliation: (
    record: Omit<ReconciliationRecord, 'id'>,
    txUpdates: { id: string; isReconciled: boolean; reconciledAt?: string }[],
    transferUpdates: { id: string; isReconciled: boolean; reconciledAt?: string }[],
    updatedAccount: BankAccount
  ) => Promise<void> | void;
  onUndoReconciliation: (record: ReconciliationRecord) => Promise<void> | void;
  onQuickAddAdjustmentTransaction: (
    tx: Omit<Transaction, 'id'>
  ) => Promise<Transaction | undefined>;
  currencySymbol: string;
}

interface ReconcileLedgerEntry {
  id: string;
  rawId: string;
  entryType: 'TRANSACTION' | 'TRANSFER_IN' | 'TRANSFER_OUT';
  date: string;
  title: string;
  subtitle: string;
  batchId?: string;
  batchName?: string;
  credit: number;
  debit: number;
  signedAmount: number;
  isReconciled: boolean;
}

const BankReconciliation: React.FC<BankReconciliationProps> = ({
  bankAccounts,
  accountTransfers,
  transactions,
  funds,
  batches = [],
  initialAccountId,
  onSaveReconciliation,
  currencySymbol,
}) => {
  const activeAccounts = useMemo(
    () => bankAccounts.filter(a => !a.isArchived),
    [bankAccounts]
  );
  const activeBatches = useMemo(
    () => batches.filter(b => !b.isArchived),
    [batches]
  );

  const [selectedAccountId, setSelectedAccountId] = useState<string>(() => {
    if (initialAccountId && activeAccounts.some(a => a.id === initialAccountId)) {
      return initialAccountId;
    }
    const defaultBank =
      activeAccounts.find(a => a.accountKind === 'BANK' && a.isDefault) ||
      activeAccounts.find(a => a.accountKind === 'BANK') ||
      activeAccounts[0];
    return defaultBank?.id || '';
  });

  useEffect(() => {
    if (initialAccountId && activeAccounts.some(a => a.id === initialAccountId)) {
      setSelectedAccountId(initialAccountId);
    } else if (
      !selectedAccountId ||
      !activeAccounts.some(a => a.id === selectedAccountId)
    ) {
      const fallback =
        activeAccounts.find(a => a.accountKind === 'BANK') || activeAccounts[0];
      if (fallback) setSelectedAccountId(fallback.id);
    }
  }, [initialAccountId, activeAccounts, selectedAccountId]);

  const selectedAccount = useMemo(
    () => activeAccounts.find(a => a.id === selectedAccountId) || null,
    [activeAccounts, selectedAccountId]
  );

  // Simple Statement Inputs
  const [statementDate, setStatementDate] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [statementEndingBalance, setStatementEndingBalance] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UNCLEARED' | 'CLEARED'>('ALL');
  const [batchFilter, setBatchFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [saveBanner, setSaveBanner] = useState('');

  // Ticked state
  const [checkedTxIds, setCheckedTxIds] = useState<Set<string>>(new Set());
  const [checkedTransferIds, setCheckedTransferIds] = useState<Set<string>>(
    new Set()
  );

  const activeTransactions = useMemo(
    () => transactions.filter(t => !t.isArchived),
    [transactions]
  );
  const activeFunds = useMemo(() => funds.filter(f => !f.isArchived), [funds]);

  const batchMap = useMemo(() => {
    const map = new Map<string, Batch>();
    activeBatches.forEach(b => map.set(b.id, b));
    return map;
  }, [activeBatches]);

  const entriesByAccountId = useMemo(() => {
    const map = new Map<string, ReconcileLedgerEntry[]>();
    activeAccounts.forEach(a => map.set(a.id, []));

    activeTransactions.forEach(tx => {
      const targetAcc = resolveTransactionBankAccount(
        tx,
        activeAccounts,
        activeFunds
      );
      if (!targetAcc) return;
      const list = map.get(targetAcc.id);
      if (!list) return;

      const isIncome = tx.type === TransactionType.INCOME;
      const batchObj = tx.batchId ? batchMap.get(tx.batchId) : undefined;
      list.push({
        id: `tx_${tx.id}`,
        rawId: tx.id,
        entryType: 'TRANSACTION',
        date: tx.date,
        title: tx.description || tx.category,
        subtitle: `${tx.category} · ${tx.paymentMethod}`,
        batchId: tx.batchId,
        batchName: batchObj ? `${batchObj.batchNumber} (${batchObj.name})` : tx.batchName,
        credit: isIncome ? tx.amount : 0,
        debit: !isIncome ? tx.amount : 0,
        signedAmount: isIncome ? tx.amount : -tx.amount,
        isReconciled: Boolean(tx.isReconciled),
      });
    });

    accountTransfers.forEach(tr => {
      const fromAcc = activeAccounts.find(a => a.id === tr.fromAccountId);
      const toAcc = activeAccounts.find(a => a.id === tr.toAccountId);

      if (fromAcc && map.has(fromAcc.id)) {
        map.get(fromAcc.id)!.push({
          id: `tr_out_${tr.id}`,
          rawId: tr.id,
          entryType: 'TRANSFER_OUT',
          date: tr.date,
          title: tr.description || `Transfer to ${toAcc?.name || 'Bank'}`,
          subtitle: 'Transfer Out',
          credit: 0,
          debit: tr.amount,
          signedAmount: -tr.amount,
          isReconciled: Boolean(tr.isReconciled),
        });
      }

      if (toAcc && map.has(toAcc.id)) {
        map.get(toAcc.id)!.push({
          id: `tr_in_${tr.id}`,
          rawId: tr.id,
          entryType: 'TRANSFER_IN',
          date: tr.date,
          title: tr.description || `Deposit from ${fromAcc?.name || 'Cash'}`,
          subtitle: 'Deposit In',
          credit: tr.amount,
          debit: 0,
          signedAmount: tr.amount,
          isReconciled: Boolean(tr.isReconciled),
        });
      }
    });

    map.forEach((entries, accId) => {
      map.set(
        accId,
        [...entries].sort((a, b) => b.date.localeCompare(a.date))
      );
    });

    return map;
  }, [activeAccounts, activeTransactions, activeFunds, accountTransfers, batchMap]);

  useEffect(() => {
    if (!selectedAccount) return;
    const entries = entriesByAccountId.get(selectedAccount.id) || [];
    const initTxIds = new Set<string>();
    const initTrIds = new Set<string>();

    entries.forEach(e => {
      if (e.isReconciled) {
        if (e.entryType === 'TRANSACTION') initTxIds.add(e.rawId);
        else initTrIds.add(e.rawId);
      }
    });

    setCheckedTxIds(initTxIds);
    setCheckedTransferIds(initTrIds);

    const opening = selectedAccount.openingBalance || 0;
    const net = entries.reduce((sum, e) => sum + e.signedAmount, 0);
    setStatementEndingBalance(String(opening + net));
  }, [selectedAccountId, selectedAccount, entriesByAccountId]);

  const currentEntries = useMemo(() => {
    if (!selectedAccount) return [];
    return entriesByAccountId.get(selectedAccount.id) || [];
  }, [selectedAccount, entriesByAccountId]);

  // Distinct batches represented in the current account's entries
  const accountBatches = useMemo(() => {
    const ids = new Set<string>();
    currentEntries.forEach(e => {
      if (e.batchId) ids.add(e.batchId);
    });
    return activeBatches.filter(b => ids.has(b.id));
  }, [currentEntries, activeBatches]);

  const filteredEntries = useMemo(() => {
    return currentEntries.filter(entry => {
      const isChecked =
        entry.entryType === 'TRANSACTION'
          ? checkedTxIds.has(entry.rawId)
          : checkedTransferIds.has(entry.rawId);

      if (statusFilter === 'CLEARED' && !isChecked) return false;
      if (statusFilter === 'UNCLEARED' && isChecked) return false;

      if (batchFilter !== 'ALL') {
        if (batchFilter === 'UNBATCHED') {
          if (entry.batchId) return false;
        } else if (entry.batchId !== batchFilter) {
          return false;
        }
      }

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        if (
          !entry.title.toLowerCase().includes(q) &&
          !entry.subtitle.toLowerCase().includes(q) &&
          !(entry.batchName || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    currentEntries,
    checkedTxIds,
    checkedTransferIds,
    statusFilter,
    batchFilter,
    searchTerm,
  ]);

  const bulk = useBulkSelection(filteredEntries, e => e.id);

  const summary = useMemo(() => {
    const opening = selectedAccount?.openingBalance || 0;
    let clearedCredits = 0;
    let clearedDebits = 0;
    let clearedCount = 0;
    let unclearedCount = 0;

    currentEntries.forEach(entry => {
      const isChecked =
        entry.entryType === 'TRANSACTION'
          ? checkedTxIds.has(entry.rawId)
          : checkedTransferIds.has(entry.rawId);

      if (isChecked) {
        clearedCredits += entry.credit;
        clearedDebits += entry.debit;
        clearedCount += 1;
      } else {
        unclearedCount += 1;
      }
    });

    const clearedBalance = opening + clearedCredits - clearedDebits;
    const statementTarget = Number(statementEndingBalance) || 0;
    const difference = statementTarget - clearedBalance;

    return {
      clearedBalance,
      statementTarget,
      difference,
      clearedCount,
      unclearedCount,
    };
  }, [
    selectedAccount,
    currentEntries,
    checkedTxIds,
    checkedTransferIds,
    statementEndingBalance,
  ]);

  const toggleEntry = (entry: ReconcileLedgerEntry) => {
    if (entry.entryType === 'TRANSACTION') {
      setCheckedTxIds(prev => {
        const next = new Set(prev);
        if (next.has(entry.rawId)) next.delete(entry.rawId);
        else next.add(entry.rawId);
        return next;
      });
    } else {
      setCheckedTransferIds(prev => {
        const next = new Set(prev);
        if (next.has(entry.rawId)) next.delete(entry.rawId);
        else next.add(entry.rawId);
        return next;
      });
    }
  };

  // One-click Tick / Untick an entire Batch in this account
  const handleToggleEntireBatch = (batchId: string) => {
    const batchEntries = currentEntries.filter(
      e => e.entryType === 'TRANSACTION' && e.batchId === batchId
    );
    if (batchEntries.length === 0) return;
    const allChecked = batchEntries.every(e => checkedTxIds.has(e.rawId));
    setCheckedTxIds(prev => {
      const next = new Set(prev);
      batchEntries.forEach(e => {
        if (allChecked) next.delete(e.rawId);
        else next.add(e.rawId);
      });
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedAccount) return;
    const nowIso = new Date().toISOString();

    const txUpdates: {
      id: string;
      isReconciled: boolean;
      reconciledAt?: string;
    }[] = [];
    const transferUpdates: {
      id: string;
      isReconciled: boolean;
      reconciledAt?: string;
    }[] = [];
    const reconciledTxIdList: string[] = [];
    const reconciledTransferIdList: string[] = [];

    currentEntries.forEach(entry => {
      const isNowChecked =
        entry.entryType === 'TRANSACTION'
          ? checkedTxIds.has(entry.rawId)
          : checkedTransferIds.has(entry.rawId);

      if (isNowChecked) {
        if (entry.entryType === 'TRANSACTION') {
          reconciledTxIdList.push(entry.rawId);
        } else if (!reconciledTransferIdList.includes(entry.rawId)) {
          reconciledTransferIdList.push(entry.rawId);
        }
      }

      if (isNowChecked !== entry.isReconciled) {
        if (entry.entryType === 'TRANSACTION') {
          txUpdates.push({
            id: entry.rawId,
            isReconciled: isNowChecked,
            reconciledAt: isNowChecked ? nowIso : undefined,
          });
        } else if (!transferUpdates.some(u => u.id === entry.rawId)) {
          transferUpdates.push({
            id: entry.rawId,
            isReconciled: isNowChecked,
            reconciledAt: isNowChecked ? nowIso : undefined,
          });
        }
      }
    });

    const updatedAccount: BankAccount = {
      ...selectedAccount,
      lastReconciledDate: statementDate,
      lastReconciledBalance: summary.clearedBalance,
    };

    const record: Omit<ReconciliationRecord, 'id'> = {
      bankAccountId: selectedAccount.id,
      bankAccountName: selectedAccount.name,
      statementDate,
      statementEndingBalance: summary.statementTarget,
      clearedBalance: summary.clearedBalance,
      difference: summary.difference,
      reconciledTransactionIds: reconciledTxIdList,
      reconciledTransferIds: reconciledTransferIdList,
      createdAt: nowIso,
    };

    await onSaveReconciliation(
      record,
      txUpdates,
      transferUpdates,
      updatedAccount
    );
    setSaveBanner(`Reconciliation saved for ${selectedAccount.name}`);
    setTimeout(() => setSaveBanner(''), 3500);
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Simple Header */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            Reconciliation
          </h2>
        </div>

        <PageTopActions includeThreeDotMenu>
          <button
            type="button"
            onClick={handleSave}
            disabled={!selectedAccount}
            className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Save Reconciliation</span>
          </button>
        </PageTopActions>
      </div>

      {saveBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{saveBanner}</span>
          </div>
          <button type="button" onClick={() => setSaveBanner('')}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Clean Top Bar: Account + Side-by-Side Statement Date & Balance + Cleared Balance + Difference */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 space-y-4">
        {/* Account Selector Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
          {activeAccounts.map(acc => {
            const isSelected = acc.id === selectedAccount?.id;
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => setSelectedAccountId(acc.id)}
                className={`px-3.5 py-2 rounded-xl border text-left flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-all ${
                  isSelected
                    ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600 shadow-xs'
                    : 'bg-velaza-50/70 dark:bg-neutral-800/70 border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-slate-200 hover:border-velaza-300'
                }`}
              >
                <BankLogo bankCode={acc.bankCode} size="sm" />
                <div>
                  <p className="text-xs font-bold leading-tight">{acc.name}</p>
                  <p
                    className={`text-[10px] ${
                      isSelected
                        ? 'text-velaza-200 dark:text-emerald-100'
                        : 'text-velaza-400'
                    }`}
                  >
                    {acc.bankName}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* 4-Box Statement vs Cleared Bar (Side-by-side grid-cols-2 on mobile) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 pt-2 border-t border-velaza-100 dark:border-neutral-800">
          <div>
            <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
              Statement Date
            </label>
            <CustomDatePicker
              value={statementDate}
              onChange={setStatementDate}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
              Statement Balance ({currencySymbol})
            </label>
            <input
              type="number"
              step="0.01"
              value={statementEndingBalance}
              onChange={e => setStatementEndingBalance(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white outline-none tabular-nums"
            />
          </div>

          <div className="px-3 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/70 border border-velaza-100 dark:border-neutral-800 flex flex-col justify-center">
            <span className="text-[10px] font-bold text-velaza-400 dark:text-slate-400 uppercase truncate">
              Cleared ({summary.clearedCount} ticked)
            </span>
            <span className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white tabular-nums mt-0.5">
              {currencySymbol}
              {summary.clearedBalance.toLocaleString()}
            </span>
          </div>

          <div
            className={`px-3 py-2 rounded-xl border flex flex-col justify-center ${
              Math.abs(summary.difference) < 0.01
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span
                className={`text-[10px] font-bold uppercase ${
                  Math.abs(summary.difference) < 0.01
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                Difference
              </span>
              <span className="text-[10px] font-bold text-velaza-600 dark:text-slate-300">
                {Math.abs(summary.difference) < 0.01
                  ? '✓ Balanced'
                  : 'Unbalanced'}
              </span>
            </div>
            <span
              className={`text-sm sm:text-base font-extrabold tabular-nums mt-0.5 ${
                Math.abs(summary.difference) < 0.01
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {currencySymbol}
              {summary.difference.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Filter, Batch Selector & Search Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white dark:bg-neutral-900 p-1 rounded-xl border border-velaza-200 dark:border-neutral-800">
            {(
              [
                { id: 'ALL', label: `All (${currentEntries.length})` },
                {
                  id: 'UNCLEARED',
                  label: `Uncleared (${summary.unclearedCount})`,
                },
                { id: 'CLEARED', label: `Cleared (${summary.clearedCount})` },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                    : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {accountBatches.length > 0 && (
            <div className="flex items-center gap-1.5">
              <select
                value={batchFilter}
                onChange={e => setBatchFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-800 dark:text-white outline-none"
              >
                <option value="ALL">All Batches</option>
                <option value="UNBATCHED">Unbatched Entries Only</option>
                {accountBatches.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.batchNumber} · {b.name}
                  </option>
                ))}
              </select>

              {batchFilter !== 'ALL' && batchFilter !== 'UNBATCHED' && (
                <button
                  type="button"
                  onClick={() => handleToggleEntireBatch(batchFilter)}
                  className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Tick / Untick Batch</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-1 sm:max-w-md justify-end">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search transactions or batch..."
              className="w-full pl-8 pr-7 py-2 bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-xl text-xs text-velaza-900 dark:text-white outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-velaza-400"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <BulkToolbarControls
            totalCount={filteredEntries.length}
            selectedCount={bulk.selectedCount}
            isAllSelected={bulk.isAllSelected}
            isSelectionMode={bulk.isSelectionMode}
            onSelectAll={bulk.selectAll}
            onClearSelection={bulk.clearSelection}
          />
        </div>
      </div>

      {/* Simple One-Click Checklist */}
      {filteredEntries.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-8 text-center">
          <p className="text-sm font-bold text-velaza-800 dark:text-white">
            No transactions to display
          </p>
          <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1">
            Transactions routed to this bank account will appear here for reconciliation.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden">
          {filteredEntries.map(entry => {
            const isChecked =
              entry.entryType === 'TRANSACTION'
                ? checkedTxIds.has(entry.rawId)
                : checkedTransferIds.has(entry.rawId);
            const isSelected = bulk.selectedIds.has(entry.id);
            const lp = bulk.getLongPressProps(entry.id);

            return (
              <div
                key={entry.id}
                {...lp}
                onClick={() => {
                  if (bulk.consumeLongPress() || bulk.isSelectionMode) {
                    if (bulk.isSelectionMode) bulk.toggleOne(entry.id);
                    return;
                  }
                  toggleEntry(entry);
                }}
                className={`flex items-center justify-between gap-3 px-4 py-3 cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-emerald-100/60 dark:bg-emerald-950/40'
                    : isChecked
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'hover:bg-velaza-50/60 dark:hover:bg-neutral-800/50'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <BulkCheckbox
                    checked={isSelected}
                    onChange={() => bulk.toggleOne(entry.id)}
                    selectionMode={bulk.isSelectionMode}
                  />

                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      entry.credit > 0
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                        : 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-400'
                    }`}
                  >
                    {entry.credit > 0 ? (
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                        {entry.title}
                      </p>
                      {entry.batchName && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                          <Layers className="w-2.5 h-2.5" />
                          <span>{entry.batchName}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                      {entry.date} · {entry.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-xs sm:text-sm font-extrabold font-mono tabular-nums whitespace-nowrap ${
                      entry.credit > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {entry.credit > 0
                      ? `+${currencySymbol}${entry.credit.toLocaleString()}`
                      : `-${currencySymbol}${entry.debit.toLocaleString()}`}
                  </span>

                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      toggleEntry(entry);
                    }}
                    title={isChecked ? 'Cleared (Click to unclear)' : 'Uncleared (Click to clear)'}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition-all ${
                      isChecked
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                        : 'bg-white dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-slate-300 hover:border-emerald-500'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">
                      {isChecked ? 'Cleared' : 'Clear'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Bulk Action Bar */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={filteredEntries.length}
        isAllSelected={bulk.isAllSelected}
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        entityLabel="entries"
        actions={[
          {
            id: 'mark-cleared',
            label: 'Mark Cleared',
            icon: CheckCircle2,
            variant: 'primary',
            onClick: () => {
              setCheckedTxIds(prev => {
                const next = new Set(prev);
                bulk.selectedItems.forEach(e => {
                  if (e.entryType === 'TRANSACTION') next.add(e.rawId);
                });
                return next;
              });
              setCheckedTransferIds(prev => {
                const next = new Set(prev);
                bulk.selectedItems.forEach(e => {
                  if (e.entryType !== 'TRANSACTION') next.add(e.rawId);
                });
                return next;
              });
              bulk.clearSelection();
            },
          },
          {
            id: 'mark-uncleared',
            label: 'Mark Uncleared',
            icon: X,
            onClick: () => {
              setCheckedTxIds(prev => {
                const next = new Set(prev);
                bulk.selectedItems.forEach(e => {
                  if (e.entryType === 'TRANSACTION') next.delete(e.rawId);
                });
                return next;
              });
              setCheckedTransferIds(prev => {
                const next = new Set(prev);
                bulk.selectedItems.forEach(e => {
                  if (e.entryType !== 'TRANSACTION') next.delete(e.rawId);
                });
                return next;
              });
              bulk.clearSelection();
            },
          },
          {
            id: 'export-csv',
            label: 'Export CSV',
            icon: Download,
            onClick: () => {
              const rows = bulk.selectedItems.map(e => {
                const isChecked =
                  e.entryType === 'TRANSACTION'
                    ? checkedTxIds.has(e.rawId)
                    : checkedTransferIds.has(e.rawId);
                return {
                  Date: e.date,
                  Title: e.title,
                  Subtitle: e.subtitle,
                  Batch: e.batchName || '',
                  Credit: e.credit,
                  Debit: e.debit,
                  Status: isChecked ? 'Cleared' : 'Uncleared',
                };
              });
              exportRowsToCsv('bank-reconciliation-export.csv', rows);
            },
          },
        ]}
      />
    </div>
  );
};

export default BankReconciliation;
