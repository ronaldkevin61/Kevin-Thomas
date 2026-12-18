import {
  Member,
  Transaction,
  Budget,
  Fund,
  BankAccount,
  BankCode,
  IncomeCategory,
  ExpenseCategory,
  TransactionType,
  PaymentMethod,
  PaymentMethodConfig,
  PaymentMethodIconType,
} from './types';

export const INITIAL_MEMBERS: Member[] = [];
export const INITIAL_TRANSACTIONS: Transaction[] = [];
export const INITIAL_BUDGETS: Budget[] = [];

export const DEFAULT_FUNDS: Fund[] = [
  {
    id: 'fund_general',
    name: 'General Fund',
    description: 'Primary operating fund for tithes, offerings, and day-to-day ministry expenses.',
    color: 'emerald',
    connectedCategories: [
      IncomeCategory.TITHE,
      IncomeCategory.OFFERING,
      IncomeCategory.LOOSE_OFFERING,
      IncomeCategory.DONATION,
      IncomeCategory.OTHER,
      ExpenseCategory.SALARY,
      ExpenseCategory.UTILITIES,
      ExpenseCategory.MAINTENANCE,
      ExpenseCategory.ADMIN,
    ],
    isDefault: true,
    isTaxDeductible: true,
  },
  {
    id: 'fund_missions',
    name: 'Missions & Outreach',
    description: 'Restricted fund supporting local evangelism, missionaries, and community outreach.',
    color: 'amber',
    connectedCategories: [
      IncomeCategory.CHARITY,
      IncomeCategory.FUNDRAISING,
      ExpenseCategory.CHARITY,
      ExpenseCategory.EVENTS,
    ],
    isDefault: false,
    isTaxDeductible: true,
  },
  {
    id: 'fund_building',
    name: 'Building & Sanctuary Fund',
    description: 'Dedicated capital fund for church construction, renovation, and property upkeep.',
    color: 'blue',
    connectedCategories: [],
    isDefault: false,
    isTaxDeductible: true,
  },
  {
    id: 'fund_benevolence',
    name: 'Benevolence & Charity',
    description: 'Compassion fund assisting families in need, medical aid, and emergency relief.',
    color: 'purple',
    connectedCategories: [],
    isDefault: false,
    isTaxDeductible: false,
  },
];

export const ensureFundsHaveCategories = (funds: Fund[]): Fund[] => {
  const anyHasCategories = funds.some(
    f => Array.isArray(f.connectedCategories) && f.connectedCategories.length > 0
  );
  if (anyHasCategories) {
    return funds.map(f => ({
      ...f,
      connectedCategories: f.connectedCategories || [],
    }));
  }
  return funds.map(f => {
    const matchedDefault = DEFAULT_FUNDS.find(
      df => df.id === f.id || df.name.toLowerCase() === f.name.toLowerCase()
    );
    if (matchedDefault) {
      return {
        ...f,
        connectedCategories: [...(matchedDefault.connectedCategories || [])],
      };
    }
    return {
      ...f,
      connectedCategories: f.connectedCategories || [],
    };
  });
};

export const findFundForCategory = (
  categoryName: string,
  funds: Fund[],
  fallbackFundId?: string
): Fund | undefined => {
  const hydratedFunds = ensureFundsHaveCategories(funds);
  if (!categoryName) {
    if (fallbackFundId) {
      return hydratedFunds.find(f => f.id === fallbackFundId && !f.isArchived);
    }
    return undefined;
  }
  const normalized = categoryName.trim().toLowerCase();
  const activeFunds = hydratedFunds.filter(f => !f.isArchived);

  const connectedMatch = activeFunds.find(f =>
    (f.connectedCategories || []).some(c => c.trim().toLowerCase() === normalized)
  );
  if (connectedMatch) return connectedMatch;

  const archivedMatch = hydratedFunds.find(f =>
    (f.connectedCategories || []).some(c => c.trim().toLowerCase() === normalized)
  );
  if (archivedMatch) return archivedMatch;

  if (fallbackFundId) {
    const legacyMatch = hydratedFunds.find(f => f.id === fallbackFundId);
    if (legacyMatch) return legacyMatch;
  }

  return undefined;
};

export const FUND_COLOR_PALETTE = [
  {
    id: 'emerald',
    label: 'Emerald',
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-600 dark:bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-900/50',
    iconBg: 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400',
  },
  {
    id: 'blue',
    label: 'Sapphire',
    dot: 'bg-blue-500',
    bar: 'bg-blue-600 dark:bg-blue-500',
    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200/80 dark:border-blue-900/50',
    iconBg: 'bg-blue-100/80 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400',
  },
  {
    id: 'amber',
    label: 'Amber',
    dot: 'bg-amber-500',
    bar: 'bg-amber-500 dark:bg-amber-400',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/50',
    iconBg: 'bg-amber-100/80 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400',
  },
  {
    id: 'purple',
    label: 'Violet',
    dot: 'bg-purple-500',
    bar: 'bg-purple-600 dark:bg-purple-500',
    badge: 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200/80 dark:border-purple-900/50',
    iconBg: 'bg-purple-100/80 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400',
  },
  {
    id: 'rose',
    label: 'Crimson',
    dot: 'bg-rose-500',
    bar: 'bg-rose-600 dark:bg-rose-500',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-900/50',
    iconBg: 'bg-rose-100/80 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400',
  },
  {
    id: 'teal',
    label: 'Teal',
    dot: 'bg-teal-500',
    bar: 'bg-teal-600 dark:bg-teal-500',
    badge: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300 border-teal-200/80 dark:border-teal-900/50',
    iconBg: 'bg-teal-100/80 text-teal-700 dark:bg-teal-950/60 dark:text-teal-400',
  },
];

export const getFundColorPreset = (colorId?: string) => {
  return FUND_COLOR_PALETTE.find(c => c.id === colorId) || FUND_COLOR_PALETTE[0];
};

export interface IndianBankDirectoryEntry {
  code: BankCode;
  shortName: string;
  name: string;
  domain?: string;
  ifscPrefix: string;
  upiHandle: string;
  bgClass: string;
  badgeClass: string;
  accentColor: string;
}

export const INDIAN_BANKS: IndianBankDirectoryEntry[] = [
  {
    code: 'SBI',
    shortName: 'SBI',
    name: 'State Bank of India',
    domain: 'sbi.co.in',
    ifscPrefix: 'SBIN0',
    upiHandle: '@sbi',
    bgClass: 'bg-[#280071] text-white',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900/60',
    accentColor: '#00a9e0',
  },
  {
    code: 'HDFC',
    shortName: 'HDFC',
    name: 'HDFC Bank',
    domain: 'hdfcbank.com',
    ifscPrefix: 'HDFC0',
    upiHandle: '@hdfcbank',
    bgClass: 'bg-[#004c8f] text-white',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-900/60',
    accentColor: '#ed232a',
  },
  {
    code: 'ICICI',
    shortName: 'ICICI',
    name: 'ICICI Bank',
    domain: 'icicibank.com',
    ifscPrefix: 'ICIC0',
    upiHandle: '@icici',
    bgClass: 'bg-[#f58220] text-white',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-900/60',
    accentColor: '#b02a30',
  },
  {
    code: 'FEDERAL',
    shortName: 'FED',
    name: 'Federal Bank',
    domain: 'federalbank.co.in',
    ifscPrefix: 'FDRL0',
    upiHandle: '@federal',
    bgClass: 'bg-[#004a8f] text-white',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-900/60',
    accentColor: '#fdb913',
  },
  {
    code: 'INDIAN',
    shortName: 'IB',
    name: 'Indian Bank',
    domain: 'indianbank.in',
    ifscPrefix: 'IDIB0',
    upiHandle: '@indianbank',
    bgClass: 'bg-[#003399] text-white',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/60',
    accentColor: '#ffcc00',
  },
  {
    code: 'AXIS',
    shortName: 'AXIS',
    name: 'Axis Bank',
    domain: 'axisbank.com',
    ifscPrefix: 'UTIB0',
    upiHandle: '@axisbank',
    bgClass: 'bg-[#97144d] text-white',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900/60',
    accentColor: '#97144d',
  },
  {
    code: 'CANARA',
    shortName: 'CNRB',
    name: 'Canara Bank',
    domain: 'canarabank.com',
    ifscPrefix: 'CNRB0',
    upiHandle: '@cnrb',
    bgClass: 'bg-[#0091da] text-white',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-900/60',
    accentColor: '#ffc72c',
  },
  {
    code: 'KOTAK',
    shortName: 'KMB',
    name: 'Kotak Mahindra Bank',
    domain: 'kotak.com',
    ifscPrefix: 'KKBK0',
    upiHandle: '@kotak',
    bgClass: 'bg-[#003366] text-white',
    badgeClass: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/60',
    accentColor: '#ed1c24',
  },
  {
    code: 'BOB',
    shortName: 'BOB',
    name: 'Bank of Baroda',
    domain: 'bankofbaroda.in',
    ifscPrefix: 'BARB0',
    upiHandle: '@barodampay',
    bgClass: 'bg-[#f26522] text-white',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-900/60',
    accentColor: '#f26522',
  },
  {
    code: 'PNB',
    shortName: 'PNB',
    name: 'Punjab National Bank',
    domain: 'pnbindia.in',
    ifscPrefix: 'PUNB0',
    upiHandle: '@pnb',
    bgClass: 'bg-[#a20a3a] text-white',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900/60',
    accentColor: '#fbaf17',
  },
  {
    code: 'UNION',
    shortName: 'UBI',
    name: 'Union Bank of India',
    domain: 'unionbankofindia.co.in',
    ifscPrefix: 'UBIN0',
    upiHandle: '@uboi',
    bgClass: 'bg-[#e31837] text-white',
    badgeClass: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/60',
    accentColor: '#004b87',
  },
  {
    code: 'SIB',
    shortName: 'SIB',
    name: 'South Indian Bank',
    domain: 'southindianbank.com',
    ifscPrefix: 'SIBL0',
    upiHandle: '@sib',
    bgClass: 'bg-[#8c1d40] text-white',
    badgeClass: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/60',
    accentColor: '#8c1d40',
  },
  {
    code: 'CSB',
    shortName: 'CSB',
    name: 'CSB Bank',
    domain: 'csb.co.in',
    ifscPrefix: 'CSBK0',
    upiHandle: '@csbpay',
    bgClass: 'bg-[#b45309] text-white',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/60',
    accentColor: '#b45309',
  },
  {
    code: 'IDFC',
    shortName: 'IDFC',
    name: 'IDFC First Bank',
    domain: 'idfcfirstbank.com',
    ifscPrefix: 'IDFB0',
    upiHandle: '@idfcbank',
    bgClass: 'bg-[#9d1d27] text-white',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900/60',
    accentColor: '#9d1d27',
  },
  {
    code: 'YES',
    shortName: 'YES',
    name: 'Yes Bank',
    domain: 'yesbank.in',
    ifscPrefix: 'YESB0',
    upiHandle: '@yesbank',
    bgClass: 'bg-[#002e6e] text-white',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-900/60',
    accentColor: '#ed1c24',
  },
  {
    code: 'CUSTOM',
    shortName: 'BANK',
    name: 'Other / Cooperative Bank',
    ifscPrefix: '',
    upiHandle: '@upi',
    bgClass: 'bg-velaza-800 text-white dark:bg-emerald-700',
    badgeClass: 'bg-velaza-100 text-velaza-800 border-velaza-200 dark:bg-neutral-800 dark:text-slate-300 dark:border-neutral-700',
    accentColor: '#44403c',
  },
];

export const getIndianBankMeta = (code?: BankCode): IndianBankDirectoryEntry => {
  if (code === 'CASH') {
    return {
      code: 'CASH',
      shortName: 'CASH',
      name: 'Cash Vault / Safe',
      ifscPrefix: '',
      upiHandle: '',
      bgClass: 'bg-emerald-600 text-white',
      badgeClass:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/60',
      accentColor: '#059669',
    };
  }
  return (
    INDIAN_BANKS.find(b => b.code === code) ||
    INDIAN_BANKS.find(b => b.code === 'CUSTOM')!
  );
};

export const DEFAULT_BANK_ACCOUNTS: BankAccount[] = [
  {
    id: 'acc_cash_hand',
    name: 'Cash in Hand (Church Safe)',
    accountKind: 'CASH',
    bankCode: 'CASH',
    bankName: 'Church Cash Safe',
    accountType: 'CASH',
    openingBalance: 0,
    connectedPaymentMethods: [PaymentMethod.CASH],
    color: 'emerald',
    isDefault: false,
  },
  {
    id: 'acc_main_bank',
    name: 'Main Church Bank Account',
    accountKind: 'BANK',
    bankCode: 'SBI',
    bankName: 'State Bank of India',
    accountType: 'SAVINGS',
    openingBalance: 0,
    connectedPaymentMethods: [
      PaymentMethod.UPI,
      PaymentMethod.BANK_TRANSFER,
      PaymentMethod.CHECK,
    ],
    color: 'blue',
    isDefault: true,
  },
];

export const ensureAccountsHavePaymentMethods = (
  accounts: BankAccount[]
): BankAccount[] => {
  const anyHasMethods = accounts.some(
    a => Array.isArray(a.connectedPaymentMethods) && a.connectedPaymentMethods.length > 0
  );
  if (anyHasMethods) {
    return accounts.map(a => ({
      ...a,
      connectedPaymentMethods: a.connectedPaymentMethods || [],
    }));
  }
  return accounts.map(a => {
    const matchedDefault = DEFAULT_BANK_ACCOUNTS.find(
      da => da.id === a.id || da.name.toLowerCase() === a.name.toLowerCase()
    );
    if (matchedDefault) {
      return {
        ...a,
        connectedPaymentMethods: [...(matchedDefault.connectedPaymentMethods || [])],
      };
    }
    return {
      ...a,
      connectedPaymentMethods: a.connectedPaymentMethods || [],
    };
  });
};

export const findAccountForPaymentMethod = (
  paymentMethodName: string,
  accounts: BankAccount[],
  fallbackAccountId?: string
): BankAccount | undefined => {
  const hydrated = ensureAccountsHavePaymentMethods(accounts);
  if (fallbackAccountId) {
    const direct = hydrated.find(a => a.id === fallbackAccountId && !a.isArchived);
    if (direct) return direct;
  }
  if (!paymentMethodName) return undefined;
  const normalized = paymentMethodName.trim().toLowerCase();
  const activeAccounts = hydrated.filter(a => !a.isArchived);

  // If method is Cash, prefer Cash account first
  if (normalized === 'cash') {
    const cashAcc = activeAccounts.find(a => a.accountKind === 'CASH');
    if (cashAcc) return cashAcc;
  }

  const connectedMatch = activeAccounts.find(a =>
    (a.connectedPaymentMethods || []).some(
      pm => pm.trim().toLowerCase() === normalized
    )
  );
  if (connectedMatch) return connectedMatch;

  const archivedMatch = hydrated.find(a =>
    (a.connectedPaymentMethods || []).some(
      pm => pm.trim().toLowerCase() === normalized
    )
  );
  if (archivedMatch) return archivedMatch;

  return undefined;
};

export const findAccountsForPaymentMethod = (
  paymentMethodName: string,
  accounts: BankAccount[],
  fallbackAccountId?: string
): BankAccount[] => {
  const hydrated = ensureAccountsHavePaymentMethods(accounts);
  const activeAccounts = hydrated.filter(a => !a.isArchived);
  if (!paymentMethodName) return [];
  const normalized = paymentMethodName.trim().toLowerCase();

  // Cash payment method is exclusively connected to Cash account(s)
  if (normalized === 'cash') {
    const cashAccounts = activeAccounts.filter(
      a =>
        a.accountKind === 'CASH' &&
        (a.connectedPaymentMethods || []).some(
          pm => pm.trim().toLowerCase() === 'cash'
        )
    );
    if (cashAccounts.length > 0) return [cashAccounts[0]];
    const fallbackCash = activeAccounts.find(a => a.accountKind === 'CASH');
    return fallbackCash ? [fallbackCash] : [];
  }

  // Non-cash payment methods can be connected to multiple Bank Accounts (never Cash Safe)
  const matchedBanks = activeAccounts.filter(
    a =>
      a.accountKind === 'BANK' &&
      (a.connectedPaymentMethods || []).some(
        pm => pm.trim().toLowerCase() === normalized
      )
  );
  if (matchedBanks.length > 0) return matchedBanks;

  if (fallbackAccountId) {
    const direct = activeAccounts.find(
      a => a.id === fallbackAccountId && a.accountKind === 'BANK'
    );
    if (direct) return [direct];
  }

  return [];
};

/**
 * Multi-Account Smart Routing:
 * 1. If the transaction has an explicit `bankAccountId`, use it.
 * 2. If the Payment Method is Cash or connected to a CASH account (Cash -> Cash in Hand Safe),
 *    route to that Cash Safe first until deposited to a bank.
 * 3. For non-cash payments (UPI, Bank Transfer, Check, etc.), check the transaction's
 *    Category -> Fund. If that Fund has a linked `bankAccountId` (e.g. General Fund -> Bank A/C 1,
 *    Missions Fund -> Bank A/C 2), route to that Fund's designated Bank Account!
 * 4. Otherwise, fall back to the Payment Method's connected Bank Account.
 */
export const resolveTransactionBankAccount = (
  tx: Pick<Transaction, 'category' | 'paymentMethod' | 'fundId' | 'bankAccountId'>,
  accounts: BankAccount[],
  funds: Fund[]
): BankAccount | undefined => {
  const hydratedAccounts = ensureAccountsHavePaymentMethods(accounts);
  const activeAccounts = hydratedAccounts.filter(a => !a.isArchived);

  if (tx.bankAccountId) {
    const direct =
      activeAccounts.find(a => a.id === tx.bankAccountId) ||
      hydratedAccounts.find(a => a.id === tx.bankAccountId);
    if (direct) return direct;
  }

  const pmAccount = findAccountForPaymentMethod(tx.paymentMethod, hydratedAccounts);

  // If paid via Cash (routed to a CASH safe), keep in Cash Safe first (Cash Safe holds cash for all Funds)
  if (
    (tx.paymentMethod || '').trim().toLowerCase() === 'cash' ||
    (pmAccount && pmAccount.accountKind === 'CASH')
  ) {
    const cashSafe =
      (pmAccount && pmAccount.accountKind === 'CASH' ? pmAccount : undefined) ||
      activeAccounts.find(a => a.accountKind === 'CASH');
    if (cashSafe) return cashSafe;
  }

  // Check if the transaction's Fund has a designated Bank Account
  const matchedFund = findFundForCategory(tx.category, funds, tx.fundId);
  if (matchedFund?.bankAccountId) {
    const fundBank =
      activeAccounts.find(a => a.id === matchedFund.bankAccountId) ||
      hydratedAccounts.find(a => a.id === matchedFund.bankAccountId);
    if (fundBank) return fundBank;
  }

  return pmAccount;
};

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: 'builtin-pm-cash',
    name: PaymentMethod.CASH,
    iconType: 'CASH',
    isBuiltIn: true,
  },
  {
    id: 'builtin-pm-upi',
    name: PaymentMethod.UPI,
    iconType: 'UPI',
    isBuiltIn: true,
  },
  {
    id: 'builtin-pm-bank',
    name: PaymentMethod.BANK_TRANSFER,
    iconType: 'BANK',
    isBuiltIn: true,
  },
  {
    id: 'builtin-pm-check',
    name: PaymentMethod.CHECK,
    iconType: 'CHECK',
    isBuiltIn: true,
  },
];

export const inferPaymentMethodIconType = (name: string): PaymentMethodIconType => {
  const lower = name.toLowerCase();
  if (lower.includes('cash') || lower.includes('coin') || lower.includes('loose')) return 'CASH';
  if (lower.includes('qr') || lower.includes('scan')) return 'QR';
  if (lower.includes('upi') || lower.includes('gpay') || lower.includes('phonepe') || lower.includes('paytm')) return 'UPI';
  if (lower.includes('online') || lower.includes('net') || lower.includes('portal')) return 'NETBANKING';
  if (lower.includes('bank') || lower.includes('neft') || lower.includes('rtgs') || lower.includes('imps')) return 'BANK';
  if (lower.includes('check') || lower.includes('cheque') || lower.includes('dd') || lower.includes('draft')) return 'CHECK';
  if (lower.includes('card') || lower.includes('pos') || lower.includes('visa') || lower.includes('mastercard')) return 'CARD';
  if (lower.includes('wallet') || lower.includes('paypal')) return 'WALLET';
  if (lower.includes('envelope') || lower.includes('cover') || lower.includes('box') || lower.includes('gift')) return 'ENVELOPE';
  if (lower.includes('wire') || lower.includes('intl') || lower.includes('foreign') || lower.includes('swift')) return 'WIRE';
  return 'OTHER';
};

export const buildUnifiedPaymentMethods = (
  customPaymentMethods: PaymentMethodConfig[] = [],
  deletedDefaultPaymentMethods: string[] = []
): PaymentMethodConfig[] => {
  const deletedSet = new Set(deletedDefaultPaymentMethods.map(d => d.trim().toLowerCase()));
  const map = new Map<string, PaymentMethodConfig>();

  DEFAULT_PAYMENT_METHODS.forEach(def => {
    const key = def.name.trim().toLowerCase();
    if (deletedSet.has(key)) return;
    map.set(key, { ...def });
  });

  customPaymentMethods.forEach(custom => {
    const key = custom.name.trim().toLowerCase();
    if (!key) return;
    const existing = map.get(key);
    map.set(key, {
      id: custom.id || existing?.id || `pm-${key}`,
      name: custom.name.trim(),
      iconType: custom.iconType || existing?.iconType || inferPaymentMethodIconType(custom.name),
      isBuiltIn: existing?.isBuiltIn ?? Boolean(custom.isBuiltIn),
      bankAccountId: custom.bankAccountId || existing?.bankAccountId,
    });
  });

  return Array.from(map.values());
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export interface CategoryColorSwatch {
  id: string;
  label: string;
  dot: string;
  badge: string;
}

export const CATEGORY_COLOR_SWATCHES: CategoryColorSwatch[] = [
  {
    id: 'emerald',
    label: 'Income (Green)',
    dot: 'bg-emerald-500',
    badge:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/50',
  },
  {
    id: 'rose',
    label: 'Expense (Red)',
    dot: 'bg-red-500',
    badge:
      'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-200/70 dark:border-red-900/50',
  },
];

export const getCategoryColor = (
  category: string,
  typeOrColor?: TransactionType | string
): string => {
  const incomeBadge =
    'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/50';
  const expenseBadge =
    'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-200/70 dark:border-red-900/50';

  if (typeOrColor === TransactionType.INCOME || typeOrColor === 'emerald') {
    return incomeBadge;
  }
  if (typeOrColor === TransactionType.EXPENSE || typeOrColor === 'rose') {
    return expenseBadge;
  }

  const builtInExpenses = Object.values(ExpenseCategory) as string[];
  if (builtInExpenses.includes(category)) {
    return expenseBadge;
  }

  const builtInIncomes = Object.values(IncomeCategory) as string[];
  if (builtInIncomes.includes(category)) {
    return incomeBadge;
  }

  return incomeBadge;
};

// ============================================================================
// GLOBAL SETTINGS-AWARE DATE & TIME FORMATTERS
// ============================================================================
export type AppDateFormat = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD' | 'DD MMM YYYY';
export type AppTimeFormat = '12H' | '24H';

let cachedDateFormat: AppDateFormat = 'DD/MM/YYYY';
let cachedTimeFormat: AppTimeFormat = '12H';

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const syncGlobalDateTimeFormat = (
  dateFormat?: AppDateFormat,
  timeFormat?: AppTimeFormat
) => {
  if (dateFormat) cachedDateFormat = dateFormat;
  if (timeFormat) cachedTimeFormat = timeFormat;
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(
        'cfb_active_datetime_format',
        JSON.stringify({
          dateFormat: cachedDateFormat,
          timeFormat: cachedTimeFormat,
        })
      );
    }
  } catch {
    // ignore
  }
};

export const getActiveDateTimeFormat = (): {
  dateFormat: AppDateFormat;
  timeFormat: AppTimeFormat;
} => {
  try {
    if (typeof window !== 'undefined') {
      const raw = localStorage.getItem('cfb_active_datetime_format');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.dateFormat) cachedDateFormat = parsed.dateFormat;
        if (parsed.timeFormat) cachedTimeFormat = parsed.timeFormat;
      }
    }
  } catch {
    // ignore
  }
  return { dateFormat: cachedDateFormat, timeFormat: cachedTimeFormat };
};

export const formatAppDate = (
  dateInput?: string,
  explicitFormat?: AppDateFormat
): string => {
  if (!dateInput) return '';
  const trimmed = String(dateInput).trim();
  if (!trimmed) return '';

  const formatToUse = explicitFormat || getActiveDateTimeFormat().dateFormat || 'DD/MM/YYYY';

  // Support year-unknown partial date format (--MM-DD)
  const monthDayOnly = trimmed.match(/^--(\d{1,2})-(\d{1,2})$/);
  if (monthDayOnly) {
    const m = parseInt(monthDayOnly[1], 10);
    const d = parseInt(monthDayOnly[2], 10);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      const mmm = SHORT_MONTHS[m - 1] || String(m).padStart(2, '0');
      return `${mmm} ${d}`;
    }
    return trimmed;
  }

  // Extract YYYY-MM-DD if ISO string or YYYY-MM-DD
  let year: number | null = null;
  let month: number | null = null; // 1-12
  let day: number | null = null; // 1-31

  const ymdMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (ymdMatch) {
    year = parseInt(ymdMatch[1], 10);
    month = parseInt(ymdMatch[2], 10);
    day = parseInt(ymdMatch[3], 10);
  } else {
    const parsed = new Date(trimmed);
    if (!isNaN(parsed.getTime())) {
      year = parsed.getFullYear();
      month = parsed.getMonth() + 1;
      day = parsed.getDate();
    }
  }

  if (!year || !month || !day || month < 1 || month > 12 || day < 1 || day > 31) {
    return trimmed;
  }

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const yyyy = String(year);
  const mmm = SHORT_MONTHS[month - 1] || mm;

  switch (formatToUse) {
    case 'MM/DD/YYYY':
      return `${mm}/${dd}/${yyyy}`;
    case 'YYYY-MM-DD':
      return `${yyyy}-${mm}-${dd}`;
    case 'DD MMM YYYY':
      return `${dd} ${mmm} ${yyyy}`;
    case 'DD/MM/YYYY':
    default:
      return `${dd}/${mm}/${yyyy}`;
  }
};

export const formatAppTime = (
  timeInput?: string,
  explicitFormat?: AppTimeFormat
): string => {
  if (!timeInput) return '';
  const trimmed = String(timeInput).trim();
  if (!trimmed) return '';

  const formatToUse = explicitFormat || getActiveDateTimeFormat().timeFormat || '12H';

  // Parse "HH:mm" or "hh:mm AM/PM"
  const ampmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  let hours24: number | null = null;
  let minutes: number | null = null;

  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    const m = parseInt(ampmMatch[2], 10);
    const period = ampmMatch[3].toUpperCase();
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    hours24 = h;
    minutes = m;
  } else {
    const hmMatch = trimmed.match(/^(\d{1,2}):(\d{2})/);
    if (hmMatch) {
      hours24 = parseInt(hmMatch[1], 10);
      minutes = parseInt(hmMatch[2], 10);
    }
  }

  if (hours24 === null || minutes === null || isNaN(hours24) || isNaN(minutes)) {
    return trimmed;
  }

  const mm = String(minutes).padStart(2, '0');
  if (formatToUse === '24H') {
    return `${String(hours24).padStart(2, '0')}:${mm}`;
  }

  const period = hours24 >= 12 ? 'PM' : 'AM';
  const h12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${String(h12).padStart(2, '0')}:${mm} ${period}`;
};

export const formatGlobalDate = formatAppDate;
export const formatGlobalTime = formatAppTime;

export const formatDateTimeGlobal = (isoOrDateStr?: string): string => {
  if (!isoOrDateStr) return '';
  const d = new Date(isoOrDateStr);
  if (isNaN(d.getTime())) return String(isoOrDateStr);
  const datePart = formatAppDate(d.toISOString());
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const timePart = formatAppTime(`${hh}:${mm}`);
  return `${datePart} · ${timePart}`;
};

// ============================================================================
// GLOBAL COUNTRY DIAL CODE & PHONE FORMATTING HELPERS
// ============================================================================

export interface CountryDialCodeOption {
  country: string;
  dialCode: string;
  label: string;
}

export const COUNTRY_DIAL_CODES: CountryDialCodeOption[] = [
  { country: 'India', dialCode: '+91', label: 'India (+91)' },
  { country: 'United States', dialCode: '+1', label: 'United States (+1)' },
  { country: 'Canada', dialCode: '+1', label: 'Canada (+1)' },
  { country: 'United Kingdom', dialCode: '+44', label: 'United Kingdom (+44)' },
  { country: 'Australia', dialCode: '+61', label: 'Australia (+61)' },
  { country: 'United Arab Emirates', dialCode: '+971', label: 'United Arab Emirates (+971)' },
  { country: 'Nigeria', dialCode: '+234', label: 'Nigeria (+234)' },
  { country: 'Kenya', dialCode: '+254', label: 'Kenya (+254)' },
  { country: 'Ghana', dialCode: '+233', label: 'Ghana (+233)' },
  { country: 'South Africa', dialCode: '+27', label: 'South Africa (+27)' },
  { country: 'Singapore', dialCode: '+65', label: 'Singapore (+65)' },
  { country: 'New Zealand', dialCode: '+64', label: 'New Zealand (+64)' },
  { country: 'Germany', dialCode: '+49', label: 'Germany (+49)' },
  { country: 'Philippines', dialCode: '+63', label: 'Philippines (+63)' },
  { country: 'Malaysia', dialCode: '+60', label: 'Malaysia (+60)' },
  { country: 'Saudi Arabia', dialCode: '+966', label: 'Saudi Arabia (+966)' },
  { country: 'Qatar', dialCode: '+974', label: 'Qatar (+974)' },
  { country: 'Kuwait', dialCode: '+965', label: 'Kuwait (+965)' },
  { country: 'Bahrain', dialCode: '+973', label: 'Bahrain (+973)' },
  { country: 'Oman', dialCode: '+968', label: 'Oman (+968)' },
  { country: 'Sri Lanka', dialCode: '+94', label: 'Sri Lanka (+94)' },
  { country: 'Nepal', dialCode: '+977', label: 'Nepal (+977)' },
  { country: 'Bangladesh', dialCode: '+880', label: 'Bangladesh (+880)' },
  { country: 'Pakistan', dialCode: '+92', label: 'Pakistan (+92)' },
  { country: 'Indonesia', dialCode: '+62', label: 'Indonesia (+62)' },
  { country: 'Japan', dialCode: '+81', label: 'Japan (+81)' },
  { country: 'South Korea', dialCode: '+82', label: 'South Korea (+82)' },
  { country: 'China', dialCode: '+86', label: 'China (+86)' },
  { country: 'Hong Kong', dialCode: '+852', label: 'Hong Kong (+852)' },
  { country: 'France', dialCode: '+33', label: 'France (+33)' },
  { country: 'Italy', dialCode: '+39', label: 'Italy (+39)' },
  { country: 'Spain', dialCode: '+34', label: 'Spain (+34)' },
  { country: 'Netherlands', dialCode: '+31', label: 'Netherlands (+31)' },
  { country: 'Switzerland', dialCode: '+41', label: 'Switzerland (+41)' },
  { country: 'Ireland', dialCode: '+353', label: 'Ireland (+353)' },
  { country: 'Brazil', dialCode: '+55', label: 'Brazil (+55)' },
  { country: 'Mexico', dialCode: '+52', label: 'Mexico (+52)' },
  { country: 'Argentina', dialCode: '+54', label: 'Argentina (+54)' },
  { country: 'Uganda', dialCode: '+256', label: 'Uganda (+256)' },
  { country: 'Tanzania', dialCode: '+255', label: 'Tanzania (+255)' },
  { country: 'Rwanda', dialCode: '+250', label: 'Rwanda (+250)' },
  { country: 'Ethiopia', dialCode: '+251', label: 'Ethiopia (+251)' },
  { country: 'Zambia', dialCode: '+260', label: 'Zambia (+260)' },
  { country: 'Zimbabwe', dialCode: '+263', label: 'Zimbabwe (+263)' },
];

export const getDefaultDialCodeForCountry = (country?: string): string => {
  if (!country) return '+91';
  const match = COUNTRY_DIAL_CODES.find(
    c => c.country.toLowerCase() === country.trim().toLowerCase()
  );
  return match ? match.dialCode : '+91';
};

let cachedPhoneCountryCode: string = '+91';

export const syncGlobalPhoneCountryCode = (
  dialCode?: string,
  countryFallback?: string
) => {
  const resolved =
    dialCode && dialCode.trim()
      ? dialCode.trim().startsWith('+')
        ? dialCode.trim()
        : `+${dialCode.trim()}`
      : getDefaultDialCodeForCountry(countryFallback);
  cachedPhoneCountryCode = resolved;
  try {
    localStorage.setItem('cfb_global_phone_dial_code', resolved);
  } catch {
    // ignore
  }
};

export const getGlobalPhoneCountryCode = (): string => {
  try {
    const saved = localStorage.getItem('cfb_global_phone_dial_code');
    if (saved && saved.trim()) {
      cachedPhoneCountryCode = saved.trim();
      return cachedPhoneCountryCode;
    }
    const rawSettings = localStorage.getItem('cfb_settings');
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed?.phoneCountryCode) {
        cachedPhoneCountryCode = parsed.phoneCountryCode;
        return cachedPhoneCountryCode;
      }
      if (parsed?.country) {
        cachedPhoneCountryCode = getDefaultDialCodeForCountry(parsed.country);
        return cachedPhoneCountryCode;
      }
    }
  } catch {
    // ignore
  }
  return cachedPhoneCountryCode || '+91';
};

export const normalizePhoneDigits = (
  rawPhone?: string,
  explicitCode?: string
): string => {
  if (!rawPhone) return '';
  const code = explicitCode || getGlobalPhoneCountryCode();
  const codeDigits = code.replace(/[^\d]/g, '');
  let trimmed = rawPhone.trim();
  if (!trimmed) return '';

  // Strip explicit dial code prefix if pasted (e.g. "+91 9876543210" or "00919876543210")
  if (trimmed.startsWith(code)) {
    trimmed = trimmed.slice(code.length).trim();
  } else if (codeDigits && trimmed.startsWith(`+${codeDigits}`)) {
    trimmed = trimmed.slice(codeDigits.length + 1).trim();
  } else if (codeDigits && trimmed.startsWith(`00${codeDigits}`)) {
    trimmed = trimmed.slice(codeDigits.length + 2).trim();
  }

  let digits = trimmed.replace(/[^\d]/g, '');
  // Strip leading zeros (e.g. "09876543210" -> "9876543210")
  digits = digits.replace(/^0+/, '');

  // If 12 digits starting with 91 (or codeDigits + 10 digits), strip duplicate country code
  if (codeDigits && digits.startsWith(codeDigits) && digits.length === codeDigits.length + 10) {
    digits = digits.slice(codeDigits.length);
  }
  digits = digits.replace(/^0+/, '');

  if (code === '+91' || codeDigits === '91') {
    return digits.slice(0, 10);
  }
  return digits.slice(0, 15);
};

export const extractDialCodeAndNumber = (
  rawPhone?: string,
  explicitFallbackCode?: string
): { dialCode: string; localDigits: string } => {
  const defaultCode = explicitFallbackCode || getGlobalPhoneCountryCode();
  if (!rawPhone || !rawPhone.trim()) {
    return { dialCode: defaultCode, localDigits: '' };
  }
  const trimmed = rawPhone.trim();
  if (trimmed.startsWith('+')) {
    const sortedCodes = [...COUNTRY_DIAL_CODES].sort(
      (a, b) => b.dialCode.length - a.dialCode.length
    );
    const matched = sortedCodes.find(c => trimmed.startsWith(c.dialCode));
    if (matched) {
      const rest = trimmed.slice(matched.dialCode.length).trim();
      const digits = normalizePhoneDigits(rest, matched.dialCode);
      return { dialCode: matched.dialCode, localDigits: digits };
    }
    const genericMatch = trimmed.match(/^(\+\d{1,4})\s*(.*)$/);
    if (genericMatch) {
      const code = genericMatch[1];
      const rest = genericMatch[2] || '';
      return {
        dialCode: code,
        localDigits: normalizePhoneDigits(rest, code),
      };
    }
  }
  return {
    dialCode: defaultCode,
    localDigits: normalizePhoneDigits(trimmed, defaultCode),
  };
};

export const formatPhoneInput = (
  rawPhone?: string,
  explicitCode?: string
): string => {
  const { dialCode: code, localDigits: digits } = extractDialCodeAndNumber(
    rawPhone,
    explicitCode
  );
  const codeDigits = code.replace(/[^\d]/g, '');
  if (!digits) return '';

  if (code === '+91' || codeDigits === '91') {
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)} ${digits.slice(5, 10)}`;
  }

  if (digits.length > 6 && digits.length <= 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return digits;
};

export const formatPhoneWithDialCode = (
  rawPhone?: string,
  explicitCode?: string
): string => {
  if (!rawPhone) return '';
  const { dialCode: code, localDigits } = extractDialCodeAndNumber(
    rawPhone,
    explicitCode
  );
  if (!localDigits) return '';
  const formattedNational = formatPhoneInput(localDigits, code);
  if (!formattedNational) return '';
  return `${code} ${formattedNational}`;
};

export const formatWhatsAppDigits = (
  rawPhone?: string,
  explicitCode?: string
): string => {
  if (!rawPhone) return '';
  const { dialCode: code, localDigits } = extractDialCodeAndNumber(
    rawPhone,
    explicitCode
  );
  const codeDigits = code.replace(/[^\d]/g, '');
  if (!localDigits) return '';
  return `${codeDigits}${localDigits}`;
};

// ============================================================================
// GLOBAL TWO-LETTER MEMBER AVATAR INITIALS & DETERMINISTIC COLORS
// ============================================================================

/**
 * Computes a two-letter avatar initial string for any member or person:
 * - Multi-word name (e.g., "Kevin Thomas") -> First letter of first name + First letter of last name ("KT")
 * - Single-word name (e.g., "Fiona") -> First two letters of name ("FI")
 */
export const getMemberInitials = (name?: string): string => {
  const cleaned = (name || '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  if (!cleaned) return 'MB';
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const first = words[0][0] || '';
    const last = words[words.length - 1][0] || '';
    return `${first}${last}`.toUpperCase();
  }
  const single = words[0] || '';
  if (single.length >= 2) {
    return single.slice(0, 2).toUpperCase();
  }
  return `${single[0] || 'M'}B`.toUpperCase();
};

const MEMBER_AVATAR_COLOR_CLASSES = [
  'bg-emerald-100 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
  'bg-sky-100 text-sky-800 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60',
  'bg-amber-100 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60',
  'bg-violet-100 text-violet-800 border-violet-200/80 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60',
  'bg-rose-100 text-rose-800 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
  'bg-teal-100 text-teal-800 border-teal-200/80 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60',
  'bg-indigo-100 text-indigo-800 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
  'bg-orange-100 text-orange-800 border-orange-200/80 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800/60',
];

/**
 * Deterministic circular avatar color classes for any person by name or ID.
 */
export const getMemberAvatarColor = (seed?: string): string => {
  const s = (seed || 'member').trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return MEMBER_AVATAR_COLOR_CLASSES[hash % MEMBER_AVATAR_COLOR_CLASSES.length];
};

/**
 * No-op for routine UI controls so haptics only trigger on primary navigation dock actions.
 */
export const triggerHaptic = (_pattern: number | number[] = 10): void => {
  // Intentionally disabled on routine dropdowns/buttons to avoid excessive vibration
};