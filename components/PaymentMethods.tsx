import React, { useState, useMemo, useRef } from 'react';
import {
  PaymentMethodConfig,
  PaymentMethodIconType,
  BankAccount,
} from '../types';
import {
  Plus,
  Search,
  CreditCard,
  Banknote,
  Coins,
  Smartphone,
  QrCode,
  Landmark,
  FileCheck2,
  Wallet,
  Laptop,
  MailOpen,
  Globe,
  CircleDollarSign,
  Edit,
  Trash2,
  X,
  AlertTriangle,
  Check,
  RotateCcw,
  ChevronDown,
  Lock,
  Download,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  buildUnifiedPaymentMethods,
  DEFAULT_PAYMENT_METHODS,
  inferPaymentMethodIconType,
  findAccountForPaymentMethod,
  findAccountsForPaymentMethod,
} from '../constants';
import ViewSwitcher, { PageViewMode } from './ViewSwitcher';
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

interface PaymentMethodsProps {
  customPaymentMethods: PaymentMethodConfig[];
  deletedDefaultPaymentMethods?: string[];
  bankAccounts?: BankAccount[];
  onSavePaymentMethods: (
    methods: PaymentMethodConfig[],
    deletedDefaults?: string[]
  ) => void;
  onAssignPaymentMethodToAccount?: (
    methodName: string,
    targetAccountId: string | string[],
    oldMethodName?: string
  ) => void;
  onRenamePaymentMethodInTransactions?: (oldName: string, newName: string) => void;
}

export const PAYMENT_ICON_OPTIONS: {
  value: PaymentMethodIconType;
  label: string;
  icon: React.ElementType;
}[] = [
  { value: 'CASH', label: 'Cash Notes', icon: Banknote },
  { value: 'UPI', label: 'UPI / App', icon: Smartphone },
  { value: 'QR', label: 'QR Code', icon: QrCode },
  { value: 'BANK', label: 'Bank A/C', icon: Landmark },
  { value: 'CHECK', label: 'Check / DD', icon: FileCheck2 },
  { value: 'CARD', label: 'Card / POS', icon: CreditCard },
  { value: 'WALLET', label: 'Wallet', icon: Wallet },
  { value: 'NETBANKING', label: 'Net Banking', icon: Laptop },
  { value: 'ENVELOPE', label: 'Envelope', icon: MailOpen },
  { value: 'WIRE', label: 'Wire / Intl', icon: Globe },
  { value: 'OTHER', label: 'Other', icon: CircleDollarSign },
];

export const getPaymentMethodIcon = (iconType?: PaymentMethodIconType) => {
  switch (iconType) {
    case 'CASH':
      return Banknote;
    case 'COINS':
      return Coins;
    case 'UPI':
      return Smartphone;
    case 'QR':
      return QrCode;
    case 'BANK':
      return Landmark;
    case 'CHECK':
      return FileCheck2;
    case 'CARD':
      return CreditCard;
    case 'WALLET':
      return Wallet;
    case 'NETBANKING':
      return Laptop;
    case 'ENVELOPE':
      return MailOpen;
    case 'WIRE':
      return Globe;
    default:
      return CircleDollarSign;
  }
};

const PaymentMethods: React.FC<PaymentMethodsProps> = ({
  customPaymentMethods,
  deletedDefaultPaymentMethods = [],
  bankAccounts = [],
  onSavePaymentMethods,
  onAssignPaymentMethodToAccount,
  onRenamePaymentMethodInTransactions,
}) => {
  // View Mode: TITLE (List) | SMALL (Small Cards) | MEDIUM (Overview Cards)
  const [viewMode, setViewMode] = useState<PageViewMode>('TITLE');

  // Search State
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Add / Edit Payment Method Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PaymentMethodConfig | null>(null);
  const [methodName, setMethodName] = useState('');
  const [methodIconType, setMethodIconType] = useState<PaymentMethodIconType>('UPI');
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>([]);
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);
  const [formError, setFormError] = useState('');

  // Delete Payment Method Confirmation State
  const [deleteTarget, setDeleteTarget] = useState<PaymentMethodConfig | null>(null);

  const activeBankAccounts = useMemo(
    () => bankAccounts.filter(a => !a.isArchived),
    [bankAccounts]
  );

  // Unified Payment Methods List
  const unifiedMethods = useMemo<PaymentMethodConfig[]>(() => {
    return buildUnifiedPaymentMethods(
      customPaymentMethods,
      deletedDefaultPaymentMethods
    );
  }, [customPaymentMethods, deletedDefaultPaymentMethods]);

  // Filtered Payment Methods by Search
  const displayedMethods = useMemo(() => {
    if (!searchTerm.trim()) return unifiedMethods;
    const q = searchTerm.toLowerCase();
    return unifiedMethods.filter(m => m.name.toLowerCase().includes(q));
  }, [unifiedMethods, searchTerm]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const totalPages = Math.max(1, Math.ceil(displayedMethods.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedMethods = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * PAGE_SIZE;
    return displayedMethods.slice(startIdx, startIdx + PAGE_SIZE);
  }, [displayedMethods, safeCurrentPage]);

  // Bulk Selection & Modals
  const bulk = useBulkSelection(displayedMethods, m => m.id);
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [isBulkCreateOpen, setIsBulkCreateOpen] = useState(false);

  const handleBulkEditApply = (changes: Record<string, string>) => {
    let nextMethods = unifiedMethods.map(m => ({ ...m }));
    bulk.selectedItems.forEach(item => {
      const isCash = item.name.toLowerCase() === 'cash' || item.iconType === 'CASH';
      if (changes.iconType && !isCash) {
        nextMethods = nextMethods.map(m =>
          m.id === item.id
            ? { ...m, iconType: changes.iconType as PaymentMethodIconType }
            : m
        );
      }
      if (changes.bankAccountId !== undefined && !isCash) {
        nextMethods = nextMethods.map(m =>
          m.id === item.id
            ? { ...m, bankAccountId: changes.bankAccountId || undefined }
            : m
        );
        if (onAssignPaymentMethodToAccount) {
          onAssignPaymentMethodToAccount(
            item.name,
            changes.bankAccountId ? [changes.bankAccountId] : []
          );
        }
      }
    });
    onSavePaymentMethods(nextMethods, deletedDefaultPaymentMethods);
    bulk.clearSelection();
  };

  const handleBulkMultiCreate = (rows: Record<string, string>[]) => {
    const nextMethods = unifiedMethods.map(m => ({ ...m }));
    let nextDeleted = [...deletedDefaultPaymentMethods];

    rows.forEach((row, idx) => {
      const trimmedName = (row.name || '').trim();
      if (!trimmedName) return;
      if (nextMethods.some(m => m.name.toLowerCase() === trimmedName.toLowerCase())) {
        return;
      }
      nextDeleted = nextDeleted.filter(
        d => d.toLowerCase() !== trimmedName.toLowerCase()
      );
      const iconType =
        (row.iconType as PaymentMethodIconType) ||
        inferPaymentMethodIconType(trimmedName);
      const isCash = trimmedName.toLowerCase() === 'cash' || iconType === 'CASH';
      const cashSafe = activeBankAccounts.find(a => a.accountKind === 'CASH');
      const targetAccId = isCash ? cashSafe?.id : row.bankAccountId || undefined;

      nextMethods.push({
        id: `pm_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
        name: trimmedName,
        iconType: isCash ? 'CASH' : iconType,
        isBuiltIn: false,
        bankAccountId: targetAccId,
      });

      if (targetAccId && onAssignPaymentMethodToAccount) {
        onAssignPaymentMethodToAccount(trimmedName, [targetAccId]);
      }
    });

    onSavePaymentMethods(nextMethods, nextDeleted);
  };

  const handleBulkExportCsv = () => {
    const headers = ['Payment Method', 'Icon Type', 'Connected Bank Accounts'];
    const rows = bulk.selectedItems.map(item => {
      const connectedAccs = findAccountsForPaymentMethod(
        item.name,
        activeBankAccounts,
        item.bankAccountId
      );
      return [
        item.name,
        item.iconType || 'OTHER',
        connectedAccs.map(a => a.name).join(' | ') || 'Unlinked',
      ];
    });
    exportRowsToCsv(
      `payment_methods_selected_${new Date().toISOString().split('T')[0]}.csv`,
      headers,
      rows
    );
  };

  const handleBulkDelete = () => {
    const selectedNamesLower = new Set(
      bulk.selectedItems.map(i => i.name.toLowerCase())
    );
    const nextDeleted = [...deletedDefaultPaymentMethods];
    bulk.selectedItems.forEach(item => {
      const isBuiltInDefault = DEFAULT_PAYMENT_METHODS.some(
        d => d.name.toLowerCase() === item.name.toLowerCase()
      );
      if (
        isBuiltInDefault &&
        !nextDeleted.some(d => d.toLowerCase() === item.name.toLowerCase())
      ) {
        nextDeleted.push(item.name);
      }
    });
    const nextMethods = unifiedMethods
      .filter(m => !selectedNamesLower.has(m.name.toLowerCase()))
      .map(m => ({ ...m }));
    onSavePaymentMethods(nextMethods, nextDeleted);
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
      confirmTitle: `Remove ${bulk.selectedCount} Payment Methods?`,
      confirmMessage:
        'Selected payment methods will be removed from your active dropdown options.',
      onClick: handleBulkDelete,
    },
  ];

  const openAddModal = () => {
    setEditingItem(null);
    setMethodName('');
    setMethodIconType('UPI');
    setSelectedAccountIds([]);
    setIsAccountDropdownOpen(false);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: PaymentMethodConfig) => {
    setEditingItem(item);
    setMethodName(item.name);
    const resolvedIcon = item.iconType === 'COINS' ? 'CASH' : (item.iconType || inferPaymentMethodIconType(item.name));
    setMethodIconType(resolvedIcon);
    const connectedAccs = findAccountsForPaymentMethod(
      item.name,
      activeBankAccounts,
      item.bankAccountId
    );
    setSelectedAccountIds(connectedAccs.map(a => a.id));
    setIsAccountDropdownOpen(false);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveMethod = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = methodName.trim();
    if (!trimmedName) {
      setFormError('Please enter a payment method name.');
      return;
    }

    const duplicate = unifiedMethods.find(
      m =>
        m.name.toLowerCase() === trimmedName.toLowerCase() &&
        (!editingItem || m.name.toLowerCase() !== editingItem.name.toLowerCase())
    );
    if (duplicate) {
      setFormError(`"${trimmedName}" already exists.`);
      return;
    }

    const isCash =
      trimmedName.toLowerCase() === 'cash' || methodIconType === 'CASH';
    const cashSafeAccount = activeBankAccounts.find(a => a.accountKind === 'CASH');
    const finalAccountIds = isCash
      ? cashSafeAccount
        ? [cashSafeAccount.id]
        : []
      : selectedAccountIds.filter(id => {
          const acc = activeBankAccounts.find(a => a.id === id);
          return acc && acc.accountKind !== 'CASH';
        });

    let nextMethods: PaymentMethodConfig[] = unifiedMethods.map(m => ({
      id: m.id,
      name: m.name,
      iconType: m.iconType,
      isBuiltIn: m.isBuiltIn,
      bankAccountId: m.bankAccountId,
    }));

    let nextDeleted = deletedDefaultPaymentMethods.filter(
      d => d.toLowerCase() !== trimmedName.toLowerCase()
    );

    const newConfig: PaymentMethodConfig = {
      id: editingItem?.id || `pm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      iconType: isCash ? 'CASH' : methodIconType,
      isBuiltIn: editingItem?.isBuiltIn ?? false,
      bankAccountId: finalAccountIds[0] || undefined,
    };

    if (editingItem) {
      const oldName = editingItem.name;
      const wasBuiltInDefault = DEFAULT_PAYMENT_METHODS.some(
        d => d.name.toLowerCase() === oldName.toLowerCase()
      );
      if (wasBuiltInDefault && oldName.toLowerCase() !== trimmedName.toLowerCase()) {
        if (!nextDeleted.some(d => d.toLowerCase() === oldName.toLowerCase())) {
          nextDeleted.push(oldName);
        }
      }

      nextMethods = nextMethods.map(m =>
        m.name.toLowerCase() === oldName.toLowerCase() ? newConfig : m
      );

      if (oldName !== trimmedName && onRenamePaymentMethodInTransactions) {
        onRenamePaymentMethodInTransactions(oldName, trimmedName);
      }

      if (onAssignPaymentMethodToAccount) {
        onAssignPaymentMethodToAccount(trimmedName, finalAccountIds, oldName);
      }
    } else {
      nextMethods.push(newConfig);
      if (onAssignPaymentMethodToAccount) {
        onAssignPaymentMethodToAccount(trimmedName, finalAccountIds);
      }
    }

    onSavePaymentMethods(nextMethods, nextDeleted);
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const targetName = deleteTarget.name;
    const isBuiltInDefault = DEFAULT_PAYMENT_METHODS.some(
      d => d.name.toLowerCase() === targetName.toLowerCase()
    );

    const nextDeleted = [...deletedDefaultPaymentMethods];
    if (
      isBuiltInDefault &&
      !nextDeleted.some(d => d.toLowerCase() === targetName.toLowerCase())
    ) {
      nextDeleted.push(targetName);
    }

    const nextMethods: PaymentMethodConfig[] = unifiedMethods
      .filter(m => m.name.toLowerCase() !== targetName.toLowerCase())
      .map(m => ({
        id: m.id,
        name: m.name,
        iconType: m.iconType,
        isBuiltIn: m.isBuiltIn,
      }));

    onSavePaymentMethods(nextMethods, nextDeleted);
    setDeleteTarget(null);
  };

  const handleRestoreDefaults = () => {
    const existingNames = new Set(unifiedMethods.map(m => m.name.toLowerCase()));
    const restored: PaymentMethodConfig[] = unifiedMethods.map(m => ({
      id: m.id,
      name: m.name,
      iconType: m.iconType,
      isBuiltIn: m.isBuiltIn,
    }));

    DEFAULT_PAYMENT_METHODS.forEach(def => {
      if (!existingNames.has(def.name.toLowerCase())) {
        restored.push({ ...def });
      }
    });

    onSavePaymentMethods(restored, []);
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-20">
      {/* Simple Header: Title Only on left, Search Icon + ViewSwitcher + Add Method on right */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            Payment Methods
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
            title="Search payment methods"
            aria-label="Search payment methods"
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

          {deletedDefaultPaymentMethods.length > 0 && (
            <button
              type="button"
              onClick={handleRestoreDefaults}
              title="Restore default payment methods"
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-semibold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Defaults</span>
            </button>
          )}

          <ViewSwitcher viewMode={viewMode} onChange={setViewMode} />

          <BulkToolbarControls
            totalCount={displayedMethods.length}
            selectedCount={bulk.selectedCount}
            allSelected={bulk.allSelected}
            isSelectionMode={bulk.isSelectionMode}
            onToggleSelectAll={bulk.toggleSelectAll}
            onClearSelection={bulk.clearSelection}
          />

          <button
            type="button"
            onClick={openAddModal}
            className="hidden sm:inline-flex items-center gap-1.5 bg-velaza-800 dark:bg-emerald-600 text-white px-3.5 py-2 rounded-xl hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-all shadow-sm font-semibold text-xs whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Method</span>
          </button>

          <MobileHeaderMenu
            extraItems={
              deletedDefaultPaymentMethods.length > 0
                ? [
                    {
                      id: 'restore-defaults',
                      label: `Restore Default Methods (${deletedDefaultPaymentMethods.length})`,
                      icon: RotateCcw,
                      onClick: handleRestoreDefaults,
                    },
                  ]
                : []
            }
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
                placeholder="Search payment method..."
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

      {/* Empty State */}
      {displayedMethods.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 flex items-center justify-center mx-auto mb-3">
            <CreditCard className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-velaza-900 dark:text-white">
            No Payment Methods Found
          </h3>
          <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Add a payment method to show in the Add Income and Add Expense dropdown.
          </p>
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Method</span>
            </button>
            {deletedDefaultPaymentMethods.length > 0 && (
              <button
                type="button"
                onClick={handleRestoreDefaults}
                className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors"
              >
                Restore Defaults
              </button>
            )}
          </div>
        </div>
      ) : (
        <div>
          {viewMode === 'TITLE' ? (
            /* 1. SIMPLE LIST VIEW ('TITLE') */
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 divide-y divide-velaza-100 dark:divide-neutral-800 overflow-hidden">
              {paginatedMethods.map(item => {
                const Icon = getPaymentMethodIcon(item.iconType);
                const connectedAccs = findAccountsForPaymentMethod(
                  item.name,
                  activeBankAccounts,
                  item.bankAccountId
                );
                const isSelected = bulk.isSelected(item.id);
                const selProps = bulk.getItemSelectionProps(item.id);
                return (
                  <div
                    key={item.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      openEditModal(item);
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
                        onChange={() => bulk.toggleOne(item.id)}
                        isSelectionMode={bulk.isSelectionMode}
                        ariaLabel={`Select ${item.name}`}
                      />
                      <div className="w-10 h-10 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white line-clamp-1 leading-snug">
                          {item.name}
                        </p>
                        {connectedAccs.length > 0 ? (
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 truncate mt-0.5">
                            Connected to: {connectedAccs.map(a => a.name).join(' · ')}
                          </p>
                        ) : (
                          <p className="text-[11px] text-velaza-400 dark:text-slate-500 truncate mt-0.5">
                            Not connected to a bank/cash account
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={e => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        title="Edit payment method"
                        className="p-2 rounded-xl text-velaza-500 hover:text-velaza-900 dark:text-slate-400 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="Remove payment method"
                        className="p-2 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : viewMode === 'SMALL' ? (
            /* 2. SMALL CARD VIEW ('SMALL') */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {paginatedMethods.map(item => {
                const Icon = getPaymentMethodIcon(item.iconType);
                const connectedAccs = findAccountsForPaymentMethod(
                  item.name,
                  activeBankAccounts,
                  item.bankAccountId
                );
                const isSelected = bulk.isSelected(item.id);
                const selProps = bulk.getItemSelectionProps(item.id);
                return (
                  <div
                    key={item.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      openEditModal(item);
                    }}
                    className={`bg-white dark:bg-neutral-900 rounded-2xl p-4 border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(item.id)}
                        isSelectionMode={bulk.isSelectionMode}
                        ariaLabel={`Select ${item.name}`}
                      />
                      <div className="w-10 h-10 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-velaza-900 dark:text-white line-clamp-1 leading-snug">
                          {item.name}
                        </h3>
                        {connectedAccs.length > 0 && (
                          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 truncate mt-0.5">
                            {connectedAccs.map(a => a.name).join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={e => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        title="Edit payment method"
                        className="p-1.5 rounded-lg text-velaza-500 hover:text-velaza-900 dark:text-slate-400 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="Remove payment method"
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* 3. OVERVIEW CARD VIEW ('MEDIUM') */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {paginatedMethods.map(item => {
                const Icon = getPaymentMethodIcon(item.iconType);
                const connectedAccs = findAccountsForPaymentMethod(
                  item.name,
                  activeBankAccounts,
                  item.bankAccountId
                );
                const isSelected = bulk.isSelected(item.id);
                const selProps = bulk.getItemSelectionProps(item.id);
                return (
                  <div
                    key={item.id}
                    onTouchStart={selProps.onTouchStart}
                    onTouchMove={selProps.onTouchMove}
                    onTouchEnd={selProps.onTouchEnd}
                    onClick={e => {
                      if (selProps.handleRowClick(e)) return;
                      openEditModal(item);
                    }}
                    className={`bg-white dark:bg-neutral-900 rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer flex items-center justify-between gap-3.5 ${
                      isSelected
                        ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20'
                        : 'border-velaza-200 dark:border-neutral-800 hover:border-velaza-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BulkCheckbox
                        checked={isSelected}
                        onChange={() => bulk.toggleOne(item.id)}
                        isSelectionMode={bulk.isSelectionMode}
                        ariaLabel={`Select ${item.name}`}
                      />
                      <div className="w-12 h-12 rounded-2xl bg-velaza-800 text-white dark:bg-emerald-600 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-velaza-900 dark:text-white line-clamp-1 leading-snug">
                          {item.name}
                        </h3>
                        {connectedAccs.length > 0 ? (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {connectedAccs.map(acc => (
                              <span
                                key={acc.id}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold"
                              >
                                <Landmark className="w-3 h-3" />
                                <span className="truncate max-w-[160px]">{acc.name}</span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-velaza-400 dark:text-slate-500 block mt-0.5">
                            No bank account linked
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1.5 shrink-0"
                      onClick={e => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        title="Edit payment method"
                        className="p-2 rounded-xl text-velaza-500 hover:text-velaza-900 dark:text-slate-400 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800 transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="Remove payment method"
                        className="p-2 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <ListPagination
            currentPage={safeCurrentPage}
            totalItems={displayedMethods.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* Create / Edit Payment Method Modal */}
      <SwipeableBottomSheet
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        maxWidthClass="sm:max-w-md"
        zIndexClass="z-[90]"
      >
        <div className="p-5 sm:p-6 flex-1 min-h-0 sm:max-h-[85vh] overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
              {editingItem ? 'Edit Payment Method' : 'Create Payment Method'}
            </h3>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="inline-flex p-1.5 rounded-xl text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="mb-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-semibold text-red-600 dark:text-red-400">
              {formError}
            </div>
          )}

          <form onSubmit={handleSaveMethod} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                Method Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={methodName}
                onChange={e => {
                  setMethodName(e.target.value);
                  setFormError('');
                  if (!editingItem) {
                    setMethodIconType(inferPaymentMethodIconType(e.target.value));
                  }
                }}
                placeholder="e.g., Cash, UPI, Bank Transfer, QR Code..."
                className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500"
              />
            </div>

            {/* Connected Bank / Cash Accounts (Cash -> Cash Safe only; Non-Cash -> Multi-Bank) */}
            {activeBankAccounts.length > 0 && (() => {
              const isCashMethod =
                methodName.trim().toLowerCase() === 'cash' ||
                methodIconType === 'CASH';
              const cashAccount = activeBankAccounts.find(a => a.accountKind === 'CASH');
              const bankOnlyAccounts = activeBankAccounts.filter(a => a.accountKind !== 'CASH');

              if (isCashMethod) {
                return (
                  <div>
                    <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                      Connected Cash Account (Locked to Cash Safe)
                    </label>
                    <div className="w-full px-3.5 py-2.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BankLogo bankCode="CASH" accountKind="CASH" size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-bold">
                            {cashAccount?.name || 'Cash in Hand (Church Safe)'}
                          </p>
                          <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                            Cash is exclusively connected to the Cash Safe
                          </p>
                        </div>
                      </div>
                      <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    </div>
                  </div>
                );
              }

              return (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 uppercase tracking-wider">
                      Connected Bank Accounts (Multi-Bank Allowed)
                    </label>
                    <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {selectedAccountIds.length} connected
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar pr-0.5">
                    {bankOnlyAccounts.length === 0 ? (
                      <p className="text-xs text-velaza-400 dark:text-slate-500 py-2">
                        No bank accounts available yet.
                      </p>
                    ) : (
                      bankOnlyAccounts.map(acc => {
                        const isSelected = selectedAccountIds.includes(acc.id);
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              setSelectedAccountIds(prev =>
                                prev.includes(acc.id)
                                  ? prev.filter(id => id !== acc.id)
                                  : [...prev, acc.id]
                              );
                            }}
                            className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-all ${
                              isSelected
                                ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-xs'
                                : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-800 dark:text-slate-200 hover:border-velaza-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <BankLogo bankCode={acc.bankCode} accountKind="BANK" size="sm" />
                              <div className="min-w-0">
                                <p className="truncate font-bold">{acc.name}</p>
                                <p
                                  className={`text-[10px] truncate ${
                                    isSelected
                                      ? 'text-velaza-200 dark:text-emerald-100'
                                      : 'text-velaza-400 dark:text-slate-400'
                                  }`}
                                >
                                  {acc.bankName}
                                </p>
                              </div>
                            </div>
                            {isSelected && <Check className="w-4 h-4 shrink-0" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })()}

            <div>
              <label className="block text-[11px] font-bold text-velaza-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                Select Icon
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {PAYMENT_ICON_OPTIONS.map(opt => {
                  const Icon = opt.icon;
                  const selected = methodIconType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMethodIconType(opt.value)}
                      className={`py-2.5 px-1.5 rounded-xl border text-[11px] font-semibold flex flex-col items-center justify-center gap-1 transition-all ${
                        selected
                          ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-xs'
                          : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 hover:border-velaza-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="truncate max-w-full">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              {editingItem && (
                <button
                  type="button"
                  onClick={() => {
                    const target = editingItem;
                    setIsModalOpen(false);
                    setDeleteTarget(target);
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-xs font-bold hover:bg-red-100 transition-colors flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove</span>
                </button>
              )}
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
                <span>{editingItem ? 'Save' : 'Add Method'}</span>
              </button>
            </div>
          </form>
        </div>
      </SwipeableBottomSheet>

      {/* Delete / Remove Payment Method Confirmation Modal */}
      <SwipeableBottomSheet
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[95]"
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
                "{deleteTarget.name}" will be removed from your payment methods list.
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
                onClick={handleConfirmDelete}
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
          onClick={openAddModal}
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xl shadow-velaza-900/40 ring-4 ring-white/85 dark:ring-neutral-900/90 transition-colors"
          title="Add Payment Method"
          aria-label="Add Payment Method"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </motion.button>
      </div>

      {/* Floating Bulk Action Bar & Modals */}
      <BulkActionBar
        selectedCount={bulk.selectedCount}
        totalCount={displayedMethods.length}
        allSelected={bulk.allSelected}
        itemLabel="method"
        pluralLabel="methods"
        onSelectAll={bulk.selectAll}
        onClearSelection={bulk.clearSelection}
        actions={bulkActions}
      />

      <BulkEditModal
        isOpen={isBulkEditOpen}
        onClose={() => setIsBulkEditOpen(false)}
        title={`Bulk Edit ${bulk.selectedCount} Payment Methods`}
        subtitle="Connect selected non-cash payment methods to a Bank Account or update their icon."
        selectedCount={bulk.selectedCount}
        fields={[
          {
            key: 'bankAccountId',
            label: 'Connected Bank Account',
            type: 'select',
            options: [
              { value: '', label: 'None (Disconnect from Bank Account)' },
              ...activeBankAccounts
                .filter(a => a.accountKind !== 'CASH')
                .map(a => ({ value: a.id, label: a.name })),
            ],
          },
          {
            key: 'iconType',
            label: 'Icon Style',
            type: 'select',
            options: PAYMENT_ICON_OPTIONS.map(o => ({
              value: o.value,
              label: o.label,
            })),
          },
        ]}
        onApply={handleBulkEditApply}
      />

      <BulkMultiCreateModal
        isOpen={isBulkCreateOpen}
        onClose={() => setIsBulkCreateOpen(false)}
        title="Multi-Row Rapid Payment Method Entry"
        subtitle="Add multiple payment methods and link them to bank accounts at once"
        submitLabel="Add Payment Methods"
        initialRowCount={3}
        columns={[
          {
            key: 'name',
            label: 'Method Name',
            type: 'text',
            placeholder: 'e.g. Google Pay, PhonePe, NEFT',
            required: true,
          },
          {
            key: 'iconType',
            label: 'Icon Type',
            type: 'select',
            defaultValue: 'UPI',
            options: PAYMENT_ICON_OPTIONS.map(o => ({
              value: o.value,
              label: o.label,
            })),
          },
          {
            key: 'bankAccountId',
            label: 'Connected Bank Account',
            type: 'select',
            defaultValue: '',
            options: [
              { value: '', label: 'Unlinked' },
              ...activeBankAccounts
                .filter(a => a.accountKind !== 'CASH')
                .map(a => ({ value: a.id, label: a.name })),
            ],
          },
        ]}
        onSubmit={handleBulkMultiCreate}
      />
    </div>
  );
};

export default PaymentMethods;
