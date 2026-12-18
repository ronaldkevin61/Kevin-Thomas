import { ConfirmArchiveRestoreModal, MobileHeaderMenu } from './components/BulkActionSystem';
import { PageHelpContext, PageHelpGuideModal, InteractiveHelpOverlay } from './components/PageHelpGuide';
import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Church, Loader2, ServerOff } from 'lucide-react';
import { auth, db } from './firebase';
import { onAuthStateChanged, User, signOut } from 'firebase/auth';
import {
  doc,
  onSnapshot,
  setDoc,
  collection,
  deleteDoc,
  query,
  orderBy,
  deleteField,
} from 'firebase/firestore';
import Auth from './components/Auth';
import Sidebar, { View } from './components/Sidebar';
import Onboarding from './components/Onboarding';
import { PWAInstallButton, OfflineIndicator } from './components/PWAInstallPrompt';
import Members from './components/Members';
import {
  applyAppTheme,
  DEFAULT_APP_THEME_ID,
  DEFAULT_DESIGN_EXPERIENCE,
} from './utils/appThemes';
import { HomeHub } from './components/HomeHub';

const lazyWithRetry = <T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) =>
  lazy(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await factory();
      } catch (err) {
        if (attempt === 2) throw err;
        await new Promise(resolve => setTimeout(resolve, 350 * (attempt + 1)));
      }
    }
    return factory();
  });

const Dashboard = lazyWithRetry(() => import('./components/Dashboard'));
const TransactionSection = lazyWithRetry(() => import('./components/TransactionSection'));
const Categories = lazyWithRetry(() => import('./components/Categories'));
const PaymentMethods = lazyWithRetry(() => import('./components/PaymentMethods'));
const Payees = lazyWithRetry(() => import('./components/Payees'));
const AiFinancialAdvisor = lazyWithRetry(() => import('./components/AiFinancialAdvisor'));
const Settings = lazyWithRetry(() => import('./components/Settings'));
const Reports = lazyWithRetry(() => import('./components/Reports'));
const Statements = lazyWithRetry(() => import('./components/Statements'));
const FileManager = lazyWithRetry(() => import('./components/FileManager'));
const Budgets = lazyWithRetry(() => import('./components/Budgets'));
const Funds = lazyWithRetry(() => import('./components/Funds'));
const BankAccounts = lazyWithRetry(() => import('./components/BankAccounts'));
const BankReconciliation = lazyWithRetry(() => import('./components/BankReconciliation'));
const WorkflowDiagram = lazyWithRetry(() => import('./components/WorkflowDiagram'));
const Batches = lazyWithRetry(() => import('./components/Batches'));
const ArchiveManager = lazyWithRetry(() => import('./components/ArchiveManager'));
const QADiagnostics = lazyWithRetry(() => import('./components/QADiagnostics'));
const ImportExportManager = lazyWithRetry(() => import('./components/ImportExportManager'));
const SundaySchoolManager = lazyWithRetry(() => import('./components/SundaySchoolManager'));
const NotificationsManager = lazyWithRetry(() =>
  import('./components/NotificationsManager').then(m => ({ default: m.NotificationsManager }))
);
const EventsManager = lazyWithRetry(() =>
  import('./components/EventsManager').then(m => ({ default: m.EventsManager }))
);
const MinistryPlanner = lazyWithRetry(() =>
  import('./components/MinistryPlanner').then(m => ({ default: m.MinistryPlanner }))
);
const FormsManager = lazyWithRetry(() =>
  import('./components/FormsManager').then(m => ({ default: m.FormsManager }))
);
const AppointmentsManager = lazyWithRetry(() =>
  import('./components/AppointmentsManager').then(m => ({ default: m.AppointmentsManager }))
);
const ServicePlanManager = lazyWithRetry(() => import('./components/ServicePlanManager'));
const OverallReport = lazyWithRetry(() =>
  import('./components/OverallReport').then(m => ({ default: m.OverallReport }))
);
const ChildSafetyManager = lazyWithRetry(() =>
  import('./components/ChildSafetyManager').then(m => ({ default: m.ChildSafetyManager }))
);
const InventoryManager = lazyWithRetry(() =>
  import('./components/InventoryManager').then(m => ({ default: m.InventoryManager }))
);
const BlackoutDatesManager = lazyWithRetry(() =>
  import('./components/BlackoutDatesManager').then(m => ({ default: m.BlackoutDatesManager }))
);
const CheckInKioskManager = lazyWithRetry(() =>
  import('./components/CheckInKioskManager').then(m => ({ default: m.CheckInKioskManager }))
);
const RoomsResourcesManager = lazyWithRetry(() =>
  import('./components/RoomsResourcesManager').then(m => ({ default: m.RoomsResourcesManager }))
);
const MarriageRegistryManager = lazyWithRetry(() =>
  import('./components/MarriageRegistryManager').then(m => ({ default: m.MarriageRegistryManager }))
);
const CertificatesManager = lazyWithRetry(() =>
  import('./components/CertificatesManager').then(m => ({ default: m.CertificatesManager }))
);
const PortalStudioManager = lazyWithRetry(() =>
  import('./components/PortalStudioManager').then(m => ({ default: m.PortalStudioManager }))
);
import { StandalonePublicWebsite } from './components/WebsiteCanvasRenderer';
import { loadStoredPortalSnapshot } from './components/PortalStudioManager';
import {
  DEFAULT_FUNDS,
  ensureFundsHaveCategories,
  DEFAULT_BANK_ACCOUNTS,
  ensureAccountsHavePaymentMethods,
  syncGlobalDateTimeFormat,
  syncGlobalPhoneCountryCode,
} from './constants';
import { hydrateUserColumnsFromSettings } from './components/ColumnSelector';
import {
  Member,
  Payee,
  Transaction,
  TransactionType,
  AppSettings,
  Budget,
  Fund,
  FundTransfer,
  BankAccount,
  AccountTransfer,
  ReconciliationRecord,
  UserProfile,
  CustomCategory,
  PaymentMethodConfig,
  Batch,
  CommunicationDraftPayload,
  AuditLogEntry,
  MarriageRegistryTabType,
  PortalStudioTabType,
} from './types';

const readLocalStorage = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const writeLocalStorage = <T,>(key: string, value: T) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
};

const generateLocalId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

/**
 * Sanitizes objects before passing to Firestore setDoc():
 * - For { merge: true }, top-level `undefined` fields are replaced with `deleteField()` so cleared optional fields (e.g. batchId, bankAccountId, archivedAt) are properly removed in Firestore.
 * - Nested objects/arrays have `undefined` properties recursively stripped so Firestore never throws `Unsupported field value: undefined`.
 */
const stripUndefinedDeep = (val: any): any => {
  if (Array.isArray(val)) {
    return val.filter(v => v !== undefined).map(stripUndefinedDeep);
  }
  if (val && typeof val === 'object' && val.constructor === Object) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out;
  }
  return val;
};

const sanitizeFirestorePayload = (
  payload: Record<string, any>,
  isMerge: boolean = false
): Record<string, any> => {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) {
      if (isMerge) {
        result[key] = deleteField();
      }
    } else {
      result[key] = stripUndefinedDeep(value);
    }
  }
  return result;
};

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [configError, setConfigError] = useState(false);
  const [currentView, setCurrentView] = useState<View>(View.HOME_HUB);
  const [settingsTab, setSettingsTab] = useState<
    'PROFILE' | 'APP' | 'NOTIFICATIONS' | 'AUDIT_LOG' | 'INSTALL_MOBILE'
  >('PROFILE');
  const [membersTab, setMembersTab] = useState<
    | 'DASHBOARD'
    | 'INDIVIDUALS'
    | 'HOUSEHOLDS'
    | 'GROUPS'
    | 'TEAMS'
    | 'FOLLOW_UPS'
    | 'CONNECTION_CARD'
    | 'PRAYER_REQUESTS'
    | 'COMMUNICATION'
    | 'CUSTOM_FIELDS'
    | 'APPOINTMENTS'
  >('DASHBOARD');
  const [eventsTab, setEventsTab] = useState<'EVENTS' | 'CALENDAR'>('EVENTS');
  const [marriageTab, setMarriageTab] = useState<MarriageRegistryTabType>('REGISTRY');
  const [portalTab, setPortalTab] = useState<PortalStudioTabType>('WEBSITE');
  const [commDraft, setCommDraft] = useState<CommunicationDraftPayload | null>(null);
  const [pendingSundaySchoolEnrollClassId, setPendingSundaySchoolEnrollClassId] = useState<string | null>(null);
  const [autoOpenAddMemberFromSS, setAutoOpenAddMemberFromSS] = useState(false);
  const [selectedMemberIdFromSS, setSelectedMemberIdFromSS] = useState<string | null>(null);
  const [memberProfileReturnState, setMemberProfileReturnState] = useState<{
    memberId: string;
    profileTab: 'OVERVIEW' | 'EVENTS' | 'VOLUNTEERING' | 'FORMS';
  } | null>(null);
  const [initialProfileTabForMember, setInitialProfileTabForMember] = useState<
    | 'OVERVIEW'
    | 'GIVING'
    | 'GROUPS'
    | 'EVENTS'
    | 'VOLUNTEERING'
    | 'FORMS'
    | 'FOLLOW_UPS'
    | 'SUNDAY_SCHOOL'
    | 'EMAIL'
    | null
  >(null);
  const [initialEventIdFromProfile, setInitialEventIdFromProfile] = useState<string | null>(null);
  const [initialBlockoutMemberIdFromProfile, setInitialBlockoutMemberIdFromProfile] = useState<string | null>(null);
  const [initialFormForProfile, setInitialFormForProfile] = useState<{
    formId: string;
    memberId: string;
  } | null>(null);
  const [initialCertificateMemberId, setInitialCertificateMemberId] = useState<string | null>(null);
  const [initialCreateEventFromServicePlan, setInitialCreateEventFromServicePlan] = useState<boolean>(false);
  const [globalSaveConfirm, setGlobalSaveConfirm] = useState<{
    mode: 'SAVE' | 'EDIT';
    label: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    const handleGlobalFormSubmit = (e: Event) => {
      const form = e.target as HTMLFormElement | null;
      if (!form || form.tagName !== 'FORM') return;
      if (form.dataset.skipGlobalConfirm === 'true') return;
      if (form.dataset.confirmedOnce === 'true') {
        delete form.dataset.confirmedOnce;
        return;
      }
      // Skip forms in views that already manage their own confirmation or direct save (Members, Sunday School, Service Plan, Transactions, Settings) or Login/AI
      if (
        currentView === View.MEMBERS ||
        currentView === View.EMAIL_BUILDER ||
        currentView === View.SUNDAY_SCHOOL ||
        currentView === View.SERVICE_PLAN ||
        currentView === View.TRANSACTIONS ||
        currentView === View.ADD_TRANSACTION ||
        currentView === View.ROOMS_RESOURCES ||
        currentView === View.MARRIAGE_REGISTRY ||
        currentView === View.CERTIFICATES ||
        currentView === View.SETTINGS ||
        currentView === View.AI_ADVISOR
      ) {
        return;
      }
      const submitBtn = form.querySelector('button[type="submit"]') as HTMLButtonElement | null;
      const btnText = (submitBtn?.textContent || '').trim();
      if (!/\b(save|create|update|add|post|record|apply|complete)\b/i.test(btnText)) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const isEditMode = /\b(update|edit|change|apply|save changes)\b/i.test(btnText);
      setGlobalSaveConfirm({
        mode: isEditMode ? 'EDIT' : 'SAVE',
        label: btnText || 'changes',
        onConfirm: () => {
          form.dataset.confirmedOnce = 'true';
          if (typeof form.requestSubmit === 'function') {
            form.requestSubmit(submitBtn || undefined);
          } else {
            form. dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
          }
        },
      });
    };
    document.addEventListener('submit', handleGlobalFormSubmit, true);
    return () => document.removeEventListener('submit', handleGlobalFormSubmit, true);
  }, [currentView]);
  const [isSidebarOpen, setSidebarOpen] = useState(false);

  // Pre-selected transaction entry when navigating from Categories, Budgets, Funds, Members, Payees, or Payment Methods page
  const [preselectedAdd, setPreselectedAdd] = useState<{
    type: TransactionType;
    category?: string;
    payee?: string;
    budgetId?: string;
    fundId?: string;
    memberId?: string;
    paymentMethod?: string;
  } | null>(null);

  // Pre-selected category/fund/method filter when clicking "View Transactions"
  const [initialCategoryFilter, setInitialCategoryFilter] = useState<string | null>(null);
  const [initialPaymentMethodFilter, setInitialPaymentMethodFilter] = useState<string | null>(null);
  const [initialFundFilter, setInitialFundFilter] = useState<string | null>(null);
  const [initialReconcileAccountId, setInitialReconcileAccountId] = useState<string | null>(null);

  // App State - Live Data Only
  const [members, setMembers] = useState<Member[]>([]);
  const [payees, setPayees] = useState<Payee[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [funds, setFunds] = useState<Fund[]>(DEFAULT_FUNDS);
  const [fundTransfers, setFundTransfers] = useState<FundTransfer[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>(DEFAULT_BANK_ACCOUNTS);
  const [accountTransfers, setAccountTransfers] = useState<AccountTransfer[]>([]);
  const [reconciliationHistory, setReconciliationHistory] = useState<ReconciliationRecord[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);

  const [settings, setSettings] = useState<AppSettings>({
    churchName: 'Church',
    currency: 'INR',
    currencySymbol: '₹',
    darkMode: false,
    appTheme: DEFAULT_APP_THEME_ID,
    designExperience: DEFAULT_DESIGN_EXPERIENCE,
    administratorName: 'Administrator',
    email: '',
    customCategories: [],
    deletedDefaultCategories: [],
    customPaymentMethods: [],
    deletedDefaultPaymentMethods: [],
  });

  const [showOnboarding, setShowOnboarding] = useState(false);

  // Dark mode + App Theme + Design System effect & global Date/Time + cross-device column sync
  useEffect(() => {
    applyAppTheme(
      settings.appTheme || DEFAULT_APP_THEME_ID,
      Boolean(settings.darkMode),
      settings.designExperience
    );
    syncGlobalDateTimeFormat(settings.dateFormat, settings.timeFormat);
    syncGlobalPhoneCountryCode(settings.phoneCountryCode, settings.country);
    if (settings.tableColumns) {
      hydrateUserColumnsFromSettings(settings.tableColumns);
    }
  }, [
    settings.darkMode,
    settings.appTheme,
    settings.designExperience,
    settings.dateFormat,
    settings.timeFormat,
    settings.phoneCountryCode,
    settings.country,
    settings.tableColumns,
  ]);

  // Listen for user column reordering/visibility updates on any page and persist to user's AppSettings (syncs across desktop, tablet, mobile)
  useEffect(() => {
    const handleColumnsUpdated = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          storageKey?: string;
          visibleColumns?: string[];
          columns?: string[];
        }>
      ).detail;
      const nextColumns = Array.isArray(detail?.visibleColumns)
        ? detail.visibleColumns
        : Array.isArray(detail?.columns)
        ? detail.columns
        : null;
      if (!detail || !detail.storageKey || !nextColumns) return;
      const storageKey = detail.storageKey;
      setSettings(prev => {
        const currentCols = prev.tableColumns?.[storageKey];
        if (
          currentCols &&
          currentCols.length === nextColumns.length &&
          currentCols.every((c, i) => c === nextColumns[i])
        ) {
          return prev;
        }
        const nextSettings: AppSettings = {
          ...prev,
          tableColumns: {
            ...(prev.tableColumns || {}),
            [storageKey]: nextColumns,
          },
        };
        if (user) {
          writeLocalStorage(`cfb_settings_${user.uid}`, nextSettings);
          if (db) {
            setDoc(
              doc(db, 'users', user.uid),
              sanitizeFirestorePayload({ appSettings: nextSettings }, true),
              { merge: true }
            ).catch(() => {});
          }
        }
        return nextSettings;
      });
    };
    window.addEventListener('cfb-user-columns-updated', handleColumnsUpdated);
    return () => window.removeEventListener('cfb-user-columns-updated', handleColumnsUpdated);
  }, [user]);

  // Ensure body scroll is unlocked when navigating between views
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = '';
    }
  }, [currentView]);

  // Auth & Data Subscription Effect
  useEffect(() => {
    if (!auth || !db) {
      setConfigError(true);
      setAuthLoading(false);
      return;
    }

    let unsubscribeDoc: (() => void) | undefined;
    let unsubscribeTx: (() => void) | undefined;
    let unsubscribeMembers: (() => void) | undefined;
    let unsubscribePayees: (() => void) | undefined;
    let unsubscribeBudgets: (() => void) | undefined;
    let unsubscribeFunds: (() => void) | undefined;
    let unsubscribeTransfers: (() => void) | undefined;
    let unsubscribeBankAccounts: (() => void) | undefined;
    let unsubscribeAccountTransfers: (() => void) | undefined;
    let unsubscribeReconciliations: (() => void) | undefined;
    let unsubscribeBatches: (() => void) | undefined;

    const cleanupListeners = () => {
      if (unsubscribeDoc) {
        unsubscribeDoc();
        unsubscribeDoc = undefined;
      }
      if (unsubscribeTx) {
        unsubscribeTx();
        unsubscribeTx = undefined;
      }
      if (unsubscribeMembers) {
        unsubscribeMembers();
        unsubscribeMembers = undefined;
      }
      if (unsubscribePayees) {
        unsubscribePayees();
        unsubscribePayees = undefined;
      }
      if (unsubscribeBudgets) {
        unsubscribeBudgets();
        unsubscribeBudgets = undefined;
      }
      if (unsubscribeFunds) {
        unsubscribeFunds();
        unsubscribeFunds = undefined;
      }
      if (unsubscribeTransfers) {
        unsubscribeTransfers();
        unsubscribeTransfers = undefined;
      }
      if (unsubscribeBankAccounts) {
        unsubscribeBankAccounts();
        unsubscribeBankAccounts = undefined;
      }
      if (unsubscribeAccountTransfers) {
        unsubscribeAccountTransfers();
        unsubscribeAccountTransfers = undefined;
      }
      if (unsubscribeReconciliations) {
        unsubscribeReconciliations();
        unsubscribeReconciliations = undefined;
      }
      if (unsubscribeBatches) {
        unsubscribeBatches();
        unsubscribeBatches = undefined;
      }
    };

    const unsubscribeAuth = onAuthStateChanged(auth, currentUser => {
      cleanupListeners();
      setUser(currentUser);

      if (currentUser) {
        const uid = currentUser.uid;

        // Hydrate immediately from local cache for instant load & fallback
        const cachedProfile = readLocalStorage<UserProfile | null>(`cfb_profile_${uid}`, null);
        const defaultProfile: UserProfile = {
          uid,
          name: cachedProfile?.name || currentUser.displayName || 'Administrator',
          email: cachedProfile?.email || currentUser.email || '',
          photoURL: cachedProfile?.photoURL || currentUser.photoURL || '',
        };
        setUserProfile(defaultProfile);

        const cachedSettings = readLocalStorage<AppSettings | null>(`cfb_settings_${uid}`, null);
        if (cachedSettings) {
          setSettings({
            ...cachedSettings,
            customCategories: cachedSettings.customCategories || [],
            deletedDefaultCategories: cachedSettings.deletedDefaultCategories || [],
            customPaymentMethods: cachedSettings.customPaymentMethods || [],
            deletedDefaultPaymentMethods: cachedSettings.deletedDefaultPaymentMethods || [],
          });
          setShowOnboarding(false);
        }

        const cachedTx = readLocalStorage<Transaction[]>(`cfb_transactions_${uid}`, []);
        if (cachedTx.length > 0) setTransactions(cachedTx);

        const cachedMembers = readLocalStorage<Member[]>(`cfb_members_${uid}`, []);
        if (cachedMembers.length > 0) setMembers(cachedMembers);

        const cachedPayees = readLocalStorage<Payee[]>(`cfb_payees_${uid}`, []);
        if (cachedPayees.length > 0) setPayees(cachedPayees);

        const cachedBudgets = readLocalStorage<Budget[]>(`cfb_budgets_${uid}`, []);
        if (cachedBudgets.length > 0) setBudgets(cachedBudgets);

        const cachedFunds = readLocalStorage<Fund[] | null>(`cfb_funds_${uid}`, null);
        if (cachedFunds && cachedFunds.length > 0) {
          const normalized = ensureFundsHaveCategories(cachedFunds);
          setFunds(normalized);
          writeLocalStorage(`cfb_funds_${uid}`, normalized);
        } else {
          setFunds(DEFAULT_FUNDS);
          writeLocalStorage(`cfb_funds_${uid}`, DEFAULT_FUNDS);
        }

        const cachedTransfers = readLocalStorage<FundTransfer[]>(`cfb_fund_transfers_${uid}`, []);
        if (cachedTransfers.length > 0) setFundTransfers(cachedTransfers);

        const cachedBankAccounts = readLocalStorage<BankAccount[] | null>(
          `cfb_bank_accounts_${uid}`,
          null
        );
        if (cachedBankAccounts && cachedBankAccounts.length > 0) {
          const normalized = ensureAccountsHavePaymentMethods(cachedBankAccounts);
          setBankAccounts(normalized);
          writeLocalStorage(`cfb_bank_accounts_${uid}`, normalized);
        } else {
          setBankAccounts(DEFAULT_BANK_ACCOUNTS);
          writeLocalStorage(`cfb_bank_accounts_${uid}`, DEFAULT_BANK_ACCOUNTS);
        }

        const cachedAccTransfers = readLocalStorage<AccountTransfer[]>(
          `cfb_account_transfers_${uid}`,
          []
        );
        if (cachedAccTransfers.length > 0) setAccountTransfers(cachedAccTransfers);

        const cachedReconciliations = readLocalStorage<ReconciliationRecord[]>(
          `cfb_reconciliations_${uid}`,
          []
        );
        if (cachedReconciliations.length > 0) setReconciliationHistory(cachedReconciliations);

        const cachedBatches = readLocalStorage<Batch[]>(`cfb_batches_${uid}`, []);
        if (cachedBatches.length > 0) setBatches(cachedBatches);

        const userRef = doc(db, 'users', uid);

        // 1. Listen for User Profile & Settings
        unsubscribeDoc = onSnapshot(
          userRef,
          docSnap => {
            if (docSnap.exists()) {
              const data = docSnap.data();
              const syncedProfile: UserProfile = {
                uid,
                name: data.name || currentUser.displayName || 'Administrator',
                email: data.email || currentUser.email || '',
                photoURL: data.photoURL || currentUser.photoURL || '',
              };
              setUserProfile(syncedProfile);
              writeLocalStorage(`cfb_profile_${uid}`, syncedProfile);

              if (data.appSettings) {
                const localCached = readLocalStorage<AppSettings | null>(
                  `cfb_settings_${uid}`,
                  null
                );
                const remoteTs = data.appSettings.settingsUpdatedAt || 0;
                const localTs = localCached?.settingsUpdatedAt || 0;
                const baseSettings: AppSettings =
                  localCached && localTs > remoteTs
                    ? { ...data.appSettings, ...localCached }
                    : {
                        ...localCached,
                        ...data.appSettings,
                        sundaySchoolHomework:
                          data.appSettings.sundaySchoolHomework ??
                          localCached?.sundaySchoolHomework,
                        sundaySchoolClasses:
                          data.appSettings.sundaySchoolClasses ??
                          localCached?.sundaySchoolClasses,
                        sundaySchoolAttendance:
                          data.appSettings.sundaySchoolAttendance ??
                          localCached?.sundaySchoolAttendance,
                        sundaySchoolBadges:
                          data.appSettings.sundaySchoolBadges ??
                          localCached?.sundaySchoolBadges,
                        sundaySchoolAcademicConfig:
                          data.appSettings.sundaySchoolAcademicConfig ??
                          localCached?.sundaySchoolAcademicConfig,
                        sundaySchoolCustomBadgeTypes:
                          data.appSettings.sundaySchoolCustomBadgeTypes ??
                          localCached?.sundaySchoolCustomBadgeTypes,
                        sundaySchoolExamRecords:
                          data.appSettings.sundaySchoolExamRecords ??
                          localCached?.sundaySchoolExamRecords,
                        sundaySchoolArchivedYears:
                          data.appSettings.sundaySchoolArchivedYears ??
                          localCached?.sundaySchoolArchivedYears,
                        servicePlans:
                          data.appSettings.servicePlans ?? localCached?.servicePlans,
                        worshipSongs:
                          data.appSettings.worshipSongs ?? localCached?.worshipSongs,
                      };
                const syncedSettings: AppSettings = {
                  ...baseSettings,
                  customCategories: baseSettings.customCategories || [],
                  deletedDefaultCategories: baseSettings.deletedDefaultCategories || [],
                  customPaymentMethods: baseSettings.customPaymentMethods || [],
                  deletedDefaultPaymentMethods:
                    baseSettings.deletedDefaultPaymentMethods || [],
                };
                setSettings(syncedSettings);
                writeLocalStorage(`cfb_settings_${uid}`, syncedSettings);
                setShowOnboarding(false);
              } else if (!readLocalStorage<AppSettings | null>(`cfb_settings_${uid}`, null)) {
                setShowOnboarding(true);
              }
            } else {
              if (!readLocalStorage<AppSettings | null>(`cfb_settings_${uid}`, null)) {
                setShowOnboarding(true);
              }
            }
          },
          () => {
            // Fallback to local storage when Firestore rules restrict read access
            const localSettings = readLocalStorage<AppSettings | null>(
              `cfb_settings_${uid}`,
              null
            );
            if (localSettings) {
              setSettings({
                ...localSettings,
                customCategories: localSettings.customCategories || [],
                deletedDefaultCategories: localSettings.deletedDefaultCategories || [],
                customPaymentMethods: localSettings.customPaymentMethods || [],
                deletedDefaultPaymentMethods: localSettings.deletedDefaultPaymentMethods || [],
              });
              setShowOnboarding(false);
            } else {
              setShowOnboarding(true);
            }
          }
        );

        // 2. Listen for Transactions
        try {
          const txQuery = query(
            collection(db, `users/${uid}/transactions`),
            orderBy('date', 'desc')
          );
          unsubscribeTx = onSnapshot(
            txQuery,
            snapshot => {
              const txData = snapshot.docs.map(
                d => ({ id: d.id, ...d.data() } as Transaction)
              );
              setTransactions(txData);
              writeLocalStorage(`cfb_transactions_${uid}`, txData);
            },
            () => {
              // Keep local storage transactions active if Firestore read is restricted
              setTransactions(prev =>
                prev.length > 0
                  ? prev
                  : readLocalStorage<Transaction[]>(`cfb_transactions_${uid}`, [])
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        // 3. Listen for Members
        try {
          const memQuery = query(
            collection(db, `users/${uid}/members`),
            orderBy('name', 'asc')
          );
          unsubscribeMembers = onSnapshot(
            memQuery,
            snapshot => {
              const memData = snapshot.docs.map(
                d => ({ id: d.id, ...d.data() } as Member)
              );
              setMembers(memData);
              writeLocalStorage(`cfb_members_${uid}`, memData);
            },
            () => {
              setMembers(prev =>
                prev.length > 0
                  ? prev
                  : readLocalStorage<Member[]>(`cfb_members_${uid}`, [])
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        // 4. Listen for Budgets
        try {
          const budQuery = query(collection(db, `users/${uid}/budgets`));
          unsubscribeBudgets = onSnapshot(
            budQuery,
            snapshot => {
              const budData = snapshot.docs.map(
                d => ({ id: d.id, ...d.data() } as Budget)
              );
              setBudgets(budData);
              writeLocalStorage(`cfb_budgets_${uid}`, budData);
            },
            () => {
              setBudgets(prev =>
                prev.length > 0
                  ? prev
                  : readLocalStorage<Budget[]>(`cfb_budgets_${uid}`, [])
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        // 5. Listen for Payees
        try {
          const payeeQuery = query(collection(db, `users/${uid}/payees`));
          unsubscribePayees = onSnapshot(
            payeeQuery,
            snapshot => {
              const payeeData = snapshot.docs.map(
                d => ({ id: d.id, ...d.data() } as Payee)
              );
              setPayees(payeeData);
              writeLocalStorage(`cfb_payees_${uid}`, payeeData);
            },
            () => {
              setPayees(prev =>
                prev.length > 0
                  ? prev
                  : readLocalStorage<Payee[]>(`cfb_payees_${uid}`, [])
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        // 6. Listen for Funds
        try {
          const fundQuery = query(collection(db, `users/${uid}/funds`));
          unsubscribeFunds = onSnapshot(
            fundQuery,
            snapshot => {
              const fundData = snapshot.docs.map(
                d => ({ id: d.id, ...d.data() } as Fund)
              );
              if (fundData.length > 0) {
                const normalized = ensureFundsHaveCategories(fundData);
                setFunds(normalized);
                writeLocalStorage(`cfb_funds_${uid}`, normalized);
              } else {
                const localFunds = readLocalStorage<Fund[] | null>(`cfb_funds_${uid}`, null);
                if (localFunds && localFunds.length > 0) {
                  const normalized = ensureFundsHaveCategories(localFunds);
                  setFunds(normalized);
                } else {
                  setFunds(DEFAULT_FUNDS);
                  writeLocalStorage(`cfb_funds_${uid}`, DEFAULT_FUNDS);
                }
              }
            },
            () => {
              setFunds(prev =>
                ensureFundsHaveCategories(
                  prev.length > 0
                    ? prev
                    : readLocalStorage<Fund[]>(`cfb_funds_${uid}`, DEFAULT_FUNDS)
                )
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        // 7. Listen for Fund Transfers
        try {
          const transferQuery = query(collection(db, `users/${uid}/fundTransfers`));
          unsubscribeTransfers = onSnapshot(
            transferQuery,
            snapshot => {
              const transferData = snapshot.docs.map(
                d => ({ id: d.id, ...d.data() } as FundTransfer)
              );
              setFundTransfers(transferData);
              writeLocalStorage(`cfb_fund_transfers_${uid}`, transferData);
            },
            () => {
              setFundTransfers(prev =>
                prev.length > 0
                  ? prev
                  : readLocalStorage<FundTransfer[]>(`cfb_fund_transfers_${uid}`, [])
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        // 8. Listen for Bank & Cash Accounts
        try {
          const accQuery = query(collection(db, `users/${uid}/bankAccounts`));
          unsubscribeBankAccounts = onSnapshot(
            accQuery,
            snapshot => {
              const accData = snapshot.docs.map(
                d => ({ id: d.id, ...d.data() } as BankAccount)
              );
              if (accData.length > 0) {
                const normalized = ensureAccountsHavePaymentMethods(accData);
                setBankAccounts(normalized);
                writeLocalStorage(`cfb_bank_accounts_${uid}`, normalized);
              } else {
                const localAccs = readLocalStorage<BankAccount[] | null>(
                  `cfb_bank_accounts_${uid}`,
                  null
                );
                if (localAccs && localAccs.length > 0) {
                  const normalized = ensureAccountsHavePaymentMethods(localAccs);
                  setBankAccounts(normalized);
                } else {
                  setBankAccounts(DEFAULT_BANK_ACCOUNTS);
                  writeLocalStorage(`cfb_bank_accounts_${uid}`, DEFAULT_BANK_ACCOUNTS);
                }
              }
            },
            () => {
              setBankAccounts(prev =>
                ensureAccountsHavePaymentMethods(
                  prev.length > 0
                    ? prev
                    : readLocalStorage<BankAccount[]>(
                        `cfb_bank_accounts_${uid}`,
                        DEFAULT_BANK_ACCOUNTS
                      )
                )
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        // 9. Listen for Account Transfers (Cash Deposits & Inter-Account Transfers)
        try {
          const accTrQuery = query(collection(db, `users/${uid}/accountTransfers`));
          unsubscribeAccountTransfers = onSnapshot(
            accTrQuery,
            snapshot => {
              const trData = snapshot.docs.map(
                d => ({ id: d.id, ...d.data() } as AccountTransfer)
              );
              setAccountTransfers(trData);
              writeLocalStorage(`cfb_account_transfers_${uid}`, trData);
            },
            () => {
              setAccountTransfers(prev =>
                prev.length > 0
                  ? prev
                  : readLocalStorage<AccountTransfer[]>(`cfb_account_transfers_${uid}`, [])
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        // 10. Listen for Reconciliation History
        try {
          const recQuery = query(collection(db, `users/${uid}/reconciliations`));
          unsubscribeReconciliations = onSnapshot(
            recQuery,
            snapshot => {
              const recData = snapshot.docs
                .map(d => ({ id: d.id, ...d.data() } as ReconciliationRecord))
                .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
              setReconciliationHistory(recData);
              writeLocalStorage(`cfb_reconciliations_${uid}`, recData);
            },
            () => {
              setReconciliationHistory(prev =>
                prev.length > 0
                  ? prev
                  : readLocalStorage<ReconciliationRecord[]>(`cfb_reconciliations_${uid}`, [])
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        // 11. Listen for Batches
        try {
          const batchQuery = query(collection(db, `users/${uid}/batches`));
          unsubscribeBatches = onSnapshot(
            batchQuery,
            snapshot => {
              const batchData = snapshot.docs
                .map(d => ({ id: d.id, ...d.data() } as Batch))
                .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
              setBatches(batchData);
              writeLocalStorage(`cfb_batches_${uid}`, batchData);
            },
            () => {
              setBatches(prev =>
                prev.length > 0
                  ? prev
                  : readLocalStorage<Batch[]>(`cfb_batches_${uid}`, [])
              );
            }
          );
        } catch {
          // Handled by local storage fallback
        }

        setAuthLoading(false);
      } else {
        setUserProfile(null);
        setTransactions([]);
        setMembers([]);
        setPayees([]);
        setBudgets([]);
        setFunds(DEFAULT_FUNDS);
        setFundTransfers([]);
        setBankAccounts(DEFAULT_BANK_ACCOUNTS);
        setAccountTransfers([]);
        setReconciliationHistory([]);
        setBatches([]);
        setAuthLoading(false);
        setShowOnboarding(false);
      }
    });

    const authTimeout = window.setTimeout(() => {
      setAuthLoading(false);
    }, 2500);

    return () => {
      window.clearTimeout(authTimeout);
      unsubscribeAuth();
      cleanupListeners();
    };
  }, []);

  const handleLogout = async () => {
    try {
      if (auth) {
        await signOut(auth);
      }
    } catch {
      // Ignore signout error
    }
  };

  const handleUpdateProfile = (updates: Partial<UserProfile>) => {
    if (!user) return;
    setUserProfile(prev => {
      const next: UserProfile = {
        uid: user.uid,
        name: updates.name ?? prev?.name ?? user.displayName ?? 'Administrator',
        email: updates.email ?? prev?.email ?? user.email ?? '',
        photoURL: updates.photoURL ?? prev?.photoURL ?? user.photoURL ?? '',
      };
      writeLocalStorage(`cfb_profile_${user.uid}`, next);
      return next;
    });
  };

  const appendAuditLog = (
    entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName'>
  ) => {
    const resolvedActor =
      userProfile?.name || settings.administratorName || user?.email || 'Administrator';
    const resolvedCategory = entry.category || entry.module || 'SETTINGS';
    const resolvedTarget = entry.targetLabel || entry.targetName || '';
    const newEntry: AuditLogEntry = {
      ...entry,
      category: resolvedCategory,
      module: resolvedCategory,
      targetLabel: resolvedTarget,
      targetName: resolvedTarget,
      id: generateLocalId('audit'),
      timestamp: new Date().toISOString(),
      actorName: resolvedActor,
      actor: resolvedActor,
    };
    setSettings(prev => {
      const nextLogs = [newEntry, ...(prev.auditLogs || [])].slice(0, 250);
      const nextSettings: AppSettings = {
        ...prev,
        auditLogs: nextLogs,
      };
      if (user) {
        writeLocalStorage(`cfb_settings_${user.uid}`, nextSettings);
        if (db) {
          setDoc(
            doc(db, 'users', user.uid),
            sanitizeFirestorePayload({ appSettings: nextSettings }, true),
            { merge: true }
          ).catch(() => {});
        }
      }
      return nextSettings;
    });
  };

  const handleSaveSettings = async (newSettings: AppSettings) => {
    const prevChurchName = settings.churchName;
    const prevCurrency = settings.currency;
    const prevAddress = settings.addressLine;
    const prevMapUrl = settings.churchMapUrl;
    const changedFields: string[] = [];
    if (newSettings.churchName && newSettings.churchName !== prevChurchName) {
      changedFields.push(`Church Name (${prevChurchName} → ${newSettings.churchName})`);
    }
    if (newSettings.currency && newSettings.currency !== prevCurrency) {
      changedFields.push(`Currency (${prevCurrency} → ${newSettings.currency})`);
    }
    if (newSettings.addressLine !== prevAddress) {
      changedFields.push('Church Address');
    }
    if (newSettings.churchMapUrl !== prevMapUrl) {
      changedFields.push('Google Maps Location');
    }

    const nowTs = Date.now();
    const finalSettings: AppSettings =
      changedFields.length > 0
        ? {
            ...newSettings,
            settingsUpdatedAt: nowTs,
            auditLogs: [
              {
                id: generateLocalId('audit'),
                timestamp: new Date().toISOString(),
                category: 'SETTINGS',
                action: 'UPDATE_SETTINGS',
                targetLabel: newSettings.churchName || 'Church Settings',
                details: `Updated settings: ${changedFields.join(', ')}`,
                actorName:
                  userProfile?.name ||
                  newSettings.administratorName ||
                  user?.email ||
                  'Administrator',
              },
              ...(newSettings.auditLogs || settings.auditLogs || []),
            ].slice(0, 250),
          }
        : {
            ...newSettings,
            settingsUpdatedAt: nowTs,
          };

    setSettings(finalSettings);
    setShowOnboarding(false);

    if (user) {
      writeLocalStorage(`cfb_settings_${user.uid}`, finalSettings);
      if (finalSettings.administratorName) {
        handleUpdateProfile({ name: finalSettings.administratorName });
      }
      if (db) {
        try {
          const userRef = doc(db, 'users', user.uid);
          await setDoc(
            userRef,
            sanitizeFirestorePayload({ appSettings: finalSettings }, true),
            { merge: true }
          );
        } catch {
          // Saved in localStorage fallback
        }
      }
    }
  };

  const handleSaveCustomCategories = async (
    nextCategories: CustomCategory[],
    nextDeletedDefaults?: string[]
  ) => {
    const updatedSettings: AppSettings = {
      ...settings,
      customCategories: nextCategories,
      deletedDefaultCategories:
        nextDeletedDefaults !== undefined
          ? nextDeletedDefaults
          : settings.deletedDefaultCategories || [],
    };
    await handleSaveSettings(updatedSettings);
  };

  const handleSavePaymentMethods = async (
    nextPaymentMethods: PaymentMethodConfig[],
    nextDeletedDefaults?: string[]
  ) => {
    const updatedSettings: AppSettings = {
      ...settings,
      customPaymentMethods: nextPaymentMethods,
      deletedDefaultPaymentMethods:
        nextDeletedDefaults !== undefined
          ? nextDeletedDefaults
          : settings.deletedDefaultPaymentMethods || [],
    };
    await handleSaveSettings(updatedSettings);
  };

  // --- Payee Auto-Save Helper ---
  const ensurePayeeSaved = async (payeeName?: string, defaultCategory?: string) => {
    if (!user || !payeeName?.trim()) return;
    const trimmed = payeeName.trim();
    const exists = payees.some(p => p.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (exists) return;

    const id = generateLocalId('pay');
    const createdPayee: Payee = {
      id,
      name: trimmed,
      ...(defaultCategory ? { category: defaultCategory } : {}),
    };

    setPayees(prev => {
      if (prev.some(p => p.name.trim().toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      const next = [...prev, createdPayee].sort((a, b) => a.name.localeCompare(b.name));
      writeLocalStorage(`cfb_payees_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await setDoc(doc(db, `users/${user.uid}/payees`, id), {
          name: trimmed,
          ...(defaultCategory ? { category: defaultCategory } : {}),
        });
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  // --- CRUD Handlers ---
  const handleAddTransaction = async (newTx: Omit<Transaction, 'id'>): Promise<Transaction | undefined> => {
    if (!user) return undefined;
    const id = generateLocalId('tx');
    const createdTx: Transaction = {
      ...newTx,
      id,
    };

    setTransactions(prev => {
      const next = [createdTx, ...prev].sort((a, b) => b.date.localeCompare(a.date));
      writeLocalStorage(`cfb_transactions_${user.uid}`, next);
      return next;
    });

    if (newTx.type === TransactionType.EXPENSE && newTx.payee?.trim()) {
      await ensurePayeeSaved(newTx.payee, newTx.category);
    }

    if (db) {
      try {
        await setDoc(
          doc(db, `users/${user.uid}/transactions`, id),
          sanitizeFirestorePayload(
            {
              ...newTx,
              createdAt: new Date().toISOString(),
            },
            false
          )
        );
      } catch {
        // Saved in localStorage fallback
      }
    }
    return createdTx;
  };

  const handleUpdateTransaction = async (updatedTx: Transaction) => {
    if (!user) return;
    const prevTx = transactions.find(t => t.id === updatedTx.id);
    if (prevTx) {
      if (!prevTx.isArchived && updatedTx.isArchived) {
        appendAuditLog({
          category: 'FINANCE',
          action: 'ARCHIVE_TRANSACTION',
          targetLabel: `${updatedTx.category} (${settings.currencySymbol}${updatedTx.amount.toLocaleString()})`,
          details: `Archived ${updatedTx.type.toLowerCase()} transaction of ${settings.currencySymbol}${updatedTx.amount.toLocaleString()} on ${updatedTx.date}.`,
        });
      } else if (prevTx.amount !== updatedTx.amount || prevTx.category !== updatedTx.category) {
        appendAuditLog({
          category: 'FINANCE',
          action: 'UPDATE_TRANSACTION',
          targetLabel: `${updatedTx.category} (${settings.currencySymbol}${updatedTx.amount.toLocaleString()})`,
          details: `Modified transaction from ${settings.currencySymbol}${prevTx.amount.toLocaleString()} (${prevTx.category}) to ${settings.currencySymbol}${updatedTx.amount.toLocaleString()} (${updatedTx.category}).`,
        });
      }
    }

    setTransactions(prev => {
      const next = prev
        .map(t => (t.id === updatedTx.id ? updatedTx : t))
        .sort((a, b) => b.date.localeCompare(a.date));
      writeLocalStorage(`cfb_transactions_${user.uid}`, next);
      return next;
    });

    if (updatedTx.type === TransactionType.EXPENSE && updatedTx.payee?.trim()) {
      await ensurePayeeSaved(updatedTx.payee, updatedTx.category);
    }

    if (db) {
      try {
        const txRef = doc(db, `users/${user.uid}/transactions`, updatedTx.id);
        await setDoc(txRef, sanitizeFirestorePayload({ ...updatedTx }, true), {
          merge: true,
        });
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!user) return;
    const targetTx = transactions.find(t => t.id === id);
    if (targetTx) {
      appendAuditLog({
        category: 'FINANCE',
        action: 'DELETE_TRANSACTION',
        targetLabel: `${targetTx.category} (${settings.currencySymbol}${targetTx.amount.toLocaleString()})`,
        details: `Permanently deleted ${targetTx.type.toLowerCase()} transaction of ${settings.currencySymbol}${targetTx.amount.toLocaleString()} dated ${targetTx.date}${targetTx.description ? ` — "${targetTx.description}"` : ''}.`,
      });
    }
    setTransactions(prev => {
      const next = prev.filter(t => t.id !== id);
      writeLocalStorage(`cfb_transactions_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/transactions`, id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  // Members
  const handleAddMember = async (newMember: Omit<Member, 'id'>): Promise<Member | undefined> => {
    if (!user) return undefined;
    const id = generateLocalId('mem');
    const createdMember: Member = {
      ...newMember,
      id,
    };

    setMembers(prev => {
      const next = [...prev, createdMember].sort((a, b) => a.name.localeCompare(b.name));
      writeLocalStorage(`cfb_members_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await setDoc(
          doc(db, `users/${user.uid}/members`, id),
          sanitizeFirestorePayload({ ...newMember }, false)
        );
      } catch {
        // Saved in localStorage fallback
      }
    }

    return createdMember;
  };

  const handleUpdateMember = async (updatedMember: Member) => {
    if (!user) return;
    const prevMem = members.find(m => m.id === updatedMember.id);
    if (prevMem && !prevMem.isArchived && updatedMember.isArchived) {
      appendAuditLog({
        category: 'PEOPLE',
        action: 'ARCHIVE_MEMBER',
        targetLabel: updatedMember.name,
        details: `Moved member "${updatedMember.name}" to Out / Archived status.`,
      });
    }
    setMembers(prev => {
      const exists = prev.some(m => m.id === updatedMember.id);
      const next = (
        exists
          ? prev.map(m => (m.id === updatedMember.id ? updatedMember : m))
          : [...prev, updatedMember]
      ).sort((a, b) => a.name.localeCompare(b.name));
      writeLocalStorage(`cfb_members_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        const memRef = doc(db, `users/${user.uid}/members`, updatedMember.id);
        await setDoc(memRef, sanitizeFirestorePayload({ ...updatedMember }, true), {
          merge: true,
        });
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleDeleteMember = async (id: string) => {
    if (!user) return;
    const targetMem = members.find(m => m.id === id);
    if (targetMem) {
      appendAuditLog({
        category: 'PEOPLE',
        action: 'DELETE_MEMBER',
        targetLabel: targetMem.name,
        details: `Permanently deleted member profile "${targetMem.name}"${targetMem.phone ? ` (${targetMem.phone})` : ''}.`,
      });
    }
    setMembers(prev => {
      const next = prev.filter(m => m.id !== id);
      writeLocalStorage(`cfb_members_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/members`, id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  // Payees
  const handleAddPayee = async (newPayee: Omit<Payee, 'id'>) => {
    if (!user) return;
    const id = generateLocalId('pay');
    const createdPayee: Payee = {
      ...newPayee,
      id,
    };

    setPayees(prev => {
      const next = [...prev, createdPayee].sort((a, b) => a.name.localeCompare(b.name));
      writeLocalStorage(`cfb_payees_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await setDoc(
          doc(db, `users/${user.uid}/payees`, id),
          sanitizeFirestorePayload({ ...newPayee }, false)
        );
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleUpdatePayee = async (updatedPayee: Payee, oldName?: string) => {
    if (!user) return;
    const isDiscovered =
      updatedPayee.id.startsWith('discovered-') ||
      updatedPayee.id.startsWith('auto-payee-');
    const finalId = isDiscovered ? generateLocalId('pay') : updatedPayee.id;
    const recordToSave: Payee = { ...updatedPayee, id: finalId };

    setPayees(prev => {
      const exists = prev.some(
        p =>
          p.id === updatedPayee.id ||
          p.name.trim().toLowerCase() === (oldName || updatedPayee.name).trim().toLowerCase()
      );
      const next = exists
        ? prev.map(p =>
            p.id === updatedPayee.id ||
            p.name.trim().toLowerCase() === (oldName || updatedPayee.name).trim().toLowerCase()
              ? recordToSave
              : p
          )
        : [...prev, recordToSave];
      next.sort((a, b) => a.name.localeCompare(b.name));
      writeLocalStorage(`cfb_payees_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        const payeeRef = doc(db, `users/${user.uid}/payees`, finalId);
        await setDoc(payeeRef, sanitizeFirestorePayload({ ...recordToSave }, true), {
          merge: true,
        });
      } catch {
        // Saved in localStorage fallback
      }
    }

    // If payee was renamed, update matching past expense transactions
    if (oldName && oldName.trim() !== updatedPayee.name.trim()) {
      const matchingTxs = transactions.filter(
        t =>
          t.type === TransactionType.EXPENSE &&
          t.payee?.trim().toLowerCase() === oldName.trim().toLowerCase()
      );
      for (const tx of matchingTxs) {
        await handleUpdateTransaction({ ...tx, payee: updatedPayee.name.trim() });
      }
    }
  };

  const handleDeletePayee = async (id: string) => {
    if (!user) return;
    setPayees(prev => {
      const next = prev.filter(p => p.id !== id);
      writeLocalStorage(`cfb_payees_${user.uid}`, next);
      return next;
    });

    if (db && !id.startsWith('discovered-') && !id.startsWith('auto-payee-')) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/payees`, id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  // Budgets
  const handleAddBudget = async (newBudget: Omit<Budget, 'id'>) => {
    if (!user) return;
    const id = generateLocalId('bud');
    const createdBudget: Budget = {
      ...newBudget,
      id,
    };

    setBudgets(prev => {
      const next = [...prev, createdBudget];
      writeLocalStorage(`cfb_budgets_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await setDoc(
          doc(db, `users/${user.uid}/budgets`, id),
          sanitizeFirestorePayload({ ...newBudget }, false)
        );
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleUpdateBudget = async (updatedBudget: Budget) => {
    if (!user) return;
    setBudgets(prev => {
      const next = prev.map(b => (b.id === updatedBudget.id ? updatedBudget : b));
      writeLocalStorage(`cfb_budgets_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        const budRef = doc(db, `users/${user.uid}/budgets`, updatedBudget.id);
        await setDoc(budRef, sanitizeFirestorePayload({ ...updatedBudget }, true), {
          merge: true,
        });
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleDeleteBudget = async (id: string) => {
    if (!user) return;
    setBudgets(prev => {
      const next = prev.filter(b => b.id !== id);
      writeLocalStorage(`cfb_budgets_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/budgets`, id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  // Batches
  const handleAddBatch = async (newBatch: Omit<Batch, 'id'>): Promise<Batch | undefined> => {
    if (!user) return undefined;
    const id = generateLocalId('batch');
    const existingSeqs = batches
      .map(b => {
        const mBatch = `${b.batchNumber || ''} ${b.name || ''}`.match(/Batch\s*#?(\d+)/i);
        if (mBatch) return parseInt(mBatch[1], 10);
        const mEnd = (b.batchNumber || '').match(/(\d+)$/);
        if (mEnd) return parseInt(mEnd[1], 10);
        return 0;
      })
      .filter(n => !isNaN(n) && n > 0);
    const nextSeq = existingSeqs.length > 0 ? Math.max(...existingSeqs) + 1 : batches.length + 1;
    const defaultLabel = `Batch ${nextSeq}`;
    const batchNumber =
      newBatch.batchNumber?.trim() && /^Batch\s+\d+/i.test(newBatch.batchNumber.trim())
        ? newBatch.batchNumber.trim()
        : defaultLabel;
    const batchName = newBatch.name?.trim() || batchNumber;

    const createdBatch: Batch = {
      ...newBatch,
      id,
      name: batchName,
      batchNumber,
      status: newBatch.status || 'OPEN',
      createdAt: newBatch.createdAt || new Date().toISOString(),
    };

    setBatches(prev => {
      const next = [createdBatch, ...prev];
      writeLocalStorage(`cfb_batches_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await setDoc(
          doc(db, `users/${user.uid}/batches`, id),
          sanitizeFirestorePayload({ ...createdBatch }, false)
        );
      } catch {
        // Saved in localStorage fallback
      }
    }
    return createdBatch;
  };

  const handleUpdateBatch = async (updatedBatch: Batch) => {
    if (!user) return;
    setBatches(prev => {
      const next = prev
        .map(b => (b.id === updatedBatch.id ? updatedBatch : b))
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      writeLocalStorage(`cfb_batches_${user.uid}`, next);
      return next;
    });

    // Sync batchName on any attached transactions if renamed
    setTransactions(prev => {
      const hasChanges = prev.some(
        t => t.batchId === updatedBatch.id && t.batchName !== updatedBatch.name
      );
      if (!hasChanges) return prev;
      const next = prev.map(t =>
        t.batchId === updatedBatch.id ? { ...t, batchName: updatedBatch.name } : t
      );
      writeLocalStorage(`cfb_transactions_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        const batchRef = doc(db, `users/${user.uid}/batches`, updatedBatch.id);
        await setDoc(batchRef, sanitizeFirestorePayload({ ...updatedBatch }, true), {
          merge: true,
        });
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleDeleteBatch = async (id: string) => {
    if (!user) return;
    const targetBatch = batches.find(b => b.id === id);
    if (targetBatch) {
      appendAuditLog({
        category: 'FINANCE',
        action: 'DELETE_BATCH',
        targetLabel: targetBatch.name || targetBatch.batchNumber,
        details: `Deleted batch "${targetBatch.name || targetBatch.batchNumber}" dated ${targetBatch.date}.`,
      });
    }
    setBatches(prev => {
      const next = prev.filter(b => b.id !== id);
      writeLocalStorage(`cfb_batches_${user.uid}`, next);
      return next;
    });

    // Unlink transactions that were in this batch so transactions are preserved
    const linkedTxs = transactions.filter(t => t.batchId === id);
    if (linkedTxs.length > 0) {
      for (const tx of linkedTxs) {
        await handleUpdateTransaction({
          ...tx,
          batchId: undefined,
          batchName: undefined,
        });
      }
    }

    if (db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/batches`, id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  // Funds & Inter-Fund Transfers
  const handleAddFund = async (newFund: Omit<Fund, 'id'>) => {
    if (!user) return;
    const id = generateLocalId('fund');
    const createdFund: Fund = { ...newFund, id };

    setFunds(prev => {
      const cleaned = newFund.isDefault
        ? prev.map(f => ({ ...f, isDefault: false }))
        : prev;
      const next = [...cleaned, createdFund];
      writeLocalStorage(`cfb_funds_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await setDoc(
          doc(db, `users/${user.uid}/funds`, id),
          sanitizeFirestorePayload({ ...newFund }, false)
        );
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleUpdateFund = async (updatedFund: Fund) => {
    if (!user) return;
    setFunds(prev => {
      const next = prev.map(f => {
        if (f.id === updatedFund.id) return updatedFund;
        if (updatedFund.isDefault) return { ...f, isDefault: false };
        return f;
      });
      writeLocalStorage(`cfb_funds_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        const fundRef = doc(db, `users/${user.uid}/funds`, updatedFund.id);
        await setDoc(fundRef, sanitizeFirestorePayload({ ...updatedFund }, true), {
          merge: true,
        });
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleSaveAllFunds = async (nextFunds: Fund[]) => {
    if (!user) return;
    setFunds(nextFunds);
    writeLocalStorage(`cfb_funds_${user.uid}`, nextFunds);

    if (db) {
      for (const f of nextFunds) {
        try {
          const fundRef = doc(db, `users/${user.uid}/funds`, f.id);
          await setDoc(fundRef, sanitizeFirestorePayload({ ...f }, true), {
            merge: true,
          });
        } catch {
          // Saved in localStorage fallback
        }
      }
    }
  };

  const handleAssignCategoryToFund = async (
    categoryName: string,
    targetFundId: string,
    oldCategoryName?: string
  ) => {
    if (!user) return;
    const nextFunds = funds.map(f => {
      const existing = (f.connectedCategories || []).filter(
        c =>
          c.toLowerCase() !== categoryName.toLowerCase() &&
          (!oldCategoryName || c.toLowerCase() !== oldCategoryName.toLowerCase())
      );
      if (f.id === targetFundId) {
        return { ...f, connectedCategories: [...existing, categoryName] };
      }
      return { ...f, connectedCategories: existing };
    });

    await handleSaveAllFunds(nextFunds);
  };

  const handleDeleteFund = async (id: string) => {
    if (!user) return;
    const targetFund = funds.find(f => f.id === id);
    if (targetFund) {
      appendAuditLog({
        category: 'FINANCE',
        action: 'DELETE_FUND',
        targetLabel: targetFund.name,
        details: `Deleted fund "${targetFund.name}".`,
      });
    }
    setFunds(prev => {
      const next = prev.filter(f => f.id !== id);
      writeLocalStorage(`cfb_funds_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/funds`, id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  const handleAddFundTransfer = async (transfer: Omit<FundTransfer, 'id'>) => {
    if (!user) return;
    const id = generateLocalId('trf');
    const createdTransfer: FundTransfer = { ...transfer, id };

    setFundTransfers(prev => {
      const next = [createdTransfer, ...prev];
      writeLocalStorage(`cfb_fund_transfers_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await setDoc(
          doc(db, `users/${user.uid}/fundTransfers`, id),
          sanitizeFirestorePayload({ ...transfer }, false)
        );
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleDeleteFundTransfer = async (id: string) => {
    if (!user) return;
    setFundTransfers(prev => {
      const next = prev.filter(tr => tr.id !== id);
      writeLocalStorage(`cfb_fund_transfers_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/fundTransfers`, id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  // Bank & Cash Accounts + Cash Deposits / Inter-Account Transfers
  const handleSaveAllBankAccounts = async (nextAccounts: BankAccount[]) => {
    if (!user) return;
    setBankAccounts(nextAccounts);
    writeLocalStorage(`cfb_bank_accounts_${user.uid}`, nextAccounts);

    if (db) {
      for (const acc of nextAccounts) {
        try {
          const accRef = doc(db, `users/${user.uid}/bankAccounts`, acc.id);
          await setDoc(accRef, sanitizeFirestorePayload({ ...acc }, true), {
            merge: true,
          });
        } catch {
          // Saved in localStorage fallback
        }
      }
    }
  };

  const handleAddBankAccount = async (
    newAcc: Omit<BankAccount, 'id'>,
    assignedFundIds?: string[]
  ) => {
    if (!user) return;
    const id = generateLocalId('acc');
    const isCashAcc = newAcc.accountKind === 'CASH';
    const filteredMethods = (newAcc.connectedPaymentMethods || []).filter(pm =>
      isCashAcc
        ? pm.trim().toLowerCase() === 'cash'
        : pm.trim().toLowerCase() !== 'cash'
    );
    const createdAcc: BankAccount = {
      ...newAcc,
      id,
      connectedPaymentMethods:
        isCashAcc && filteredMethods.length === 0 ? ['Cash'] : filteredMethods,
    };

    const claimsCash = (createdAcc.connectedPaymentMethods || []).some(
      pm => pm.trim().toLowerCase() === 'cash'
    );
    const cleanedExisting = bankAccounts.map(a => ({
      ...a,
      connectedPaymentMethods: (a.connectedPaymentMethods || []).filter(
        pm => !(claimsCash && pm.trim().toLowerCase() === 'cash')
      ),
    }));
    const nextAccounts = [...cleanedExisting, createdAcc];
    await handleSaveAllBankAccounts(nextAccounts);

    if (assignedFundIds && !isCashAcc) {
      const assignedSet = new Set(assignedFundIds);
      const nextFunds = funds.map(f => {
        // Only assign if not already locked to a different active bank account
        const lockedToOther =
          f.bankAccountId &&
          f.bankAccountId !== id &&
          nextAccounts.some(a => !a.isArchived && a.accountKind === 'BANK' && a.id === f.bankAccountId);
        if (assignedSet.has(f.id) && !lockedToOther) {
          return { ...f, bankAccountId: id };
        }
        if (f.bankAccountId === id && !assignedSet.has(f.id)) {
          return { ...f, bankAccountId: undefined };
        }
        return f;
      });
      await handleSaveAllFunds(nextFunds);
    }
  };

  const handleUpdateBankAccount = async (
    updatedAcc: BankAccount,
    assignedFundIds?: string[]
  ) => {
    if (!user) return;
    const prevAcc = bankAccounts.find(a => a.id === updatedAcc.id);
    if (prevAcc && prevAcc.openingBalance !== updatedAcc.openingBalance) {
      appendAuditLog({
        category: 'FINANCE',
        action: 'MODIFY_BANK_BALANCE',
        targetLabel: updatedAcc.name,
        details: `Modified opening balance of "${updatedAcc.name}" from ${settings.currencySymbol}${(prevAcc.openingBalance || 0).toLocaleString()} to ${settings.currencySymbol}${(updatedAcc.openingBalance || 0).toLocaleString()}.`,
      });
    } else if (prevAcc && !prevAcc.isArchived && updatedAcc.isArchived) {
      appendAuditLog({
        category: 'FINANCE',
        action: 'ARCHIVE_BANK_ACCOUNT',
        targetLabel: updatedAcc.name,
        details: `Archived account "${updatedAcc.name}".`,
      });
    }
    const isCashAcc = updatedAcc.accountKind === 'CASH';
    const filteredMethods = (updatedAcc.connectedPaymentMethods || []).filter(pm =>
      isCashAcc
        ? pm.trim().toLowerCase() === 'cash'
        : pm.trim().toLowerCase() !== 'cash'
    );
    const sanitizedAcc: BankAccount = {
      ...updatedAcc,
      connectedPaymentMethods: filteredMethods,
    };

    const claimsCash = (sanitizedAcc.connectedPaymentMethods || []).some(
      pm => pm.trim().toLowerCase() === 'cash'
    );
    const nextAccounts = bankAccounts.map(a => {
      if (a.id === sanitizedAcc.id) return sanitizedAcc;
      return {
        ...a,
        connectedPaymentMethods: (a.connectedPaymentMethods || []).filter(
          pm => !(claimsCash && pm.trim().toLowerCase() === 'cash')
        ),
      };
    });
    await handleSaveAllBankAccounts(nextAccounts);

    if (assignedFundIds && !isCashAcc) {
      const assignedSet = new Set(assignedFundIds);
      const nextFunds = funds.map(f => {
        const lockedToOther =
          f.bankAccountId &&
          f.bankAccountId !== sanitizedAcc.id &&
          nextAccounts.some(a => !a.isArchived && a.accountKind === 'BANK' && a.id === f.bankAccountId);
        if (assignedSet.has(f.id) && !lockedToOther) {
          return { ...f, bankAccountId: sanitizedAcc.id };
        }
        if (f.bankAccountId === sanitizedAcc.id && !assignedSet.has(f.id)) {
          return { ...f, bankAccountId: undefined };
        }
        return f;
      });
      await handleSaveAllFunds(nextFunds);
    }
  };

  const handleAssignPaymentMethodToAccount = async (
    methodName: string,
    targetAccountId: string | string[],
    oldMethodName?: string
  ) => {
    if (!user) return;
    const isCashMethod = methodName.trim().toLowerCase() === 'cash';

    if (Array.isArray(targetAccountId)) {
      const targetSet = new Set(targetAccountId.filter(Boolean));
      const nextAccounts = bankAccounts.map(acc => {
        const filtered = (acc.connectedPaymentMethods || []).filter(
          pm =>
            pm.toLowerCase() !== methodName.toLowerCase() &&
            (!oldMethodName || pm.toLowerCase() !== oldMethodName.toLowerCase())
        );
        const canConnect = isCashMethod
          ? acc.accountKind === 'CASH'
          : acc.accountKind === 'BANK';
        if (targetSet.has(acc.id) && canConnect) {
          return {
            ...acc,
            connectedPaymentMethods: [...filtered, methodName],
          };
        }
        return {
          ...acc,
          connectedPaymentMethods: filtered,
        };
      });
      await handleSaveAllBankAccounts(nextAccounts);
      return;
    }

    // Support "DISCONNECT::<accountId>" syntax for disconnecting a single bank wire in Workflow
    if (typeof targetAccountId === 'string' && targetAccountId.startsWith('DISCONNECT::')) {
      const removeAccId = targetAccountId.replace('DISCONNECT::', '');
      const nextAccounts = bankAccounts.map(acc => {
        if (acc.id !== removeAccId) return acc;
        return {
          ...acc,
          connectedPaymentMethods: (acc.connectedPaymentMethods || []).filter(
            pm => pm.toLowerCase() !== methodName.toLowerCase()
          ),
        };
      });
      await handleSaveAllBankAccounts(nextAccounts);
      return;
    }

    const nextAccounts = bankAccounts.map(acc => {
      const filtered = (acc.connectedPaymentMethods || []).filter(
        pm =>
          pm.toLowerCase() !== methodName.toLowerCase() &&
          (!oldMethodName || pm.toLowerCase() !== oldMethodName.toLowerCase())
      );
      if (!targetAccountId) {
        return {
          ...acc,
          connectedPaymentMethods: filtered,
        };
      }
      const canConnect = isCashMethod
        ? acc.accountKind === 'CASH'
        : acc.accountKind === 'BANK';
      if (acc.id === targetAccountId && canConnect) {
        return {
          ...acc,
          connectedPaymentMethods: [...filtered, methodName],
        };
      }
      if (isCashMethod) {
        return {
          ...acc,
          connectedPaymentMethods: filtered,
        };
      }
      // For non-cash method when adding a single wire (or renaming), keep existing connections on other banks (updated if renamed)
      if (oldMethodName && oldMethodName.toLowerCase() !== methodName.toLowerCase()) {
        const hadOld = (acc.connectedPaymentMethods || []).some(
          pm => pm.toLowerCase() === oldMethodName.toLowerCase()
        );
        if (hadOld && acc.accountKind === 'BANK') {
          return {
            ...acc,
            connectedPaymentMethods: [...filtered, methodName],
          };
        }
      }
      return acc;
    });
    await handleSaveAllBankAccounts(nextAccounts);
  };

  const handleDeleteBankAccount = async (id: string) => {
    if (!user) return;
    const targetAcc = bankAccounts.find(a => a.id === id);
    if (targetAcc) {
      appendAuditLog({
        category: 'FINANCE',
        action: 'DELETE_BANK_ACCOUNT',
        targetLabel: targetAcc.name,
        details: `Permanently deleted account "${targetAcc.name}" (${targetAcc.bankName || targetAcc.accountKind}).`,
      });
    }
    setBankAccounts(prev => {
      const next = prev.filter(a => a.id !== id);
      writeLocalStorage(`cfb_bank_accounts_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/bankAccounts`, id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  const handleAddAccountTransfer = async (transfer: Omit<AccountTransfer, 'id'>) => {
    if (!user) return;
    const id = generateLocalId('actrf');
    const createdTransfer: AccountTransfer = { ...transfer, id };

    setAccountTransfers(prev => {
      const next = [createdTransfer, ...prev];
      writeLocalStorage(`cfb_account_transfers_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await setDoc(
          doc(db, `users/${user.uid}/accountTransfers`, id),
          sanitizeFirestorePayload({ ...transfer }, false)
        );
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleDeleteAccountTransfer = async (id: string) => {
    if (!user) return;
    setAccountTransfers(prev => {
      const next = prev.filter(tr => tr.id !== id);
      writeLocalStorage(`cfb_account_transfers_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/accountTransfers`, id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  const handleBatchUpdateTransactionsReconciliation = async (
    txUpdates: { id: string; isReconciled: boolean; reconciledAt?: string }[],
    transferUpdates: { id: string; isReconciled: boolean; reconciledAt?: string }[],
    accountUpdate?: BankAccount
  ) => {
    if (!user) return;

    if (txUpdates.length > 0) {
      const txUpdateMap = new Map(txUpdates.map(u => [u.id, u]));
      setTransactions(prev => {
        const next = prev.map(tx => {
          const u = txUpdateMap.get(tx.id);
          if (!u) return tx;
          return {
            ...tx,
            isReconciled: u.isReconciled,
            reconciledAt: u.reconciledAt,
          };
        });
        writeLocalStorage(`cfb_transactions_${user.uid}`, next);
        return next;
      });

      if (db) {
        for (const u of txUpdates) {
          try {
            const txRef = doc(db, `users/${user.uid}/transactions`, u.id);
            await setDoc(
              txRef,
              { isReconciled: u.isReconciled, reconciledAt: u.reconciledAt || null },
              { merge: true }
            );
          } catch {
            // Saved in localStorage fallback
          }
        }
      }
    }

    if (transferUpdates.length > 0) {
      const trUpdateMap = new Map(transferUpdates.map(u => [u.id, u]));
      setAccountTransfers(prev => {
        const next = prev.map(tr => {
          const u = trUpdateMap.get(tr.id);
          if (!u) return tr;
          return {
            ...tr,
            isReconciled: u.isReconciled,
            reconciledAt: u.reconciledAt,
          };
        });
        writeLocalStorage(`cfb_account_transfers_${user.uid}`, next);
        return next;
      });

      if (db) {
        for (const u of transferUpdates) {
          try {
            const trRef = doc(db, `users/${user.uid}/accountTransfers`, u.id);
            await setDoc(
              trRef,
              { isReconciled: u.isReconciled, reconciledAt: u.reconciledAt || null },
              { merge: true }
            );
          } catch {
            // Saved in localStorage fallback
          }
        }
      }
    }

    if (accountUpdate) {
      await handleUpdateBankAccount(accountUpdate);
    }
  };

  const handleSaveReconciliation = async (
    record: Omit<ReconciliationRecord, 'id'>,
    txUpdates: { id: string; isReconciled: boolean; reconciledAt?: string }[],
    transferUpdates: { id: string; isReconciled: boolean; reconciledAt?: string }[],
    updatedAccount: BankAccount
  ) => {
    if (!user) return;
    await handleBatchUpdateTransactionsReconciliation(
      txUpdates,
      transferUpdates,
      updatedAccount
    );

    const id = generateLocalId('rec');
    const createdRecord: ReconciliationRecord = { ...record, id };
    setReconciliationHistory(prev => {
      const next = [createdRecord, ...prev];
      writeLocalStorage(`cfb_reconciliations_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await setDoc(
          doc(db, `users/${user.uid}/reconciliations`, id),
          sanitizeFirestorePayload({ ...record }, false)
        );
      } catch {
        // Saved in localStorage fallback
      }
    }
  };

  const handleUndoReconciliation = async (record: ReconciliationRecord) => {
    if (!user) return;
    const txUpdates = (record.reconciledTransactionIds || []).map(id => ({
      id,
      isReconciled: false,
      reconciledAt: undefined,
    }));
    const transferUpdates = (record.reconciledTransferIds || []).map(id => ({
      id,
      isReconciled: false,
      reconciledAt: undefined,
    }));

    await handleBatchUpdateTransactionsReconciliation(txUpdates, transferUpdates);

    setReconciliationHistory(prev => {
      const next = prev.filter(r => r.id !== record.id);
      writeLocalStorage(`cfb_reconciliations_${user.uid}`, next);
      return next;
    });

    if (db) {
      try {
        await deleteDoc(doc(db, `users/${user.uid}/reconciliations`, record.id));
      } catch {
        // Removed in localStorage fallback
      }
    }
  };

  // Active (non-archived) records for KPIs, Dashboard, Reports, and AI Advisor
  const activeTransactions = transactions.filter(t => !t.isArchived);
  const activeMembers = members.filter(m => !m.isArchived);
  const activeBudgets = budgets.filter(b => !b.isArchived);

  const openFlutterSettings = () => {
    setSettingsTab('INSTALL_MOBILE');
    setCurrentView(View.SETTINGS);
  };

  const [isPageHelpOpen, setIsPageHelpOpen] = useState(false);
  const [overrideHelpKey, setOverrideHelpKey] = useState<string | null>(null);
  const [isInteractiveHelpMode, setIsInteractiveHelpMode] = useState(false);
  const [mobileHeaderPortalEl, setMobileHeaderPortalEl] = useState<HTMLDivElement | null>(null);
  const [mobileHeaderLeadingPortalEl, setMobileHeaderLeadingPortalEl] = useState<HTMLDivElement | null>(null);
  const [hasPortaledMobileActions, setHasPortaledMobileActions] = useState(false);
  const [hideMobilePageTitle, setHideMobilePageTitle] = useState(false);

  const activePageTitle =
    currentView === View.HOME_HUB
      ? 'Home Hub'
      : currentView === View.MEMBERS
      ? membersTab === 'DASHBOARD'
        ? 'People Dashboard'
        : membersTab === 'INDIVIDUALS'
        ? 'Members'
        : membersTab === 'HOUSEHOLDS'
        ? 'Households'
        : membersTab === 'GROUPS'
        ? 'Groups'
        : membersTab === 'TEAMS'
        ? 'Teams'
        : membersTab === 'FOLLOW_UPS'
        ? 'Follow-Ups'
        : membersTab === 'CONNECTION_CARD'
        ? 'Connection Card'
        : membersTab === 'PRAYER_REQUESTS'
        ? 'Prayer Requests'
        : membersTab === 'COMMUNICATION'
        ? 'Communication'
        : 'Custom Profile Fields'
      : currentView === View.SUNDAY_SCHOOL
      ? 'Sunday School'
      : currentView === View.EVENTS
      ? eventsTab === 'CALENDAR'
        ? 'Calendar'
        : 'Events'
      : currentView === View.APPOINTMENTS
      ? 'Pastoral Care'
      : currentView === View.SERVICE_PLAN
      ? 'Service Setlist'
      : currentView === View.BLACKOUT_DATES
      ? 'Blockout Dates'
      : currentView === View.CHECKIN_KIOSK
      ? 'Check-In Kiosk'
      : currentView === View.CHILD_SAFETY
      ? 'Child Safety'
      : currentView === View.INVENTORY
      ? 'Inventory'
      : currentView === View.ROOMS_RESOURCES
      ? 'Rooms & Resources'
      : currentView === View.MARRIAGE_REGISTRY
      ? marriageTab === 'DASHBOARD'
        ? 'Registry Dashboard'
        : marriageTab === 'CUSTOM_FIELDS'
        ? 'Custom Registry Fields'
        : marriageTab === 'MESSAGES'
        ? 'Registry Messages'
        : 'Pastoral Registry & Vault'
      : currentView === View.MINISTRY_PLANNER
      ? 'Tasks'
      : currentView === View.FORMS
      ? 'Forms'
      : currentView === View.CERTIFICATES
      ? 'Certificates'
      : currentView === View.EMAIL_BUILDER
      ? 'Email Designer'
      : currentView === View.PORTAL_STUDIO
      ? portalTab === 'WEBSITE'
        ? 'Website Builder'
        : portalTab === 'MOBILE_APP'
        ? 'App Builder'
        : portalTab === 'SERMONS'
        ? 'Media'
        : portalTab === 'MEDIA'
        ? 'Drive'
        : portalTab === 'BLOGS'
        ? 'Blogs'
        : portalTab === 'BIBLE'
        ? 'Bible'
        : portalTab === 'EVENTS'
        ? 'Events'
        : portalTab === 'PRAYER'
        ? 'Prayer Wall'
        : portalTab === 'GIVING'
        ? 'Online Giving'
        : portalTab === 'DOMAIN'
        ? 'Domain & SSL'
        : 'Website Builder'
      : currentView === View.DASHBOARD
      ? 'Financial Dashboard'
      : currentView === View.ADD_TRANSACTION
      ? 'Add Transaction'
      : currentView === View.TRANSACTIONS ||
        currentView === View.INCOME ||
        currentView === View.EXPENSE
      ? 'Transactions'
      : currentView === View.BATCHES
      ? 'Batches'
      : currentView === View.FUNDS
      ? 'Funds'
      : currentView === View.BANK_ACCOUNTS
      ? 'Accounts'
      : currentView === View.RECONCILIATION
      ? 'Bank Reconciliation'
      : currentView === View.WORKFLOW
      ? 'Financial Workflow'
      : currentView === View.CATEGORIES
      ? 'Categories'
      : currentView === View.PAYMENT_METHODS
      ? 'Payment Methods'
      : currentView === View.PAYEES
      ? 'Payees'
      : currentView === View.BUDGETS
      ? 'Budgets'
      : currentView === View.STATEMENTS
      ? 'Giving Statements'
      : currentView === View.REPORTS
      ? 'Financial Reports'
      : currentView === View.OVERALL_REPORT
      ? 'Overall Report'
      : currentView === View.FILE_MANAGER
      ? 'Receipt Vault'
      : currentView === View.ARCHIVE
      ? 'Archive'
      : currentView === View.AI_ADVISOR
      ? 'Church AI Advisor'
      : currentView === View.IMPORT_EXPORT
      ? 'Import & Export'
      : currentView === View.QA_DIAGNOSTICS
      ? 'Diagnostics'
      : currentView === View.NOTIFICATIONS
      ? 'Notifications'
      : currentView === View.SETTINGS
      ? settingsTab === 'PROFILE'
        ? 'Profile & Church Settings'
        : settingsTab === 'APP'
        ? 'App Settings'
        : settingsTab === 'NOTIFICATIONS'
        ? 'Notification Settings'
        : settingsTab === 'AUDIT_LOG'
        ? 'Audit Log'
        : 'Install App'
      : settings.churchName;

  const activePageKey =
    currentView === View.HOME_HUB
      ? 'HOME_HUB'
      : currentView === View.MEMBERS
      ? membersTab === 'DASHBOARD'
        ? 'PEOPLE_DASHBOARD'
        : membersTab === 'INDIVIDUALS'
        ? 'MEMBERS'
        : membersTab === 'HOUSEHOLDS'
        ? 'HOUSEHOLDS'
        : membersTab === 'GROUPS'
        ? 'GROUPS'
        : membersTab === 'TEAMS'
        ? 'TEAMS'
        : membersTab === 'FOLLOW_UPS'
        ? 'FOLLOW_UPS'
        : membersTab === 'PRAYER_REQUESTS'
        ? 'PRAYER_REQUESTS'
        : membersTab === 'COMMUNICATION'
        ? 'COMMUNICATION'
        : 'CUSTOM_FIELDS'
      : currentView === View.SUNDAY_SCHOOL
      ? 'SUNDAY_SCHOOL'
      : currentView === View.EVENTS
      ? eventsTab === 'CALENDAR'
        ? 'CALENDAR'
        : 'EVENTS'
      : currentView === View.APPOINTMENTS
      ? 'APPOINTMENTS'
      : currentView === View.SERVICE_PLAN
      ? 'SERVICE_PLAN'
      : currentView === View.MINISTRY_PLANNER
      ? 'TASKS'
      : currentView === View.FORMS
      ? 'FORMS'
      : currentView === View.CERTIFICATES
      ? 'CERTIFICATES'
      : currentView === View.EMAIL_BUILDER
      ? 'EMAIL_BUILDER'
      : currentView === View.PORTAL_STUDIO
      ? 'PORTAL_STUDIO'
      : currentView === View.DASHBOARD
      ? 'FINANCE_DASHBOARD'
      : currentView === View.ADD_TRANSACTION
      ? 'ADD_TRANSACTION'
      : currentView === View.TRANSACTIONS ||
        currentView === View.INCOME ||
        currentView === View.EXPENSE
      ? 'TRANSACTIONS'
      : currentView === View.BATCHES
      ? 'BATCHES'
      : currentView === View.FUNDS
      ? 'FUNDS'
      : currentView === View.BANK_ACCOUNTS
      ? 'BANK_ACCOUNTS'
      : currentView === View.RECONCILIATION
      ? 'RECONCILIATION'
      : currentView === View.WORKFLOW
      ? 'WORKFLOW'
      : currentView === View.CATEGORIES
      ? 'CATEGORIES'
      : currentView === View.PAYMENT_METHODS
      ? 'PAYMENT_METHODS'
      : currentView === View.PAYEES
      ? 'PAYEES'
      : currentView === View.BUDGETS
      ? 'BUDGETS'
      : currentView === View.STATEMENTS
      ? 'STATEMENTS'
      : currentView === View.REPORTS
      ? 'REPORTS'
      : currentView === View.OVERALL_REPORT
      ? 'OVERALL_REPORT'
      : currentView === View.IMPORT_EXPORT
      ? 'IMPORT_EXPORT'
      : currentView === View.NOTIFICATIONS
      ? 'NOTIFICATIONS'
      : currentView === View.SETTINGS
      ? 'SETTINGS'
      : String(currentView);

  if (configError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-velaza-50 dark:bg-black transition-colors duration-200 p-4">
        <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-2xl shadow-xl p-8 text-center border border-velaza-100 dark:border-neutral-800">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600 dark:text-red-400">
            <ServerOff className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-velaza-900 dark:text-white mb-2">
            Backend Connection Failed
          </h2>
          <p className="text-velaza-600 dark:text-slate-400 mb-6 text-sm">
            The app cannot connect to Firebase. Please check your Project ID configuration.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-velaza-800 text-white px-6 py-3 rounded-xl font-bold hover:bg-velaza-900 transition-colors"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const isStandaloneLiveSite =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('liveSite') === '1';

  if (isStandaloneLiveSite) {
    const portalSnap = loadStoredPortalSnapshot(settings);
    return (
      <div className="min-h-screen">
        <StandalonePublicWebsite
          siteConfig={portalSnap.siteConfig}
          churchName={settings.churchName}
          churchLogo={settings.logoUrl}
          sermons={portalSnap.sermons}
          mediaItems={portalSnap.mediaItems}
          blogs={portalSnap.blogs}
          articles={portalSnap.articles}
          forms={settings.churchForms || []}
          events={settings.churchEvents || []}
          funds={funds}
          prayerRequests={settings.prayerRequests || []}
          members={members}
          currencySymbol={settings.currencySymbol}
          votd={portalSnap.votd}
          onQuickGive={(amount, fundId, donorName) => {
            const selectedFund = funds.find(f => f.id === fundId) || funds[0];
            handleAddTransaction({
              date: new Date().toISOString().slice(0, 10),
              amount,
              type: TransactionType.INCOME,
              category: selectedFund?.name || 'Online Giving',
              fundId: selectedFund?.id || '',
              description: `Public Website Giving — ${donorName}`,
              paymentMethod: 'Online',
              memberId: '',
            });
          }}
          onQuickPray={(requesterName, title, details) => {
            const today = new Date().toISOString().slice(0, 10);
            handleSaveSettings({
              ...settings,
              prayerRequests: [
                {
                  id: `pray-${Date.now()}`,
                  requesterName,
                  title,
                  requestText: details,
                  categories: ['Portal'],
                  date: today,
                  status: 'ACTIVE',
                  isConfidential: false,
                  createdAt: today,
                },
                ...(settings.prayerRequests || []),
              ],
            });
          }}
        />
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-velaza-50 dark:bg-black transition-colors duration-200">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 text-velaza-600 animate-spin" />
          <p className="text-sm font-medium text-velaza-500">Loading Church Fin Book...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`min-h-screen flex flex-col ${settings.darkMode ? 'dark' : ''}`}>
        <OfflineIndicator />
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(globalSaveConfirm)}
        mode={globalSaveConfirm?.mode || 'SAVE'}
        itemLabel={globalSaveConfirm?.label}
        onCancel={() => setGlobalSaveConfirm(null)}
        onConfirm={() => {
          const fn = globalSaveConfirm?.onConfirm;
          setGlobalSaveConfirm(null);
          fn?.();
        }}
      />
        <Auth />
      </div>
    );
  }

  if (showOnboarding) {
    return (
      <div className={`min-h-screen flex flex-col ${settings.darkMode ? 'dark' : ''}`}>
        <OfflineIndicator />
        <Onboarding
          user={user}
          onComplete={handleSaveSettings}
          defaultName={userProfile?.name}
        />
      </div>
    );
  }

  return (
    <PageHelpContext.Provider
      value={{
        activePageKey: overrideHelpKey || activePageKey,
        activePageTitle,
        openPageHelp: (key?: string) => {
          setOverrideHelpKey(key || null);
          setIsPageHelpOpen(true);
        },
        closePageHelp: () => {
          setIsPageHelpOpen(false);
          setOverrideHelpKey(null);
        },
        isInteractiveHelpMode,
        setIsInteractiveHelpMode,
        mobileHeaderPortalEl,
        mobileHeaderLeadingPortalEl,
        hasPortaledMobileActions,
        setHasPortaledMobileActions,
        hideMobilePageTitle,
        setHideMobilePageTitle,
      }}
    >
    {(() => {
      const archivedCount =
        transactions.filter(t => t.isArchived).length +
        funds.filter(f => f.isArchived).length +
        budgets.filter(b => b.isArchived).length +
        members.filter(m => m.isArchived).length +
        payees.filter(p => p.isArchived).length +
        batches.filter(b => b.isArchived).length;
      const openBatchesCount = batches.filter(
        b => !b.isArchived && b.status !== 'CLOSED'
      ).length;
      const notificationsCount =
        openBatchesCount +
        (settings.newcomerFollowUps || []).filter(
          f =>
            Boolean(f.prayerRequest?.trim()) ||
            (f.prayerCategories && f.prayerCategories.length > 0) ||
            Boolean(f.nextFollowUpDate && !f.convertedMemberId)
        ).length;

      const workspaceInnerContent = (
        <>
            {settings.memberPortalPreview && (
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-extrabold text-sm flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                      {userProfile?.photoURL || settings.logoUrl ? (
                        <img
                          src={userProfile?.photoURL || settings.logoUrl}
                          alt={settings.joinedChurchName || settings.churchName}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <Church className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                        {settings.joinedChurchName || settings.churchName} — Member Portal
                      </p>
                      <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                        {[
                          settings.addressLine,
                          settings.city,
                          settings.state,
                          settings.country,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(
                      [
                        {
                          id: 'CHAT',
                          label: 'Chat',
                          active: currentView === View.MEMBERS && membersTab === 'COMMUNICATION',
                          onClick: () => {
                            setMembersTab('COMMUNICATION');
                            setCurrentView(View.MEMBERS);
                          },
                        },
                        {
                          id: 'GROUPS',
                          label: 'Groups',
                          active: currentView === View.MEMBERS && membersTab === 'GROUPS',
                          onClick: () => {
                            setMembersTab('GROUPS');
                            setCurrentView(View.MEMBERS);
                          },
                        },
                        {
                          id: 'TEAMS',
                          label: 'Teams',
                          active: currentView === View.MEMBERS && membersTab === 'TEAMS',
                          onClick: () => {
                            setMembersTab('TEAMS');
                            setCurrentView(View.MEMBERS);
                          },
                        },
                        {
                          id: 'FORMS',
                          label: 'Forms',
                          active: currentView === View.FORMS,
                          onClick: () => setCurrentView(View.FORMS),
                        },
                        {
                          id: 'EVENTS',
                          label: 'Events',
                          active: currentView === View.EVENTS,
                          onClick: () => setCurrentView(View.EVENTS),
                        },
                        {
                          id: 'APPOINTMENTS',
                          label: 'Pastoral Care',
                          active: currentView === View.APPOINTMENTS,
                          onClick: () => setCurrentView(View.APPOINTMENTS),
                        },
                      ] as const
                    ).map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={item.onClick}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          item.active
                            ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                            : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={() => {
                        handleSaveSettings({
                          ...settings,
                          memberPortalPreview: false,
                        });
                        setCurrentView(View.SETTINGS);
                        setSettingsTab('PROFILE');
                      }}
                      className="px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 cursor-pointer"
                    >
                      Back to Admin
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="w-full touch-pan-y">
              <Suspense
                fallback={
                  <div className="py-16 flex flex-col items-center justify-center gap-2 text-velaza-500">
                    <Loader2 className="w-7 h-7 animate-spin text-velaza-600" />
                    <span className="text-xs font-semibold">Loading view...</span>
                  </div>
                }
              >
              {currentView === View.HOME_HUB && (
                <HomeHub
                  churchName={settings.churchName}
                  administratorName={userProfile?.name || user?.email?.split('@')[0] || 'Administrator'}
                  currencySymbol={settings.currencySymbol}
                  transactions={activeTransactions}
                  members={activeMembers}
                  budgets={activeBudgets}
                  batches={batches}
                  bankAccounts={bankAccounts}
                  funds={funds}
                  events={settings.churchEvents || []}
                  groups={settings.customGroups || []}
                  attendanceSessions={settings.sundaySchoolAttendance || []}
                  servicePlans={settings.servicePlans || []}
                  prayerRequests={settings.prayerRequests || []}
                  followUps={settings.newcomerFollowUps || []}
                  chatConversations={settings.chatConversations || []}
                  darkMode={Boolean(settings.darkMode)}
                  onNavigateView={setCurrentView}
                  onNavigateMembersTab={setMembersTab}
                  onNavigateEventsTab={setEventsTab}
                  onQuickAddTransaction={txType => {
                    setPreselectedAdd({
                      type: txType === 'INCOME' ? TransactionType.INCOME : TransactionType.EXPENSE,
                    });
                    setCurrentView(View.ADD_TRANSACTION);
                  }}
                />
              )}

              {currentView === View.DASHBOARD && (
                <Dashboard
                  transactions={activeTransactions}
                  members={activeMembers}
                  budgets={activeBudgets}
                  bankAccounts={bankAccounts}
                  accountTransfers={accountTransfers}
                  currencySymbol={settings.currencySymbol}
                  onNavigate={setCurrentView}
                  onOpenInstallSettings={openFlutterSettings}
                />
              )}

              {(currentView === View.TRANSACTIONS ||
                currentView === View.ADD_TRANSACTION ||
                currentView === View.INCOME ||
                currentView === View.EXPENSE) && (
                <TransactionSection
                  quickEntryOnly={currentView === View.ADD_TRANSACTION}
                  onViewAllTransactions={() => setCurrentView(View.TRANSACTIONS)}
                  initialFilter={
                    currentView === View.INCOME
                      ? 'INCOME'
                      : currentView === View.EXPENSE
                      ? 'EXPENSE'
                      : 'ALL'
                  }
                  initialCategoryFilter={initialCategoryFilter}
                  onClearInitialCategoryFilter={() => setInitialCategoryFilter(null)}
                  initialPaymentMethodFilter={initialPaymentMethodFilter}
                  onClearInitialPaymentMethodFilter={() =>
                    setInitialPaymentMethodFilter(null)
                  }
                  initialFundFilter={initialFundFilter}
                  onClearInitialFundFilter={() => setInitialFundFilter(null)}
                  transactions={transactions}
                  members={members}
                  payees={payees}
                  budgets={budgets}
                  funds={funds}
                  batches={batches}
                  customCategories={settings.customCategories || []}
                  deletedDefaultCategories={settings.deletedDefaultCategories || []}
                  customPaymentMethods={settings.customPaymentMethods || []}
                  deletedDefaultPaymentMethods={
                    settings.deletedDefaultPaymentMethods || []
                  }
                  onSavePaymentMethods={handleSavePaymentMethods}
                  preselectedAdd={preselectedAdd}
                  onClearPreselectedAdd={() => setPreselectedAdd(null)}
                  onNavigateCategories={() => setCurrentView(View.CATEGORIES)}
                  onNavigatePayees={() => setCurrentView(View.PAYEES)}
                  onNavigatePaymentMethods={() =>
                    setCurrentView(View.PAYMENT_METHODS)
                  }
                  onAddTransaction={handleAddTransaction}
                  onUpdateTransaction={handleUpdateTransaction}
                  onDeleteTransaction={handleDeleteTransaction}
                  onAddMember={handleAddMember}
                  onAddPayee={handleAddPayee}
                  onAddBatch={handleAddBatch}
                  onUpdateBatch={handleUpdateBatch}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {currentView === View.BATCHES && (
                <Batches
                  batches={batches}
                  transactions={transactions}
                  members={members}
                  payees={payees}
                  funds={funds}
                  budgets={budgets}
                  bankAccounts={bankAccounts}
                  accountTransfers={accountTransfers}
                  customCategories={settings.customCategories || []}
                  deletedDefaultCategories={settings.deletedDefaultCategories || []}
                  customPaymentMethods={settings.customPaymentMethods || []}
                  deletedDefaultPaymentMethods={
                    settings.deletedDefaultPaymentMethods || []
                  }
                  onAddBatch={handleAddBatch}
                  onUpdateBatch={handleUpdateBatch}
                  onDeleteBatch={handleDeleteBatch}
                  onAddTransaction={handleAddTransaction}
                  onUpdateTransaction={handleUpdateTransaction}
                  onDeleteTransaction={handleDeleteTransaction}
                  onAddAccountTransfer={handleAddAccountTransfer}
                  currencySymbol={settings.currencySymbol}
                  churchName={settings.churchName}
                />
              )}

              {currentView === View.FUNDS && (
                <Funds
                  funds={funds}
                  fundTransfers={fundTransfers}
                  transactions={transactions}
                  members={members}
                  bankAccounts={bankAccounts}
                  customCategories={settings.customCategories || []}
                  deletedDefaultCategories={settings.deletedDefaultCategories || []}
                  onAddFund={handleAddFund}
                  onUpdateFund={handleUpdateFund}
                  onSaveAllFunds={handleSaveAllFunds}
                  onDeleteFund={handleDeleteFund}
                  onAddTransfer={handleAddFundTransfer}
                  onDeleteTransfer={handleDeleteFundTransfer}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {currentView === View.BANK_ACCOUNTS && (
                <BankAccounts
                  bankAccounts={bankAccounts}
                  accountTransfers={accountTransfers}
                  transactions={transactions}
                  funds={funds}
                  customPaymentMethods={settings.customPaymentMethods || []}
                  deletedDefaultPaymentMethods={
                    settings.deletedDefaultPaymentMethods || []
                  }
                  onAddBankAccount={handleAddBankAccount}
                  onUpdateBankAccount={handleUpdateBankAccount}
                  onSaveAllBankAccounts={handleSaveAllBankAccounts}
                  onDeleteBankAccount={handleDeleteBankAccount}
                  onAddAccountTransfer={handleAddAccountTransfer}
                  onDeleteAccountTransfer={handleDeleteAccountTransfer}
                  onOpenReconciliation={accountId => {
                    setInitialReconcileAccountId(accountId);
                    setCurrentView(View.RECONCILIATION);
                  }}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {currentView === View.RECONCILIATION && (
                <BankReconciliation
                  bankAccounts={bankAccounts}
                  accountTransfers={accountTransfers}
                  transactions={transactions}
                  funds={funds}
                  batches={batches}
                  reconciliationHistory={reconciliationHistory}
                  initialAccountId={initialReconcileAccountId}
                  customPaymentMethods={settings.customPaymentMethods || []}
                  deletedDefaultPaymentMethods={
                    settings.deletedDefaultPaymentMethods || []
                  }
                  onSaveReconciliation={handleSaveReconciliation}
                  onUndoReconciliation={handleUndoReconciliation}
                  onQuickAddAdjustmentTransaction={handleAddTransaction}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {currentView === View.WORKFLOW && (
                <WorkflowDiagram
                  transactions={transactions}
                  members={members}
                  payees={payees}
                  funds={funds}
                  budgets={budgets}
                  bankAccounts={bankAccounts}
                  batches={batches}
                  customCategories={settings.customCategories || []}
                  deletedDefaultCategories={settings.deletedDefaultCategories || []}
                  customPaymentMethods={settings.customPaymentMethods || []}
                  deletedDefaultPaymentMethods={
                    settings.deletedDefaultPaymentMethods || []
                  }
                  onAddMember={handleAddMember}
                  onUpdateMember={handleUpdateMember}
                  onDeleteMember={handleDeleteMember}
                  onAddPayee={handleAddPayee}
                  onUpdatePayee={handleUpdatePayee}
                  onDeletePayee={handleDeletePayee}
                  onSaveCustomCategories={handleSaveCustomCategories}
                  onAssignCategoryToFund={handleAssignCategoryToFund}
                  onRenameCategoryInTransactions={async (oldName, newName, type) => {
                    const matchingTxs = transactions.filter(
                      t => t.type === type && t.category === oldName
                    );
                    for (const tx of matchingTxs) {
                      await handleUpdateTransaction({ ...tx, category: newName });
                    }
                  }}
                  onAddFund={handleAddFund}
                  onUpdateFund={handleUpdateFund}
                  onDeleteFund={handleDeleteFund}
                  onAddBudget={handleAddBudget}
                  onUpdateBudget={handleUpdateBudget}
                  onDeleteBudget={handleDeleteBudget}
                  onAddBatch={handleAddBatch}
                  onUpdateBatch={handleUpdateBatch}
                  onDeleteBatch={handleDeleteBatch}
                  onSavePaymentMethods={handleSavePaymentMethods}
                  onAssignPaymentMethodToAccount={handleAssignPaymentMethodToAccount}
                  onRenamePaymentMethodInTransactions={async (oldName, newName) => {
                    const matchingTxs = transactions.filter(
                      t =>
                        (t.paymentMethod || '').toLowerCase() ===
                        oldName.toLowerCase()
                    );
                    for (const tx of matchingTxs) {
                      await handleUpdateTransaction({
                        ...tx,
                        paymentMethod: newName,
                      });
                    }
                  }}
                  onAddBankAccount={handleAddBankAccount}
                  onUpdateBankAccount={handleUpdateBankAccount}
                  onDeleteBankAccount={handleDeleteBankAccount}
                  onOpenReconciliation={accountId => {
                    if (accountId) setInitialReconcileAccountId(accountId);
                    setCurrentView(View.RECONCILIATION);
                  }}
                  onNavigateView={view => setCurrentView(view)}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {currentView === View.CATEGORIES && (
                <Categories
                  transactions={activeTransactions}
                  members={activeMembers}
                  funds={funds}
                  customCategories={settings.customCategories || []}
                  deletedDefaultCategories={settings.deletedDefaultCategories || []}
                  onSaveCustomCategories={handleSaveCustomCategories}
                  onAssignCategoryToFund={handleAssignCategoryToFund}
                  onRenameCategoryInTransactions={async (oldName, newName, type) => {
                    const matchingTxs = transactions.filter(
                      t => t.type === type && t.category === oldName
                    );
                    for (const tx of matchingTxs) {
                      await handleUpdateTransaction({ ...tx, category: newName });
                    }
                  }}
                  onViewCategoryTransactions={categoryName => {
                    setInitialCategoryFilter(categoryName);
                    setCurrentView(View.TRANSACTIONS);
                  }}
                  onQuickAddTransaction={(type, categoryName) => {
                    setPreselectedAdd({ type, category: categoryName });
                    setCurrentView(View.TRANSACTIONS);
                  }}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {currentView === View.PAYMENT_METHODS && (
                <PaymentMethods
                  customPaymentMethods={settings.customPaymentMethods || []}
                  deletedDefaultPaymentMethods={
                    settings.deletedDefaultPaymentMethods || []
                  }
                  bankAccounts={bankAccounts}
                  onSavePaymentMethods={handleSavePaymentMethods}
                  onAssignPaymentMethodToAccount={handleAssignPaymentMethodToAccount}
                  onRenamePaymentMethodInTransactions={async (oldName, newName) => {
                    const matchingTxs = transactions.filter(
                      t =>
                        (t.paymentMethod || '').toLowerCase() ===
                        oldName.toLowerCase()
                    );
                    for (const tx of matchingTxs) {
                      await handleUpdateTransaction({
                        ...tx,
                        paymentMethod: newName,
                      });
                    }
                  }}
                />
              )}

              {currentView === View.BUDGETS && (
                <Budgets
                  budgets={budgets}
                  transactions={transactions}
                  funds={funds}
                  customCategories={settings.customCategories || []}
                  deletedDefaultCategories={settings.deletedDefaultCategories || []}
                  members={members}
                  onAddBudget={handleAddBudget}
                  onUpdateBudget={handleUpdateBudget}
                  onDeleteBudget={handleDeleteBudget}
                  onQuickAddTransaction={(type, budgetId, categoryName) => {
                    setPreselectedAdd({ type, budgetId, category: categoryName });
                    setCurrentView(View.TRANSACTIONS);
                  }}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {(currentView === View.MEMBERS || currentView === View.EMAIL_BUILDER) && (
                <Members
                  administratorName={userProfile?.name || settings.administratorName}
                  onNavigateView={setCurrentView}
                  standaloneEmailBuilderMode={currentView === View.EMAIL_BUILDER}
                  members={members}
                  onAddMember={handleAddMember}
                  onUpdateMember={handleUpdateMember}
                  onDeleteMember={handleDeleteMember}
                  transactions={activeTransactions}
                  funds={funds}
                  churchName={settings.churchName}
                  replyToEmail={settings.emailReplyTo}
                  onQuickAddIncomeForMember={memberId => {
                    setPreselectedAdd({ type: TransactionType.INCOME, memberId });
                    setCurrentView(View.TRANSACTIONS);
                  }}
                  currencySymbol={settings.currencySymbol}
                  activeGroupTab={membersTab}
                  onChangeGroupTab={setMembersTab}
                  customMemberFields={settings.customMemberFields}
                  onSaveCustomMemberFields={nextFields =>
                    handleSaveSettings({
                      ...settings,
                      customMemberFields: nextFields,
                    })
                  }
                  customGroups={settings.customGroups}
                  onSaveCustomGroups={nextGroups =>
                    handleSaveSettings({
                      ...settings,
                      customGroups: nextGroups,
                    })
                  }
                  customGroupCategories={settings.customGroupCategories}
                  deletedDefaultGroupCategories={settings.deletedDefaultGroupCategories}
                  onSaveGroupCategories={(nextCustom, nextDeleted) =>
                    handleSaveSettings({
                      ...settings,
                      customGroupCategories: nextCustom,
                      deletedDefaultGroupCategories: nextDeleted,
                    })
                  }
                  customTeams={settings.customTeams}
                  onSaveCustomTeams={nextTeams =>
                    handleSaveSettings({
                      ...settings,
                      customTeams: nextTeams,
                    })
                  }
                  customTeamCategories={settings.customTeamCategories}
                  deletedDefaultTeamCategories={settings.deletedDefaultTeamCategories}
                  onSaveTeamCategories={(nextCustom, nextDeleted) =>
                    handleSaveSettings({
                      ...settings,
                      customTeamCategories: nextCustom,
                      deletedDefaultTeamCategories: nextDeleted,
                    })
                  }
                  messageTemplates={settings.messageTemplates}
                  onSaveMessageTemplates={nextTemplates =>
                    handleSaveSettings({
                      ...settings,
                      messageTemplates: nextTemplates,
                    })
                  }
                  followUpStages={settings.followUpStages}
                  onSaveFollowUpStages={nextStages =>
                    handleSaveSettings({
                      ...settings,
                      followUpStages: nextStages,
                    })
                  }
                  newcomerFollowUps={settings.newcomerFollowUps}
                  onSaveNewcomerFollowUps={nextFollowUps =>
                    handleSaveSettings({
                      ...settings,
                      newcomerFollowUps: nextFollowUps,
                    })
                  }
                  connectionCardConfig={settings.connectionCardConfig}
                  onSaveConnectionCardConfig={nextConfig =>
                    handleSaveSettings({
                      ...settings,
                      connectionCardConfig: nextConfig,
                    })
                  }
                  prayerRequests={settings.prayerRequests}
                  onSavePrayerRequests={nextRequests =>
                    handleSaveSettings({
                      ...settings,
                      prayerRequests: nextRequests,
                    })
                  }
                  churchAppointments={settings.churchAppointments}
                  onSaveChurchAppointments={nextAppointments =>
                    handleSaveSettings({
                      ...settings,
                      churchAppointments: nextAppointments,
                    })
                  }
                  churchAppointmentTypes={settings.churchAppointmentTypes}
                  onSaveChurchAppointmentTypes={nextTypes =>
                    handleSaveSettings({
                      ...settings,
                      churchAppointmentTypes: nextTypes,
                    })
                  }
                  globalCallReminder={settings.globalCallReminder}
                  onSaveGlobalCallReminder={nextReminder =>
                    handleSaveSettings({
                      ...settings,
                      globalCallReminder: nextReminder,
                    })
                  }
                  communicationLogs={settings.communicationLogs}
                  onSaveCommunicationLogs={nextLogs =>
                    handleSaveSettings({
                      ...settings,
                      communicationLogs: nextLogs,
                    })
                  }
                  initialCommDraft={commDraft}
                  onClearInitialCommDraft={() => setCommDraft(null)}
                  chatConversations={settings.chatConversations}
                  onSaveChatConversations={nextChats =>
                    handleSaveSettings({
                      ...settings,
                      chatConversations: nextChats,
                    })
                  }
                  churchTasks={settings.churchTasks}
                  onSaveChurchTasks={nextTasks =>
                    handleSaveSettings({
                      ...settings,
                      churchTasks: nextTasks,
                    })
                  }
                  churchForms={settings.churchForms}
                  onSaveChurchForms={nextForms =>
                    handleSaveSettings({
                      ...settings,
                      churchForms: nextForms,
                    })
                  }
                  churchEvents={settings.churchEvents}
                  onSaveChurchEvents={nextEvents =>
                    handleSaveSettings({
                      ...settings,
                      churchEvents: nextEvents,
                    })
                  }
                  blackoutDates={settings.blackoutDates}
                  onSaveBlackoutDates={nextBlackout =>
                    handleSaveSettings({
                      ...settings,
                      blackoutDates: nextBlackout,
                    })
                  }
                  currentUserName={
                    userProfile?.name || settings.administratorName || 'Administrator'
                  }
                  onReturnToSundaySchool={() => {
                    if (commDraft?.returnToView === 'SUNDAY_SCHOOL') {
                      setCommDraft(null);
                    }
                    setCurrentView(View.SUNDAY_SCHOOL);
                  }}
                  autoOpenAddMemberFromSundaySchool={autoOpenAddMemberFromSS}
                  onCompleteAddMemberFromSundaySchool={() => {
                    setAutoOpenAddMemberFromSS(false);
                    setCurrentView(View.SUNDAY_SCHOOL);
                  }}
                  initialSelectedMemberId={selectedMemberIdFromSS}
                  onClearInitialSelectedMemberId={() => setSelectedMemberIdFromSS(null)}
                  initialProfileTab={initialProfileTabForMember}
                  onClearInitialProfileTab={() => setInitialProfileTabForMember(null)}
                  onOpenEventInEventsPage={(eventId, memberId) => {
                    setMemberProfileReturnState({ memberId, profileTab: 'EVENTS' });
                    setInitialEventIdFromProfile(eventId);
                    setEventsTab('EVENTS');
                    setCurrentView(View.EVENTS);
                  }}
                  onOpenBlockoutDatesForMember={memberId => {
                    setMemberProfileReturnState({ memberId, profileTab: 'VOLUNTEERING' });
                    setInitialBlockoutMemberIdFromProfile(memberId);
                    setCurrentView(View.BLACKOUT_DATES);
                  }}
                  onOpenFormForMember={(formId, memberId) => {
                    setMemberProfileReturnState({ memberId, profileTab: 'FORMS' });
                    setInitialFormForProfile({ formId, memberId });
                    setCurrentView(View.FORMS);
                  }}
                  onOpenCertificatesForMember={memberId => {
                    setMemberProfileReturnState({ memberId, profileTab: 'OVERVIEW' });
                    setInitialCertificateMemberId(memberId);
                    setCurrentView(View.CERTIFICATES);
                  }}
                  sundaySchoolClasses={settings.sundaySchoolClasses}
                  sundaySchoolAttendance={settings.sundaySchoolAttendance}
                  sundaySchoolBadges={settings.sundaySchoolBadges}
                  sundaySchoolExamRecords={settings.sundaySchoolExamRecords}
                  sundaySchoolArchivedYears={settings.sundaySchoolArchivedYears}
                  onRecordAuditLog={appendAuditLog}
                />
              )}

              {currentView === View.SUNDAY_SCHOOL && (
                <SundaySchoolManager
                  members={members}
                  classes={settings.sundaySchoolClasses}
                  homeworkItems={settings.sundaySchoolHomework}
                  attendanceSessions={settings.sundaySchoolAttendance}
                  badges={settings.sundaySchoolBadges}
                  academicConfig={settings.sundaySchoolAcademicConfig}
                  customBadgeTypes={settings.sundaySchoolCustomBadgeTypes}
                  examRecords={settings.sundaySchoolExamRecords}
                  lessonPreps={settings.sundaySchoolLessonPreps}
                  prepCategories={settings.sundaySchoolPrepCategories}
                  archivedYears={settings.sundaySchoolArchivedYears}
                  customGroups={settings.customGroups}
                  churchEvents={settings.churchEvents || []}
                  onSaveChurchEvents={nextEvents =>
                    handleSaveSettings({
                      ...settings,
                      churchEvents: nextEvents,
                    })
                  }
                  onSaveSundaySchoolData={payload =>
                    handleSaveSettings({
                      ...settings,
                      ...payload,
                    })
                  }
                  onAddMember={handleAddMember}
                  onUpdateMember={handleUpdateMember}
                  onOpenCommunicationDraft={draft => {
                    setCommDraft(draft);
                    setMembersTab('COMMUNICATION');
                    setCurrentView(View.MEMBERS);
                  }}
                  onOpenAddMemberFromSundaySchool={classId => {
                    setPendingSundaySchoolEnrollClassId(classId);
                    setAutoOpenAddMemberFromSS(true);
                    setMembersTab('INDIVIDUALS');
                    setCurrentView(View.MEMBERS);
                  }}
                  onOpenMemberProfile={memberId => {
                    setSelectedMemberIdFromSS(memberId);
                    setMembersTab('INDIVIDUALS');
                    setCurrentView(View.MEMBERS);
                  }}
                  initialOpenEnrollForClassId={pendingSundaySchoolEnrollClassId}
                  onClearInitialOpenEnroll={() =>
                    setPendingSundaySchoolEnrollClassId(null)
                  }
                  currentUserName={
                    userProfile?.name || settings.administratorName || 'Administrator'
                  }
                  defaultBiblePrimaryLang={settings.defaultBiblePrimaryLang}
                  defaultBibleVersionCode={settings.defaultBibleVersionCode}
                  defaultSecondaryBibleEnabled={settings.defaultSecondaryBibleEnabled}
                  defaultSecondaryBibleLang={settings.defaultSecondaryBibleLang}
                  defaultSecondaryBibleVersionCode={settings.defaultSecondaryBibleVersionCode}
                />
              )}

              {currentView === View.EVENTS && (
                <EventsManager
                  events={settings.churchEvents}
                  appointments={settings.churchAppointments}
                  servicePlans={settings.servicePlans}
                  forms={settings.churchForms}
                  onSaveServicePlans={nextPlans =>
                    handleSaveSettings({
                      ...settings,
                      servicePlans: nextPlans,
                    })
                  }
                  onNavigateToServicePlan={() => {
                    setCurrentView(View.SERVICE_PLAN);
                  }}
                  onNavigateToForms={() => {
                    setCurrentView(View.FORMS);
                  }}
                  onSaveEvents={nextEvents =>
                    handleSaveSettings({
                      ...settings,
                      churchEvents: nextEvents,
                    })
                  }
                  members={members}
                  groups={settings.customGroups}
                  teams={settings.customTeams}
                  funds={funds}
                  batches={batches}
                  customCategories={settings.customCategories || []}
                  customEventCategories={settings.customEventCategories}
                  onSaveCustomEventCategories={nextEventCats =>
                    handleSaveSettings({
                      ...settings,
                      customEventCategories: nextEventCats,
                    })
                  }
                  currencySymbol={settings.currencySymbol}
                  onAddBatch={handleAddBatch}
                  onAddTransaction={handleAddTransaction}
                  churchName={settings.churchName}
                  activeTab={eventsTab}
                  onChangeTab={setEventsTab}
                  onOpenCommunicationDraft={draft => {
                    setCommDraft(draft);
                    setMembersTab('COMMUNICATION');
                    setCurrentView(View.MEMBERS);
                  }}
                  initialEventId={initialEventIdFromProfile}
                  blackoutDates={settings.blackoutDates}
                  sundaySchoolClasses={settings.sundaySchoolClasses}
                  roomsResources={settings.churchRoomsResources}
                  initialOpenCreateFromServicePlan={initialCreateEventFromServicePlan}
                  onClearInitialOpenCreateFromServicePlan={() =>
                    setInitialCreateEventFromServicePlan(false)
                  }
                  onReturnToServicePlan={() => {
                    setInitialCreateEventFromServicePlan(false);
                    setCurrentView(View.SERVICE_PLAN);
                  }}
                  returnToMemberName={
                    memberProfileReturnState
                      ? members.find(m => m.id === memberProfileReturnState.memberId)?.name ||
                        'Member'
                      : null
                  }
                  onReturnToMemberProfile={
                    memberProfileReturnState
                      ? () => {
                          setSelectedMemberIdFromSS(memberProfileReturnState.memberId);
                          setInitialProfileTabForMember(memberProfileReturnState.profileTab);
                          setInitialEventIdFromProfile(null);
                          setMemberProfileReturnState(null);
                          setMembersTab('INDIVIDUALS');
                          setCurrentView(View.MEMBERS);
                        }
                      : undefined
                  }
                />
              )}

              {currentView === View.CHILD_SAFETY && (
                <ChildSafetyManager
                  records={settings.childSafetyRecords || []}
                  members={members}
                  onSaveRecords={nextRecords =>
                    handleSaveSettings({
                      ...settings,
                      childSafetyRecords: nextRecords,
                    })
                  }
                />
              )}

              {currentView === View.INVENTORY && (
                <InventoryManager
                  items={settings.churchInventoryItems || []}
                  onSaveItems={nextItems =>
                    handleSaveSettings({
                      ...settings,
                      churchInventoryItems: nextItems,
                    })
                  }
                />
              )}

              {currentView === View.ROOMS_RESOURCES && (
                <RoomsResourcesManager
                  items={settings.churchRoomsResources}
                  onSaveItems={nextRooms =>
                    handleSaveSettings({
                      ...settings,
                      churchRoomsResources: nextRooms,
                    })
                  }
                />
              )}

              {currentView === View.MARRIAGE_REGISTRY && (
                <MarriageRegistryManager
                  activeTab={marriageTab}
                  onChangeTab={setMarriageTab}
                  records={settings.marriageRegistryRecords}
                  onSaveRecords={nextRecords =>
                    handleSaveSettings({
                      ...settings,
                      marriageRegistryRecords: nextRecords,
                    })
                  }
                  commLogs={settings.marriageRegistryCommLogs}
                  onSaveCommLogs={nextLogs =>
                    handleSaveSettings({
                      ...settings,
                      marriageRegistryCommLogs: nextLogs,
                    })
                  }
                  registrarSettings={settings.marriageRegistrySettings}
                  onSaveRegistrarSettings={nextRegSettings =>
                    handleSaveSettings({
                      ...settings,
                      marriageRegistrySettings: nextRegSettings,
                    })
                  }
                  customRegistryFields={settings.customRegistryFields}
                  onSaveCustomRegistryFields={nextCustomRegFields =>
                    handleSaveSettings({
                      ...settings,
                      customRegistryFields: nextCustomRegFields,
                    })
                  }
                  churchMembers={members}
                />
              )}

              {currentView === View.BLACKOUT_DATES && (
                <BlackoutDatesManager
                  members={members}
                  teams={settings.customTeams || []}
                  records={settings.blackoutDates}
                  onSaveRecords={nextRecords =>
                    handleSaveSettings({
                      ...settings,
                      blackoutDates: nextRecords,
                    })
                  }
                  initialMemberId={initialBlockoutMemberIdFromProfile}
                  initialOpenForm={Boolean(initialBlockoutMemberIdFromProfile)}
                  returnToMemberName={
                    memberProfileReturnState
                      ? members.find(m => m.id === memberProfileReturnState.memberId)?.name ||
                        'Member'
                      : null
                  }
                  onReturnToMemberProfile={
                    memberProfileReturnState
                      ? () => {
                          setSelectedMemberIdFromSS(memberProfileReturnState.memberId);
                          setInitialProfileTabForMember(memberProfileReturnState.profileTab);
                          setInitialBlockoutMemberIdFromProfile(null);
                          setMemberProfileReturnState(null);
                          setMembersTab('INDIVIDUALS');
                          setCurrentView(View.MEMBERS);
                        }
                      : undefined
                  }
                />
              )}

              {currentView === View.CHECKIN_KIOSK && (
                <CheckInKioskManager
                  members={members}
                  events={settings.churchEvents || []}
                  onSaveEvents={nextEvents =>
                    handleSaveSettings({
                      ...settings,
                      churchEvents: nextEvents,
                    })
                  }
                  sundaySchoolClasses={settings.sundaySchoolClasses || []}
                  roomsResources={settings.churchRoomsResources}
                  printerConfig={settings.printerConfig}
                  connectionCardConfig={settings.connectionCardConfig}
                  groups={(settings.customGroups || []).map(g => g.name)}
                  teams={(settings.customTeams || []).map(t => t.name)}
                  onOpenPrinterSettings={() => {
                    setSettingsTab('APP');
                    setCurrentView(View.SETTINGS);
                  }}
                  churchName={settings.churchName}
                  onSubmitConnectionCard={payload => {
                    const todayIso = new Date().toISOString().slice(0, 10);
                    const customSummary = payload.customFieldValues
                      ? Object.entries(payload.customFieldValues)
                          .filter(([, v]) => v !== '' && v !== false && v !== undefined)
                          .map(([k, v]) => `${k}: ${v === true ? 'Yes' : v}`)
                          .join(' · ')
                      : '';
                    const newFollowUp = {
                      id: `fu_kiosk_${Date.now()}`,
                      name: payload.fullName,
                      phone: payload.phone,
                      email: payload.email,
                      visitDate: todayIso,
                      stageId: 'stage_welcome',
                      stage: 'NEW_VISITOR',
                      followUpCategory: 'NEWCOMER',
                      alreadyBaptized: payload.alreadyBaptized,
                      wantsBaptism: payload.wantsBaptism,
                      assignedMemberId: payload.assignedMemberId,
                      assignedMemberName: payload.assignedMemberName,
                      customFieldValues: payload.customFieldValues,
                      source: `Kiosk Connection Card (${payload.visitType})`,
                      notes: [
                        payload.familySize ? `Family size: ${payload.familySize}` : '',
                        payload.interests.length > 0
                          ? `Interests: ${payload.interests.join(', ')}`
                          : '',
                        payload.alreadyBaptized ? 'Already Baptized' : '',
                        payload.wantsBaptism ? 'Interested in Baptism' : '',
                        payload.prayerRequest ? `Prayer: ${payload.prayerRequest}` : '',
                        customSummary,
                      ]
                        .filter(Boolean)
                        .join(' · '),
                      createdAt: new Date().toISOString(),
                    };
                    handleSaveSettings({
                      ...settings,
                      newcomerFollowUps: [
                        newFollowUp as any,
                        ...(settings.newcomerFollowUps || []),
                      ],
                    });
                  }}
                />
              )}

              {currentView === View.APPOINTMENTS && (
                <AppointmentsManager
                  appointments={settings.churchAppointments}
                  appointmentTypes={settings.churchAppointmentTypes}
                  onSaveAppointments={nextAppointments =>
                    handleSaveSettings({
                      ...settings,
                      churchAppointments: nextAppointments,
                    })
                  }
                  onSaveAppointmentTypes={nextTypes =>
                    handleSaveSettings({
                      ...settings,
                      churchAppointmentTypes: nextTypes,
                    })
                  }
                  members={members}
                  churchName={settings.churchName}
                />
              )}

              {currentView === View.SERVICE_PLAN && (
                <ServicePlanManager
                  members={members}
                  teams={settings.customTeams}
                  onSaveTeams={nextTeams =>
                    handleSaveSettings({
                      ...settings,
                      customTeams: nextTeams,
                    })
                  }
                  events={settings.churchEvents || []}
                  onSaveEvents={nextEvents =>
                    handleSaveSettings({
                      ...settings,
                      churchEvents: nextEvents,
                    })
                  }
                  onNavigateToTeams={() => {
                    setMembersTab('TEAMS');
                    setCurrentView(View.MEMBERS);
                  }}
                  onNavigateToEvents={() => {
                    setEventsTab('EVENTS');
                    setCurrentView(View.EVENTS);
                  }}
                  onCreateNewEventInEventsPage={() => {
                    setInitialCreateEventFromServicePlan(true);
                    setEventsTab('EVENTS');
                    setCurrentView(View.EVENTS);
                  }}
                  churchName={settings.churchName}
                  servicePlans={settings.servicePlans || []}
                  onSaveServicePlans={nextPlans =>
                    handleSaveSettings({
                      ...settings,
                      servicePlans: nextPlans,
                    })
                  }
                  worshipSongs={settings.worshipSongs || []}
                  onSaveWorshipSongs={nextSongs =>
                    handleSaveSettings({
                      ...settings,
                      worshipSongs: nextSongs,
                    })
                  }
                />
              )}

              {currentView === View.MINISTRY_PLANNER && (
                <MinistryPlanner
                  tasks={settings.churchTasks}
                  projects={settings.churchProjects}
                  onSaveTasks={nextTasks =>
                    handleSaveSettings({
                      ...settings,
                      churchTasks: nextTasks,
                    })
                  }
                  onSaveProjects={nextProjects =>
                    handleSaveSettings({
                      ...settings,
                      churchProjects: nextProjects,
                    })
                  }
                  currentUserName={
                    userProfile?.name || settings.administratorName || 'Administrator'
                  }
                  plans={settings.ministryPlans}
                  onSavePlans={nextPlans =>
                    handleSaveSettings({
                      ...settings,
                      ministryPlans: nextPlans,
                    })
                  }
                  members={members}
                  teams={settings.customTeams}
                />
              )}

              {currentView === View.FORMS && (
                <FormsManager
                  forms={settings.churchForms}
                  onSaveForms={nextForms =>
                    handleSaveSettings({
                      ...settings,
                      churchForms: nextForms,
                    })
                  }
                  members={members}
                  onAddMember={handleAddMember}
                  onUpdateMember={handleUpdateMember}
                  customMemberFields={settings.customMemberFields}
                  customFormCategories={settings.customFormCategories}
                  deletedDefaultFormCategories={settings.deletedDefaultFormCategories}
                  onSaveFormCategories={(nextCustom, nextDeleted) =>
                    handleSaveSettings({
                      ...settings,
                      customFormCategories: nextCustom,
                      deletedDefaultFormCategories: nextDeleted,
                    })
                  }
                  initialFormId={initialFormForProfile?.formId || null}
                  initialFillMemberId={initialFormForProfile?.memberId || null}
                  onClearInitialFormId={() => setInitialFormForProfile(null)}
                  returnToMemberName={
                    memberProfileReturnState
                      ? members.find(m => m.id === memberProfileReturnState.memberId)?.name ||
                        'Member'
                      : null
                  }
                  onReturnToMemberProfile={
                    memberProfileReturnState
                      ? () => {
                          setSelectedMemberIdFromSS(memberProfileReturnState.memberId);
                          setInitialProfileTabForMember(memberProfileReturnState.profileTab);
                          setInitialFormForProfile(null);
                          setMemberProfileReturnState(null);
                          setMembersTab('INDIVIDUALS');
                          setCurrentView(View.MEMBERS);
                        }
                      : undefined
                  }
                />
              )}

              {currentView === View.CERTIFICATES && (
                <CertificatesManager
                  members={members}
                  settings={settings}
                  churchName={settings.churchName}
                  churchLogo={settings.logoUrl}
                  initialMemberId={initialCertificateMemberId}
                  defaultBiblePrimaryLang={settings.defaultBiblePrimaryLang}
                  defaultBibleVersionCode={settings.defaultBibleVersionCode}
                  defaultSecondaryBibleEnabled={settings.defaultSecondaryBibleEnabled}
                  defaultSecondaryBibleLang={settings.defaultSecondaryBibleLang}
                  defaultSecondaryBibleVersionCode={settings.defaultSecondaryBibleVersionCode}
                  returnToMemberName={
                    memberProfileReturnState
                      ? members.find(m => m.id === memberProfileReturnState.memberId)?.name ||
                        'Member'
                      : null
                  }
                  onReturnToMemberProfile={
                    memberProfileReturnState
                      ? () => {
                          setSelectedMemberIdFromSS(memberProfileReturnState.memberId);
                          setInitialProfileTabForMember(memberProfileReturnState.profileTab);
                          setInitialCertificateMemberId(null);
                          setMemberProfileReturnState(null);
                          setMembersTab('INDIVIDUALS');
                          setCurrentView(View.MEMBERS);
                        }
                      : undefined
                  }
                />
              )}

              {currentView === View.PAYEES && (
                <Payees
                  payees={payees}
                  transactions={activeTransactions}
                  customCategories={settings.customCategories || []}
                  deletedDefaultCategories={settings.deletedDefaultCategories || []}
                  onAddPayee={handleAddPayee}
                  onUpdatePayee={handleUpdatePayee}
                  onDeletePayee={handleDeletePayee}
                  onQuickAddExpenseForPayee={(payeeName, defaultCategory) => {
                    setPreselectedAdd({
                      type: TransactionType.EXPENSE,
                      category: defaultCategory,
                      payee: payeeName,
                    });
                    setCurrentView(View.TRANSACTIONS);
                  }}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {currentView === View.FILE_MANAGER && (
                <FileManager
                  transactions={activeTransactions}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {currentView === View.ARCHIVE && (
                <ArchiveManager
                  transactions={transactions}
                  funds={funds}
                  budgets={budgets}
                  members={members}
                  payees={payees}
                  batches={batches}
                  settings={settings}
                  onSaveSettings={handleSaveSettings}
                  currencySymbol={settings.currencySymbol}
                  onRestoreTransaction={tx =>
                    handleUpdateTransaction({
                      ...tx,
                      isArchived: false,
                      archivedAt: undefined,
                    })
                  }
                  onDeleteTransaction={handleDeleteTransaction}
                  onRestoreFund={fund =>
                    handleUpdateFund({
                      ...fund,
                      isArchived: false,
                      archivedAt: undefined,
                    })
                  }
                  onDeleteFund={handleDeleteFund}
                  onRestoreBudget={budget =>
                    handleUpdateBudget({
                      ...budget,
                      isArchived: false,
                      archivedAt: undefined,
                    })
                  }
                  onDeleteBudget={handleDeleteBudget}
                  onRestoreMember={member =>
                    handleUpdateMember({
                      ...member,
                      isArchived: false,
                      archivedAt: undefined,
                    })
                  }
                  onDeleteMember={handleDeleteMember}
                  onRestorePayee={payee =>
                    handleUpdatePayee({
                      ...payee,
                      isArchived: false,
                      archivedAt: undefined,
                    })
                  }
                  onDeletePayee={handleDeletePayee}
                  onRestoreBatch={batch =>
                    handleUpdateBatch({
                      ...batch,
                      isArchived: false,
                      archivedAt: undefined,
                    })
                  }
                  onDeleteBatch={handleDeleteBatch}
                />
              )}

              {currentView === View.AI_ADVISOR && (
                <AiFinancialAdvisor
                  transactions={activeTransactions}
                  members={activeMembers}
                  funds={funds}
                  budgets={activeBudgets}
                  events={settings.churchEvents || []}
                  groups={settings.customGroups || []}
                  teams={settings.customTeams || []}
                  tasks={settings.churchTasks || []}
                  appointments={settings.churchAppointments || []}
                  prayerRequests={settings.prayerRequests || []}
                  followUps={settings.newcomerFollowUps || []}
                  currencySymbol={settings.currencySymbol}
                  churchName={settings.churchName}
                />
              )}

              {currentView === View.IMPORT_EXPORT && (
                <ImportExportManager
                  members={members}
                  transactions={transactions}
                  teams={settings.customTeams || []}
                  events={settings.churchEvents || []}
                  followUps={settings.newcomerFollowUps || []}
                  funds={funds}
                  currencySymbol={settings.currencySymbol}
                  customMemberFields={settings.customMemberFields || []}
                  onSaveCustomMemberFields={nextFields =>
                    handleSaveSettings({
                      ...settings,
                      customMemberFields: nextFields,
                    })
                  }
                  onAddMember={handleAddMember}
                  onUpdateMember={handleUpdateMember}
                  onAddTransaction={handleAddTransaction}
                  onSaveTeams={nextTeams =>
                    handleSaveSettings({
                      ...settings,
                      customTeams: nextTeams,
                    })
                  }
                  onSaveEvents={nextEvents =>
                    handleSaveSettings({
                      ...settings,
                      churchEvents: nextEvents,
                    })
                  }
                  onSaveFollowUps={nextFollowUps =>
                    handleSaveSettings({
                      ...settings,
                      newcomerFollowUps: nextFollowUps,
                    })
                  }
                  onRecordAuditLog={appendAuditLog}
                />
              )}

              {currentView === View.QA_DIAGNOSTICS && (
                <QADiagnostics
                  userUid={user.uid}
                  userEmail={user.email}
                  transactions={transactions}
                  members={members}
                  payees={payees}
                  budgets={budgets}
                  funds={funds}
                  fundTransfers={fundTransfers}
                  bankAccounts={bankAccounts}
                  accountTransfers={accountTransfers}
                  reconciliationHistory={reconciliationHistory}
                  batches={batches}
                  settings={settings}
                  currencySymbol={settings.currencySymbol}
                  onNavigate={setCurrentView}
                  onSaveAllFunds={handleSaveAllFunds}
                  onSaveAllBankAccounts={handleSaveAllBankAccounts}
                  onUpdateSettings={handleSaveSettings}
                  onRecordAuditLog={appendAuditLog}
                />
              )}

              {currentView === View.NOTIFICATIONS && (
                <NotificationsManager
                  members={members}
                  newcomerFollowUps={settings.newcomerFollowUps}
                  followUpStages={settings.followUpStages}
                  prayerRequests={settings.prayerRequests}
                  globalCallReminder={settings.globalCallReminder}
                  onSaveGlobalCallReminder={nextReminder =>
                    handleSaveSettings({
                      ...settings,
                      globalCallReminder: nextReminder,
                    })
                  }
                  notificationPreferences={settings.notificationPreferences}
                  onSaveNotificationPreferences={nextPrefs =>
                    handleSaveSettings({
                      ...settings,
                      notificationPreferences: nextPrefs,
                    })
                  }
                  customReminders={settings.customReminders}
                  onSaveCustomReminders={nextReminders =>
                    handleSaveSettings({
                      ...settings,
                      customReminders: nextReminders,
                    })
                  }
                  customGroups={settings.customGroups}
                  customTeams={settings.customTeams}
                  batches={batches}
                  transactions={transactions}
                  budgets={budgets}
                  churchName={settings.churchName}
                  currencySymbol={settings.currencySymbol}
                  onNavigateMembersTab={tab => {
                    setMembersTab(tab);
                    setCurrentView(View.MEMBERS);
                  }}
                  onNavigateFinanceView={target => {
                    if (target === 'BATCHES') setCurrentView(View.BATCHES);
                    else if (target === 'RECONCILIATION')
                      setCurrentView(View.RECONCILIATION);
                    else if (target === 'BUDGETS') setCurrentView(View.BUDGETS);
                    else setCurrentView(View.TRANSACTIONS);
                  }}
                />
              )}

              {currentView === View.SETTINGS && (
                <Settings
                  settings={settings}
                  onUpdateSettings={handleSaveSettings}
                  userProfile={userProfile}
                  onUpdateProfile={handleUpdateProfile}
                  initialTab={settingsTab}
                  onLogout={handleLogout}
                  onOpenArchive={() => setCurrentView(View.ARCHIVE)}
                  onRegisterNewMember={handleAddMember}
                  onOpenMemberPortal={joinedChurchName => {
                    handleSaveSettings({
                      ...settings,
                      joinedChurchName: joinedChurchName || settings.churchName,
                      memberPortalPreview: true,
                    });
                    setMembersTab('COMMUNICATION');
                    setCurrentView(View.MEMBERS);
                  }}
                />
              )}

              {currentView === View.STATEMENTS && (
                <Statements
                  transactions={activeTransactions}
                  members={activeMembers}
                  funds={funds}
                  churchName={settings.churchName}
                  currencySymbol={settings.currencySymbol}
                />
              )}

              {currentView === View.REPORTS && (
                <Reports
                  transactions={activeTransactions}
                  members={activeMembers}
                  payees={payees}
                  funds={funds}
                  fundTransfers={fundTransfers}
                  budgets={budgets}
                  batches={batches}
                  bankAccounts={bankAccounts}
                  accountTransfers={accountTransfers}
                  reconciliationHistory={reconciliationHistory}
                  churchName={settings.churchName}
                  currencySymbol={settings.currencySymbol}
                  onOpenStatements={() => setCurrentView(View.STATEMENTS)}
                />
              )}

              {currentView === View.PORTAL_STUDIO && (
                <PortalStudioManager
                  settings={settings}
                  onUpdateSettings={handleSaveSettings}
                  members={members}
                  onUpdateMember={handleUpdateMember}
                  events={settings.churchEvents || []}
                  forms={settings.churchForms || []}
                  funds={funds}
                  transactions={transactions}
                  prayerRequests={settings.prayerRequests || []}
                  onAddTransaction={handleAddTransaction}
                  onAddPrayerRequest={req =>
                    handleSaveSettings({
                      ...settings,
                      prayerRequests: [req, ...(settings.prayerRequests || [])],
                    })
                  }
                  onUpdatePrayerRequest={req =>
                    handleSaveSettings({
                      ...settings,
                      prayerRequests: (settings.prayerRequests || []).map(p =>
                        p.id === req.id ? req : p
                      ),
                    })
                  }
                  currencySymbol={settings.currencySymbol}
                  initialTab={portalTab}
                  onTabChange={setPortalTab}
                />
              )}

              {currentView === View.OVERALL_REPORT && (
                <OverallReport
                  members={members}
                  transactions={transactions}
                  funds={funds}
                  batches={batches}
                  bankAccounts={bankAccounts}
                  budgets={budgets}
                  settings={settings}
                  currencySymbol={settings.currencySymbol}
                />
              )}
              </Suspense>
            </div>
        </>
      );

      return (
        <div className="min-h-screen flex flex-col xl:flex-row bg-velaza-50 dark:bg-black transition-colors duration-200 relative touch-pan-y">
          <OfflineIndicator />
          <InteractiveHelpOverlay />
          <PageHelpGuideModal
            isOpen={isPageHelpOpen}
            onClose={() => {
              setIsPageHelpOpen(false);
              setOverrideHelpKey(null);
            }}
            pageKey={overrideHelpKey || activePageKey}
            pageTitle={activePageTitle}
          />

          <Sidebar
            isOpen={isSidebarOpen}
            setIsOpen={setSidebarOpen}
            currentView={currentView}
            setCurrentView={setCurrentView}
            settingsTab={settingsTab}
            setSettingsTab={setSettingsTab}
            membersTab={membersTab}
            setMembersTab={setMembersTab}
            eventsTab={eventsTab}
            setEventsTab={setEventsTab}
            marriageTab={marriageTab}
            setMarriageTab={setMarriageTab}
            portalTab={portalTab}
            setPortalTab={setPortalTab}
            userProfile={userProfile}
            userEmail={user.email}
            churchName={settings.churchName}
            onLogout={handleLogout}
            onOpenInstallSettings={openFlutterSettings}
            archivedCount={archivedCount}
            openBatchesCount={openBatchesCount}
            membersCount={activeMembers.length}
            unreconciledCount={activeTransactions.filter(t => !t.isReconciled).length}
            notificationsCount={notificationsCount}
          />

          <main className="flex-1 min-w-0 xl:ml-72 flex flex-col min-h-screen touch-pan-y">
            {/* Seamless Mobile & Tablet Top Header (No Divider Line, Safe-Area Aware) */}
            <header className="xl:hidden sticky top-0 z-30 bg-velaza-50/95 dark:bg-black/95 backdrop-blur-md flex items-center justify-between gap-2 safe-x safe-top pb-1 landscape-compact-header shrink-0 no-print">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div
                  ref={setMobileHeaderLeadingPortalEl}
                  className="flex items-center min-w-0 shrink-0 empty:hidden"
                />
                {!hideMobilePageTitle && (
                  <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate min-w-0">
                    {activePageTitle}
                  </h1>
                )}
              </div>
              <div className="flex items-center justify-end gap-1.5 shrink-0 ml-auto">
                <div
                  ref={setMobileHeaderPortalEl}
                  className="flex items-center justify-end gap-1.5 flex-wrap"
                />
                {!hasPortaledMobileActions && <MobileHeaderMenu />}
              </div>
            </header>

            <div className="flex-1 safe-x pt-1 pb-2 sm:px-5 sm:py-3.5 xl:px-8 xl:py-5 overflow-x-clip touch-pan-y">
              <div className="max-w-7xl mx-auto space-y-3 sm:space-y-4 pb-28 xl:pb-8 touch-pan-y">
                {workspaceInnerContent}
              </div>
            </div>
          </main>
        </div>
      );
    })()}
    </PageHelpContext.Provider>
  );
};

export default App;