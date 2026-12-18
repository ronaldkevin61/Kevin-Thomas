import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Transaction,
  TransactionType,
  Member,
  Budget,
  Fund,
} from '../types';
import {
  ArrowLeft,
  X,
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  Paperclip,
  Calendar,
  Receipt,
  Eye,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ColumnSelector, {
  ColumnOption,
  DraggableTableHeader,
  loadPersistedVisibleColumns,
} from './ColumnSelector';
import ActionMenu from './ActionMenu';
import SwipeableBottomSheet from './SwipeableBottomSheet';
import { getCategoryColor } from '../constants';
import ListPagination from './ListPagination';

const PAGE_SIZE = 20;

interface FullScreenTransactionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  transactions: Transaction[];
  members?: Member[];
  budgets?: Budget[];
  funds?: Fund[];
  currencySymbol: string;
}

const MODAL_COLUMNS: ColumnOption[] = [
  { id: 'date', label: 'Date' },
  { id: 'type', label: 'Type' },
  { id: 'party', label: 'Member / Payee' },
  { id: 'category', label: 'Category' },
  { id: 'method', label: 'Method' },
  { id: 'fund', label: 'Fund / Budget' },
  { id: 'description', label: 'Description' },
  { id: 'receipt', label: 'Receipt' },
  { id: 'amount', label: 'Amount' },
  { id: 'options', label: 'Options' },
];

const FullScreenTransactionsModal: React.FC<FullScreenTransactionsModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle = 'Complete transaction history',
  transactions,
  members = [],
  budgets = [],
  funds = [],
  currencySymbol,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() =>
    loadPersistedVisibleColumns(MODAL_COLUMNS, 'fullscreen_transactions')
  );
  const [viewingReceiptUrl, setViewingReceiptUrl] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const checkViewport = () => setIsMobile(window.innerWidth < 640);
    checkViewport();
    window.addEventListener('resize', checkViewport, { passive: true });
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const availableColumns = useMemo(
    () => (isMobile ? MODAL_COLUMNS.filter(c => c.id !== 'receipt') : MODAL_COLUMNS),
    [isMobile]
  );

  const filteredTransactions = useMemo(() => {
    const sorted = [...transactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    if (!searchTerm.trim()) return sorted;
    const q = searchTerm.toLowerCase();
    return sorted.filter(t => {
      const memberName =
        members.find(m => m.id === t.memberId)?.name.toLowerCase() || '';
      const payeeName = (t.payee || '').toLowerCase();
      const budgetName =
        budgets.find(b => b.id === t.budgetId)?.name.toLowerCase() || '';
      const fundName =
        funds.find(f => f.id === t.fundId)?.name.toLowerCase() || '';
      return (
        t.category.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        t.paymentMethod.toLowerCase().includes(q) ||
        t.amount.toString().includes(q) ||
        t.date.includes(q) ||
        memberName.includes(q) ||
        payeeName.includes(q) ||
        budgetName.includes(q) ||
        fundName.includes(q)
      );
    });
  }, [transactions, searchTerm, members, budgets, funds]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, isOpen, transactions]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedTransactions = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredTransactions.slice(startIdx, startIdx + PAGE_SIZE);
  }, [filteredTransactions, safeCurrentPage]);

  const stats = useMemo(() => {
    const totalIncome = filteredTransactions
      .filter(t => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = filteredTransactions
      .filter(t => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + t.amount, 0);
    return {
      totalIncome,
      totalExpense,
      net: totalIncome - totalExpense,
      count: filteredTransactions.length,
    };
  }, [filteredTransactions]);

  const isColVisible = (id: string) => {
    if (isMobile && id === 'receipt') return false;
    return visibleColumns.includes(id);
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed inset-y-0 right-0 left-0 xl:left-72 !m-0 z-[105] bg-velaza-50 dark:bg-black flex flex-col overflow-hidden shadow-2xl border-l border-velaza-200 dark:border-neutral-800"
          >
            {/* Sticky Top Header */}
            <div className="shrink-0 bg-white dark:bg-neutral-900 border-b border-velaza-200 dark:border-neutral-800 px-4 sm:px-6 lg:px-8 py-3.5">
              <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-9 h-9 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-700 dark:text-slate-300 flex items-center justify-center transition-colors shrink-0"
                    title="Close window"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-xl font-bold text-velaza-900 dark:text-white tracking-tight truncate">
                      {title}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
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

                  <ColumnSelector
                    columns={availableColumns}
                    visibleColumns={visibleColumns}
                    onChange={setVisibleColumns}
                    storageKey="fullscreen_transactions"
                  />
                </div>
              </div>
            </div>

            {/* Main Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 custom-scrollbar touch-pan-y overscroll-contain">
              <div className="max-w-7xl mx-auto space-y-4">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white dark:bg-neutral-900 p-3.5 rounded-2xl border border-velaza-200 dark:border-neutral-800">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                      Records
                    </p>
                    <p className="text-base sm:text-xl font-bold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                      {stats.count}
                    </p>
                  </div>

                  <div className="bg-emerald-50 dark:bg-emerald-950/30 p-3.5 rounded-2xl border border-emerald-200/70 dark:border-emerald-900/40">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Total Income
                    </p>
                    <p className="text-base sm:text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-0.5">
                      +{currencySymbol}
                      {stats.totalIncome.toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="bg-red-50 dark:bg-red-950/30 p-3.5 rounded-2xl border border-red-200/70 dark:border-red-900/40">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                      Total Expense
                    </p>
                    <p className="text-base sm:text-xl font-bold font-mono tabular-nums text-red-700 dark:text-red-300 mt-0.5">
                      -{currencySymbol}
                      {stats.totalExpense.toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-neutral-900 p-3.5 rounded-2xl border border-velaza-200 dark:border-neutral-800">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
                      Net Amount
                    </p>
                    <p
                      className={`text-base sm:text-xl font-bold font-mono tabular-nums mt-0.5 ${
                        stats.net < 0
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-velaza-900 dark:text-white'
                      }`}
                    >
                      {currencySymbol}
                      {Math.abs(stats.net).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                {/* Expandable Search Input */}
                {(isSearchOpen || Boolean(searchTerm)) && (
                  <div className="relative animate-fade-in">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-velaza-400" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchTerm}
                      onChange={e => setSearchTerm(e.target.value)}
                      placeholder="Search within these transactions..."
                      className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-xl text-velaza-900 dark:text-white outline-none focus:border-velaza-500 transition-colors"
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

                {/* Spacious Table View */}
                {filteredTransactions.length === 0 ? (
                  <div className="bg-white dark:bg-neutral-900 rounded-2xl p-10 text-center border border-velaza-200 dark:border-neutral-800">
                    <Receipt className="w-8 h-8 text-velaza-300 dark:text-neutral-700 mx-auto mb-2" />
                    <p className="text-sm font-bold text-velaza-700 dark:text-slate-300">
                      No transactions found
                    </p>
                  </div>
                ) : (
                  <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-sm overflow-visible">
                    <div className="overflow-x-auto touch-pan-x">
                      <table className="w-full text-xs sm:text-sm text-left border-collapse">
                        <thead className="bg-velaza-50 dark:bg-neutral-800 text-[11px] uppercase text-velaza-500 dark:text-slate-400 border-b border-velaza-200 dark:border-neutral-800">
                          <tr>
                            {visibleColumns
                              .filter(id => !(isMobile && id === 'receipt'))
                              .map(colId => {
                                switch (colId) {
                                  case 'date':
                                    return (
                                      <DraggableTableHeader
                                        key={colId}
                                        colId={colId}
                                        visibleColumns={visibleColumns}
                                        onReorderColumns={setVisibleColumns}
                                        storageKey="fullscreen_transactions"
                                        className="w-px px-3 py-3 font-bold whitespace-nowrap"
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
                                        storageKey="fullscreen_transactions"
                                        className="w-px px-3 py-3 font-bold whitespace-nowrap"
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
                                        storageKey="fullscreen_transactions"
                                        className="px-3.5 py-3 font-bold whitespace-nowrap"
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
                                        storageKey="fullscreen_transactions"
                                        className="w-px px-3 py-3 font-bold whitespace-nowrap"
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
                                        storageKey="fullscreen_transactions"
                                        className="w-px px-3 py-3 font-bold whitespace-nowrap"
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
                                        storageKey="fullscreen_transactions"
                                        className="px-3.5 py-3 font-bold whitespace-nowrap"
                                      >
                                        Fund
                                      </DraggableTableHeader>
                                    );
                                  case 'description':
                                    return (
                                      <DraggableTableHeader
                                        key={colId}
                                        colId={colId}
                                        visibleColumns={visibleColumns}
                                        onReorderColumns={setVisibleColumns}
                                        storageKey="fullscreen_transactions"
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
                                        storageKey="fullscreen_transactions"
                                        align="center"
                                        className="w-px px-3 py-3 font-bold text-center whitespace-nowrap"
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
                                        storageKey="fullscreen_transactions"
                                        align="right"
                                        className="w-px px-3 py-3 font-bold text-right whitespace-nowrap"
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
                                        storageKey="fullscreen_transactions"
                                        align="right"
                                        className="w-px px-3 py-3 font-bold text-right whitespace-nowrap"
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
                          {paginatedTransactions.map(t => {
                            const isInc = t.type === TransactionType.INCOME;
                            const partyName = isInc
                              ? members.find(m => m.id === t.memberId)?.name || 'Anonymous'
                              : t.payee || '-';
                            const fundOrBudgetName =
                              funds.find(f => f.id === t.fundId)?.name ||
                              budgets.find(b => b.id === t.budgetId)?.name ||
                              '-';

                            return (
                              <tr
                                key={t.id}
                                className="hover:bg-velaza-50 dark:hover:bg-neutral-800/50 transition-colors"
                              >
                                {visibleColumns
                                  .filter(id => !(isMobile && id === 'receipt'))
                                  .map(colId => {
                                    switch (colId) {
                                      case 'date':
                                        return (
                                          <td
                                            key={colId}
                                            className="w-px px-3 py-3 align-middle font-mono tabular-nums text-xs text-velaza-700 dark:text-slate-300 whitespace-nowrap"
                                          >
                                            <div className="inline-flex items-center gap-1.5">
                                              <Calendar className="w-3.5 h-3.5 text-velaza-400 shrink-0" />
                                              <span>{new Date(t.date).toLocaleDateString()}</span>
                                            </div>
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
                                            className="px-3.5 py-3 align-middle font-semibold text-velaza-900 dark:text-white whitespace-nowrap"
                                          >
                                            <span className="leading-snug">
                                              {partyName}
                                            </span>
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
                                            className="px-3.5 py-3 align-middle text-velaza-600 dark:text-slate-400 whitespace-nowrap text-xs"
                                          >
                                            <span>
                                              {fundOrBudgetName}
                                            </span>
                                          </td>
                                        );
                                      case 'description':
                                        return (
                                          <td
                                            key={colId}
                                            className="px-3.5 py-3 align-middle text-velaza-600 dark:text-slate-400 text-xs max-w-[260px]"
                                          >
                                            <span className="line-clamp-2 whitespace-normal break-words leading-relaxed">
                                              {t.description || '-'}
                                            </span>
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
                                                onClick={() =>
                                                  setViewingReceiptUrl(t.attachmentUrl!)
                                                }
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
                                            className={`w-px px-3 py-3 align-middle text-right font-extrabold font-mono tabular-nums whitespace-nowrap ${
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
                                            {t.attachmentUrl ? (
                                              <ActionMenu
                                                items={[
                                                  {
                                                    label: 'View Receipt',
                                                    icon: Eye,
                                                    onClick: () =>
                                                      setViewingReceiptUrl(t.attachmentUrl!),
                                                  },
                                                ]}
                                              />
                                            ) : (
                                              <span className="text-velaza-300 dark:text-neutral-700 text-xs">
                                                —
                                              </span>
                                            )}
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

                    <div className="px-4 pb-3">
                      <ListPagination
                        currentPage={safeCurrentPage}
                        totalItems={filteredTransactions.length}
                        pageSize={PAGE_SIZE}
                        onPageChange={setCurrentPage}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Receipt Preview Modal via SwipeableBottomSheet */}
      <SwipeableBottomSheet
        isOpen={Boolean(viewingReceiptUrl)}
        onClose={() => setViewingReceiptUrl(null)}
        maxWidthClass="max-w-3xl"
        zIndexClass="z-[120]"
      >
        <div className="flex items-center justify-between p-4 border-b border-velaza-100 dark:border-neutral-800">
          <h4 className="font-bold text-velaza-800 dark:text-white text-sm flex items-center gap-2">
            <Paperclip className="w-4 h-4 -rotate-45 text-velaza-600 dark:text-emerald-400" />
            <span>Attached Receipt</span>
          </h4>
          <button
            type="button"
            onClick={() => setViewingReceiptUrl(null)}
            className="inline-flex p-1.5 rounded-lg hover:bg-velaza-100 dark:hover:bg-neutral-800 text-velaza-500"
            aria-label="Close receipt preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 max-h-[75vh] overflow-auto flex items-center justify-center bg-velaza-50 dark:bg-black">
          {viewingReceiptUrl && (
            <img
              src={viewingReceiptUrl}
              alt="Attached Receipt"
              className="max-h-[68vh] w-auto object-contain rounded-lg"
            />
          )}
        </div>
      </SwipeableBottomSheet>
    </>
  );
};

export default FullScreenTransactionsModal;

