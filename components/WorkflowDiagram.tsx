import React, {
  useState,
  useMemo,
  useRef,
  useEffect,
  useCallback,
  useLayoutEffect,
} from 'react';
import {
  Transaction,
  TransactionType,
  Member,
  Payee,
  Fund,
  Budget,
  BankAccount,
  BankCode,
  BankAccountType,
  CustomCategory,
  PaymentMethodConfig,
  PaymentMethodIconType,
  PaymentMethodAllowedFor,
  IncomeCategory,
  ExpenseCategory,
  Batch,
  BatchType,
  BatchStatus,
} from '../types';
import { View } from './Sidebar';
import {
  Users,
  Building2,
  Tags,
  Landmark,
  PieChart,
  CreditCard,
  Wallet,
  CheckSquare,
  Plus,
  Trash2,
  Check,
  X,
  Lock,
  Move,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowRight,
  AlertTriangle,
  Link2,
  Unlink,
  BookOpen,
  Camera,
  Bookmark,
  ExternalLink,
  LayoutGrid,
  GitBranch,
  ChevronDown,
  ChevronUp,
  Calendar,
  Download,
  Eye,
  EyeOff,
  Search,
  ShieldCheck,
  Layers,
  Maximize2,
  Minimize2,
  Smartphone,
  Edit,
  Sparkles,
} from 'lucide-react';
import {
  findFundForCategory,
  findAccountForPaymentMethod,
  findAccountsForPaymentMethod,
  resolveTransactionBankAccount,
  buildUnifiedPaymentMethods,
  DEFAULT_PAYMENT_METHODS,
  inferPaymentMethodIconType,
  INDIAN_BANKS,
  FUND_COLOR_PALETTE,
  getFundColorPreset,
} from '../constants';
import { PAYMENT_ICON_OPTIONS, getPaymentMethodIcon } from './PaymentMethods';
import BankLogo from './BankLogo';
import SwipeableBottomSheet from './SwipeableBottomSheet';
import { PageTopActions } from './BulkActionSystem';

interface WorkflowDiagramProps {
  transactions: Transaction[];
  members: Member[];
  payees: Payee[];
  funds: Fund[];
  budgets: Budget[];
  bankAccounts: BankAccount[];
  batches?: Batch[];
  customCategories: CustomCategory[];
  deletedDefaultCategories: string[];
  customPaymentMethods: PaymentMethodConfig[];
  deletedDefaultPaymentMethods: string[];
  onAddMember: (member: Omit<Member, 'id'>) => Promise<Member | void | undefined> | void;
  onUpdateMember: (member: Member) => Promise<void> | void;
  onDeleteMember: (id: string) => Promise<void> | void;
  onAddPayee: (payee: Omit<Payee, 'id'>) => Promise<void> | void;
  onUpdatePayee: (payee: Payee, oldName?: string) => Promise<void> | void;
  onDeletePayee: (id: string) => Promise<void> | void;
  onSaveCustomCategories: (
    categories: CustomCategory[],
    deletedDefaults?: string[]
  ) => Promise<void> | void;
  onAssignCategoryToFund: (
    categoryName: string,
    targetFundId: string,
    oldCategoryName?: string
  ) => Promise<void> | void;
  onRenameCategoryInTransactions?: (
    oldName: string,
    newName: string,
    type: TransactionType
  ) => Promise<void> | void;
  onAddFund: (fund: Omit<Fund, 'id'>) => Promise<void> | void;
  onUpdateFund: (fund: Fund) => Promise<void> | void;
  onDeleteFund: (id: string) => Promise<void> | void;
  onAddBudget: (budget: Omit<Budget, 'id'>) => Promise<void> | void;
  onUpdateBudget: (budget: Budget) => Promise<void> | void;
  onDeleteBudget: (id: string) => Promise<void> | void;
  onSavePaymentMethods: (
    methods: PaymentMethodConfig[],
    deletedDefaults?: string[]
  ) => Promise<void> | void;
  onAssignPaymentMethodToAccount: (
    methodName: string,
    targetAccountId: string | string[],
    oldMethodName?: string
  ) => Promise<void> | void;
  onRenamePaymentMethodInTransactions?: (
    oldName: string,
    newName: string
  ) => Promise<void> | void;
  onAddBankAccount: (
    account: Omit<BankAccount, 'id'>,
    assignedFundIds?: string[]
  ) => Promise<void> | void;
  onUpdateBankAccount: (
    account: BankAccount,
    assignedFundIds?: string[]
  ) => Promise<void> | void;
  onDeleteBankAccount: (id: string) => Promise<void> | void;
  onAddBatch?: (batch: Omit<Batch, 'id'>) => Promise<any> | void;
  onUpdateBatch?: (batch: Batch) => Promise<void> | void;
  onDeleteBatch?: (id: string) => Promise<void> | void;
  onOpenReconciliation: (accountId?: string) => void;
  onNavigateView?: (view: View) => void;
  currencySymbol: string;
}

type NodeCardId =
  | 'MEMBER_START'
  | 'PAYEE_START'
  | 'BATCHES_NODE'
  | 'INCOME_CATS'
  | 'EXPENSE_CATS'
  | 'METHODS_NODE'
  | 'BUDGETS_NODE'
  | 'FUNDS_NODE'
  | 'ACCOUNTS_NODE'
  | 'RECONCILE_NODE';

type EditableKind =
  | 'MEMBER'
  | 'PAYEE'
  | 'INCOME_CATEGORY'
  | 'EXPENSE_CATEGORY'
  | 'FUND'
  | 'BUDGET'
  | 'PAYMENT_METHOD'
  | 'BANK_ACCOUNT'
  | 'BATCH';

type FlowFilterType =
  | 'ALL'
  | 'INCOME'
  | 'EXPENSE'
  | 'BATCH'
  | 'PAYMENT_METHOD'
  | 'BUDGET';

interface SelectedItem {
  kind: EditableKind;
  id: string;
  name: string;
}

interface SvgEdge {
  id: string;
  fromPort: string;
  toPort: string;
  flowType: 'INCOME' | 'EXPENSE' | 'PAYMENT' | 'BUDGET';
  sourceLabel: string;
  targetLabel: string;
  canDisconnect: boolean;
  edgeKind:
    | 'ORIGIN_TO_CAT'
    | 'ORIGIN_TO_METHOD'
    | 'ORIGIN_TO_BATCH'
    | 'BATCH_TO_FUND'
    | 'BATCH_TO_ACCOUNT'
    | 'CAT_TO_BUDGET'
    | 'BUDGET_TO_FUND'
    | 'CAT_TO_FUND'
    | 'FUND_TO_ACCOUNT'
    | 'METHOD_TO_ACCOUNT'
    | 'ACCOUNT_TO_RECONCILE';
  sourceId: string;
  targetId: string;
  relatedIds: string[];
}

interface ComputedLine {
  edge: SvgEdge;
  d: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  midX: number;
  midY: number;
  isHighlighted: boolean;
}

interface PortSourceMeta {
  portId: string;
  kind: 'CATEGORY' | 'BUDGET' | 'FUND' | 'PAYMENT_METHOD' | 'ACCOUNT' | 'BATCH';
  id: string;
  label: string;
  flowType: 'INCOME' | 'EXPENSE' | 'BUDGET' | 'PAYMENT';
}

interface PortTargetMeta {
  portId: string;
  kind: 'BUDGET' | 'FUND' | 'BANK_ACCOUNT' | 'RECONCILE';
  id: string;
  label: string;
}

interface DraggingWireState {
  source: PortSourceMeta;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  snappedTarget: (PortTargetMeta & { x: number; y: number }) | null;
}

interface LayoutPreset {
  id: string;
  name: string;
  createdAt: string;
  positions: Record<NodeCardId, { x: number; y: number }>;
  zoom: number;
  pan: { x: number; y: number };
}

interface PendingConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  isDanger?: boolean;
  onConfirm: () => Promise<void> | void;
}

const CANVAS_WIDTH = 6000;
const CANVAS_HEIGHT = 4000;

/**
 * Sequential 6-Stage Left-to-Right Pipeline matching under-the-hood flow:
 * Stage 1: Member / Payee (Origins) & Batches (Deposit Sheets)
 * Stage 2: Income Categories, Payment Methods (Cash/UPI/Bank), Expense Categories
 * Stage 3: Budget Check (If Linked)
 * Stage 4: Church Funds
 * Stage 5: Physical Cash Safe & Designated Bank Accounts
 * Stage 6: Reconciliation
 */
const DEFAULT_NODE_POSITIONS: Record<NodeCardId, { x: number; y: number }> = {
  MEMBER_START: { x: 40, y: 40 },
  BATCHES_NODE: { x: 40, y: 310 },
  PAYEE_START: { x: 40, y: 740 },
  INCOME_CATS: { x: 370, y: 30 },
  METHODS_NODE: { x: 370, y: 480 },
  EXPENSE_CATS: { x: 370, y: 830 },
  BUDGETS_NODE: { x: 740, y: 360 },
  FUNDS_NODE: { x: 1100, y: 280 },
  ACCOUNTS_NODE: { x: 1470, y: 270 },
  RECONCILE_NODE: { x: 1850, y: 360 },
};

const PRESETS_STORAGE_KEY = 'cfb_workflow_layout_presets_v2';
const SHOW_FLOW_STRIP_KEY = 'cfb_workflow_show_flow_strip_v2';
const NODE_POSITIONS_STORAGE_KEY = 'cfb_workflow_node_positions_v3';

/**
 * Smooth Cubic Bezier curve for all canvas wires and live drag-to-connect
 */
function buildSmoothBezierPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }
  const tension = Math.max(65, Math.min(240, Math.abs(dx) * 0.48));
  const cx1 = x1 + tension;
  const cy1 = y1;
  const cx2 = x2 - tension;
  const cy2 = y2;
  return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
}

function computeMonthsBetween(start: string, end: string): number {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 0;
  const months =
    (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()) + 1;
  return Math.max(1, months);
}

function isTargetCompatible(
  sourceKind: PortSourceMeta['kind'],
  targetKind: PortTargetMeta['kind']
): boolean {
  if (sourceKind === 'CATEGORY') {
    return targetKind === 'BUDGET' || targetKind === 'FUND';
  }
  if (sourceKind === 'BATCH') {
    return targetKind === 'FUND' || targetKind === 'BANK_ACCOUNT';
  }
  if (sourceKind === 'BUDGET') {
    return targetKind === 'FUND';
  }
  if (sourceKind === 'FUND') {
    return targetKind === 'BANK_ACCOUNT';
  }
  if (sourceKind === 'PAYMENT_METHOD') {
    return targetKind === 'BANK_ACCOUNT';
  }
  if (sourceKind === 'ACCOUNT') {
    return targetKind === 'RECONCILE';
  }
  return false;
}

const WorkflowDiagram: React.FC<WorkflowDiagramProps> = ({
  transactions,
  members,
  payees,
  funds,
  budgets,
  bankAccounts,
  batches = [],
  customCategories,
  deletedDefaultCategories,
  customPaymentMethods,
  deletedDefaultPaymentMethods,
  onAddMember,
  onAddPayee,
  onSaveCustomCategories,
  onAssignCategoryToFund,
  onRenameCategoryInTransactions,
  onAddFund,
  onUpdateFund,
  onDeleteFund,
  onAddBudget,
  onUpdateBudget,
  onDeleteBudget,
  onSavePaymentMethods,
  onAssignPaymentMethodToAccount,
  onRenamePaymentMethodInTransactions,
  onAddBankAccount,
  onUpdateBankAccount,
  onDeleteBankAccount,
  onAddBatch,
  onUpdateBatch,
  onDeleteBatch,
  onOpenReconciliation,
  onNavigateView,
  currencySymbol,
}) => {
  // View Switcher: 'CANVAS' (Default on both Desktop & Mobile) vs 'CLASSIC'
  const [displayMode, setDisplayMode] = useState<'CANVAS' | 'CLASSIC'>('CANVAS');

  // Show / Hide "All Flow" Strip toggle — COLLAPSED BY DEFAULT across all devices
  const [showFlowStrip, setShowFlowStrip] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(SHOW_FLOW_STRIP_KEY);
      return saved === null ? false : JSON.parse(saved) === true;
    } catch {
      return false;
    }
  });

  const toggleFlowStrip = () => {
    setShowFlowStrip(prev => {
      const next = !prev;
      try {
        localStorage.setItem(SHOW_FLOW_STRIP_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Full-Screen Landscape Mode (for Mobile & Desktop)
  const [isFullScreenLandscape, setIsFullScreenLandscape] = useState(false);
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  }));

  useEffect(() => {
    const updateSize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', updateSize, { passive: true });
    window.addEventListener('orientationchange', updateSize, { passive: true });
    return () => {
      window.removeEventListener('resize', updateSize);
      window.removeEventListener('orientationchange', updateSize);
    };
  }, []);

  // Whether CSS 90deg landscape rotation is active (when fullscreen landscape is ON and device is physically portrait)
  const isRotatedPortraitLandscape =
    isFullScreenLandscape && viewportSize.w < viewportSize.h;

  const toggleFullScreenLandscape = async () => {
    const next = !isFullScreenLandscape;
    setIsFullScreenLandscape(next);
    try {
      if (next) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen().catch(() => {});
        }
        if (
          typeof screen !== 'undefined' &&
          screen.orientation &&
          'lock' in screen.orientation
        ) {
          await (screen.orientation as any).lock('landscape').catch(() => {});
        }
      } else {
        if (
          typeof screen !== 'undefined' &&
          screen.orientation &&
          'unlock' in screen.orientation
        ) {
          try {
            (screen.orientation as any).unlock();
          } catch {
            // Ignore
          }
        }
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen().catch(() => {});
        }
      }
    } catch {
      // Fallback to CSS rotated full-screen overlay
    }
  };

  // Bottom-Right Floating + Action Button (FAB) Speed-Dial
  const [showFabMenu, setShowFabMenu] = useState(false);

  // Canvas Pan / Zoom / Persistent Node Positions (Never resets until Reset is clicked)
  const [nodePositions, setNodePositions] = useState<
    Record<NodeCardId, { x: number; y: number }>
  >(() => {
    try {
      const saved = localStorage.getItem(NODE_POSITIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            ...DEFAULT_NODE_POSITIONS,
            ...parsed,
          };
        }
      }
    } catch {
      // Fallback to default positions
    }
    return {
      ...DEFAULT_NODE_POSITIONS,
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(NODE_POSITIONS_STORAGE_KEY, JSON.stringify(nodePositions));
    } catch {
      // Ignore storage quota errors
    }
  }, [nodePositions]);

  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 18, y: 46 });
  const [zoom, setZoom] = useState<number>(0.58);
  const zoomRef = useRef<number>(0.58);
  const panRef = useRef<{ x: number; y: number }>({ x: 18, y: 46 });
  zoomRef.current = zoom;
  panRef.current = pan;
  const userInteractedZoomRef = useRef<boolean>(false);

  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
  }>({
    x: 0,
    y: 0,
    panX: 0,
    panY: 0,
  });

  // Two-Finger Pinch-to-Zoom State & Ref for Mobile Touch
  const [isPinching, setIsPinching] = useState(false);
  const pinchStateRef = useRef<{
    active: boolean;
    initialDist: number;
    initialZoom: number;
    initialPanX: number;
    initialPanY: number;
    centerX: number;
    centerY: number;
  }>({
    active: false,
    initialDist: 0,
    initialZoom: 0.58,
    initialPanX: 0,
    initialPanY: 0,
    centerX: 0,
    centerY: 0,
  });

  // Dragging individual node card
  const [draggingNode, setDraggingNode] = useState<NodeCardId | null>(null);
  const nodeDragStartRef = useRef<{
    mouseX: number;
    mouseY: number;
    nodeX: number;
    nodeY: number;
  }>({ mouseX: 0, mouseY: 0, nodeX: 0, nodeY: 0 });

  // Flow Filter & Simple Card-Arrow-Card strip
  const [flowFilter, setFlowFilter] = useState<FlowFilterType>('ALL');
  const [selectedItem, setSelectedItem] = useState<SelectedItem | null>(null);

  // Interactive Wire / Port Selection & Smooth Live Drag-to-Connect State
  const [selectedEdge, setSelectedEdge] = useState<SvgEdge | null>(null);
  const [activePortSource, setActivePortSource] =
    useState<PortSourceMeta | null>(null);
  const [draggingWire, setDraggingWire] = useState<DraggingWireState | null>(
    null
  );

  // Double-Check Confirmation Dialog State
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmAction | null>(null);

  // "How & Why It Works" Explainer Modal
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Layout Presets Drawer
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [savedPresets, setSavedPresets] = useState<LayoutPreset[]>(() => {
    try {
      const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as LayoutPreset[]) : [];
    } catch {
      return [];
    }
  });

  // Port DOM registry for computing exact SVG lines and magnetic snap targets
  const canvasViewportRef = useRef<HTMLDivElement | null>(null);
  const canvasInnerRef = useRef<HTMLDivElement | null>(null);
  const portRefs = useRef<Map<string, HTMLElement>>(new Map());
  const targetMetaRegistry = useRef<Map<string, PortTargetMeta>>(new Map());
  const [computedLines, setComputedLines] = useState<ComputedLine[]>([]);

  const setPortRef = useCallback(
    (portId: string, el: HTMLElement | null, targetMeta?: PortTargetMeta) => {
      if (el) {
        portRefs.current.set(portId, el);
        if (targetMeta) {
          targetMetaRegistry.current.set(portId, targetMeta);
        }
      } else {
        portRefs.current.delete(portId);
        targetMetaRegistry.current.delete(portId);
      }
    },
    []
  );

  // Complete Modal Form State for Add / Edit (100% parity with dedicated pages)
  const [modalMode, setModalMode] = useState<{
    action: 'CREATE' | 'EDIT';
    kind: EditableKind;
    targetId?: string;
  } | null>(null);

  const [nameInput, setNameInput] = useState('');
  const [secondaryInput, setSecondaryInput] = useState('');
  const [connectedFundId, setConnectedFundId] = useState('');
  const [connectedAccountId, setConnectedAccountId] = useState('');
  const [selectedList, setSelectedList] = useState<string[]>([]);
  const [selectedMethodsList, setSelectedMethodsList] = useState<string[]>([]);
  const [selectedBudgetIdsForCat, setSelectedBudgetIdsForCat] = useState<
    string[]
  >([]);
  const [isMultiDropdownOpen, setIsMultiDropdownOpen] = useState(false);
  const [isSecondMultiDropdownOpen, setIsSecondMultiDropdownOpen] =
    useState(false);

  // Batch-specific fields inside Workflow modal
  const [batchNumberInput, setBatchNumberInput] = useState('');
  const [batchDateInput, setBatchDateInput] = useState(
    () => new Date().toISOString().split('T')[0]
  );
  const [batchTypeInput, setBatchTypeInput] = useState<BatchType>('INCOME');
  const [batchStatusInput, setBatchStatusInput] = useState<BatchStatus>('OPEN');
  const [batchExpectedTotalInput, setBatchExpectedTotalInput] = useState('');
  const [batchDefaultMethodInput, setBatchDefaultMethodInput] = useState('');

  // Category-specific complete fields
  const [catTypeInput, setCatTypeInput] = useState<TransactionType>(
    TransactionType.INCOME
  );
  const [catDefaultAnonymous, setCatDefaultAnonymous] = useState(false);

  // Payment Method complete fields
  const [methodIconType, setMethodIconType] =
    useState<PaymentMethodIconType>('CASH');
  const [methodAllowedFor, setMethodAllowedFor] =
    useState<PaymentMethodAllowedFor>('BOTH');
  const [methodAccountDetails, setMethodAccountDetails] = useState('');

  // Budget-specific complete fields
  const [budgetStartDate, setBudgetStartDate] = useState('');
  const [budgetEndDate, setBudgetEndDate] = useState('');
  const [budgetTargetType, setBudgetTargetType] = useState<'TOTAL' | 'MONTHLY'>(
    'TOTAL'
  );
  const [budgetMonthlyAmount, setBudgetMonthlyAmount] = useState('');

  // Fund-specific complete fields
  const [fundOpeningBalance, setFundOpeningBalance] = useState('');
  const [fundGoalAmount, setFundGoalAmount] = useState('');
  const [fundColorInput, setFundColorInput] = useState('emerald');
  const [fundIsTaxDeductible, setFundIsTaxDeductible] = useState(true);
  const [fundIsDefault, setFundIsDefault] = useState(false);

  // Bank Account complete fields
  const [bankCodeInput, setBankCodeInput] = useState<BankCode>('SBI');
  const [bankNameCustomInput, setBankNameCustomInput] = useState(
    'State Bank of India'
  );
  const [accountKindInput, setAccountKindInput] = useState<'BANK' | 'CASH'>(
    'BANK'
  );
  const [accountTypeInput, setAccountTypeInput] =
    useState<BankAccountType>('SAVINGS');
  const [ifscInput, setIfscInput] = useState('');
  const [accountNoInput, setAccountNoInput] = useState('');
  const [branchInput, setBranchInput] = useState('');
  const [upiIdInput, setUpiIdInput] = useState('');
  const [bankSearchQuery, setBankSearchQuery] = useState('');
  const [isBankPickerOpen, setIsBankPickerOpen] = useState(false);

  // Member & Payee create/edit fields
  const [memberMobileInput, setMemberMobileInput] = useState('');
  const [memberEmailInput, setMemberEmailInput] = useState('');
  const [payeeCategoryInput, setPayeeCategoryInput] = useState('');
  const [payeeMobileInput, setPayeeMobileInput] = useState('');
  const [payeeEmailInput, setPayeeEmailInput] = useState('');
  const [payeeNotesInput, setPayeeNotesInput] = useState('');

  const [formError, setFormError] = useState('');

  // Active data
  const activeTransactions = useMemo(
    () => transactions.filter(t => !t.isArchived),
    [transactions]
  );
  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );
  const activePayees = useMemo(
    () => payees.filter(p => !p.isArchived),
    [payees]
  );
  const activeFunds = useMemo(() => funds.filter(f => !f.isArchived), [funds]);
  const activeBudgets = useMemo(
    () => budgets.filter(b => !b.isArchived),
    [budgets]
  );
  const activeAccounts = useMemo(
    () => bankAccounts.filter(a => !a.isArchived),
    [bankAccounts]
  );
  const activeBatches = useMemo(
    () => batches.filter(b => !b.isArchived),
    [batches]
  );

  // Helper to convert screen (clientX, clientY) to unscaled canvas local (x, y), supporting 90deg CSS landscape rotation
  // Uses zoomRef so panning/zooming never recreates this callback or triggers expensive SVG port reflows
  const screenPointToCanvasLocal = useCallback(
    (clientX: number, clientY: number, containerRect: DOMRect) => {
      const currentZoom = zoomRef.current || 1;
      if (isRotatedPortraitLandscape) {
        return {
          x: (clientY - containerRect.top) / currentZoom,
          y: (containerRect.right - clientX) / currentZoom,
        };
      }
      return {
        x: (clientX - containerRect.left) / currentZoom,
        y: (clientY - containerRect.top) / currentZoom,
      };
    },
    [isRotatedPortraitLandscape]
  );

  // Helper to convert screen delta (dx, dy) to canvas delta, supporting 90deg CSS landscape rotation
  const screenDeltaToLocalDelta = useCallback(
    (dxScreen: number, dyScreen: number) => {
      if (isRotatedPortraitLandscape) {
        return { dx: dyScreen, dy: -dxScreen };
      }
      return { dx: dxScreen, dy: dyScreen };
    },
    [isRotatedPortraitLandscape]
  );

  // Auto-Fit entire canvas content inside the visible viewport so all 4 corners are visible
  const fitCanvasToViewport = useCallback(() => {
    const vp = canvasViewportRef.current;
    const inner = canvasInnerRef.current;
    if (!vp) return;

    const vpW = isRotatedPortraitLandscape ? vp.clientHeight : vp.clientWidth;
    const vpH = isRotatedPortraitLandscape ? vp.clientWidth : vp.clientHeight;
    if (vpW <= 0 || vpH <= 0) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    if (inner) {
      const cards = inner.querySelectorAll<HTMLElement>('[data-node-card="true"]');
      cards.forEach(card => {
        const x = card.offsetLeft;
        const y = card.offsetTop;
        const w = card.offsetWidth || 260;
        const h = card.offsetHeight || 160;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x + w > maxX) maxX = x + w;
        if (y + h > maxY) maxY = y + h;
      });
    }

    if (!isFinite(minX) || !isFinite(maxX) || maxX <= minX) {
      minX = 20;
      minY = 20;
      maxX = 1990;
      maxY = 980;
    }

    const contentW = Math.max(400, maxX - minX);
    const contentH = Math.max(300, maxY - minY);

    const padX = 28;
    const padTop = 54; // Leave room for floating top toolbar
    const padBottom = 24;

    const availW = Math.max(180, vpW - padX * 2);
    const availH = Math.max(180, vpH - padTop - padBottom);

    const nextZoom = Math.min(
      1.1,
      Math.max(0.22, +Math.min(availW / contentW, availH / contentH).toFixed(3))
    );

    const nextPanX = Math.round(
      padX + (availW - contentW * nextZoom) / 2 - minX * nextZoom
    );
    const nextPanY = Math.round(
      padTop + (availH - contentH * nextZoom) / 2 - minY * nextZoom
    );

    zoomRef.current = nextZoom;
    panRef.current = { x: nextPanX, y: nextPanY };
    setZoom(nextZoom);
    setPan({ x: nextPanX, y: nextPanY });
  }, [isRotatedPortraitLandscape]);

  const incomeCategories = useMemo(() => {
    const deletedSet = new Set(
      deletedDefaultCategories.map(d => d.toLowerCase())
    );
    const defaults = Object.values(IncomeCategory).filter(
      c =>
        !deletedSet.has(c.toLowerCase()) &&
        !deletedSet.has(`${TransactionType.INCOME}::${c}`.toLowerCase())
    );
    const customs = customCategories
      .filter(c => c.type === TransactionType.INCOME)
      .map(c => c.name);
    return Array.from(new Set([...defaults, ...customs]));
  }, [customCategories, deletedDefaultCategories]);

  const expenseCategories = useMemo(() => {
    const deletedSet = new Set(
      deletedDefaultCategories.map(d => d.toLowerCase())
    );
    const defaults = Object.values(ExpenseCategory).filter(
      c =>
        !deletedSet.has(c.toLowerCase()) &&
        !deletedSet.has(`${TransactionType.EXPENSE}::${c}`.toLowerCase())
    );
    const customs = customCategories
      .filter(c => c.type === TransactionType.EXPENSE)
      .map(c => c.name);
    return Array.from(new Set([...defaults, ...customs]));
  }, [customCategories, deletedDefaultCategories]);

  const allCategories = useMemo(
    () => Array.from(new Set([...incomeCategories, ...expenseCategories])),
    [incomeCategories, expenseCategories]
  );

  const unifiedPaymentMethods = useMemo(
    () =>
      buildUnifiedPaymentMethods(
        customPaymentMethods,
        deletedDefaultPaymentMethods
      ),
    [customPaymentMethods, deletedDefaultPaymentMethods]
  );

  const fundBalances = useMemo(() => {
    const map = new Map<string, number>();
    activeFunds.forEach(f => map.set(f.id, f.openingBalance || 0));
    activeTransactions.forEach(tx => {
      const f = findFundForCategory(tx.category, activeFunds, tx.fundId);
      if (f) {
        const delta =
          tx.type === TransactionType.INCOME ? tx.amount : -tx.amount;
        map.set(f.id, (map.get(f.id) || 0) + delta);
      }
    });
    return map;
  }, [activeFunds, activeTransactions]);

  const accountBalances = useMemo(() => {
    const map = new Map<string, number>();
    activeAccounts.forEach(a => map.set(a.id, a.openingBalance || 0));
    activeTransactions.forEach(tx => {
      const acc = resolveTransactionBankAccount(
        tx,
        activeAccounts,
        activeFunds
      );
      if (acc) {
        const delta =
          tx.type === TransactionType.INCOME ? tx.amount : -tx.amount;
        map.set(acc.id, (map.get(acc.id) || 0) + delta);
      }
    });
    return map;
  }, [activeAccounts, activeTransactions, activeFunds]);

  /**
   * Build Sequential Under-the-Hood Edges:
   * Member / Payee / Batches ➔ Payment Method (Cash or UPI) & Category (Tithe / Expense)
   * ➔ Budget Check (if linked) ➔ Church Fund ➔ Cash Safe (for Cash) or Designated Bank A/C (for UPI/Bank)
   * ➔ Reconciliation
   */
  const edges = useMemo<SvgEdge[]>(() => {
    const list: SvgEdge[] = [];
    const defaultFund =
      activeFunds.find(f => f.isDefault) || activeFunds[0] || null;
    const defaultBank =
      activeAccounts.find(a => a.accountKind === 'BANK' && a.isDefault) ||
      activeAccounts.find(a => a.accountKind === 'BANK') ||
      activeAccounts[0] ||
      null;

    // 0. Batches ➔ Default Fund & Default Account
    activeBatches.forEach(batch => {
      if (batch.type === 'INCOME' || batch.type === 'MIXED') {
        list.push({
          id: `e_mem_batch_${batch.id}`,
          fromPort: 'out_member',
          toPort: `in_batch_${batch.id}`,
          flowType: 'INCOME',
          sourceLabel: 'Member',
          targetLabel: `Batch: ${batch.name}`,
          canDisconnect: false,
          edgeKind: 'ORIGIN_TO_BATCH',
          sourceId: 'MEMBER',
          targetId: batch.id,
          relatedIds: ['MEMBER', batch.id],
        });
      }
      if (batch.type === 'EXPENSE' || batch.type === 'MIXED') {
        list.push({
          id: `e_pay_batch_${batch.id}`,
          fromPort: 'out_payee',
          toPort: `in_batch_${batch.id}`,
          flowType: 'EXPENSE',
          sourceLabel: 'Payee / Vendor',
          targetLabel: `Batch: ${batch.name}`,
          canDisconnect: false,
          edgeKind: 'ORIGIN_TO_BATCH',
          sourceId: 'PAYEE',
          targetId: batch.id,
          relatedIds: ['PAYEE', batch.id],
        });
      }
      if (batch.defaultFundId) {
        const bf = activeFunds.find(f => f.id === batch.defaultFundId);
        if (bf) {
          list.push({
            id: `e_batch_fund_${batch.id}_${bf.id}`,
            fromPort: `out_batch_${batch.id}`,
            toPort: `in_fund_${bf.id}`,
            flowType: batch.type === 'EXPENSE' ? 'EXPENSE' : 'INCOME',
            sourceLabel: `Batch: ${batch.name}`,
            targetLabel: bf.name,
            canDisconnect: true,
            edgeKind: 'BATCH_TO_FUND',
            sourceId: batch.id,
            targetId: bf.id,
            relatedIds: [batch.id, bf.id],
          });
        }
      }
      if (batch.defaultBankAccountId) {
        const ba = activeAccounts.find(a => a.id === batch.defaultBankAccountId);
        if (ba) {
          list.push({
            id: `e_batch_acc_${batch.id}_${ba.id}`,
            fromPort: `out_batch_${batch.id}`,
            toPort: `in_acc_${ba.id}`,
            flowType: 'PAYMENT',
            sourceLabel: `Batch: ${batch.name}`,
            targetLabel: ba.name,
            canDisconnect: true,
            edgeKind: 'BATCH_TO_ACCOUNT',
            sourceId: batch.id,
            targetId: ba.id,
            relatedIds: [batch.id, ba.id],
          });
        }
      }
    });

    // 1. Member ➔ Payment Methods & Payee ➔ Payment Methods
    unifiedPaymentMethods.forEach(pm => {
      const allowed = pm.allowedFor || 'BOTH';
      if (allowed === 'BOTH' || allowed === 'INCOME') {
        list.push({
          id: `e_mem_pm_${pm.name}`,
          fromPort: 'out_member',
          toPort: `in_pm_${pm.name}`,
          flowType: 'PAYMENT',
          sourceLabel: 'Member',
          targetLabel: `Method: ${pm.name}`,
          canDisconnect: false,
          edgeKind: 'ORIGIN_TO_METHOD',
          sourceId: 'MEMBER',
          targetId: pm.name,
          relatedIds: ['MEMBER', pm.name],
        });
      }
      if (allowed === 'BOTH' || allowed === 'EXPENSE') {
        list.push({
          id: `e_pay_pm_${pm.name}`,
          fromPort: 'out_payee',
          toPort: `in_pm_${pm.name}`,
          flowType: 'PAYMENT',
          sourceLabel: 'Payee / Vendor',
          targetLabel: `Method: ${pm.name}`,
          canDisconnect: false,
          edgeKind: 'ORIGIN_TO_METHOD',
          sourceId: 'PAYEE',
          targetId: pm.name,
          relatedIds: ['PAYEE', pm.name],
        });
      }
    });

    // 2. Member ➔ Income Categories ➔ Budget Check (if linked) ➔ Church Fund
    incomeCategories.forEach(cat => {
      list.push({
        id: `e_mem_${cat}`,
        fromPort: 'out_member',
        toPort: `in_inc_cat_${cat}`,
        flowType: 'INCOME',
        sourceLabel: 'Member',
        targetLabel: cat,
        canDisconnect: false,
        edgeKind: 'ORIGIN_TO_CAT',
        sourceId: 'MEMBER',
        targetId: cat,
        relatedIds: ['MEMBER', cat],
      });

      const linkedBudgets = activeBudgets.filter(b =>
        b.categories.some(c => c.toLowerCase() === cat.toLowerCase())
      );
      const fund = findFundForCategory(cat, activeFunds);

      // Connect Category ➔ Budget Check (when linked)
      linkedBudgets.forEach(b => {
        list.push({
          id: `e_inccat_bud_${cat}_${b.id}`,
          fromPort: `out_inc_cat_${cat}`,
          toPort: `in_bud_${b.id}`,
          flowType: 'INCOME',
          sourceLabel: cat,
          targetLabel: `Budget: ${b.name}`,
          canDisconnect: true,
          edgeKind: 'CAT_TO_BUDGET',
          sourceId: cat,
          targetId: b.id,
          relatedIds: [cat, b.id, ...(fund ? [fund.id] : [])],
        });
      });

      // If category is not in a budget, or for direct fund routing, wire Category ➔ Fund
      if (fund && linkedBudgets.length === 0) {
        list.push({
          id: `e_inccat_fund_${cat}_${fund.id}`,
          fromPort: `out_inc_cat_${cat}`,
          toPort: `in_fund_${fund.id}`,
          flowType: 'INCOME',
          sourceLabel: cat,
          targetLabel: fund.name,
          canDisconnect: true,
          edgeKind: 'CAT_TO_FUND',
          sourceId: cat,
          targetId: fund.id,
          relatedIds: [cat, fund.id],
        });
      }
    });

    // 3. Payee ➔ Expense Categories ➔ Budget Check (if linked) ➔ Church Fund
    expenseCategories.forEach(cat => {
      list.push({
        id: `e_pay_${cat}`,
        fromPort: 'out_payee',
        toPort: `in_exp_cat_${cat}`,
        flowType: 'EXPENSE',
        sourceLabel: 'Payee / Vendor',
        targetLabel: cat,
        canDisconnect: false,
        edgeKind: 'ORIGIN_TO_CAT',
        sourceId: 'PAYEE',
        targetId: cat,
        relatedIds: ['PAYEE', cat],
      });

      const linkedBudgets = activeBudgets.filter(b =>
        b.categories.some(c => c.toLowerCase() === cat.toLowerCase())
      );
      const fund = findFundForCategory(cat, activeFunds);

      // Connect Expense Category ➔ Budget Check (when linked)
      linkedBudgets.forEach(b => {
        list.push({
          id: `e_expcat_bud_${cat}_${b.id}`,
          fromPort: `out_exp_cat_${cat}`,
          toPort: `in_bud_${b.id}`,
          flowType: 'EXPENSE',
          sourceLabel: cat,
          targetLabel: `Budget: ${b.name}`,
          canDisconnect: true,
          edgeKind: 'CAT_TO_BUDGET',
          sourceId: cat,
          targetId: b.id,
          relatedIds: [cat, b.id, ...(fund ? [fund.id] : [])],
        });
      });

      // If Expense Category has no budget linked, wire directly to its Church Fund
      if (fund && linkedBudgets.length === 0) {
        list.push({
          id: `e_expcat_fund_${cat}_${fund.id}`,
          fromPort: `out_exp_cat_${cat}`,
          toPort: `in_fund_${fund.id}`,
          flowType: 'EXPENSE',
          sourceLabel: cat,
          targetLabel: fund.name,
          canDisconnect: true,
          edgeKind: 'CAT_TO_FUND',
          sourceId: cat,
          targetId: fund.id,
          relatedIds: [cat, fund.id],
        });
      }
    });

    // 4. Budget Check ➔ Church Funds
    activeBudgets.forEach(b => {
      const linkedFunds = new Map<
        string,
        { fund: Fund; hasIncome: boolean; hasExpense: boolean }
      >();
      b.categories.forEach(cat => {
        const f = findFundForCategory(cat, activeFunds) || defaultFund;
        if (f) {
          const isInc = incomeCategories.some(
            ic => ic.toLowerCase() === cat.toLowerCase()
          );
          const prev = linkedFunds.get(f.id) || {
            fund: f,
            hasIncome: false,
            hasExpense: false,
          };
          if (isInc) prev.hasIncome = true;
          else prev.hasExpense = true;
          linkedFunds.set(f.id, prev);
        }
      });

      if (linkedFunds.size === 0 && defaultFund) {
        linkedFunds.set(defaultFund.id, {
          fund: defaultFund,
          hasIncome: false,
          hasExpense: true,
        });
      }

      linkedFunds.forEach(({ fund, hasIncome, hasExpense }) => {
        list.push({
          id: `e_bud_fund_${b.id}_${fund.id}`,
          fromPort: `out_bud_${b.id}`,
          toPort: `in_fund_${fund.id}`,
          flowType: hasExpense && !hasIncome ? 'EXPENSE' : 'BUDGET',
          sourceLabel: `Budget: ${b.name}`,
          targetLabel: fund.name,
          canDisconnect: true,
          edgeKind: 'BUDGET_TO_FUND',
          sourceId: b.id,
          targetId: fund.id,
          relatedIds: [b.id, fund.id, ...b.categories],
        });
      });
    });

    // 5. Church Funds ➔ Designated Bank Account (1 Bank per Fund; Cash Safe holds cash for all Funds)
    activeFunds.forEach(f => {
      const targetAcc =
        activeAccounts.find(
          a => a.id === f.bankAccountId && a.accountKind === 'BANK'
        ) || defaultBank;
      if (targetAcc) {
        list.push({
          id: `e_fund_acc_${f.id}_${targetAcc.id}`,
          fromPort: `out_fund_${f.id}`,
          toPort: `in_acc_${targetAcc.id}`,
          flowType: 'INCOME',
          sourceLabel: f.name,
          targetLabel: targetAcc.name,
          canDisconnect: Boolean(f.bankAccountId),
          edgeKind: 'FUND_TO_ACCOUNT',
          sourceId: f.id,
          targetId: targetAcc.id,
          relatedIds: [f.id, targetAcc.id, ...(f.connectedCategories || [])],
        });
      }
    });

    // 6. Payment Methods ➔ Physical Cash Safe (for Cash) or Multiple Bank Accounts (for non-Cash)
    unifiedPaymentMethods.forEach(pm => {
      const targetAccs = findAccountsForPaymentMethod(
        pm.name,
        activeAccounts,
        pm.bankAccountId
      );
      targetAccs.forEach(targetAcc => {
        list.push({
          id: `e_pm_acc_${pm.name}_${targetAcc.id}`,
          fromPort: `out_pm_${pm.name}`,
          toPort: `in_acc_${targetAcc.id}`,
          flowType: 'PAYMENT',
          sourceLabel: `Method: ${pm.name}`,
          targetLabel: targetAcc.name,
          canDisconnect: pm.name.trim().toLowerCase() !== 'cash',
          edgeKind: 'METHOD_TO_ACCOUNT',
          sourceId: pm.name,
          targetId: targetAcc.id,
          relatedIds: [pm.name, targetAcc.id],
        });
      });
    });

    // 7. Physical Cash Safe & Bank Accounts ➔ Reconciliation
    activeAccounts.forEach(acc => {
      list.push({
        id: `e_acc_rec_${acc.id}`,
        fromPort: `out_acc_${acc.id}`,
        toPort: 'in_reconcile',
        flowType: 'INCOME',
        sourceLabel: acc.name,
        targetLabel: 'Reconciliation',
        canDisconnect: false,
        edgeKind: 'ACCOUNT_TO_RECONCILE',
        sourceId: acc.id,
        targetId: 'RECONCILE',
        relatedIds: [acc.id, 'RECONCILE'],
      });
    });

    return list;
  }, [
    incomeCategories,
    expenseCategories,
    activeFunds,
    activeBudgets,
    activeAccounts,
    activeBatches,
    unifiedPaymentMethods,
  ]);

  // Measure port coordinates relative to the unscaled canvas inner container
  const recomputeLines = useCallback(() => {
    const container = canvasInnerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();

    const nextLines: ComputedLine[] = [];
    edges.forEach(edge => {
      if (flowFilter === 'INCOME') {
        const isAllowedIncome =
          edge.flowType === 'INCOME' ||
          (edge.edgeKind === 'ORIGIN_TO_METHOD' &&
            edge.sourceId === 'MEMBER') ||
          edge.edgeKind === 'METHOD_TO_ACCOUNT' ||
          edge.edgeKind === 'FUND_TO_ACCOUNT' ||
          edge.edgeKind === 'ACCOUNT_TO_RECONCILE';
        if (!isAllowedIncome) return;
      } else if (flowFilter === 'EXPENSE') {
        const isAllowedExpense =
          edge.flowType === 'EXPENSE' ||
          (edge.edgeKind === 'ORIGIN_TO_METHOD' && edge.sourceId === 'PAYEE') ||
          edge.edgeKind === 'METHOD_TO_ACCOUNT' ||
          edge.edgeKind === 'FUND_TO_ACCOUNT' ||
          edge.edgeKind === 'ACCOUNT_TO_RECONCILE';
        if (!isAllowedExpense) return;
      } else if (flowFilter === 'BATCH') {
        const isAllowedBatch =
          edge.edgeKind === 'ORIGIN_TO_BATCH' ||
          edge.edgeKind === 'BATCH_TO_FUND' ||
          edge.edgeKind === 'BATCH_TO_ACCOUNT' ||
          edge.edgeKind === 'FUND_TO_ACCOUNT' ||
          edge.edgeKind === 'ACCOUNT_TO_RECONCILE';
        if (!isAllowedBatch) return;
      } else if (flowFilter === 'PAYMENT_METHOD') {
        const isAllowedPayment =
          edge.flowType === 'PAYMENT' ||
          edge.edgeKind === 'FUND_TO_ACCOUNT' ||
          edge.edgeKind === 'ACCOUNT_TO_RECONCILE';
        if (!isAllowedPayment) return;
      } else if (flowFilter === 'BUDGET') {
        const isAllowedBudget =
          edge.edgeKind === 'CAT_TO_BUDGET' ||
          edge.edgeKind === 'BUDGET_TO_FUND' ||
          edge.edgeKind === 'FUND_TO_ACCOUNT' ||
          edge.edgeKind === 'ACCOUNT_TO_RECONCILE';
        if (!isAllowedBudget) return;
      }

      const fromEl = portRefs.current.get(edge.fromPort);
      const toEl = portRefs.current.get(edge.toPort);
      if (!fromEl || !toEl) return;

      const r1 = fromEl.getBoundingClientRect();
      const r2 = toEl.getBoundingClientRect();

      const p1 = screenPointToCanvasLocal(
        r1.left + r1.width / 2,
        r1.top + r1.height / 2,
        containerRect
      );
      const p2 = screenPointToCanvasLocal(
        r2.left + r2.width / 2,
        r2.top + r2.height / 2,
        containerRect
      );

      const isHighlighted = selectedItem
        ? edge.sourceId === selectedItem.id ||
          edge.targetId === selectedItem.id ||
          edge.sourceId === selectedItem.name ||
          edge.targetId === selectedItem.name ||
          edge.relatedIds.includes(selectedItem.id) ||
          edge.relatedIds.includes(selectedItem.name)
        : selectedEdge
        ? selectedEdge.id === edge.id
        : true;

      nextLines.push({
        edge,
        d: buildSmoothBezierPath(p1.x, p1.y, p2.x, p2.y),
        startX: p1.x,
        startY: p1.y,
        endX: p2.x,
        endY: p2.y,
        midX: (p1.x + p2.x) / 2,
        midY: (p1.y + p2.y) / 2,
        isHighlighted,
      });
    });

    setComputedLines(nextLines);
  }, [
    edges,
    flowFilter,
    selectedItem,
    selectedEdge,
    screenPointToCanvasLocal,
  ]);

  // Recompute lines when layout / data / filter changes
  useLayoutEffect(() => {
    if (displayMode === 'CANVAS') {
      recomputeLines();
    }
  }, [
    recomputeLines,
    nodePositions,
    displayMode,
    showFlowStrip,
    isFullScreenLandscape,
  ]);

  // Auto-fit canvas on initial mount, container resize, fullscreen toggle, or tab/visibility switch
  useEffect(() => {
    if (displayMode !== 'CANVAS') return;
    let raf1 = 0;
    let raf2 = 0;
    const scheduleRecompute = (withFit = false) => {
      if (withFit && !userInteractedZoomRef.current) {
        fitCanvasToViewport();
      }
      recomputeLines();
      raf1 = requestAnimationFrame(() => {
        recomputeLines();
        raf2 = requestAnimationFrame(() => {
          recomputeLines();
        });
      });
    };

    const t1 = setTimeout(() => scheduleRecompute(true), 25);
    const t2 = setTimeout(() => scheduleRecompute(false), 120);
    const t3 = setTimeout(() => scheduleRecompute(false), 300);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        scheduleRecompute(false);
        setTimeout(() => scheduleRecompute(false), 80);
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus, { passive: true });
    window.addEventListener('resize', handleVisibilityOrFocus, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityOrFocus, { passive: true });

    const vp = canvasViewportRef.current;
    const inner = canvasInnerRef.current;
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (!userInteractedZoomRef.current) {
          fitCanvasToViewport();
        }
        recomputeLines();
      });
      if (vp) ro.observe(vp);
      if (inner) ro.observe(inner);
    }

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('resize', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (ro) ro.disconnect();
    };
  }, [displayMode, showFlowStrip, isFullScreenLandscape, fitCanvasToViewport, recomputeLines]);

  // Smooth 60fps Ctrl + Mouse Scroll Wheel / Trackpad Pinch Zoom around pointer inside Canvas
  useEffect(() => {
    const viewport = canvasViewportRef.current;
    if (!viewport || displayMode !== 'CANVAS') return;

    let rafId: number | null = null;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
        userInteractedZoomRef.current = true;

        const rect = viewport.getBoundingClientRect();
        const pointerX = isRotatedPortraitLandscape
          ? e.clientY - rect.top
          : e.clientX - rect.left;
        const pointerY = isRotatedPortraitLandscape
          ? rect.right - e.clientX
          : e.clientY - rect.top;

        const prevZoom = zoomRef.current;
        const zoomFactor = Math.exp(-e.deltaY * 0.0022);
        const nextZoom = Math.min(
          1.6,
          Math.max(0.22, +(prevZoom * zoomFactor).toFixed(3))
        );
        if (nextZoom === prevZoom) return;

        const prevPan = panRef.current;
        const scaleChange = nextZoom / prevZoom;
        const nextPanX = Math.round(pointerX - (pointerX - prevPan.x) * scaleChange);
        const nextPanY = Math.round(pointerY - (pointerY - prevPan.y) * scaleChange);

        zoomRef.current = nextZoom;
        panRef.current = { x: nextPanX, y: nextPanY };

        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          setZoom(zoomRef.current);
          setPan(panRef.current);
          rafId = null;
        });
      }
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewport.removeEventListener('wheel', handleWheel);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [displayMode, isFullScreenLandscape, isRotatedPortraitLandscape]);

  // Execute connection confirmation between a source port and a target port
  const triggerConnectionConfirmation = useCallback(
    (src: PortSourceMeta, target: PortTargetMeta) => {
      if (src.kind === 'CATEGORY' && target.kind === 'FUND') {
        setPendingConfirm({
          title: `Connect "${src.label}" to Fund "${target.label}"?`,
          description: `All transactions under "${src.label}" will automatically credit/debit the "${target.label}" church fund.`,
          confirmLabel: 'Connect Wire',
          onConfirm: async () => {
            await onAssignCategoryToFund(src.id, target.id);
          },
        });
      } else if (src.kind === 'BATCH' && target.kind === 'FUND') {
        const batch = activeBatches.find(x => x.id === src.id);
        if (!batch || !onUpdateBatch) return;
        setPendingConfirm({
          title: `Link Batch "${batch.name}" to Fund "${target.label}"?`,
          description: `Transactions entered in "${batch.name}" will default to the "${target.label}" church fund.`,
          confirmLabel: 'Connect Batch to Fund',
          onConfirm: async () => {
            await onUpdateBatch({ ...batch, defaultFundId: target.id });
          },
        });
      } else if (src.kind === 'BATCH' && target.kind === 'BANK_ACCOUNT') {
        const batch = activeBatches.find(x => x.id === src.id);
        if (!batch || !onUpdateBatch) return;
        setPendingConfirm({
          title: `Route Batch "${batch.name}" to "${target.label}"?`,
          description: `Transactions entered in "${batch.name}" will default to "${target.label}".`,
          confirmLabel: 'Connect Batch to Account',
          onConfirm: async () => {
            await onUpdateBatch({ ...batch, defaultBankAccountId: target.id });
          },
        });
      } else if (src.kind === 'CATEGORY' && target.kind === 'BUDGET') {
        const b = activeBudgets.find(x => x.id === target.id);
        if (!b) return;
        const alreadyLinked = b.categories.some(
          c => c.toLowerCase() === src.id.toLowerCase()
        );
        if (alreadyLinked) {
          setPendingConfirm({
            title: `Remove "${src.label}" from Budget "${b.name}"?`,
            description: `"${src.label}" is already connected to "${b.name}". Do you want to disconnect it from this budget?`,
            confirmLabel: 'Disconnect from Budget',
            isDanger: true,
            onConfirm: async () => {
              await onUpdateBudget({
                ...b,
                categories: b.categories.filter(
                  c => c.toLowerCase() !== src.id.toLowerCase()
                ),
              });
            },
          });
        } else {
          setPendingConfirm({
            title: `Link "${src.label}" to Budget "${b.name}"?`,
            description: `Transactions in "${src.label}" will now pass through Budget "${b.name}" before updating its Church Fund.`,
            confirmLabel: 'Link to Budget',
            onConfirm: async () => {
              await onUpdateBudget({
                ...b,
                categories: [...b.categories, src.id],
              });
            },
          });
        }
      } else if (src.kind === 'BUDGET' && target.kind === 'FUND') {
        const b = activeBudgets.find(x => x.id === src.id);
        const f = activeFunds.find(x => x.id === target.id);
        if (!b || !f) return;
        const fundCats = f.connectedCategories || [];
        setPendingConfirm({
          title: `Connect Budget "${b.name}" to Fund "${f.name}"?`,
          description: `This will link "${f.name}" categories (${
            fundCats.join(', ') || 'all connected categories'
          }) to Budget "${b.name}".`,
          confirmLabel: 'Connect Wire',
          onConfirm: async () => {
            const merged = Array.from(new Set([...b.categories, ...fundCats]));
            await onUpdateBudget({
              ...b,
              categories: merged,
            });
          },
        });
      } else if (src.kind === 'FUND' && target.kind === 'BANK_ACCOUNT') {
        const f = activeFunds.find(x => x.id === src.id);
        const targetAcc = activeAccounts.find(x => x.id === target.id);
        if (!f || !targetAcc) return;
        if (targetAcc.accountKind === 'CASH') {
          setPendingConfirm({
            title: `Cash Safe Automatically Holds All Funds`,
            description: `"${targetAcc.name}" automatically receives physical Cash for "${f.name}" and all other Church Funds. Connect "${f.name}" to a Bank Account for UPI/Bank/Check routing.`,
            confirmLabel: 'Got It',
            onConfirm: () => {},
          });
          return;
        }
        const existingBank = f.bankAccountId
          ? activeAccounts.find(
              a => a.id === f.bankAccountId && a.accountKind === 'BANK'
            )
          : undefined;
        if (existingBank && existingBank.id !== targetAcc.id) {
          setPendingConfirm({
            title: `"${f.name}" is Locked to "${existingBank.name}"`,
            description: `A Fund connected to one Bank Account cannot be connected to another Bank Account at the same time. Disconnect "${f.name}" from "${existingBank.name}" first if you want to move it.`,
            confirmLabel: 'OK',
            onConfirm: () => {},
          });
          return;
        }
        setPendingConfirm({
          title: `Route "${f.name}" to "${targetAcc.name}"?`,
          description: `Non-cash transactions (UPI, Bank Transfer, Check) for "${f.name}" will route directly to "${targetAcc.name}".`,
          confirmLabel: 'Connect Wire',
          onConfirm: async () => {
            await onUpdateFund({ ...f, bankAccountId: targetAcc.id });
          },
        });
      } else if (
        src.kind === 'PAYMENT_METHOD' &&
        target.kind === 'BANK_ACCOUNT'
      ) {
        const targetAcc = activeAccounts.find(x => x.id === target.id);
        if (!targetAcc) return;
        const isCashMethod = src.id.trim().toLowerCase() === 'cash';
        if (isCashMethod && targetAcc.accountKind !== 'CASH') {
          setPendingConfirm({
            title: `Cash Only Connects to Cash Safe`,
            description: `The "Cash" payment method is exclusively connected to your Cash Safe and cannot be connected to a Bank Account.`,
            confirmLabel: 'OK',
            onConfirm: () => {},
          });
          return;
        }
        if (!isCashMethod && targetAcc.accountKind === 'CASH') {
          setPendingConfirm({
            title: `Cash Safe Only Accepts Cash`,
            description: `"${src.label}" is a non-cash payment method and can be connected to one or more Bank Accounts, while Cash Safe is reserved for Cash.`,
            confirmLabel: 'OK',
            onConfirm: () => {},
          });
          return;
        }
        const currentAccs = findAccountsForPaymentMethod(
          src.id,
          activeAccounts
        ).map(a => a.id);
        const nextIds = Array.from(new Set([...currentAccs, targetAcc.id]));
        setPendingConfirm({
          title: `Connect "${src.label}" to "${targetAcc.name}"?`,
          description: `"${src.label}" will be connected to "${targetAcc.name}"${
            currentAccs.length > 0 ? ' (alongside its existing bank connections)' : ''
          }.`,
          confirmLabel: 'Connect Wire',
          onConfirm: async () => {
            await onAssignPaymentMethodToAccount(src.id, nextIds);
          },
        });
      } else if (src.kind === 'ACCOUNT' && target.kind === 'RECONCILE') {
        onOpenReconciliation(src.id);
      }
    },
    [
      activeBudgets,
      activeFunds,
      activeAccounts,
      activeBatches,
      onAssignCategoryToFund,
      onUpdateBudget,
      onUpdateFund,
      onUpdateBatch,
      onAssignPaymentMethodToAccount,
      onOpenReconciliation,
    ]
  );

  // Start Smooth Live Drag-to-Connect from an Output Port
  const handleOutputPortMouseDown = (
    e: React.MouseEvent | React.TouchEvent,
    source: PortSourceMeta
  ) => {
    e.stopPropagation();
    const container = canvasInnerRef.current;
    const fromEl = portRefs.current.get(source.portId);
    if (!container || !fromEl) return;

    const containerRect = container.getBoundingClientRect();
    const r1 = fromEl.getBoundingClientRect();
    const startPt = screenPointToCanvasLocal(
      r1.left + r1.width / 2,
      r1.top + r1.height / 2,
      containerRect
    );

    setSelectedEdge(null);
    setDraggingWire({
      source,
      startX: startPt.x,
      startY: startPt.y,
      currentX: startPt.x,
      currentY: startPt.y,
      snappedTarget: null,
    });
  };

  // Track Smooth Live Bezier Wire Drag & Magnetic Snap
  useEffect(() => {
    if (!draggingWire) return;

    const updateWirePosition = (clientX: number, clientY: number) => {
      const container = canvasInnerRef.current;
      if (!container) return;
      const containerRect = container.getBoundingClientRect();
      const rawPt = screenPointToCanvasLocal(clientX, clientY, containerRect);
      const rawX = rawPt.x;
      const rawY = rawPt.y;

      // Find closest compatible target input port within 40px magnetic snap radius
      let bestSnap: (PortTargetMeta & { x: number; y: number }) | null = null;
      let bestDist = 40;

      targetMetaRegistry.current.forEach((meta, portId) => {
        if (!isTargetCompatible(draggingWire.source.kind, meta.kind)) return;
        const el = portRefs.current.get(portId);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const tPt = screenPointToCanvasLocal(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          containerRect
        );
        const dist = Math.hypot(tPt.x - rawX, tPt.y - rawY);
        if (dist < bestDist) {
          bestDist = dist;
          bestSnap = { ...meta, x: tPt.x, y: tPt.y };
        }
      });

      setDraggingWire(prev =>
        prev
          ? {
              ...prev,
              currentX: bestSnap ? bestSnap.x : rawX,
              currentY: bestSnap ? bestSnap.y : rawY,
              snappedTarget: bestSnap,
            }
          : null
      );
    };

    const handleMouseMove = (e: MouseEvent) => {
      updateWirePosition(e.clientX, e.clientY);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      e.preventDefault();
      updateWirePosition(e.touches[0].clientX, e.touches[0].clientY);
    };

    const handleEnd = () => {
      setDraggingWire(current => {
        if (!current) return null;
        const movedDist = Math.hypot(
          current.currentX - current.startX,
          current.currentY - current.startY
        );
        if (current.snappedTarget) {
          triggerConnectionConfirmation(current.source, current.snappedTarget);
          setActivePortSource(null);
        } else if (movedDist < 6) {
          // Treat as a click-to-connect toggle if user didn't drag
          setActivePortSource(prev =>
            prev?.portId === current.source.portId ? null : current.source
          );
        }
        return null;
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseup', handleEnd, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleEnd, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [draggingWire, screenPointToCanvasLocal, triggerConnectionConfirmation]);

  // Toggle soloing wires for a clicked item inside a Canvas node
  const toggleSelectItem = useCallback((item: SelectedItem) => {
    setSelectedEdge(null);
    setSelectedItem(prev =>
      prev && prev.kind === item.kind && prev.id === item.id ? null : item
    );
  }, []);

  // Mouse & Multi-Touch (1-Finger Pan, 2-Finger Pinch-to-Zoom, 1-Finger Node Drag)
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node-card="true"]')) return;
    if ((e.target as HTMLElement).closest('[data-wire-ui="true"]')) return;
    setSelectedItem(null);
    setSelectedEdge(null);
    setActivePortSource(null);
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const getPinchFocalPoint = useCallback(
    (clientX: number, clientY: number) => {
      const vp = canvasViewportRef.current;
      if (!vp) return { x: clientX, y: clientY };
      const rect = vp.getBoundingClientRect();
      return {
        x: isRotatedPortraitLandscape
          ? clientY - rect.top
          : clientX - rect.left,
        y: isRotatedPortraitLandscape
          ? rect.right - clientX
          : clientY - rect.top,
      };
    },
    [isRotatedPortraitLandscape]
  );

  const handleCanvasTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-port-dot="true"]')) return;

    // 2-Finger Pinch-to-Zoom anywhere on canvas
    if (e.touches.length === 2) {
      e.preventDefault();
      setIsPanning(false);
      setDraggingNode(null);
      setIsPinching(true);
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const midClientX = (t1.clientX + t2.clientX) / 2;
      const midClientY = (t1.clientY + t2.clientY) / 2;
      const focal = getPinchFocalPoint(midClientX, midClientY);
      pinchStateRef.current = {
        active: true,
        initialDist: Math.max(20, dist),
        initialZoom: zoomRef.current,
        initialPanX: panRef.current.x,
        initialPanY: panRef.current.y,
        centerX: focal.x,
        centerY: focal.y,
      };
      return;
    }

    if ((e.target as HTMLElement).closest('[data-node-card="true"]')) return;
    setSelectedItem(null);
    setSelectedEdge(null);
    setActivePortSource(null);
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setIsPanning(true);
      panStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        panX: panRef.current.x,
        panY: panRef.current.y,
      };
    }
  };

  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: NodeCardId) => {
    if ((e.target as HTMLElement).closest('button, input, select, textarea, a')) return;
    if ((e.target as HTMLElement).closest('[data-port-dot="true"]')) return;
    e.stopPropagation();
    setDraggingNode(nodeId);
    nodeDragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      nodeX: nodePositions[nodeId].x,
      nodeY: nodePositions[nodeId].y,
    };
  };

  const pendingNodeTouchRef = useRef<{
    nodeId: NodeCardId | null;
    startX: number;
    startY: number;
    nodeX: number;
    nodeY: number;
  }>({ nodeId: null, startX: 0, startY: 0, nodeX: 0, nodeY: 0 });
  const [hasPendingNodeTouch, setHasPendingNodeTouch] = useState(false);

  const handleNodeTouchStart = (e: React.TouchEvent, nodeId: NodeCardId) => {
    if (e.touches.length >= 2) {
      // Allow 2-finger pinch to bubble to canvas
      pendingNodeTouchRef.current.nodeId = null;
      setHasPendingNodeTouch(false);
      return;
    }
    const targetEl = e.target as HTMLElement;
    if (targetEl.closest('button, input, select, textarea, a')) return;
    if (targetEl.closest('[data-port-dot="true"]')) return;
    if (e.touches.length !== 1) return;

    // If user touches inside an overflowing scrollable list inside a node card, allow native vertical scroll
    const scrollableAncestor = targetEl.closest('.overflow-y-auto') as HTMLElement | null;
    if (
      scrollableAncestor &&
      scrollableAncestor.scrollHeight > scrollableAncestor.clientHeight + 2
    ) {
      e.stopPropagation();
      return;
    }

    e.stopPropagation();
    const touch = e.touches[0];
    nodeDragStartRef.current = {
      mouseX: touch.clientX,
      mouseY: touch.clientY,
      nodeX: nodePositions[nodeId].x,
      nodeY: nodePositions[nodeId].y,
    };
    pendingNodeTouchRef.current = {
      nodeId,
      startX: touch.clientX,
      startY: touch.clientY,
      nodeX: nodePositions[nodeId].x,
      nodeY: nodePositions[nodeId].y,
    };
    setHasPendingNodeTouch(true);
  };

  useEffect(() => {
    if (
      !isPanning &&
      !draggingNode &&
      !hasPendingNodeTouch &&
      !isPinching &&
      !pinchStateRef.current.active
    )
      return;

    let rafId: number | null = null;

    const handleMouseMove = (e: MouseEvent) => {
      if (isPanning) {
        userInteractedZoomRef.current = true;
        const { dx, dy } = screenDeltaToLocalDelta(
          e.clientX - panStartRef.current.x,
          e.clientY - panStartRef.current.y
        );
        const nextPan = {
          x: Math.round(panStartRef.current.panX + dx),
          y: Math.round(panStartRef.current.panY + dy),
        };
        panRef.current = nextPan;
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          setPan(panRef.current);
          rafId = null;
        });
      } else if (draggingNode) {
        userInteractedZoomRef.current = true;
        const { dx, dy } = screenDeltaToLocalDelta(
          e.clientX - nodeDragStartRef.current.mouseX,
          e.clientY - nodeDragStartRef.current.mouseY
        );
        const currentZoom = zoomRef.current || 1;
        const nextX = Math.min(
          CANVAS_WIDTH - 240,
          Math.max(
            -2500,
            Math.round(nodeDragStartRef.current.nodeX + dx / currentZoom)
          )
        );
        const nextY = Math.min(
          CANVAS_HEIGHT - 160,
          Math.max(
            -1800,
            Math.round(nodeDragStartRef.current.nodeY + dy / currentZoom)
          )
        );
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          setNodePositions(prev => ({
            ...prev,
            [draggingNode]: { x: nextX, y: nextY },
          }));
          rafId = null;
        });
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        userInteractedZoomRef.current = true;
        pendingNodeTouchRef.current.nodeId = null;
        setHasPendingNodeTouch(false);
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.max(
          20,
          Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)
        );
        const midClientX = (t1.clientX + t2.clientX) / 2;
        const midClientY = (t1.clientY + t2.clientY) / 2;
        const focal = getPinchFocalPoint(midClientX, midClientY);

        // If 2nd finger was placed down after 1st finger started dragging/panning, initialize pinch seamlessly
        if (!pinchStateRef.current.active) {
          pinchStateRef.current = {
            active: true,
            initialDist: dist,
            initialZoom: zoomRef.current,
            initialPanX: panRef.current.x,
            initialPanY: panRef.current.y,
            centerX: focal.x,
            centerY: focal.y,
          };
          setIsPanning(false);
          setDraggingNode(null);
          setIsPinching(true);
          return;
        }

        const scaleRatio = dist / pinchStateRef.current.initialDist;
        const nextZoom = Math.min(
          1.6,
          Math.max(
            0.22,
            +(pinchStateRef.current.initialZoom * scaleRatio).toFixed(3)
          )
        );
        const zoomChange = nextZoom / pinchStateRef.current.initialZoom;
        const nextPanX = Math.round(
          focal.x -
            (pinchStateRef.current.centerX - pinchStateRef.current.initialPanX) *
              zoomChange
        );
        const nextPanY = Math.round(
          focal.y -
            (pinchStateRef.current.centerY - pinchStateRef.current.initialPanY) *
              zoomChange
        );

        zoomRef.current = nextZoom;
        panRef.current = {
          x: nextPanX,
          y: nextPanY,
        };
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          setZoom(zoomRef.current);
          setPan(panRef.current);
          rafId = null;
        });
        return;
      }

      if (e.touches.length !== 1 || pinchStateRef.current.active) return;
      const touch = e.touches[0];

      // Promote pending single-finger node touch into active draggingNode only after >6px movement deadzone
      let activeNodeId = draggingNode;
      if (!activeNodeId && pendingNodeTouchRef.current.nodeId) {
        const movedDist = Math.hypot(
          touch.clientX - pendingNodeTouchRef.current.startX,
          touch.clientY - pendingNodeTouchRef.current.startY
        );
        if (movedDist < 6) {
          return;
        }
        activeNodeId = pendingNodeTouchRef.current.nodeId;
        setDraggingNode(activeNodeId);
      }

      if (isPanning) {
        const panDist = Math.hypot(
          touch.clientX - panStartRef.current.x,
          touch.clientY - panStartRef.current.y
        );
        if (panDist < 4) return;
        e.preventDefault();
        userInteractedZoomRef.current = true;
        const { dx, dy } = screenDeltaToLocalDelta(
          touch.clientX - panStartRef.current.x,
          touch.clientY - panStartRef.current.y
        );
        panRef.current = {
          x: Math.round(panStartRef.current.panX + dx),
          y: Math.round(panStartRef.current.panY + dy),
        };
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          setPan(panRef.current);
          rafId = null;
        });
      } else if (activeNodeId) {
        e.preventDefault();
        userInteractedZoomRef.current = true;
        const { dx, dy } = screenDeltaToLocalDelta(
          touch.clientX - nodeDragStartRef.current.mouseX,
          touch.clientY - nodeDragStartRef.current.mouseY
        );
        const currentZoom = zoomRef.current || 1;
        const nextX = Math.min(
          CANVAS_WIDTH - 240,
          Math.max(
            -2500,
            Math.round(nodeDragStartRef.current.nodeX + dx / currentZoom)
          )
        );
        const nextY = Math.min(
          CANVAS_HEIGHT - 160,
          Math.max(
            -1800,
            Math.round(nodeDragStartRef.current.nodeY + dy / currentZoom)
          )
        );
        const targetNode = activeNodeId;
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          setNodePositions(prev => ({
            ...prev,
            [targetNode]: { x: nextX, y: nextY },
          }));
          rafId = null;
        });
      }
    };

    const handleEnd = (e?: TouchEvent | MouseEvent) => {
      if (e && 'touches' in e && e.touches.length > 0) {
        if (e.touches.length < 2 && pinchStateRef.current.active) {
          pinchStateRef.current.active = false;
          setIsPinching(false);
        }
        return;
      }
      pinchStateRef.current.active = false;
      pendingNodeTouchRef.current.nodeId = null;
      setHasPendingNodeTouch(false);
      setIsPinching(false);
      setIsPanning(false);
      setDraggingNode(null);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseup', handleEnd, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleEnd, { passive: true });
    window.addEventListener('touchcancel', handleEnd, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleEnd);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [
    isPanning,
    draggingNode,
    hasPendingNodeTouch,
    isPinching,
    screenDeltaToLocalDelta,
    getPinchFocalPoint,
  ]);

  // Click fallback for Input Port when activePortSource is selected
  const handleInputPortClick = (
    e: React.MouseEvent,
    target: PortTargetMeta
  ) => {
    e.stopPropagation();
    if (!activePortSource) return;
    if (!isTargetCompatible(activePortSource.kind, target.kind)) return;
    const src = activePortSource;
    setActivePortSource(null);
    triggerConnectionConfirmation(src, target);
  };

  // Disconnect / Remove Wire with Confirmation
  const handleDisconnectEdge = (edge: SvgEdge) => {
    if (!edge.canDisconnect) return;

    if (edge.edgeKind === 'CAT_TO_FUND') {
      setPendingConfirm({
        title: `Disconnect "${edge.sourceLabel}" from "${edge.targetLabel}"?`,
        description: `Are you sure you want to remove the wire connecting category "${edge.sourceLabel}" to fund "${edge.targetLabel}"?`,
        confirmLabel: 'Remove Wire',
        isDanger: true,
        onConfirm: async () => {
          await onAssignCategoryToFund(edge.sourceId, '');
          setSelectedEdge(null);
        },
      });
    } else if (edge.edgeKind === 'BATCH_TO_FUND') {
      const batch = activeBatches.find(x => x.id === edge.sourceId);
      if (!batch || !onUpdateBatch) return;
      setPendingConfirm({
        title: `Disconnect Batch "${batch.name}" from "${edge.targetLabel}"?`,
        description: `Are you sure you want to remove the default fund wire from "${batch.name}"?`,
        confirmLabel: 'Remove Wire',
        isDanger: true,
        onConfirm: async () => {
          await onUpdateBatch({ ...batch, defaultFundId: undefined });
          setSelectedEdge(null);
        },
      });
    } else if (edge.edgeKind === 'BATCH_TO_ACCOUNT') {
      const batch = activeBatches.find(x => x.id === edge.sourceId);
      if (!batch || !onUpdateBatch) return;
      setPendingConfirm({
        title: `Disconnect Batch "${batch.name}" from "${edge.targetLabel}"?`,
        description: `Are you sure you want to remove the default bank/cash account wire from "${batch.name}"?`,
        confirmLabel: 'Remove Wire',
        isDanger: true,
        onConfirm: async () => {
          await onUpdateBatch({ ...batch, defaultBankAccountId: undefined });
          setSelectedEdge(null);
        },
      });
    } else if (edge.edgeKind === 'CAT_TO_BUDGET') {
      const b = activeBudgets.find(x => x.id === edge.targetId);
      if (!b) return;
      setPendingConfirm({
        title: `Disconnect "${edge.sourceLabel}" from Budget "${b.name}"?`,
        description: `"${edge.sourceLabel}" will no longer be tracked under Budget "${b.name}".`,
        confirmLabel: 'Remove Wire',
        isDanger: true,
        onConfirm: async () => {
          await onUpdateBudget({
            ...b,
            categories: b.categories.filter(
              c => c.toLowerCase() !== edge.sourceId.toLowerCase()
            ),
          });
          setSelectedEdge(null);
        },
      });
    } else if (edge.edgeKind === 'FUND_TO_ACCOUNT') {
      const f = activeFunds.find(x => x.id === edge.sourceId);
      if (!f) return;
      setPendingConfirm({
        title: `Disconnect "${f.name}" from "${edge.targetLabel}"?`,
        description: `"${f.name}" will revert to using the Payment Method's default bank account.`,
        confirmLabel: 'Remove Wire',
        isDanger: true,
        onConfirm: async () => {
          await onUpdateFund({ ...f, bankAccountId: undefined });
          setSelectedEdge(null);
        },
      });
    } else if (edge.edgeKind === 'METHOD_TO_ACCOUNT') {
      setPendingConfirm({
        title: `Disconnect "${edge.sourceId}" from "${edge.targetLabel}"?`,
        description: `Are you sure you want to disconnect payment method "${edge.sourceId}" from "${edge.targetLabel}"?`,
        confirmLabel: 'Remove Wire',
        isDanger: true,
        onConfirm: async () => {
          await onAssignPaymentMethodToAccount(
            edge.sourceId,
            `DISCONNECT::${edge.targetId}`
          );
          setSelectedEdge(null);
        },
      });
    } else if (edge.edgeKind === 'BUDGET_TO_FUND') {
      const b = activeBudgets.find(x => x.id === edge.sourceId);
      const f = activeFunds.find(x => x.id === edge.targetId);
      if (!b) return;
      const fundCats = new Set(
        (f?.connectedCategories || []).map(c => c.toLowerCase())
      );
      setPendingConfirm({
        title: `Disconnect Budget "${b.name}" from "${
          f?.name || 'Church Fund'
        }"?`,
        description: `This will remove "${
          f?.name || 'Fund'
        }" categories from Budget "${b.name}".`,
        confirmLabel: 'Disconnect Wire',
        isDanger: true,
        onConfirm: async () => {
          const remaining =
            fundCats.size > 0
              ? b.categories.filter(c => !fundCats.has(c.toLowerCase()))
              : [];
          await onUpdateBudget({ ...b, categories: remaining });
          setSelectedEdge(null);
        },
      });
    }
  };

  // Layout Presets & PNG Snapshot Export
  const handleSavePreset = () => {
    const trimmed =
      presetNameInput.trim() || `Layout Preset ${savedPresets.length + 1}`;
    const newPreset: LayoutPreset = {
      id: `preset_${Date.now()}`,
      name: trimmed,
      createdAt: new Date().toISOString().split('T')[0],
      positions: { ...nodePositions },
      zoom,
      pan: { ...pan },
    };
    const next = [newPreset, ...savedPresets];
    setSavedPresets(next);
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota error
    }
    setPresetNameInput('');
  };

  const handleApplyPreset = (preset: LayoutPreset) => {
    setPendingConfirm({
      title: `Restore Layout "${preset.name}"?`,
      description: `Your workflow canvas will switch to the node arrangement saved in "${preset.name}".`,
      confirmLabel: 'Apply Layout',
      onConfirm: () => {
        setNodePositions({
          ...DEFAULT_NODE_POSITIONS,
          ...preset.positions,
        });
        setZoom(preset.zoom);
        setPan(preset.pan);
        setIsPresetsOpen(false);
      },
    });
  };

  const handleDeletePreset = (id: string) => {
    const next = savedPresets.filter(p => p.id !== id);
    setSavedPresets(next);
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const handleDownloadSnapshotPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 2200;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#CBD5E1';
    for (let x = 20; x < canvas.width; x += 24) {
      for (let y = 20; y < canvas.height; y += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(
      'Church Fin Book — Sequential Under-the-Hood Workflow Map',
      40,
      44
    );

    const nodeMeta: {
      id: NodeCardId;
      label: string;
      color: string;
      w: number;
      h: number;
    }[] = [
      {
        id: 'MEMBER_START',
        label: `Member (${activeMembers.length})`,
        color: '#16A34A',
        w: 230,
        h: 95,
      },
      {
        id: 'PAYEE_START',
        label: `Payee / Vendor (${activePayees.length})`,
        color: '#DC2626',
        w: 230,
        h: 95,
      },
      {
        id: 'BATCHES_NODE',
        label: `Batches (${activeBatches.length})`,
        color: '#0D9488',
        w: 240,
        h: 150,
      },
      {
        id: 'INCOME_CATS',
        label: `Income Categories (${incomeCategories.length})`,
        color: '#16A34A',
        w: 270,
        h: 360,
      },
      {
        id: 'METHODS_NODE',
        label: `Payment Methods (${unifiedPaymentMethods.length})`,
        color: '#2563EB',
        w: 270,
        h: 250,
      },
      {
        id: 'EXPENSE_CATS',
        label: `Expense Categories (${expenseCategories.length})`,
        color: '#DC2626',
        w: 270,
        h: 360,
      },
      {
        id: 'BUDGETS_NODE',
        label: `Budget Check (${activeBudgets.length})`,
        color: '#7C3AED',
        w: 270,
        h: 190,
      },
      {
        id: 'FUNDS_NODE',
        label: `Church Funds (${activeFunds.length})`,
        color: '#059669',
        w: 280,
        h: 300,
      },
      {
        id: 'ACCOUNTS_NODE',
        label: `Cash Safe & Bank A/Cs (${activeAccounts.length})`,
        color: '#0F172A',
        w: 290,
        h: 240,
      },
      {
        id: 'RECONCILE_NODE',
        label: 'Reconciliation',
        color: '#059669',
        w: 240,
        h: 110,
      },
    ];

    nodeMeta.forEach(n => {
      const pos = nodePositions[n.id];
      if (!pos) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = n.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(pos.x, pos.y + 40, n.w, n.h, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(n.label, pos.x + 18, pos.y + 75);
    });

    const link = document.createElement('a');
    link.download = `church-workflow-layout-${
      new Date().toISOString().split('T')[0]
    }.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Open Complete Create / Edit Modal (100% Connected with Dedicated Pages)
  const openCreateModal = (kind: EditableKind) => {
    setFormError('');
    setNameInput('');
    setSecondaryInput('');
    const defaultFund = activeFunds.find(f => f.isDefault) || activeFunds[0];
    setConnectedFundId(defaultFund?.id || '');
    const defaultBank =
      activeAccounts.find(a => a.accountKind === 'BANK') || activeAccounts[0];
    setConnectedAccountId(defaultBank?.id || '');
    setSelectedList([]);
    setSelectedMethodsList(
      kind === 'PAYMENT_METHOD' && defaultBank && defaultBank.accountKind === 'BANK'
        ? [defaultBank.id]
        : []
    );
    setSelectedBudgetIdsForCat([]);
    setIsMultiDropdownOpen(false);
    setIsSecondMultiDropdownOpen(false);

    // Member & Payee defaults
    setMemberMobileInput('');
    setMemberEmailInput('');
    setPayeeCategoryInput(expenseCategories[0] || '');
    setPayeeMobileInput('');
    setPayeeEmailInput('');
    setPayeeNotesInput('');

    // Batch defaults (Sequential Batch 1, Batch 2 style)
    const nextBatchSeq = activeBatches.length + 1;
    const defaultBatchLabel = `Batch ${nextBatchSeq}`;
    if (kind === 'BATCH') {
      setNameInput(defaultBatchLabel);
    }
    setBatchNumberInput(defaultBatchLabel);
    setBatchDateInput(new Date().toISOString().split('T')[0]);
    setBatchTypeInput('INCOME');
    setBatchStatusInput('OPEN');
    setBatchExpectedTotalInput('');
    setBatchDefaultMethodInput(unifiedPaymentMethods[0]?.name || 'Cash');

    // Category defaults
    setCatTypeInput(
      kind === 'EXPENSE_CATEGORY'
        ? TransactionType.EXPENSE
        : TransactionType.INCOME
    );
    setCatDefaultAnonymous(false);

    // Payment Method defaults
    setMethodIconType('UPI');
    setMethodAllowedFor('BOTH');
    setMethodAccountDetails('');

    // Budget defaults
    setBudgetStartDate('');
    setBudgetEndDate('');
    setBudgetTargetType('TOTAL');
    setBudgetMonthlyAmount('');

    // Fund defaults
    setFundOpeningBalance('0');
    setFundGoalAmount('');
    setFundColorInput(
      FUND_COLOR_PALETTE[activeFunds.length % FUND_COLOR_PALETTE.length].id
    );
    setFundIsTaxDeductible(true);
    setFundIsDefault(activeFunds.length === 0);

    // Bank Account defaults
    setBankCodeInput('SBI');
    setBankNameCustomInput('State Bank of India');
    setAccountKindInput('BANK');
    setAccountTypeInput('SAVINGS');
    setIfscInput('');
    setAccountNoInput('');
    setBranchInput('');
    setUpiIdInput('');
    setBankSearchQuery('');
    setIsBankPickerOpen(false);

    setModalMode({ action: 'CREATE', kind });
  };

  const openEditModal = (item: SelectedItem) => {
    setFormError('');
    setSelectedItem(item);
    setIsMultiDropdownOpen(false);
    setIsSecondMultiDropdownOpen(false);
    setIsBankPickerOpen(false);

    if (item.kind === 'BATCH') {
      const b = activeBatches.find(x => x.id === item.id);
      if (!b) return;
      setNameInput(b.name);
      setSecondaryInput(b.notes || '');
      setBatchNumberInput(b.batchNumber || '');
      setBatchDateInput(b.date);
      setBatchTypeInput(b.type || b.batchType || 'INCOME');
      setBatchStatusInput(b.status);
      setBatchExpectedTotalInput(
        b.expectedTotal !== undefined && b.expectedTotal > 0
          ? String(b.expectedTotal)
          : ''
      );
      setConnectedFundId(b.defaultFundId || '');
      setBatchDefaultMethodInput(b.defaultPaymentMethod || '');
    } else if (
      item.kind === 'INCOME_CATEGORY' ||
      item.kind === 'EXPENSE_CATEGORY'
    ) {
      setNameInput(item.name);
      const txType =
        item.kind === 'INCOME_CATEGORY'
          ? TransactionType.INCOME
          : TransactionType.EXPENSE;
      setCatTypeInput(txType);
      const custom = customCategories.find(
        c =>
          c.name.toLowerCase() === item.name.toLowerCase() && c.type === txType
      );
      setSecondaryInput(custom?.description || '');
      setCatDefaultAnonymous(
        custom?.defaultAnonymous ?? item.name === IncomeCategory.LOOSE_OFFERING
      );
      const f = findFundForCategory(item.name, activeFunds);
      setConnectedFundId(f?.id || '');
      const linkedBuds = activeBudgets
        .filter(b =>
          b.categories.some(c => c.toLowerCase() === item.name.toLowerCase())
        )
        .map(b => b.id);
      setSelectedBudgetIdsForCat(linkedBuds);
    } else if (item.kind === 'FUND') {
      const f = activeFunds.find(x => x.id === item.id);
      if (!f) return;
      setNameInput(f.name);
      setSecondaryInput(f.description || '');
      setConnectedAccountId(f.bankAccountId || '');
      setSelectedList(f.connectedCategories || []);
      setFundOpeningBalance(String(f.openingBalance || 0));
      setFundGoalAmount(f.goalAmount ? String(f.goalAmount) : '');
      setFundColorInput(f.color || 'emerald');
      setFundIsTaxDeductible(f.isTaxDeductible ?? true);
      setFundIsDefault(Boolean(f.isDefault));
    } else if (item.kind === 'BUDGET') {
      const b = activeBudgets.find(x => x.id === item.id);
      if (!b) return;
      setNameInput(b.name);
      setSecondaryInput(String(b.amount || ''));
      setSelectedList(b.categories || []);
      setBudgetStartDate(b.startDate || '');
      setBudgetEndDate(b.endDate || '');
      setBudgetTargetType(b.targetType || 'TOTAL');
      setBudgetMonthlyAmount(b.monthlyTarget ? String(b.monthlyTarget) : '');
    } else if (item.kind === 'PAYMENT_METHOD') {
      const pm = unifiedPaymentMethods.find(
        m => m.name.toLowerCase() === item.name.toLowerCase()
      );
      setNameInput(item.name);
      setMethodIconType(
        pm?.iconType || inferPaymentMethodIconType(item.name)
      );
      setMethodAllowedFor(pm?.allowedFor || 'BOTH');
      setMethodAccountDetails(pm?.accountDetails || '');
      const connectedAccs = findAccountsForPaymentMethod(
        item.name,
        activeAccounts,
        pm?.bankAccountId
      );
      setConnectedAccountId(connectedAccs[0]?.id || '');
      setSelectedMethodsList(connectedAccs.map(a => a.id));
    } else if (item.kind === 'BANK_ACCOUNT') {
      const acc = activeAccounts.find(x => x.id === item.id);
      if (!acc) return;
      setNameInput(acc.name);
      setSecondaryInput(String(acc.openingBalance || 0));
      setBankCodeInput(acc.bankCode);
      setBankNameCustomInput(acc.bankName);
      setAccountKindInput(acc.accountKind);
      setAccountTypeInput(acc.accountType);
      setIfscInput(acc.ifscCode || '');
      setAccountNoInput(acc.accountNumber || '');
      setBranchInput(acc.branchName || '');
      setUpiIdInput(acc.upiId || '');
      setSelectedMethodsList(
        acc.accountKind === 'CASH'
          ? ['Cash']
          : (acc.connectedPaymentMethods || []).filter(
              m => m.trim().toLowerCase() !== 'cash'
            )
      );
      const linkedFunds = activeFunds
        .filter(f => f.bankAccountId === acc.id)
        .map(f => f.id);
      setSelectedList(linkedFunds);
    }

    setModalMode({ action: 'EDIT', kind: item.kind, targetId: item.id });
  };

  // Submit Modal -> Ask Double-Check Confirmation before applying
  const handleFormSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalMode) return;
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setFormError('Please enter a valid name.');
      return;
    }

    const { action, kind, targetId } = modalMode;
    const actionWord = action === 'CREATE' ? 'Create' : 'Save changes to';

    setPendingConfirm({
      title: `${actionWord} "${trimmed}"?`,
      description: `Please confirm that you want to ${action.toLowerCase()} this ${kind
        .toLowerCase()
        .replace('_', ' ')} and sync its connections across the app.`,
      confirmLabel: action === 'CREATE' ? 'Confirm & Create' : 'Confirm & Save',
      onConfirm: async () => {
        if (kind === 'MEMBER') {
          if (onAddMember) {
            await onAddMember({
              name: trimmed,
              mobile: memberMobileInput.trim(),
              email: memberEmailInput.trim() || undefined,
            });
          }
        } else if (kind === 'PAYEE') {
          if (onAddPayee) {
            await onAddPayee({
              name: trimmed,
              category: payeeCategoryInput || undefined,
              mobile: payeeMobileInput.trim() || undefined,
              email: payeeEmailInput.trim() || undefined,
              notes: payeeNotesInput.trim() || undefined,
            });
          }
        } else if (kind === 'BATCH') {
          const nextSeqLabel = `Batch ${activeBatches.length + 1}`;
          if (action === 'CREATE' && onAddBatch) {
            await onAddBatch({
              name: trimmed || nextSeqLabel,
              batchNumber:
                batchNumberInput.trim() && /^Batch\s+\d+/i.test(batchNumberInput.trim())
                  ? batchNumberInput.trim()
                  : nextSeqLabel,
              date: batchDateInput || new Date().toISOString().split('T')[0],
              type: 'INCOME',
              status: batchStatusInput || 'OPEN',
              notes: secondaryInput.trim() || undefined,
              createdAt: new Date().toISOString(),
            });
          } else if (targetId && onUpdateBatch) {
            const existing = activeBatches.find(b => b.id === targetId);
            if (existing) {
              await onUpdateBatch({
                ...existing,
                name: trimmed,
                batchNumber: batchNumberInput.trim() || existing.batchNumber,
                status: batchStatusInput || existing.status || 'OPEN',
                notes: secondaryInput.trim() || undefined,
              });
            }
          }
        } else if (kind === 'INCOME_CATEGORY' || kind === 'EXPENSE_CATEGORY') {
          const txType = catTypeInput;
          const oldName = action === 'EDIT' && targetId ? targetId : undefined;
          let nextCustom = [...customCategories];
          let nextDeleted = [...deletedDefaultCategories];

          const customEntry: CustomCategory = {
            id:
              customCategories.find(
                c =>
                  c.name.toLowerCase() ===
                  (oldName || trimmed).toLowerCase()
              )?.id || `cat_${Date.now()}`,
            name: trimmed,
            type: txType,
            description: secondaryInput.trim() || undefined,
            color: txType === TransactionType.INCOME ? 'emerald' : 'rose',
            defaultAnonymous:
              txType === TransactionType.INCOME ? catDefaultAnonymous : false,
            fundId: connectedFundId || undefined,
          };

          if (action === 'CREATE') {
            nextCustom.push(customEntry);
            nextDeleted = nextDeleted.filter(
              d => d.toLowerCase() !== trimmed.toLowerCase()
            );
          } else if (oldName) {
            const wasBuiltIn =
              Object.values(IncomeCategory).some(
                c => c.toLowerCase() === oldName.toLowerCase()
              ) ||
              Object.values(ExpenseCategory).some(
                c => c.toLowerCase() === oldName.toLowerCase()
              );
            if (
              wasBuiltIn &&
              oldName.toLowerCase() !== trimmed.toLowerCase() &&
              !nextDeleted.some(d => d.toLowerCase() === oldName.toLowerCase())
            ) {
              nextDeleted.push(oldName);
            }
            const existingIdx = nextCustom.findIndex(
              c => c.name.toLowerCase() === oldName.toLowerCase()
            );
            if (existingIdx >= 0) {
              nextCustom[existingIdx] = customEntry;
            } else {
              nextCustom.push(customEntry);
            }
            if (
              oldName !== trimmed &&
              onRenameCategoryInTransactions
            ) {
              await onRenameCategoryInTransactions(oldName, trimmed, txType);
            }
          }

          await onSaveCustomCategories(nextCustom, nextDeleted);
          await onAssignCategoryToFund(trimmed, connectedFundId, oldName);

          // Sync Budget links for this category
          for (const b of activeBudgets) {
            const shouldBeInBudget = selectedBudgetIdsForCat.includes(b.id);
            const cleanedCats = b.categories.filter(
              c =>
                c.toLowerCase() !== trimmed.toLowerCase() &&
                (!oldName || c.toLowerCase() !== oldName.toLowerCase())
            );
            const nextCats = shouldBeInBudget
              ? [...cleanedCats, trimmed]
              : cleanedCats;
            if (
              nextCats.length !== b.categories.length ||
              !nextCats.every((c, i) => c === b.categories[i])
            ) {
              await onUpdateBudget({ ...b, categories: nextCats });
            }
          }
        } else if (kind === 'FUND') {
          const claimedByOthers = new Set(
            activeFunds
              .filter(f => f.id !== targetId)
              .flatMap(f =>
                (f.connectedCategories || []).map(c => c.toLowerCase())
              )
          );
          const safeCategories = selectedList.filter(
            c => !claimedByOthers.has(c.toLowerCase())
          );

          if (action === 'CREATE') {
            await onAddFund({
              name: trimmed,
              description: secondaryInput.trim(),
              color: fundColorInput,
              connectedCategories: safeCategories,
              bankAccountId: connectedAccountId || undefined,
              openingBalance: Number(fundOpeningBalance) || 0,
              goalAmount: fundGoalAmount ? Number(fundGoalAmount) : undefined,
              isDefault: fundIsDefault,
              isTaxDeductible: fundIsTaxDeductible,
              isVisible: true,
              createdAt: new Date().toISOString().split('T')[0],
            });
          } else if (targetId) {
            const existing = activeFunds.find(f => f.id === targetId);
            if (existing) {
              await onUpdateFund({
                ...existing,
                name: trimmed,
                description: secondaryInput.trim(),
                color: fundColorInput,
                connectedCategories: safeCategories,
                bankAccountId: connectedAccountId || undefined,
                openingBalance: Number(fundOpeningBalance) || 0,
                goalAmount: fundGoalAmount
                  ? Number(fundGoalAmount)
                  : undefined,
                isDefault: fundIsDefault,
                isTaxDeductible: fundIsTaxDeductible,
              });
            }
          }
        } else if (kind === 'BUDGET') {
          const amountNum = Number(secondaryInput) || 0;
          const monthsCount = computeMonthsBetween(
            budgetStartDate,
            budgetEndDate
          );
          const computedMonthly =
            monthsCount > 0
              ? Number(budgetMonthlyAmount) ||
                Math.round(amountNum / monthsCount)
              : undefined;

          if (action === 'CREATE') {
            await onAddBudget({
              name: trimmed,
              amount: amountNum,
              startDate: budgetStartDate || undefined,
              endDate: budgetEndDate || undefined,
              targetType: budgetTargetType,
              monthlyTarget: computedMonthly,
              categories: selectedList,
            });
          } else if (targetId) {
            const existing = activeBudgets.find(b => b.id === targetId);
            if (existing) {
              await onUpdateBudget({
                ...existing,
                name: trimmed,
                amount: amountNum,
                startDate: budgetStartDate || undefined,
                endDate: budgetEndDate || undefined,
                targetType: budgetTargetType,
                monthlyTarget: computedMonthly,
                categories: selectedList,
              });
            }
          }
        } else if (kind === 'PAYMENT_METHOD') {
          const oldName = action === 'EDIT' && targetId ? targetId : undefined;
          const isCashMethod =
            trimmed.toLowerCase() === 'cash' || methodIconType === 'CASH';
          const cashAcc = activeAccounts.find(a => a.accountKind === 'CASH');
          const resolvedAccountIds = isCashMethod
            ? cashAcc
              ? [cashAcc.id]
              : []
            : selectedMethodsList.filter(id => {
                const a = activeAccounts.find(x => x.id === id);
                return a && a.accountKind === 'BANK';
              });

          let nextMethods: PaymentMethodConfig[] = unifiedPaymentMethods.map(
            m => ({
              id: m.id,
              name: m.name,
              iconType: m.iconType,
              allowedFor: m.allowedFor,
              accountDetails: m.accountDetails,
              isBuiltIn: m.isBuiltIn,
              bankAccountId: m.bankAccountId,
            })
          );
          let nextDeleted = deletedDefaultPaymentMethods.filter(
            d => d.toLowerCase() !== trimmed.toLowerCase()
          );

          const existingPm = oldName
            ? unifiedPaymentMethods.find(
                m => m.name.toLowerCase() === oldName.toLowerCase()
              )
            : undefined;

          const newConfig: PaymentMethodConfig = {
            id: existingPm?.id || `pm_${Date.now()}`,
            name: trimmed,
            iconType: isCashMethod ? 'CASH' : methodIconType,
            allowedFor: methodAllowedFor,
            accountDetails: methodAccountDetails.trim() || undefined,
            isBuiltIn: existingPm?.isBuiltIn ?? false,
            bankAccountId: resolvedAccountIds[0] || undefined,
          };

          if (action === 'CREATE') {
            nextMethods.push(newConfig);
          } else if (oldName) {
            const wasBuiltInDefault = DEFAULT_PAYMENT_METHODS.some(
              d => d.name.toLowerCase() === oldName.toLowerCase()
            );
            if (
              wasBuiltInDefault &&
              oldName.toLowerCase() !== trimmed.toLowerCase() &&
              !nextDeleted.some(d => d.toLowerCase() === oldName.toLowerCase())
            ) {
              nextDeleted.push(oldName);
            }
            nextMethods = nextMethods.map(m =>
              m.name.toLowerCase() === oldName.toLowerCase() ? newConfig : m
            );
            if (
              oldName !== trimmed &&
              onRenamePaymentMethodInTransactions
            ) {
              await onRenamePaymentMethodInTransactions(oldName, trimmed);
            }
          }

          await onSavePaymentMethods(nextMethods, nextDeleted);
          await onAssignPaymentMethodToAccount(
            trimmed,
            resolvedAccountIds,
            oldName
          );
        } else if (kind === 'BANK_ACCOUNT') {
          const bankMeta =
            INDIAN_BANKS.find(b => b.code === bankCodeInput) ||
            INDIAN_BANKS[0];
          const resolvedBankName =
            accountKindInput === 'CASH'
              ? 'Church Cash Safe'
              : bankCodeInput === 'CUSTOM'
              ? bankNameCustomInput.trim() || 'Custom Bank'
              : bankMeta.name;
          const sanitizedMethods =
            accountKindInput === 'CASH'
              ? ['Cash']
              : selectedMethodsList.filter(
                  m => m.trim().toLowerCase() !== 'cash'
                );

          if (action === 'CREATE') {
            await onAddBankAccount(
              {
                name: trimmed,
                accountKind: accountKindInput,
                bankCode: accountKindInput === 'CASH' ? 'CASH' : bankCodeInput,
                bankName: resolvedBankName,
                accountType:
                  accountKindInput === 'CASH' ? 'CASH' : accountTypeInput,
                accountNumber: accountNoInput.trim() || undefined,
                ifscCode: ifscInput.trim().toUpperCase() || undefined,
                branchName: branchInput.trim() || undefined,
                upiId: upiIdInput.trim() || undefined,
                openingBalance: Number(secondaryInput) || 0,
                connectedPaymentMethods: sanitizedMethods,
                color: bankMeta.accentColor,
                createdAt: new Date().toISOString().split('T')[0],
              },
              accountKindInput === 'CASH' ? [] : selectedList
            );
          } else if (targetId) {
            const existing = activeAccounts.find(a => a.id === targetId);
            if (existing) {
              await onUpdateBankAccount(
                {
                  ...existing,
                  name: trimmed,
                  accountKind: existing.accountKind,
                  bankCode:
                    existing.accountKind === 'CASH' ? 'CASH' : bankCodeInput,
                  bankName: resolvedBankName,
                  accountType:
                    existing.accountKind === 'CASH'
                      ? 'CASH'
                      : accountTypeInput,
                  accountNumber: accountNoInput.trim() || undefined,
                  ifscCode: ifscInput.trim().toUpperCase() || undefined,
                  branchName: branchInput.trim() || undefined,
                  upiId: upiIdInput.trim() || undefined,
                  openingBalance: Number(secondaryInput) || 0,
                  connectedPaymentMethods: sanitizedMethods,
                },
                existing.accountKind === 'CASH' ? [] : selectedList
              );
            }
          }
        }
        setModalMode(null);
      },
    });
  };

  // Request Delete with Double-Check Confirmation
  const handleRequestDeleteItem = (target: SelectedItem) => {
    setModalMode(null);
    setPendingConfirm({
      title: `Delete "${target.name}"?`,
      description: `Are you sure you want to permanently remove "${target.name}" and disconnect its wires from the workflow?`,
      confirmLabel: 'Confirm & Delete',
      isDanger: true,
      onConfirm: async () => {
        const { kind, id, name } = target;
        if (kind === 'BATCH') {
          if (onDeleteBatch) await onDeleteBatch(id);
        } else if (kind === 'INCOME_CATEGORY' || kind === 'EXPENSE_CATEGORY') {
          const nextCustom = customCategories.filter(
            c => c.name.toLowerCase() !== name.toLowerCase()
          );
          const nextDel = [...deletedDefaultCategories];
          if (!nextDel.includes(name)) nextDel.push(name);
          await onSaveCustomCategories(nextCustom, nextDel);
        } else if (kind === 'FUND') {
          await onDeleteFund(id);
        } else if (kind === 'BUDGET') {
          await onDeleteBudget(id);
        } else if (kind === 'PAYMENT_METHOD') {
          const nextMethods = unifiedPaymentMethods.filter(
            m => m.name.toLowerCase() !== name.toLowerCase()
          );
          const nextDel = [...deletedDefaultPaymentMethods];
          if (!nextDel.includes(name)) nextDel.push(name);
          await onSavePaymentMethods(nextMethods, nextDel);
        } else if (kind === 'BANK_ACCOUNT') {
          await onDeleteBankAccount(id);
        }
        if (selectedItem?.id === id) setSelectedItem(null);
      },
    });
  };

  // Sequential 6-Stage Pipeline Steps for the Active Flow Filter
  const flowStripData = useMemo(() => {
    switch (flowFilter) {
      case 'INCOME':
        return {
          title: 'Income & Tithe Sequential Pipeline (Green Flow)',
          why: 'Member pays via Cash or UPI & chooses an Income Category (Tithe/Offering) ➔ checks any linked Budget Goal ➔ credits the connected Church Fund ➔ routes Cash to Physical Cash Safe or UPI/Bank to the Fund’s Designated Bank A/C ➔ verified in Reconciliation.',
          steps: [
            {
              title: '1. Member / Batch',
              sub: `${activeMembers.length} givers · ${activeBatches.length} batches`,
              color: 'border-emerald-500',
            },
            {
              title: '2. Method & Income Cat',
              sub: 'Cash/UPI + Tithe/Offering',
              color: 'border-emerald-500',
            },
            {
              title: '3. Budget Check',
              sub: 'If category is linked',
              color: 'border-violet-500',
            },
            {
              title: '4. Church Fund',
              sub: 'General, Missions, Building',
              color: 'border-emerald-500',
            },
            {
              title: '5. Cash Safe / Bank A/C',
              sub: 'Cash ➔ Safe | UPI ➔ Bank A/C',
              color: 'border-blue-500',
            },
            {
              title: '6. Reconciliation',
              sub: 'Match Bank Statement',
              color: 'border-emerald-600',
            },
          ],
        };
      case 'EXPENSE':
        return {
          title: 'Expense & Vendor Payment Pipeline (Red Flow)',
          why: 'Payee/Vendor is paid via Cash or UPI/Bank under an Expense Category ➔ checked against the linked Budget limit ➔ deducted from the responsible Church Fund ➔ withdrawn from Physical Cash Safe (for Cash) or Designated Bank A/C (for UPI/Bank) ➔ verified in Reconciliation.',
          steps: [
            {
              title: '1. Payee / Vendor',
              sub: `${activePayees.length} saved payees`,
              color: 'border-red-500',
            },
            {
              title: '2. Method & Expense Cat',
              sub: 'Cash/UPI + Salary/Utilities',
              color: 'border-red-500',
            },
            {
              title: '3. Budget Check',
              sub: 'Tracks spending vs limit',
              color: 'border-violet-500',
            },
            {
              title: '4. Church Fund',
              sub: 'Deducts responsible Fund',
              color: 'border-red-500',
            },
            {
              title: '5. Cash Safe / Bank A/C',
              sub: 'Cash ➔ Safe | UPI ➔ Bank A/C',
              color: 'border-blue-500',
            },
            {
              title: '6. Reconciliation',
              sub: 'Verify bank debit',
              color: 'border-red-600',
            },
          ],
        };
      case 'PAYMENT_METHOD':
        return {
          title: 'Payment Method Routing Pipeline (Cash vs. UPI / Bank)',
          why: 'Physical Cash notes go straight into Physical Cash Safe (Cash in Hand) until deposited at the bank, while digital payments (UPI, Bank Transfer, Check) route through the Church Fund to its Designated Bank Account.',
          steps: [
            {
              title: '1. Member / Payee',
              sub: 'Initiates transaction',
              color: 'border-blue-500',
            },
            {
              title: '2. Payment Method',
              sub: 'Cash vs UPI / Bank / Check',
              color: 'border-blue-500',
            },
            {
              title: '3. If Physical Cash',
              sub: 'Routes to Cash in Hand Safe',
              color: 'border-amber-500',
            },
            {
              title: '4. If UPI / Bank / Check',
              sub: "Routes to Fund's Bank A/C",
              color: 'border-blue-500',
            },
            {
              title: '5. Reconciliation',
              sub: 'Tick off passbook statement',
              color: 'border-emerald-500',
            },
          ],
        };
      case 'BUDGET':
        return {
          title: 'Budget Check & Fund Tracking Pipeline',
          why: 'When a Category is connected to a Budget, every transaction in that Category passes through the Budget Check first to track target utilization before updating the Church Fund and Bank/Cash Account.',
          steps: [
            {
              title: '1. Member / Payee',
              sub: 'Records Income or Expense',
              color: 'border-violet-500',
            },
            {
              title: '2. Category',
              sub: 'Linked to active Budget',
              color: 'border-violet-500',
            },
            {
              title: '3. Budget Check',
              sub: 'Updates % used vs target',
              color: 'border-violet-600',
            },
            {
              title: '4. Church Fund',
              sub: 'Updates actual Fund balance',
              color: 'border-emerald-500',
            },
            {
              title: '5. Cash Safe / Bank A/C',
              sub: 'Settles in Safe or Bank',
              color: 'border-blue-500',
            },
            {
              title: '6. Reconciliation',
              sub: 'Statement verification',
              color: 'border-emerald-600',
            },
          ],
        };
      case 'BATCH':
        return {
          title: 'Strict Income vs. Expense Batches & Cash Bank Deposit Pipeline',
          why: 'Income and Expense batches are strictly separate (Batch 1, Batch 2). Entering Income auto-opens a new Income batch when all Income batches are closed, while Expenses default to None (Unbatched) unless you manually create or pick an Expense batch. For Income batches with Cash, click "Deposit Cash to Bank & Close" to move Cash Safe funds to the Bank Account and close the batch in one step.',
          steps: [
            {
              title: '1. Income vs Expense Batch',
              sub: 'Separate Batch 1, Batch 2',
              color: 'border-teal-500',
            },
            {
              title: '2. Entry & Auto-Open',
              sub: 'Income: Auto · Expense: Manual',
              color: 'border-teal-500',
            },
            {
              title: '3. Method & Category',
              sub: 'Cash/UPI + Tithe/Expense',
              color: 'border-emerald-500',
            },
            {
              title: '4. Church Fund',
              sub: 'Updates designated Fund',
              color: 'border-emerald-500',
            },
            {
              title: '5. Deposit Cash & Close',
              sub: 'Cash Safe ➔ Bank A/C & Close',
              color: 'border-blue-500',
            },
            {
              title: '6. Reconciliation',
              sub: 'Verify bank deposit slip',
              color: 'border-emerald-600',
            },
          ],
        };
      default:
        return {
          title: 'Complete Under-the-Hood Church Financial Pipeline',
          why: 'Member/Payee/Batch ➔ Payment Method (Cash or UPI) & Category (Tithe/Expense) ➔ Budget Check (if linked) ➔ Church Fund ➔ Physical Cash Safe (for Cash) or Designated Bank A/C (for UPI/Bank) ➔ Reconciliation.',
          steps: [
            {
              title: '1. Member / Payee / Batch',
              sub: 'Origin & Batch Count Sheets',
              color: 'border-emerald-500',
            },
            {
              title: '2. Method & Category',
              sub: 'Cash/UPI + Tithe/Expense',
              color: 'border-blue-500',
            },
            {
              title: '3. Budget Check',
              sub: 'Checks limit (if linked)',
              color: 'border-violet-500',
            },
            {
              title: '4. Church Fund',
              sub: 'General, Missions, Building',
              color: 'border-emerald-500',
            },
            {
              title: '5. Cash Safe / Bank A/C',
              sub: 'Cash ➔ Safe | UPI ➔ Bank A/C',
              color: 'border-velaza-700',
            },
            {
              title: '6. Reconciliation',
              sub: 'Verify statement balance',
              color: 'border-emerald-600',
            },
          ],
        };
    }
  }, [flowFilter, activeMembers.length, activePayees.length, activeBatches.length]);

  const budgetMonthsCount = useMemo(
    () => computeMonthsBetween(budgetStartDate, budgetEndDate),
    [budgetStartDate, budgetEndDate]
  );
  const hasBudgetDates = budgetMonthsCount > 0;

  const filteredIndianBanks = useMemo(() => {
    const q = bankSearchQuery.trim().toLowerCase();
    const banks = INDIAN_BANKS.filter(b => b.code !== 'CASH');
    if (!q) return banks;
    return banks.filter(
      b =>
        b.name.toLowerCase().includes(q) ||
        b.shortName.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q)
    );
  }, [bankSearchQuery]);

  // Active source either from live drag or click-to-connect
  const currentSourceMeta = draggingWire?.source || activePortSource;

  return (
    <div className="space-y-3 pb-24">
      {/* Top Bar: Title + Mobile-Aligned Icon Action Buttons (Full-Screen Landscape, Guide, Presets, View Switcher) */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            Workflow &amp; Routing Map
          </h2>
        </div>

        <PageTopActions includeThreeDotMenu>
          {/* Why & How Guide Button */}
          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            title="Why & How Guide"
            aria-label="Why & How Guide"
            data-mobile-label="Why & How Guide"
            className="w-9 h-9 sm:w-auto sm:h-9 sm:px-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 inline-flex items-center justify-center gap-1.5 shrink-0 shadow-2xs cursor-pointer"
          >
            <BookOpen className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0" />
            <span className="hidden sm:inline">Why &amp; How Guide</span>
          </button>
        </PageTopActions>
      </div>

      {/* Prominent Canvas / Classic View Switcher (Positioned outside Page Actions & Filters) */}
      <div className="grid grid-cols-2 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full gap-1 border border-velaza-200/70 dark:border-neutral-700/60">
        <button
          type="button"
          onClick={() => setDisplayMode('CANVAS')}
          className={`w-full py-2 px-3 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            displayMode === 'CANVAS'
              ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
              : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
          }`}
        >
          <GitBranch
            className={`w-4 h-4 shrink-0 ${
              displayMode === 'CANVAS'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-velaza-500 dark:text-neutral-400'
            }`}
          />
          <span>Canvas View</span>
        </button>
        <button
          type="button"
          onClick={() => setDisplayMode('CLASSIC')}
          className={`w-full py-2 px-3 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
            displayMode === 'CLASSIC'
              ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
              : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
          }`}
        >
          <LayoutGrid
            className={`w-4 h-4 shrink-0 ${
              displayMode === 'CLASSIC'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-velaza-500 dark:text-neutral-400'
            }`}
          />
          <span>Classic View</span>
        </button>
      </div>

      {/* Collapsible All Flows Bar (Collapsed by Default on All Devices; Toggle Icon Button sits directly next to the bar) */}
      {showFlowStrip ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-3 sm:p-3.5 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 custom-scrollbar">
              {(
                [
                  { id: 'ALL', label: 'All Flows' },
                  { id: 'INCOME', label: 'Income Flow' },
                  { id: 'EXPENSE', label: 'Expense Flow' },
                  { id: 'PAYMENT_METHOD', label: 'Payment Method' },
                  { id: 'BUDGET', label: 'Budget Flow' },
                  { id: 'BATCH', label: 'Batch Flow' },
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFlowFilter(tab.id)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    flowFilter === tab.id
                      ? 'bg-velaza-800 text-white dark:bg-emerald-600 shadow-2xs'
                      : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-slate-300 hover:bg-velaza-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Show/Hide All Flow Bar Icon Button right next to the All Flows bar */}
            <button
              type="button"
              onClick={toggleFlowStrip}
              title="Collapse All Flows Diagram"
              className="p-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-700 dark:text-slate-200 border border-velaza-200 dark:border-neutral-700 flex items-center gap-1 text-xs font-bold shrink-0"
            >
              <EyeOff className="w-3.5 h-3.5 text-velaza-500" />
              <span className="hidden md:inline text-[11px]">Hide Diagram</span>
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Sequential 6-Stage Card -> Arrow -> Card Visual Summary Diagram */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
            {flowStripData.steps.map((step, idx) => (
              <React.Fragment key={step.title}>
                <div
                  className={`px-3 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/80 border-2 ${step.color} min-w-[142px] shrink-0`}
                >
                  <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                    {step.title}
                  </p>
                  <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate mt-0.5">
                    {step.sub}
                  </p>
                </div>
                {idx < flowStripData.steps.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-velaza-400 shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>

          <p className="text-[11px] text-velaza-600 dark:text-slate-400 leading-relaxed">
            <strong className="text-velaza-900 dark:text-white">
              Under the hood:
            </strong>{' '}
            {flowStripData.why}
          </p>
        </div>
      ) : (
        /* Default Collapsed All Flows Bar with Show Icon Button directly next to it */
        <div className="flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-2xs">
          <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar">
            {(
              [
                { id: 'ALL', label: 'All Flows' },
                { id: 'INCOME', label: 'Income' },
                { id: 'EXPENSE', label: 'Expense' },
                { id: 'PAYMENT_METHOD', label: 'Payment Method' },
                { id: 'BUDGET', label: 'Budget' },
                { id: 'BATCH', label: 'Batches' },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFlowFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors ${
                  flowFilter === tab.id
                    ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                    : 'text-velaza-600 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-velaza-500 dark:text-slate-400 hidden xl:inline truncate">
              Origin/Batch ➔ Method &amp; Category ➔ Budget ➔ Fund ➔ Safe/Bank ➔ Reconciliation
            </span>
            {/* Icon Button right next to the All Flows bar */}
            <button
              type="button"
              onClick={toggleFlowStrip}
              title="Show Step-by-Step All Flows Diagram"
              className="p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 flex items-center gap-1 text-[11px] font-bold shrink-0 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Pipeline</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Active Drag-to-Connect or Click-to-Connect Instruction Banner */}
      {(draggingWire || activePortSource) && (
        <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-800 flex items-center justify-between gap-2 text-xs font-bold text-blue-900 dark:text-blue-200">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-blue-600 shrink-0" />
            {draggingWire?.snappedTarget ? (
              <span>
                Snap locked: Release pointer to connect{' '}
                <strong>{draggingWire.source.label}</strong> ➔{' '}
                <strong>{draggingWire.snappedTarget.label}</strong>!
              </span>
            ) : (
              <span>
                Connecting from{' '}
                <strong>{currentSourceMeta?.label}</strong> — drag wire or click
                any highlighted target port (o) on{' '}
                {currentSourceMeta?.kind === 'CATEGORY'
                  ? 'a Budget or Church Fund'
                  : currentSourceMeta?.kind === 'BUDGET'
                  ? 'a Church Fund'
                  : 'a Bank / Cash Account'}
                !
              </span>
            )}
          </div>
          {activePortSource && (
            <button
              type="button"
              onClick={() => setActivePortSource(null)}
              className="px-2.5 py-1 rounded-lg bg-white dark:bg-neutral-800 text-velaza-700 dark:text-slate-200"
            >
              Cancel
            </button>
          )}
        </div>
      )}

      {/* Selected Wire Inspector Banner */}
      {selectedEdge && (
        <div
          data-wire-ui="true"
          className="p-3 rounded-xl bg-velaza-800 text-white flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Link2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Selected Wire: <strong>{selectedEdge.sourceLabel}</strong> ➔{' '}
              <strong>{selectedEdge.targetLabel}</strong>
            </span>
            {!selectedEdge.canDisconnect ? (
              <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold uppercase tracking-wider">
                Core Accounting Flow (Locked)
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                Customizable Mapping
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {selectedEdge.canDisconnect ? (
              <button
                type="button"
                onClick={() => handleDisconnectEdge(selectedEdge)}
                className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-1"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Disconnect Wire</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-300 hidden sm:inline">
                Core pipeline stage — map Categories to Funds or Payment Methods to Accounts
              </span>
            )}
            <button
              type="button"
              onClick={() => setSelectedEdge(null)}
              className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Selected Item Solo Wire Banner */}
      {selectedItem && !modalMode && (
        <div
          data-wire-ui="true"
          className="p-2.5 px-3 rounded-xl bg-emerald-950/90 text-white flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Soloing wires for <strong>{selectedItem.name}</strong> — click anywhere on the canvas to show all wires as normal.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openEditModal(selectedItem)}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1"
            >
              <Edit className="w-3 h-3" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedItem(null)}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold"
            >
              Show All Wires
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 1: INTERACTIVE DRAGGABLE NODE-TO-NODE CANVAS (Desktop & Mobile)
      ===================================================================== */}
      {displayMode === 'CANVAS' ? (
        <div
          ref={canvasViewportRef}
          style={
            isRotatedPortraitLandscape
              ? {
                  position: 'fixed',
                  top: 0,
                  left: viewportSize.w,
                  width: viewportSize.h,
                  height: viewportSize.w,
                  transformOrigin: '0 0',
                  transform: 'rotate(90deg)',
                  zIndex: 120,
                }
              : isFullScreenLandscape
              ? {
                  position: 'fixed',
                  inset: 0,
                  zIndex: 120,
                }
              : undefined
          }
          className={`${
            isFullScreenLandscape
              ? 'bg-[#F8FAFC] dark:bg-neutral-950'
              : `relative w-full ${
                  showFlowStrip
                    ? 'h-[calc(100vh-275px)] min-h-[480px]'
                    : 'h-[calc(100vh-145px)] min-h-[540px]'
                } rounded-2xl border border-velaza-200 dark:border-neutral-800 bg-[#F8FAFC] dark:bg-neutral-950 shadow-xs`
          } overflow-hidden select-none touch-none`}
        >
          {/* Dot Grid Background */}
          <div
            className="absolute inset-0 pointer-events-none opacity-65 dark:opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(#94A3B8 1.3px, transparent 1.3px)',
              backgroundSize: '22px 22px',
            }}
          />

          {/* Floating Top-Center Canvas Toolbar */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-velaza-200 dark:border-neutral-800 shadow-sm max-w-[95vw] overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                userInteractedZoomRef.current = true;
                setZoom(z => Math.max(0.22, +(z - 0.08).toFixed(2)));
              }}
              className="p-1.5 rounded-lg text-velaza-600 dark:text-slate-300 hover:bg-velaza-100 dark:hover:bg-neutral-800"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-bold text-velaza-800 dark:text-white px-1 tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                userInteractedZoomRef.current = true;
                setZoom(z => Math.min(1.6, +(z + 0.08).toFixed(2)));
              }}
              className="p-1.5 rounded-lg text-velaza-600 dark:text-slate-300 hover:bg-velaza-100 dark:hover:bg-neutral-800"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                userInteractedZoomRef.current = false;
                fitCanvasToViewport();
              }}
              className="ml-0.5 p-1.5 sm:px-2 sm:py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[11px] font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-200 flex items-center gap-1 whitespace-nowrap"
              title="Fit all 4 corners into view"
            >
              <Maximize2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              <span className="hidden sm:inline">Fit All</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingConfirm({
                  title: 'Reset Canvas Layout?',
                  description:
                    'This will restore all workflow nodes to the default 6-stage sequential pipeline layout and fit all corners into view.',
                  confirmLabel: 'Reset Layout',
                  onConfirm: () => {
                    userInteractedZoomRef.current = false;
                    setNodePositions({ ...DEFAULT_NODE_POSITIONS });
                    try {
                      localStorage.removeItem(NODE_POSITIONS_STORAGE_KEY);
                    } catch {
                      // Ignore
                    }
                    setSelectedItem(null);
                    setSelectedEdge(null);
                    setTimeout(() => fitCanvasToViewport(), 20);
                  },
                });
              }}
              className="ml-0.5 p-1.5 sm:px-2 sm:py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[11px] font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-200 flex items-center gap-1 whitespace-nowrap"
              title="Reset Canvas Layout"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setIsPresetsOpen(true)}
              className="ml-0.5 p-1.5 sm:px-2.5 sm:py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-[11px] font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-200 flex items-center gap-1 whitespace-nowrap"
              title="Snapshot & Layout Presets"
            >
              <Camera className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-blue-600 dark:text-blue-400" />
              <span className="hidden sm:inline">Snapshot</span>
            </button>
            <button
              type="button"
              onClick={toggleFullScreenLandscape}
              className={`ml-0.5 p-1.5 sm:px-2.5 sm:py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
                isFullScreenLandscape
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              }`}
              title={
                isFullScreenLandscape
                  ? 'Exit Fullscreen'
                  : 'Enter Fullscreen'
              }
            >
              {isFullScreenLandscape ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                  <span className="hidden sm:inline">Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                  <span className="hidden sm:inline">Fullscreen</span>
                </>
              )}
            </button>
          </div>

          {/* Pan & Zoom Surface */}
          <div
            onMouseDown={handleCanvasMouseDown}
            onTouchStart={handleCanvasTouchStart}
            className={`w-full h-full touch-none ${
              draggingWire
                ? 'cursor-crosshair'
                : isPanning
                ? 'cursor-grabbing'
                : 'cursor-grab'
            }`}
          >
            <div
              ref={canvasInnerRef}
              style={{
                transform: `translate(${Math.round(pan.x)}px, ${Math.round(pan.y)}px) scale(${zoom})`,
                transformOrigin: '0 0',
                WebkitFontSmoothing: 'antialiased',
                MozOsxFontSmoothing: 'grayscale',
                textRendering: 'geometricPrecision',
                width: CANVAS_WIDTH,
                height: CANVAS_HEIGHT,
              }}
              className="relative antialiased"
            >
              {/* SVG Layer for Interactive Bezier Wires & Live Dragged Wire */}
              <svg
                className="absolute inset-0 w-full h-full z-0 overflow-visible"
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
              >
                <defs>
                  <marker
                    id="arrow-income"
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#16A34A" />
                  </marker>
                  <marker
                    id="arrow-expense"
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#DC2626" />
                  </marker>
                  <marker
                    id="arrow-payment"
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#2563EB" />
                  </marker>
                  <marker
                    id="arrow-budget"
                    viewBox="0 0 10 10"
                    refX="7"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#7C3AED" />
                  </marker>
                </defs>

                {computedLines.map(line => {
                  const ft = line.edge.flowType;
                  const strokeColor =
                    ft === 'INCOME'
                      ? '#16A34A'
                      : ft === 'EXPENSE'
                      ? '#DC2626'
                      : ft === 'BUDGET'
                      ? '#7C3AED'
                      : '#2563EB';
                  const marker =
                    ft === 'INCOME'
                      ? 'url(#arrow-income)'
                      : ft === 'EXPENSE'
                      ? 'url(#arrow-expense)'
                      : ft === 'BUDGET'
                      ? 'url(#arrow-budget)'
                      : 'url(#arrow-payment)';
                  const isSelectedWire = selectedEdge?.id === line.edge.id;

                  // When a single wire is clicked, hide all other wires and render the selected wire on the elevated z-20 overlay on top of nodes
                  if (selectedEdge) {
                    return null;
                  }

                  return (
                    <g key={line.edge.id} className="group">
                      <path
                        d={line.d}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={18}
                        className="cursor-pointer pointer-events-auto"
                        onClick={e => {
                          e.stopPropagation();
                          setSelectedItem(null);
                          setSelectedEdge(line.edge);
                        }}
                      />
                      <path
                        d={line.d}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={
                          isSelectedWire
                            ? 3.8
                            : selectedItem && line.isHighlighted
                            ? 3.2
                            : line.isHighlighted
                            ? 2.2
                            : 1.4
                        }
                        strokeOpacity={
                          selectedItem
                            ? line.isHighlighted
                              ? 1
                              : 0.03
                            : line.isHighlighted
                            ? 0.85
                            : 0.22
                        }
                        markerEnd={marker}
                        className="pointer-events-none transition-opacity duration-150"
                      />
                    </g>
                  );
                })}

                {/* Smooth Live Drag-to-Connect Curved Bezier Wire */}
                {draggingWire && (
                  <g className="pointer-events-none">
                    <path
                      d={buildSmoothBezierPath(
                        draggingWire.startX,
                        draggingWire.startY,
                        draggingWire.currentX,
                        draggingWire.currentY
                      )}
                      fill="none"
                      stroke={
                        draggingWire.snappedTarget ? '#10B981' : '#3B82F6'
                      }
                      strokeWidth={6}
                      strokeOpacity={0.22}
                    />
                    <path
                      d={buildSmoothBezierPath(
                        draggingWire.startX,
                        draggingWire.startY,
                        draggingWire.currentX,
                        draggingWire.currentY
                      )}
                      fill="none"
                      stroke={
                        draggingWire.snappedTarget ? '#059669' : '#2563EB'
                      }
                      strokeWidth={2.8}
                      strokeDasharray={
                        draggingWire.snappedTarget ? undefined : '7 5'
                      }
                    />
                    <circle
                      cx={draggingWire.currentX}
                      cy={draggingWire.currentY}
                      r={draggingWire.snappedTarget ? 8 : 5}
                      fill={draggingWire.snappedTarget ? '#10B981' : '#2563EB'}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  </g>
                )}
              </svg>

              {/* ===============================================================
                  STAGE 1: MEMBER, PAYEE & BATCHES ORIGINS
              =============================================================== */}
              {/* NODE 1: MEMBER (TOTAL COUNT ONLY + GO TO PAGE LINK) */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'MEMBER_START')}
                onTouchStart={e => handleNodeTouchStart(e, 'MEMBER_START')}
                style={{
                  left: nodePositions.MEMBER_START.x,
                  top: nodePositions.MEMBER_START.y,
                }}
                className="absolute z-10 w-[240px] rounded-2xl bg-white dark:bg-neutral-900 border-2 border-emerald-500/80 dark:border-emerald-600 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                        Member
                      </h4>
                      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {activeMembers.length} Total Members
                      </p>
                    </div>
                  </div>

                  {/* Output Port */}
                  <span
                    ref={el => setPortRef('out_member', el)}
                    className="w-3.5 h-3.5 rounded-full bg-white dark:bg-neutral-900 border-2 border-emerald-600 -mr-6 shrink-0"
                  />
                </div>

                <p className="text-[10px] text-velaza-500 dark:text-slate-400 mt-2">
                  Pays via Cash or UPI ➔ Income Category
                </p>

                <div className="grid grid-cols-2 gap-1.5 mt-2.5">
                  <button
                    type="button"
                    onClick={() => openCreateModal('MEMBER')}
                    className="py-1.5 px-2 rounded-xl border border-dashed border-emerald-400/70 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50/60 flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Member</span>
                  </button>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.MEMBERS)}
                      className="py-1.5 px-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-1 transition-colors"
                    >
                      <span>Open Page</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* NODE 2: PAYEE / VENDOR (TOTAL COUNT ONLY + GO TO PAGE LINK) */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'PAYEE_START')}
                onTouchStart={e => handleNodeTouchStart(e, 'PAYEE_START')}
                style={{
                  left: nodePositions.PAYEE_START.x,
                  top: nodePositions.PAYEE_START.y,
                }}
                className="absolute z-10 w-[240px] rounded-2xl bg-white dark:bg-neutral-900 border-2 border-red-500/80 dark:border-red-600 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                        Payee / Vendor
                      </h4>
                      <p className="text-[11px] font-semibold text-red-600 dark:text-red-400 tabular-nums">
                        {activePayees.length} Total Payees
                      </p>
                    </div>
                  </div>

                  {/* Output Port */}
                  <span
                    ref={el => setPortRef('out_payee', el)}
                    className="w-3.5 h-3.5 rounded-full bg-white dark:bg-neutral-900 border-2 border-red-600 -mr-6 shrink-0"
                  />
                </div>

                <p className="text-[10px] text-velaza-500 dark:text-slate-400 mt-2">
                  Paid via Cash or UPI/Bank ➔ Expense Category
                </p>

                <div className="grid grid-cols-2 gap-1.5 mt-2.5">
                  <button
                    type="button"
                    onClick={() => openCreateModal('PAYEE')}
                    className="py-1.5 px-2 rounded-xl border border-dashed border-red-400/70 text-[11px] font-bold text-red-700 dark:text-red-300 hover:bg-red-50/60 flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Payee</span>
                  </button>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.PAYEES)}
                      className="py-1.5 px-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 hover:bg-red-50 dark:hover:bg-red-950/40 text-[11px] font-bold text-red-600 dark:text-red-400 flex items-center justify-center gap-1 transition-colors"
                    >
                      <span>Open Page</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* NODE 2B: BATCHES (SEQUENTIAL BATCH 1, BATCH 2 + AUTO-OPEN & CLOSE) */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'BATCHES_NODE')}
                onTouchStart={e => handleNodeTouchStart(e, 'BATCHES_NODE')}
                style={{
                  left: nodePositions.BATCHES_NODE.x,
                  top: nodePositions.BATCHES_NODE.y,
                }}
                className="absolute z-10 w-[240px] rounded-2xl bg-white dark:bg-neutral-900 border-2 border-teal-500/80 dark:border-teal-600 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-velaza-100 dark:border-neutral-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                        Batches
                      </h4>
                      <p className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 tabular-nums">
                        {activeBatches.filter(b => b.status !== 'CLOSED').length} Open · {activeBatches.length} Total
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {onNavigateView && (
                      <button
                        type="button"
                        onClick={() => onNavigateView(View.BATCHES)}
                        title="Open Batches Page"
                        className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span
                      ref={el => setPortRef('out_batches', el)}
                      className="w-3.5 h-3.5 rounded-full bg-white dark:bg-neutral-900 border-2 border-teal-600 -mr-6 shrink-0"
                    />
                  </div>
                </div>

                <p className="text-[10px] text-velaza-500 dark:text-slate-400 mt-1.5 leading-snug">
                  Strict <strong>Income</strong> vs <strong>Expense</strong> batches · Income auto-opens · One-click <strong>Deposit Cash to Bank & Close</strong>.
                </p>

                {activeBatches.length > 0 && (
                  <div className="space-y-1.5 mt-2 max-h-36 overflow-y-auto pr-0.5 custom-scrollbar">
                    {activeBatches.slice(0, 4).map((b, idx) => {
                      const isSelected =
                        selectedItem?.kind === 'BATCH' &&
                        selectedItem?.id === b.id;
                      const mSeq = `${b.batchNumber || ''} ${b.name || ''}`.match(/Batch\s*#?(\d+)/i);
                      const seqLabel = mSeq ? `Batch ${mSeq[1]}` : `Batch ${idx + 1}`;
                      const isClosed = b.status === 'CLOSED';
                      return (
                        <div
                          key={b.id}
                          onClick={e => {
                            e.stopPropagation();
                            toggleSelectItem({
                              kind: 'BATCH',
                              id: b.id,
                              name: seqLabel,
                            });
                          }}
                          className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-500 ring-2 ring-teal-500/30'
                              : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200/70 dark:border-neutral-700 hover:border-teal-500'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-velaza-900 dark:text-white truncate">
                              {seqLabel}
                            </p>
                            {b.name && b.name.toLowerCase() !== seqLabel.toLowerCase() && (
                              <p className="text-[9px] text-velaza-500 truncate">
                                {b.name}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {onUpdateBatch && (
                              <button
                                type="button"
                                onClick={e => {
                                  e.stopPropagation();
                                  onUpdateBatch({
                                    ...b,
                                    status: isClosed ? 'OPEN' : 'CLOSED',
                                  });
                                }}
                                title={isClosed ? 'Click to Open Batch' : 'Click to Close Batch'}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                  isClosed
                                    ? 'bg-slate-200/80 dark:bg-neutral-700 text-slate-600 dark:text-slate-300 hover:bg-emerald-100 hover:text-emerald-800'
                                    : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 hover:bg-amber-100 hover:text-amber-800'
                                }`}
                              >
                                {isClosed ? 'Closed' : 'Open'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                openEditModal({
                                  kind: 'BATCH',
                                  id: b.id,
                                  name: b.name || seqLabel,
                                });
                              }}
                              title="Edit Batch"
                              className="p-1 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-700 shrink-0"
                            >
                              <Edit className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5 mt-2.5">
                  <button
                    type="button"
                    onClick={() => openCreateModal('BATCH')}
                    className="py-1.5 px-2 rounded-xl border border-dashed border-teal-400/70 text-[11px] font-bold text-teal-700 dark:text-teal-300 hover:bg-teal-50/60 flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Batch</span>
                  </button>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.BATCHES)}
                      className="py-1.5 px-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 text-[11px] font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-100 flex items-center justify-center gap-1"
                    >
                      <span>Open Page</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* ===============================================================
                  STAGE 2: PAYMENT METHODS & INCOME / EXPENSE CATEGORIES
              =============================================================== */}
              {/* NODE 3: INCOME CATEGORIES */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'INCOME_CATS')}
                onTouchStart={e => handleNodeTouchStart(e, 'INCOME_CATS')}
                style={{
                  left: nodePositions.INCOME_CATS.x,
                  top: nodePositions.INCOME_CATS.y,
                }}
                className="absolute z-10 w-[285px] rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Tags className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                        Income Categories
                      </h4>
                      <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                        Click to solo wires · Drag (o) to wire
                      </p>
                    </div>
                  </div>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.CATEGORIES)}
                      title="Go to Categories page"
                      className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 mt-3">
                  {incomeCategories.map(cat => {
                    const linkedFund = findFundForCategory(cat, activeFunds);
                    const linkedBudgets = activeBudgets.filter(b =>
                      b.categories.some(
                        c => c.toLowerCase() === cat.toLowerCase()
                      )
                    );
                    const isPortActive =
                      currentSourceMeta?.portId === `out_inc_cat_${cat}`;
                    const isSelected =
                      selectedItem?.kind === 'INCOME_CATEGORY' &&
                      selectedItem?.id === cat;
                    return (
                      <div
                        key={cat}
                        onClick={e => {
                          e.stopPropagation();
                          toggleSelectItem({
                            kind: 'INCOME_CATEGORY',
                            id: cat,
                            name: cat,
                          });
                        }}
                        className={`relative flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/30 text-velaza-900 dark:text-white'
                            : 'bg-velaza-50/80 dark:bg-neutral-800/80 border-velaza-200/70 dark:border-neutral-700 text-velaza-800 dark:text-slate-200 hover:border-emerald-500'
                        }`}
                      >
                        <span
                          ref={el => setPortRef(`in_inc_cat_${cat}`, el)}
                          className="w-3 h-3 rounded-full bg-white dark:bg-neutral-900 border-2 border-emerald-600 -ml-4.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1 px-2">
                          <p className="truncate font-bold">{cat}</p>
                          <p className="text-[10px] text-velaza-400 dark:text-slate-400 truncate">
                            {linkedBudgets.length > 0
                              ? `➔ Budget (${linkedBudgets[0].name}) ➔ ${
                                  linkedFund?.name || 'Fund'
                                }`
                              : linkedFund
                              ? `➔ ${linkedFund.name}`
                              : 'Unconnected (Drag o to wire)'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            openEditModal({
                              kind: 'INCOME_CATEGORY',
                              id: cat,
                              name: cat,
                            });
                          }}
                          title="Edit Income Category"
                          className="p-1 mr-1 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-700 shrink-0"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-port-dot="true"
                          title="Drag to a Budget or Church Fund"
                          ref={el => setPortRef(`out_inc_cat_${cat}`, el)}
                          onMouseDown={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_inc_cat_${cat}`,
                              kind: 'CATEGORY',
                              id: cat,
                              label: cat,
                              flowType: 'INCOME',
                            })
                          }
                          onTouchStart={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_inc_cat_${cat}`,
                              kind: 'CATEGORY',
                              id: cat,
                              label: cat,
                              flowType: 'INCOME',
                            })
                          }
                          onClick={e => e.stopPropagation()}
                          className={`w-4 h-4 rounded-full border-2 -mr-5 shrink-0 transition-transform cursor-crosshair ${
                            isPortActive
                              ? 'bg-emerald-600 border-emerald-600 scale-125 ring-4 ring-emerald-500/30'
                              : 'bg-white dark:bg-neutral-900 border-emerald-600 hover:scale-125'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => openCreateModal('INCOME_CATEGORY')}
                  className="mt-2.5 w-full py-2 rounded-xl border border-dashed border-velaza-200 dark:border-neutral-700 hover:border-emerald-500 text-xs font-bold text-velaza-600 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Income Category</span>
                </button>
              </div>

              {/* NODE 4: PAYMENT METHODS (Cash ➔ Safe | UPI/Bank ➔ Bank Account) */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'METHODS_NODE')}
                onTouchStart={e => handleNodeTouchStart(e, 'METHODS_NODE')}
                style={{
                  left: nodePositions.METHODS_NODE.x,
                  top: nodePositions.METHODS_NODE.y,
                }}
                className="absolute z-10 w-[285px] rounded-2xl bg-white dark:bg-neutral-900 border-2 border-blue-500/70 dark:border-blue-600 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                        Payment Methods
                      </h4>
                      <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                        Click to solo · Cash ➔ Safe · Others ➔ Banks
                      </p>
                    </div>
                  </div>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.PAYMENT_METHODS)}
                      title="Go to Payment Methods page"
                      className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 mt-3">
                  {unifiedPaymentMethods.map(pm => {
                    const targetAccs = findAccountsForPaymentMethod(
                      pm.name,
                      activeAccounts,
                      pm.bankAccountId
                    );
                    const isPortActive =
                      currentSourceMeta?.portId === `out_pm_${pm.name}`;
                    const IconComp = getPaymentMethodIcon(pm.iconType);
                    const isSelected =
                      selectedItem?.kind === 'PAYMENT_METHOD' &&
                      selectedItem?.id.toLowerCase() === pm.name.toLowerCase();

                    return (
                      <div
                        key={pm.id}
                        onClick={e => {
                          e.stopPropagation();
                          toggleSelectItem({
                            kind: 'PAYMENT_METHOD',
                            id: pm.name,
                            name: pm.name,
                          });
                        }}
                        className={`relative flex items-center justify-between px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 ring-2 ring-blue-500/30'
                            : 'bg-velaza-50/80 dark:bg-neutral-800/80 border-velaza-200/70 dark:border-neutral-700 hover:border-blue-500'
                        }`}
                      >
                        <span
                          ref={el => setPortRef(`in_pm_${pm.name}`, el)}
                          className="w-3 h-3 rounded-full bg-white dark:bg-neutral-900 border-2 border-blue-600 -ml-4.5 shrink-0"
                        />
                        <div className="flex items-center gap-2 min-w-0 flex-1 px-2">
                          <IconComp className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                              {pm.name}
                            </p>
                            <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate">
                              {targetAccs.length > 0
                                ? `➔ ${targetAccs.map(a => a.name).join(', ')}`
                                : 'Unlinked (Drag o to Account)'}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            openEditModal({
                              kind: 'PAYMENT_METHOD',
                              id: pm.name,
                              name: pm.name,
                            });
                          }}
                          title="Edit Payment Method"
                          className="p-1 mr-1 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-700 shrink-0"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-port-dot="true"
                          title="Drag to connect this Payment Method to a Cash Safe or Bank Account"
                          ref={el => setPortRef(`out_pm_${pm.name}`, el)}
                          onMouseDown={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_pm_${pm.name}`,
                              kind: 'PAYMENT_METHOD',
                              id: pm.name,
                              label: pm.name,
                              flowType: 'PAYMENT',
                            })
                          }
                          onTouchStart={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_pm_${pm.name}`,
                              kind: 'PAYMENT_METHOD',
                              id: pm.name,
                              label: pm.name,
                              flowType: 'PAYMENT',
                            })
                          }
                          onClick={e => e.stopPropagation()}
                          className={`w-4 h-4 rounded-full border-2 -mr-5 shrink-0 transition-transform cursor-crosshair ${
                            isPortActive
                              ? 'bg-blue-600 border-blue-600 scale-125 ring-4 ring-blue-500/30'
                              : 'bg-white dark:bg-neutral-900 border-blue-600 hover:scale-125'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => openCreateModal('PAYMENT_METHOD')}
                  className="mt-2.5 w-full py-2 rounded-xl border border-dashed border-velaza-200 dark:border-neutral-700 hover:border-blue-500 text-xs font-bold text-velaza-600 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Payment Method</span>
                </button>
              </div>

              {/* NODE 5: EXPENSE CATEGORIES */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'EXPENSE_CATS')}
                onTouchStart={e => handleNodeTouchStart(e, 'EXPENSE_CATS')}
                style={{
                  left: nodePositions.EXPENSE_CATS.x,
                  top: nodePositions.EXPENSE_CATS.y,
                }}
                className="absolute z-10 w-[285px] rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                      <Tags className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                        Expense Categories
                      </h4>
                      <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                        Click to solo wires · Drag (o) to wire
                      </p>
                    </div>
                  </div>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.CATEGORIES)}
                      title="Go to Categories page"
                      className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 mt-3">
                  {expenseCategories.map(cat => {
                    const linkedFund = findFundForCategory(cat, activeFunds);
                    const linkedBudgets = activeBudgets.filter(b =>
                      b.categories.some(
                        c => c.toLowerCase() === cat.toLowerCase()
                      )
                    );
                    const isPortActive =
                      currentSourceMeta?.portId === `out_exp_cat_${cat}`;
                    const isSelected =
                      selectedItem?.kind === 'EXPENSE_CATEGORY' &&
                      selectedItem?.id === cat;
                    return (
                      <div
                        key={cat}
                        onClick={e => {
                          e.stopPropagation();
                          toggleSelectItem({
                            kind: 'EXPENSE_CATEGORY',
                            id: cat,
                            name: cat,
                          });
                        }}
                        className={`relative flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-red-50 dark:bg-red-950/60 border-red-500 ring-2 ring-red-500/30 text-velaza-900 dark:text-white'
                            : 'bg-velaza-50/80 dark:bg-neutral-800/80 border-velaza-200/70 dark:border-neutral-700 text-velaza-800 dark:text-slate-200 hover:border-red-400'
                        }`}
                      >
                        <span
                          ref={el => setPortRef(`in_exp_cat_${cat}`, el)}
                          className="w-3 h-3 rounded-full bg-white dark:bg-neutral-900 border-2 border-red-600 -ml-4.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1 px-2">
                          <p className="truncate font-bold">{cat}</p>
                          <p className="text-[10px] text-velaza-400 dark:text-slate-400 truncate">
                            {linkedBudgets.length > 0
                              ? `➔ Budget (${linkedBudgets[0].name}) ➔ ${
                                  linkedFund?.name || 'Fund'
                                }`
                              : linkedFund
                              ? `➔ ${linkedFund.name}`
                              : 'Unconnected (Drag o to wire)'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            openEditModal({
                              kind: 'EXPENSE_CATEGORY',
                              id: cat,
                              name: cat,
                            });
                          }}
                          title="Edit Expense Category"
                          className="p-1 mr-1 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-700 shrink-0"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-port-dot="true"
                          title="Drag to a Budget or Church Fund"
                          ref={el => setPortRef(`out_exp_cat_${cat}`, el)}
                          onMouseDown={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_exp_cat_${cat}`,
                              kind: 'CATEGORY',
                              id: cat,
                              label: cat,
                              flowType: 'EXPENSE',
                            })
                          }
                          onTouchStart={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_exp_cat_${cat}`,
                              kind: 'CATEGORY',
                              id: cat,
                              label: cat,
                              flowType: 'EXPENSE',
                            })
                          }
                          onClick={e => e.stopPropagation()}
                          className={`w-4 h-4 rounded-full border-2 -mr-5 shrink-0 transition-transform cursor-crosshair ${
                            isPortActive
                              ? 'bg-red-600 border-red-600 scale-125 ring-4 ring-red-500/30'
                              : 'bg-white dark:bg-neutral-900 border-red-600 hover:scale-125'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => openCreateModal('EXPENSE_CATEGORY')}
                  className="mt-2.5 w-full py-2 rounded-xl border border-dashed border-velaza-200 dark:border-neutral-700 hover:border-red-500 text-xs font-bold text-velaza-600 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Expense Category</span>
                </button>
              </div>

              {/* ===============================================================
                  STAGE 3: BUDGET CHECK (IF LINKED)
              =============================================================== */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'BUDGETS_NODE')}
                onTouchStart={e => handleNodeTouchStart(e, 'BUDGETS_NODE')}
                style={{
                  left: nodePositions.BUDGETS_NODE.x,
                  top: nodePositions.BUDGETS_NODE.y,
                }}
                className="absolute z-10 w-[275px] rounded-2xl bg-white dark:bg-neutral-900 border-2 border-violet-500/75 dark:border-violet-600 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                      <PieChart className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                        Budget Check
                      </h4>
                      <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                        Click to solo · Optional check before Fund
                      </p>
                    </div>
                  </div>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.BUDGETS)}
                      title="Go to Budgets page"
                      className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1.5 mt-3">
                  {activeBudgets.length === 0 ? (
                    <p className="text-[11px] text-velaza-400 py-2 text-center">
                      No active budgets yet — unbudgeted categories flow straight to Funds
                    </p>
                  ) : (
                    activeBudgets.map(b => {
                      const canAcceptCategory =
                        currentSourceMeta?.kind === 'CATEGORY';
                      const isSnapped =
                        draggingWire?.snappedTarget?.portId ===
                        `in_bud_${b.id}`;
                      const isOutActive =
                        currentSourceMeta?.portId === `out_bud_${b.id}`;
                      const isSelected =
                        selectedItem?.kind === 'BUDGET' &&
                        selectedItem?.id === b.id;

                      return (
                        <div
                          key={b.id}
                          onClick={e => {
                            e.stopPropagation();
                            toggleSelectItem({
                              kind: 'BUDGET',
                              id: b.id,
                              name: b.name,
                            });
                          }}
                          className={`relative flex items-center justify-between px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-violet-50 dark:bg-violet-950/60 border-violet-500 ring-2 ring-violet-500/30'
                              : 'bg-velaza-50/80 dark:bg-neutral-800/80 border-velaza-200/70 dark:border-neutral-700 hover:border-violet-500'
                          }`}
                        >
                          <button
                            type="button"
                            data-port-dot="true"
                            title="Drop or click to connect a Category to this Budget"
                            ref={el =>
                              setPortRef(`in_bud_${b.id}`, el, {
                                portId: `in_bud_${b.id}`,
                                kind: 'BUDGET',
                                id: b.id,
                                label: b.name,
                              })
                            }
                            onClick={e =>
                              handleInputPortClick(e, {
                                portId: `in_bud_${b.id}`,
                                kind: 'BUDGET',
                                id: b.id,
                                label: b.name,
                              })
                            }
                            className={`w-4 h-4 rounded-full border-2 -ml-5 shrink-0 transition-transform ${
                              isSnapped
                                ? 'bg-emerald-500 border-emerald-600 scale-150 ring-4 ring-emerald-400/40'
                                : canAcceptCategory
                                ? 'bg-violet-500 border-violet-600 scale-125'
                                : 'bg-white dark:bg-neutral-900 border-violet-600 hover:scale-125'
                            }`}
                          />
                          <div className="min-w-0 flex-1 px-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                {b.name}
                              </span>
                              <span className="text-[11px] font-bold text-violet-700 dark:text-violet-400 tabular-nums">
                                {currencySymbol}
                                {b.amount.toLocaleString()}
                              </span>
                            </div>
                            <p className="text-[10px] text-velaza-400 truncate">
                              {b.categories.length > 0
                                ? `${b.categories.length} cat(s): ${b.categories.join(', ')}`
                                : 'Drag a category here to track'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              openEditModal({
                                kind: 'BUDGET',
                                id: b.id,
                                name: b.name,
                              });
                            }}
                            title="Edit Budget"
                            className="p-1 mr-1 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-700 shrink-0"
                          >
                            <Edit className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            data-port-dot="true"
                            title="Drag to connect this Budget to a Church Fund"
                            ref={el => setPortRef(`out_bud_${b.id}`, el)}
                            onMouseDown={e =>
                              handleOutputPortMouseDown(e, {
                                portId: `out_bud_${b.id}`,
                                kind: 'BUDGET',
                                id: b.id,
                                label: b.name,
                                flowType: 'BUDGET',
                              })
                            }
                            onTouchStart={e =>
                              handleOutputPortMouseDown(e, {
                                portId: `out_bud_${b.id}`,
                                kind: 'BUDGET',
                                id: b.id,
                                label: b.name,
                                flowType: 'BUDGET',
                              })
                            }
                            onClick={e => e.stopPropagation()}
                            className={`w-4 h-4 rounded-full border-2 -mr-5 shrink-0 transition-transform cursor-crosshair ${
                              isOutActive
                                ? 'bg-violet-600 border-violet-600 scale-125 ring-4 ring-violet-500/30'
                                : 'bg-white dark:bg-neutral-900 border-violet-600 hover:scale-125'
                            }`}
                          />
                        </div>
                      );
                    })
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openCreateModal('BUDGET')}
                  className="mt-2.5 w-full py-2 rounded-xl border border-dashed border-velaza-200 dark:border-neutral-700 hover:border-violet-500 text-xs font-bold text-velaza-600 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Budget</span>
                </button>
              </div>

              {/* ===============================================================
                  STAGE 4: CHURCH FUNDS
              =============================================================== */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'FUNDS_NODE')}
                onTouchStart={e => handleNodeTouchStart(e, 'FUNDS_NODE')}
                style={{
                  left: nodePositions.FUNDS_NODE.x,
                  top: nodePositions.FUNDS_NODE.y,
                }}
                className="absolute z-10 w-[290px] rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Landmark className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                        Church Funds
                      </h4>
                      <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                        Click to solo · Routes to Bank A/C
                      </p>
                    </div>
                  </div>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.FUNDS)}
                      title="Go to Church Funds page"
                      className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-2 mt-3">
                  {activeFunds.map(f => {
                    const bal = fundBalances.get(f.id) || 0;
                    const linkedBank = activeAccounts.find(
                      a => a.id === f.bankAccountId
                    );
                    const canAccept =
                      currentSourceMeta?.kind === 'CATEGORY' ||
                      currentSourceMeta?.kind === 'BUDGET';
                    const isSnapped =
                      draggingWire?.snappedTarget?.portId === `in_fund_${f.id}`;
                    const isPortActive =
                      currentSourceMeta?.portId === `out_fund_${f.id}`;
                    const isSelected =
                      selectedItem?.kind === 'FUND' &&
                      selectedItem?.id === f.id;

                    return (
                      <div
                        key={f.id}
                        onClick={e => {
                          e.stopPropagation();
                          toggleSelectItem({
                            kind: 'FUND',
                            id: f.id,
                            name: f.name,
                          });
                        }}
                        className={`relative flex items-center justify-between px-3 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/30'
                            : 'bg-velaza-50/80 dark:bg-neutral-800/80 border-velaza-200/70 dark:border-neutral-700 hover:border-emerald-500'
                        }`}
                      >
                        <button
                          type="button"
                          data-port-dot="true"
                          title="Drop or click to connect a Category or Budget to this Fund"
                          ref={el =>
                            setPortRef(`in_fund_${f.id}`, el, {
                              portId: `in_fund_${f.id}`,
                              kind: 'FUND',
                              id: f.id,
                              label: f.name,
                            })
                          }
                          onClick={e =>
                            handleInputPortClick(e, {
                              portId: `in_fund_${f.id}`,
                              kind: 'FUND',
                              id: f.id,
                              label: f.name,
                            })
                          }
                          className={`w-4 h-4 rounded-full border-2 -ml-5 shrink-0 transition-transform ${
                            isSnapped
                              ? 'bg-emerald-500 border-emerald-600 scale-150 ring-4 ring-emerald-400/40'
                              : canAccept
                              ? 'bg-emerald-500 border-emerald-600 scale-125'
                              : 'bg-white dark:bg-neutral-900 border-emerald-600 hover:scale-125'
                          }`}
                        />
                        <div className="min-w-0 flex-1 px-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                              {f.name}
                            </span>
                            <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {currencySymbol}
                              {bal.toLocaleString()}
                            </span>
                          </div>
                          <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate mt-0.5">
                            {linkedBank
                              ? `Bank ➔ ${linkedBank.name} | Cash ➔ Safe`
                              : 'Bank ➔ Unlinked | Cash ➔ Safe'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            openEditModal({
                              kind: 'FUND',
                              id: f.id,
                              name: f.name,
                            });
                          }}
                          title="Edit Fund"
                          className="p-1 mr-1 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-700 shrink-0"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-port-dot="true"
                          title="Drag to route this Fund to a Designated Bank Account"
                          ref={el => setPortRef(`out_fund_${f.id}`, el)}
                          onMouseDown={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_fund_${f.id}`,
                              kind: 'FUND',
                              id: f.id,
                              label: f.name,
                              flowType: 'INCOME',
                            })
                          }
                          onTouchStart={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_fund_${f.id}`,
                              kind: 'FUND',
                              id: f.id,
                              label: f.name,
                              flowType: 'INCOME',
                            })
                          }
                          onClick={e => e.stopPropagation()}
                          className={`w-4 h-4 rounded-full border-2 -mr-5 shrink-0 transition-transform cursor-crosshair ${
                            isPortActive
                              ? 'bg-emerald-600 border-emerald-600 scale-125 ring-4 ring-emerald-500/30'
                              : 'bg-white dark:bg-neutral-900 border-emerald-600 hover:scale-125'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => openCreateModal('FUND')}
                  className="mt-2.5 w-full py-2 rounded-xl border border-dashed border-velaza-200 dark:border-neutral-700 hover:border-emerald-500 text-xs font-bold text-velaza-600 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Fund</span>
                </button>
              </div>

              {/* ===============================================================
                  STAGE 5: PHYSICAL CASH SAFE & DESIGNATED BANK ACCOUNTS
              =============================================================== */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'ACCOUNTS_NODE')}
                onTouchStart={e => handleNodeTouchStart(e, 'ACCOUNTS_NODE')}
                style={{
                  left: nodePositions.ACCOUNTS_NODE.x,
                  top: nodePositions.ACCOUNTS_NODE.y,
                }}
                className="absolute z-10 w-[305px] rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                        Cash Safe &amp; Bank A/Cs
                      </h4>
                      <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                        Click to solo · Cash Safe + Bank A/Cs
                      </p>
                    </div>
                  </div>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.BANK_ACCOUNTS)}
                      title="Go to Bank & Accounts page"
                      className="p-1.5 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100 dark:hover:bg-neutral-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-2 mt-3">
                  {activeAccounts.map(acc => {
                    const bal = accountBalances.get(acc.id) || 0;
                    const canAcceptSource =
                      currentSourceMeta?.kind === 'FUND' ||
                      currentSourceMeta?.kind === 'PAYMENT_METHOD';
                    const isSnapped =
                      draggingWire?.snappedTarget?.portId ===
                      `in_acc_${acc.id}`;
                    const isSelected =
                      selectedItem?.kind === 'BANK_ACCOUNT' &&
                      selectedItem?.id === acc.id;

                    return (
                      <div
                        key={acc.id}
                        onClick={e => {
                          e.stopPropagation();
                          toggleSelectItem({
                            kind: 'BANK_ACCOUNT',
                            id: acc.id,
                            name: acc.name,
                          });
                        }}
                        className={`relative flex items-center justify-between px-3 py-2.5 rounded-xl border cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/30'
                            : 'bg-velaza-50/80 dark:bg-neutral-800/80 border-velaza-200/70 dark:border-neutral-700 hover:border-emerald-500'
                        }`}
                      >
                        <button
                          type="button"
                          data-port-dot="true"
                          title="Drop or click to connect a Fund or Payment Method here"
                          ref={el =>
                            setPortRef(`in_acc_${acc.id}`, el, {
                              portId: `in_acc_${acc.id}`,
                              kind: 'BANK_ACCOUNT',
                              id: acc.id,
                              label: acc.name,
                            })
                          }
                          onClick={e =>
                            handleInputPortClick(e, {
                              portId: `in_acc_${acc.id}`,
                              kind: 'BANK_ACCOUNT',
                              id: acc.id,
                              label: acc.name,
                            })
                          }
                          className={`w-4 h-4 rounded-full border-2 -ml-5 shrink-0 transition-transform ${
                            isSnapped
                              ? 'bg-emerald-500 border-emerald-600 scale-150 ring-4 ring-emerald-400/40'
                              : canAcceptSource
                              ? 'bg-emerald-500 border-emerald-600 scale-125'
                              : 'bg-white dark:bg-neutral-900 border-emerald-600 hover:scale-125'
                          }`}
                        />
                        <div className="flex items-center gap-2 min-w-0 flex-1 px-2">
                          <BankLogo bankCode={acc.bankCode} accountKind={acc.accountKind} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                {acc.name}
                              </span>
                              <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                                {currencySymbol}
                                {bal.toLocaleString()}
                              </span>
                            </div>
                            <p className="text-[10px] text-velaza-400 truncate">
                              {acc.accountKind === 'CASH'
                                ? 'Physical Cash Safe (All Funds Cash)'
                                : `${acc.bankName} (Multiple Funds & Methods)`}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            openEditModal({
                              kind: 'BANK_ACCOUNT',
                              id: acc.id,
                              name: acc.name,
                            });
                          }}
                          title="Edit Account"
                          className="p-1 mr-1 rounded-lg text-velaza-400 hover:text-velaza-900 dark:hover:text-white hover:bg-white dark:hover:bg-neutral-700 shrink-0"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-port-dot="true"
                          title="Drag to Reconciliation"
                          ref={el => setPortRef(`out_acc_${acc.id}`, el)}
                          onMouseDown={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_acc_${acc.id}`,
                              kind: 'ACCOUNT',
                              id: acc.id,
                              label: acc.name,
                              flowType: 'INCOME',
                            })
                          }
                          onTouchStart={e =>
                            handleOutputPortMouseDown(e, {
                              portId: `out_acc_${acc.id}`,
                              kind: 'ACCOUNT',
                              id: acc.id,
                              label: acc.name,
                              flowType: 'INCOME',
                            })
                          }
                          onClick={e => e.stopPropagation()}
                          className="w-3.5 h-3.5 rounded-full bg-white dark:bg-neutral-900 border-2 border-emerald-600 -mr-4.5 shrink-0 hover:scale-125 transition-transform cursor-crosshair"
                        />
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => openCreateModal('BANK_ACCOUNT')}
                  className="mt-2.5 w-full py-2 rounded-xl border border-dashed border-velaza-200 dark:border-neutral-700 hover:border-emerald-500 text-xs font-bold text-velaza-600 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Bank / Cash A/C</span>
                </button>
              </div>

              {/* ===============================================================
                  STAGE 6: RECONCILIATION
              =============================================================== */}
              <div
                data-node-card="true"
                onMouseDown={e => handleNodeMouseDown(e, 'RECONCILE_NODE')}
                onTouchStart={e => handleNodeTouchStart(e, 'RECONCILE_NODE')}
                style={{
                  left: nodePositions.RECONCILE_NODE.x,
                  top: nodePositions.RECONCILE_NODE.y,
                }}
                className="absolute z-10 w-[245px] rounded-2xl bg-white dark:bg-neutral-900 border-2 border-velaza-800 dark:border-emerald-600 p-4 shadow-sm cursor-move touch-none"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    ref={el =>
                      setPortRef('in_reconcile', el, {
                        portId: 'in_reconcile',
                        kind: 'RECONCILE',
                        id: 'RECONCILE',
                        label: 'Reconciliation',
                      })
                    }
                    className="w-4 h-4 rounded-full bg-white dark:bg-neutral-900 border-2 border-emerald-600 -ml-6 shrink-0"
                  />
                  <div className="w-9 h-9 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <CheckSquare className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-velaza-900 dark:text-white">
                      Reconciliation
                    </h4>
                    <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                      Verify bank statement
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenReconciliation()}
                  className="mt-3.5 w-full py-2 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold hover:opacity-95 transition-opacity"
                >
                  Open Reconciliation
                </button>
              </div>

              {/* Elevated SVG Overlay (z-20) to Solo Clicked Wire on Top of All Nodes */}
              {selectedEdge && (
                <svg
                  className="absolute inset-0 w-full h-full z-20 pointer-events-none overflow-visible"
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                >
                  <defs>
                    <marker
                      id="arrow-solo-income"
                      viewBox="0 0 10 10"
                      refX="7"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#16A34A" />
                    </marker>
                    <marker
                      id="arrow-solo-expense"
                      viewBox="0 0 10 10"
                      refX="7"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#DC2626" />
                    </marker>
                    <marker
                      id="arrow-solo-payment"
                      viewBox="0 0 10 10"
                      refX="7"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#2563EB" />
                    </marker>
                    <marker
                      id="arrow-solo-budget"
                      viewBox="0 0 10 10"
                      refX="7"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#7C3AED" />
                    </marker>
                  </defs>

                  {computedLines
                    .filter(line => line.edge.id === selectedEdge.id)
                    .map(line => {
                      const ft = line.edge.flowType;
                      const strokeColor =
                        ft === 'INCOME'
                          ? '#16A34A'
                          : ft === 'EXPENSE'
                          ? '#DC2626'
                          : ft === 'BUDGET'
                          ? '#7C3AED'
                          : '#2563EB';
                      const marker =
                        ft === 'INCOME'
                          ? 'url(#arrow-solo-income)'
                          : ft === 'EXPENSE'
                          ? 'url(#arrow-solo-expense)'
                          : ft === 'BUDGET'
                          ? 'url(#arrow-solo-budget)'
                          : 'url(#arrow-solo-payment)';

                      return (
                        <g key={`solo-${line.edge.id}`}>
                          {/* Contrast halo so the full wire length stands out clearly across any node card */}
                          <path
                            d={line.d}
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth={7.5}
                            strokeOpacity={0.9}
                            strokeLinecap="round"
                            className="dark:stroke-neutral-950"
                          />
                          <path
                            d={line.d}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={3.8}
                            strokeOpacity={1}
                            strokeLinecap="round"
                            markerEnd={marker}
                          />
                          <circle
                            cx={line.startX}
                            cy={line.startY}
                            r={5}
                            fill={strokeColor}
                            stroke="#FFFFFF"
                            strokeWidth={2}
                          />
                          <circle
                            cx={line.endX}
                            cy={line.endY}
                            r={5}
                            fill={strokeColor}
                            stroke="#FFFFFF"
                            strokeWidth={2}
                          />
                        </g>
                      );
                    })}
                </svg>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* =====================================================================
            VIEW 2: CLASSIC SEQUENTIAL COLUMN VIEW (Desktop & Mobile)
        ===================================================================== */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
          {/* Card 1: Origins (Members & Payees) + Batches */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                      1. Origins &amp; Batches
                    </h4>
                    <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                      Members, Payees &amp; Deposit Sheets
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openCreateModal('BATCH')}
                    className="h-8 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Batch</span>
                  </button>
                  {onNavigateView && (
                    <button
                      type="button"
                      onClick={() => onNavigateView(View.BATCHES)}
                      className="w-8 h-8 rounded-xl bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-600 dark:text-slate-300 border border-velaza-200 dark:border-neutral-700 inline-flex items-center justify-center transition-colors"
                      title="Open Batches Page"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Member & Payee Quick Origin Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/50 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Members
                    </p>
                    <p className="text-sm font-extrabold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                      {activeMembers.length}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openCreateModal('MEMBER')}
                      className="h-7 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold inline-flex items-center gap-0.5 transition-colors"
                      title="Add Member"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                    {onNavigateView && (
                      <button
                        type="button"
                        onClick={() => onNavigateView(View.MEMBERS)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-800 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 inline-flex items-center justify-center shrink-0 hover:bg-emerald-50"
                        title="Open Members"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-red-50/60 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/50 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                      Payees
                    </p>
                    <p className="text-sm font-extrabold font-mono tabular-nums text-velaza-900 dark:text-white mt-0.5">
                      {activePayees.length}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openCreateModal('PAYEE')}
                      className="h-7 px-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold inline-flex items-center gap-0.5 transition-colors"
                      title="Add Payee"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add</span>
                    </button>
                    {onNavigateView && (
                      <button
                        type="button"
                        onClick={() => onNavigateView(View.PAYEES)}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-neutral-800 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 inline-flex items-center justify-center shrink-0 hover:bg-red-50"
                        title="Open Payees"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Batches List */}
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5 custom-scrollbar">
                {activeBatches.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-velaza-200 dark:border-neutral-800 text-center text-xs text-velaza-500">
                    No active batches yet.
                  </div>
                ) : (
                  activeBatches.slice(0, 6).map((b, idx) => {
                    const mSeq = `${b.batchNumber || ''} ${b.name || ''}`.match(/Batch\s*#?(\d+)/i);
                    const bNum = mSeq ? `Batch ${mSeq[1]}` : `Batch ${idx + 1}`;
                    return (
                      <div
                        key={b.id}
                        onClick={() =>
                          openEditModal({ kind: 'BATCH', id: b.id, name: b.name || bNum })
                        }
                        className="px-3 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800/80 border border-velaza-200/80 dark:border-neutral-700 hover:border-velaza-300 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-velaza-200/70 dark:bg-neutral-700 text-velaza-800 dark:text-emerald-300 font-mono text-[10px] font-bold shrink-0">
                              {bNum}
                            </span>
                            {b.name && b.name.toLowerCase() !== bNum.toLowerCase() && (
                              <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                                {b.name}
                              </p>
                            )}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shrink-0 ${
                            b.status === 'CLOSED'
                              ? 'bg-slate-200 dark:bg-neutral-700 text-slate-600 dark:text-slate-300'
                              : 'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300'
                          }`}
                        >
                          {b.status === 'CLOSED' ? 'CLOSED' : 'OPEN'}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Payment Methods */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                      2. Payment Methods ({unifiedPaymentMethods.length})
                    </h4>
                    <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                      Cash Safe &amp; Multi-Bank Routing
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateModal('PAYMENT_METHOD')}
                  className="h-8 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5 custom-scrollbar">
                {unifiedPaymentMethods.map(pm => {
                  const accs = findAccountsForPaymentMethod(
                    pm.name,
                    activeAccounts,
                    pm.bankAccountId
                  );
                  return (
                    <div
                      key={pm.id}
                      onClick={() =>
                        openEditModal({
                          kind: 'PAYMENT_METHOD',
                          id: pm.name,
                          name: pm.name,
                        })
                      }
                      className="px-3 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800/80 border border-velaza-200/80 dark:border-neutral-700 hover:border-velaza-300 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                        {pm.name}
                      </span>
                      <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 truncate max-w-[160px] shrink-0">
                        ➔{' '}
                        {accs.length > 0
                          ? accs.map(a => a.name).join(', ')
                          : 'Unlinked'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card 3: Income & Expense Categories */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Tags className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                      3. Categories ({incomeCategories.length + expenseCategories.length})
                    </h4>
                    <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                      Income (Green) &amp; Expense (Red)
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openCreateModal('INCOME_CATEGORY')}
                    className="h-8 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Income</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCreateModal('EXPENSE_CATEGORY')}
                    className="h-8 px-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Expense</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5 custom-scrollbar">
                {incomeCategories.map(cat => {
                  const f = findFundForCategory(cat, activeFunds);
                  return (
                    <div
                      key={`inc_${cat}`}
                      onClick={() =>
                        openEditModal({
                          kind: 'INCOME_CATEGORY',
                          id: cat,
                          name: cat,
                        })
                      }
                      className="px-3 py-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/50 hover:border-emerald-400 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="text-xs font-bold text-emerald-950 dark:text-emerald-200 truncate">
                        {cat}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                        ➔ {f?.name || 'Remap'}
                      </span>
                    </div>
                  );
                })}
                {expenseCategories.map(cat => {
                  const f = findFundForCategory(cat, activeFunds);
                  return (
                    <div
                      key={`exp_${cat}`}
                      onClick={() =>
                        openEditModal({
                          kind: 'EXPENSE_CATEGORY',
                          id: cat,
                          name: cat,
                        })
                      }
                      className="px-3 py-2.5 rounded-xl bg-red-50/60 dark:bg-red-950/25 border border-red-200/80 dark:border-red-900/50 hover:border-red-400 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <span className="text-xs font-bold text-red-950 dark:text-red-200 truncate">
                        {cat}
                      </span>
                      <span className="text-[11px] font-semibold text-red-600 dark:text-red-400 shrink-0">
                        ➔ {f?.name || 'Remap'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card 4: Budget Check */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <PieChart className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                      4. Budget Check ({activeBudgets.length})
                    </h4>
                    <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                      Category Targets &amp; Spending Caps
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateModal('BUDGET')}
                  className="h-8 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5 custom-scrollbar">
                {activeBudgets.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-velaza-200 dark:border-neutral-800 text-center text-xs text-velaza-500">
                    No budgets configured yet.
                  </div>
                ) : (
                  activeBudgets.map(b => (
                    <div
                      key={b.id}
                      onClick={() =>
                        openEditModal({ kind: 'BUDGET', id: b.id, name: b.name })
                      }
                      className="px-3 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800/80 border border-velaza-200/80 dark:border-neutral-700 hover:border-velaza-300 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                          {b.name}
                        </p>
                        <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate">
                          {b.categories.length} categories linked
                        </p>
                      </div>
                      <span className="text-xs font-bold font-mono tabular-nums text-violet-600 dark:text-violet-400 shrink-0">
                        {currencySymbol}
                        {b.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Card 5: Church Funds */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                      5. Church Funds ({activeFunds.length})
                    </h4>
                    <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                      Stewardship Buckets &amp; Balances
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateModal('FUND')}
                  className="h-8 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5 custom-scrollbar">
                {activeFunds.map(f => {
                  const bank = activeAccounts.find(a => a.id === f.bankAccountId);
                  return (
                    <div
                      key={f.id}
                      onClick={() =>
                        openEditModal({ kind: 'FUND', id: f.id, name: f.name })
                      }
                      className="px-3 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800/80 border border-velaza-200/80 dark:border-neutral-700 hover:border-velaza-300 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                          {f.name}
                        </p>
                        <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate">
                          {bank ? `➔ ${bank.name}` : '➔ Default Bank A/C'}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                        {currencySymbol}
                        {(fundBalances.get(f.id) || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Card 6: Cash Safe, Bank Accounts & Reconciliation */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-2xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                      6. Cash Safe &amp; Bank ({activeAccounts.length})
                    </h4>
                    <p className="text-[11px] text-velaza-500 dark:text-slate-400 truncate">
                      Physical Custody &amp; Reconciliation
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateModal('BANK_ACCOUNT')}
                  className="h-8 px-3 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              <div className="space-y-2 max-h-[250px] overflow-y-auto pr-0.5 custom-scrollbar">
                {activeAccounts.map(acc => (
                  <div
                    key={acc.id}
                    onClick={() =>
                      openEditModal({
                        kind: 'BANK_ACCOUNT',
                        id: acc.id,
                        name: acc.name,
                      })
                    }
                    className="px-3 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800/80 border border-velaza-200/80 dark:border-neutral-700 hover:border-velaza-300 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <BankLogo bankCode={acc.bankCode} accountKind={acc.accountKind} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                          {acc.name}
                        </p>
                        <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate">
                          {acc.bankName}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                      {currencySymbol}
                      {(accountBalances.get(acc.id) || 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                  Statement Reconciliation
                </p>
                <p className="text-[10px] text-velaza-500 dark:text-slate-400 truncate">
                  Verify cleared bank &amp; safe balances
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenReconciliation()}
                className="h-9 px-3.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold shrink-0 transition-colors"
              >
                Reconcile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          100% UNIFIED ADD / EDIT MODAL (Connected with Dedicated Pages)
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        maxWidthClass="sm:max-w-lg"
        zIndexClass="z-[90]"
      >
        {modalMode && (
          <div className="p-5 sm:p-6 flex-1 min-h-0 sm:max-h-[85vh] overflow-y-auto custom-scrollbar">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-velaza-100 dark:border-neutral-800">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
                  {modalMode.action === 'CREATE' ? 'Create ' : 'Edit & Remap '}
                  {modalMode.kind === 'BANK_ACCOUNT'
                    ? 'Bank / Cash Account'
                    : modalMode.kind.replace('_', ' ')}
                </h3>
                <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                  100% synced with its dedicated page and workflow wires
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {onNavigateView && (
                  <button
                    type="button"
                    onClick={() => {
                      const k = modalMode.kind;
                      setModalMode(null);
                      if (k === 'MEMBER') onNavigateView(View.MEMBERS);
                      else if (k === 'PAYEE') onNavigateView(View.PAYEES);
                      else if (k === 'BATCH') onNavigateView(View.BATCHES);
                      else if (
                        k === 'INCOME_CATEGORY' ||
                        k === 'EXPENSE_CATEGORY'
                      )
                        onNavigateView(View.CATEGORIES);
                      else if (k === 'FUND') onNavigateView(View.FUNDS);
                      else if (k === 'BUDGET') onNavigateView(View.BUDGETS);
                      else if (k === 'PAYMENT_METHOD')
                        onNavigateView(View.PAYMENT_METHODS);
                      else if (k === 'BANK_ACCOUNT')
                        onNavigateView(View.BANK_ACCOUNTS);
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-[11px] font-bold text-velaza-700 dark:text-slate-300 flex items-center gap-1"
                  >
                    <span>Go to Page</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="p-1.5 rounded-xl text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {formError && (
              <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-600">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmitRequest} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                  Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={e => setNameInput(e.target.value)}
                  placeholder="Enter name..."
                  className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-bold text-velaza-900 dark:text-white outline-none"
                />
              </div>

              {/* =============================================================
                  MEMBER CREATE FIELDS (Matching MemberManager.tsx)
              ============================================================= */}
              {modalMode.kind === 'MEMBER' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      value={memberMobileInput}
                      onChange={e => setMemberMobileInput(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs font-bold text-velaza-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={memberEmailInput}
                      onChange={e => setMemberEmailInput(e.target.value)}
                      placeholder="member@church.org"
                      className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs font-bold text-velaza-900 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {/* =============================================================
                  PAYEE CREATE FIELDS (Matching PayeesManager.tsx)
              ============================================================= */}
              {modalMode.kind === 'PAYEE' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                        Default Expense Category
                      </label>
                      <select
                        value={payeeCategoryInput}
                        onChange={e => setPayeeCategoryInput(e.target.value)}
                        className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs font-bold text-velaza-900 dark:text-white"
                      >
                        <option value="">None</option>
                        {expenseCategories.map(cat => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                        Mobile / Phone (Optional)
                      </label>
                      <input
                        type="tel"
                        value={payeeMobileInput}
                        onChange={e => setPayeeMobileInput(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs font-bold text-velaza-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={payeeNotesInput}
                      onChange={e => setPayeeNotesInput(e.target.value)}
                      placeholder="e.g. Electricity Board / Sound Vendor"
                      className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs text-velaza-900 dark:text-white"
                    />
                  </div>
                </>
              )}

              {/* =============================================================
                  0. SEQUENTIAL BATCH FIELDS (Batch 1, Batch 2, Status, Notes)
              ============================================================= */}
              {modalMode.kind === 'BATCH' && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                        Sequential Batch Number
                      </label>
                      <input
                        type="text"
                        value={batchNumberInput}
                        onChange={e => setBatchNumberInput(e.target.value)}
                        placeholder="e.g. Batch 1"
                        className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs font-mono font-bold text-velaza-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                        Batch Status
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setBatchStatusInput('OPEN')}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-colors ${
                            batchStatusInput !== 'CLOSED'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                          }`}
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => setBatchStatusInput('CLOSED')}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-colors ${
                            batchStatusInput === 'CLOSED'
                              ? 'bg-slate-700 text-white border-slate-700'
                              : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                          }`}
                        >
                          Closed
                        </button>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      value={secondaryInput}
                      onChange={e => setSecondaryInput(e.target.value)}
                      placeholder="Optional note..."
                      className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs text-velaza-900 dark:text-white"
                    />
                  </div>
                </>
              )}

              {/* =============================================================
                  1. COMPLETE CATEGORY FIELDS (Type, Fund, Budgets, Description)
              ============================================================= */}
              {(modalMode.kind === 'INCOME_CATEGORY' ||
                modalMode.kind === 'EXPENSE_CATEGORY') && (
                <>
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Category Type
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setCatTypeInput(TransactionType.INCOME)}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors ${
                          catTypeInput === TransactionType.INCOME
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                        }`}
                      >
                        Income Category
                      </button>
                      <button
                        type="button"
                        onClick={() => setCatTypeInput(TransactionType.EXPENSE)}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors ${
                          catTypeInput === TransactionType.EXPENSE
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                        }`}
                      >
                        Expense Category
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Connected Church Fund (1-to-1 Routing)
                    </label>
                    <select
                      value={connectedFundId}
                      onChange={e => setConnectedFundId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-bold text-velaza-900 dark:text-white"
                    >
                      <option value="">Unassigned (Disconnect Fund Wire)</option>
                      {activeFunds.map(f => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Optional Budget Check Multi-Select Dropdown */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Linked Budgets (Budget Check Stage)
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsMultiDropdownOpen(p => !p)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-left flex items-center justify-between text-xs font-bold text-velaza-900 dark:text-white"
                    >
                      <span className="truncate">
                        {selectedBudgetIdsForCat.length === 0
                          ? 'No Budget Check (Routes directly to Fund)'
                          : `${selectedBudgetIdsForCat.length} Budget(s) linked`}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isMultiDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isMultiDropdownOpen && (
                      <div className="mt-1.5 p-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-1 max-h-44 overflow-y-auto">
                        {activeBudgets.length === 0 ? (
                          <p className="text-xs text-velaza-400 p-2">
                            No active budgets created yet.
                          </p>
                        ) : (
                          activeBudgets.map(b => {
                            const isChecked = selectedBudgetIdsForCat.includes(
                              b.id
                            );
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() =>
                                  setSelectedBudgetIdsForCat(prev =>
                                    isChecked
                                      ? prev.filter(id => id !== b.id)
                                      : [...prev, b.id]
                                  )
                                }
                                className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between ${
                                  isChecked
                                    ? 'bg-violet-600 text-white'
                                    : 'text-velaza-800 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                                }`}
                              >
                                <span>
                                  {b.name} ({currencySymbol}
                                  {b.amount.toLocaleString()})
                                </span>
                                {isChecked && <Check className="w-3.5 h-3.5" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Description (Optional)
                    </label>
                    <input
                      type="text"
                      value={secondaryInput}
                      onChange={e => setSecondaryInput(e.target.value)}
                      placeholder="Brief description of this category..."
                      className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white"
                    />
                  </div>
                </>
              )}

              {/* =============================================================
                  2. COMPLETE CHURCH FUND FIELDS (Color, Tax, Default, Bank, Categories)
              ============================================================= */}
              {modalMode.kind === 'FUND' && (
                <>
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Description (Optional)
                    </label>
                    <input
                      type="text"
                      value={secondaryInput}
                      onChange={e => setSecondaryInput(e.target.value)}
                      placeholder="e.g., Core church operations, tithes, and general offerings"
                      className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm text-velaza-900 dark:text-white"
                    />
                  </div>

                  {/* Fund Color Palette */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1.5">
                      Fund Color Theme
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {FUND_COLOR_PALETTE.map(c => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setFundColorInput(c.id)}
                          className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
                            fundColorInput === c.id
                              ? 'border-velaza-900 dark:border-white bg-velaza-100 dark:bg-neutral-800'
                              : 'border-velaza-200 dark:border-neutral-700'
                          }`}
                        >
                          <span className={`w-3 h-3 rounded-full ${c.dot}`} />
                          <span>{c.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                        Opening Balance ({currencySymbol})
                      </label>
                      <input
                        type="number"
                        value={fundOpeningBalance}
                        onChange={e => setFundOpeningBalance(e.target.value)}
                        className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-bold text-velaza-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                        Fund Target Goal ({currencySymbol})
                      </label>
                      <input
                        type="number"
                        value={fundGoalAmount}
                        onChange={e => setFundGoalAmount(e.target.value)}
                        placeholder="Optional"
                        className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-bold text-velaza-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Tax Deductible & Default Fund Toggles */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setFundIsTaxDeductible(p => !p)}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between text-xs font-bold ${
                        fundIsTaxDeductible
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-400 text-emerald-800 dark:text-emerald-300'
                          : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-slate-400'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Tax Deductible</span>
                      </span>
                      {fundIsTaxDeductible && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setFundIsDefault(p => !p)}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between text-xs font-bold ${
                        fundIsDefault
                          ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600'
                          : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-600 dark:text-slate-400'
                      }`}
                    >
                      <span>Default Fund</span>
                      {fundIsDefault && <Check className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Designated Bank Account (For UPI / Bank / Check)
                    </label>
                    <select
                      value={connectedAccountId}
                      onChange={e => setConnectedAccountId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-bold text-velaza-900 dark:text-white"
                    >
                      <option value="">
                        Use Payment Method&apos;s Default Bank Account
                      </option>
                      {activeAccounts
                        .filter(a => a.accountKind === 'BANK')
                        .map(acc => (
                          <option key={acc.id} value={acc.id}>
                            {acc.name} ({acc.bankName})
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Multi-Select Dropdown for Fund Categories */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Connected Categories (Multi-Select Dropdown · 1-to-1 Locked)
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsMultiDropdownOpen(p => !p)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-left flex items-center justify-between text-xs font-bold text-velaza-900 dark:text-white"
                    >
                      <span className="truncate">
                        {selectedList.length === 0
                          ? 'Select Categories...'
                          : `${selectedList.length} categories connected (${selectedList.join(
                              ', '
                            )})`}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isMultiDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isMultiDropdownOpen && (
                      <div className="mt-1.5 p-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-1 max-h-52 overflow-y-auto">
                        {allCategories.map(cat => {
                          const ownerFund = activeFunds.find(
                            f =>
                              f.id !== modalMode.targetId &&
                              (f.connectedCategories || []).some(
                                c => c.toLowerCase() === cat.toLowerCase()
                              )
                          );
                          const isChecked = selectedList.some(
                            c => c.toLowerCase() === cat.toLowerCase()
                          );
                          return (
                            <button
                              key={cat}
                              type="button"
                              disabled={Boolean(ownerFund)}
                              onClick={() => {
                                if (ownerFund) return;
                                setSelectedList(prev =>
                                  isChecked
                                    ? prev.filter(
                                        c =>
                                          c.toLowerCase() !== cat.toLowerCase()
                                      )
                                    : [...prev, cat]
                                );
                              }}
                              className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between ${
                                ownerFund
                                  ? 'opacity-50 cursor-not-allowed text-velaza-400'
                                  : isChecked
                                  ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                                  : 'text-velaza-800 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                              }`}
                            >
                              <span>
                                {cat}{' '}
                                {ownerFund ? `(Locked: ${ownerFund.name})` : ''}
                              </span>
                              {ownerFund ? (
                                <Lock className="w-3.5 h-3.5" />
                              ) : isChecked ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* =============================================================
                  3. COMPLETE BUDGET FIELDS (Dates, Target Mode, Fund/Category Multi-Select)
              ============================================================= */}
              {modalMode.kind === 'BUDGET' && (
                <>
                  {/* From & To Dates */}
                  <div className="p-3 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-200 dark:border-neutral-700 space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase text-velaza-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Budget Period
                      </span>
                      <span>
                        {hasBudgetDates
                          ? `${budgetMonthsCount} months`
                          : 'Select dates to unlock Monthly Target'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-velaza-500 mb-1">
                          From Date
                        </label>
                        <input
                          type="date"
                          value={budgetStartDate}
                          onChange={e => {
                            const val = e.target.value;
                            setBudgetStartDate(val);
                            const m = computeMonthsBetween(val, budgetEndDate);
                            if (m > 0 && secondaryInput) {
                              setBudgetMonthlyAmount(
                                String(Math.round(Number(secondaryInput) / m))
                              );
                            }
                          }}
                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-900 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-velaza-500 mb-1">
                          To Date
                        </label>
                        <input
                          type="date"
                          value={budgetEndDate}
                          onChange={e => {
                            const val = e.target.value;
                            setBudgetEndDate(val);
                            const m = computeMonthsBetween(budgetStartDate, val);
                            if (m > 0 && secondaryInput) {
                              setBudgetMonthlyAmount(
                                String(Math.round(Number(secondaryInput) / m))
                              );
                            }
                          }}
                          className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Total & Monthly Target */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                        Total Target ({currencySymbol}) *
                      </label>
                      <input
                        type="number"
                        required
                        value={secondaryInput}
                        onChange={e => {
                          const val = e.target.value;
                          setSecondaryInput(val);
                          setBudgetTargetType('TOTAL');
                          if (hasBudgetDates && Number(val) > 0) {
                            setBudgetMonthlyAmount(
                              String(
                                Math.round(Number(val) / budgetMonthsCount)
                              )
                            );
                          }
                        }}
                        placeholder="e.g. 120000"
                        className="w-full px-3.5 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs sm:text-sm font-bold text-velaza-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                        Monthly Target ({currencySymbol})
                      </label>
                      <input
                        type="number"
                        disabled={!hasBudgetDates}
                        value={hasBudgetDates ? budgetMonthlyAmount : ''}
                        onChange={e => {
                          const val = e.target.value;
                          setBudgetMonthlyAmount(val);
                          setBudgetTargetType('MONTHLY');
                          if (hasBudgetDates && Number(val) > 0) {
                            setSecondaryInput(
                              String(Math.round(Number(val) * budgetMonthsCount))
                            );
                          }
                        }}
                        placeholder={
                          hasBudgetDates ? 'e.g. 10000' : 'Select dates first'
                        }
                        className={`w-full px-3.5 py-2 border rounded-xl text-xs sm:text-sm font-bold ${
                          !hasBudgetDates
                            ? 'bg-velaza-100 dark:bg-neutral-800/50 border-velaza-200 text-velaza-400 cursor-not-allowed'
                            : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Dropdown + Multi-Select for Budget Funds & Categories (Matching Budgets.tsx) */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Select Funds &amp; Categories (Dropdown &amp; Multi-Select)
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsMultiDropdownOpen(p => !p)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-left flex items-center justify-between text-xs font-bold text-velaza-900 dark:text-white"
                    >
                      <span className="truncate">
                        {selectedList.length === 0
                          ? 'Click to select Funds or Categories...'
                          : `${selectedList.length} selected (${selectedList.join(
                              ', '
                            )})`}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isMultiDropdownOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isMultiDropdownOpen && (
                      <div className="mt-1.5 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
                        <div className="flex items-center justify-end gap-3 px-1 text-[10px] font-bold">
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            Income (Green)
                          </span>
                          <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                            <span className="w-2 h-2 rounded-full bg-red-500" />
                            Expense (Red)
                          </span>
                        </div>
                        {activeFunds.map(fund => {
                          const fundCats = fund.connectedCategories || [];
                          const allFundCatsSelected =
                            fundCats.length > 0 &&
                            fundCats.every(c => selectedList.includes(c));
                          const preset = getFundColorPreset(fund.color);

                          return (
                            <div
                              key={fund.id}
                              className="p-2 rounded-xl border border-velaza-100 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-800/40 space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-velaza-900 dark:text-white flex items-center gap-1.5">
                                  <span
                                    className={`w-2 h-2 rounded-full ${preset.dot}`}
                                  />
                                  {fund.name}
                                </span>
                                {fundCats.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedList(prev =>
                                        allFundCatsSelected
                                          ? prev.filter(
                                              c => !fundCats.includes(c)
                                            )
                                          : Array.from(
                                              new Set([...prev, ...fundCats])
                                            )
                                      );
                                    }}
                                    className="text-[10px] font-bold text-velaza-700 dark:text-emerald-400 hover:underline"
                                  >
                                    {allFundCatsSelected
                                      ? 'Deselect Fund'
                                      : 'Select Entire Fund'}
                                  </button>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {fundCats.map(cat => {
                                  const isChecked = selectedList.includes(cat);
                                  const isExpenseCat = expenseCategories.some(
                                    ec => ec.toLowerCase() === cat.toLowerCase()
                                  );
                                  return (
                                    <button
                                      key={cat}
                                      type="button"
                                      onClick={() =>
                                        setSelectedList(prev =>
                                          isChecked
                                            ? prev.filter(c => c !== cat)
                                            : [...prev, cat]
                                        )
                                      }
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border transition-colors ${
                                        isChecked
                                          ? isExpenseCat
                                            ? 'bg-red-600 text-white border-red-600 shadow-2xs'
                                            : 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                          : isExpenseCat
                                          ? 'bg-red-50/80 dark:bg-red-950/30 border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300 hover:border-red-400'
                                          : 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 hover:border-emerald-400'
                                      }`}
                                    >
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                          isChecked
                                            ? 'bg-white'
                                            : isExpenseCat
                                            ? 'bg-red-500'
                                            : 'bg-emerald-500'
                                        }`}
                                      />
                                      <span>{cat}</span>
                                      {isChecked && (
                                        <Check className="w-3 h-3" />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* =============================================================
                  4. COMPLETE PAYMENT METHOD FIELDS (12 Icons, Allowed For, Account)
              ============================================================= */}
              {modalMode.kind === 'PAYMENT_METHOD' && (
                <>
                  {/* 12-Icon Visual Picker matching PaymentMethods.tsx */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1.5">
                      Choose Payment Method Icon
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {PAYMENT_ICON_OPTIONS.map(opt => {
                        const IconComp = opt.icon;
                        const isSelected = methodIconType === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setMethodIconType(opt.value)}
                            className={`p-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                              isSelected
                                ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600 shadow-2xs'
                                : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300 hover:border-velaza-400'
                            }`}
                          >
                            <IconComp className="w-4 h-4" />
                            <span className="text-[10px] truncate max-w-full">
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Allowed For Selector */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Used For
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'BOTH', label: 'Income & Expense' },
                          { id: 'INCOME', label: 'Income Only' },
                          { id: 'EXPENSE', label: 'Expense Only' },
                        ] as const
                      ).map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setMethodAllowedFor(opt.id)}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-bold ${
                            methodAllowedFor === opt.id
                              ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600'
                              : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Connected Bank / Cash Accounts (Cash Locked to Safe · Others Multi-Bank) */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                      Connected Accounts (Cash ➔ Safe · Others ➔ Multiple Bank A/Cs)
                    </label>
                    {nameInput.trim().toLowerCase() === 'cash' ||
                    methodIconType === 'CASH' ? (
                      <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 flex items-center justify-between text-xs font-bold text-amber-800 dark:text-amber-300">
                        <span>
                          Physical Cash Safe (
                          {activeAccounts.find(a => a.accountKind === 'CASH')
                            ?.name || 'Cash Safe'}
                          )
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase">
                          <Lock className="w-3.5 h-3.5" /> Locked to Cash Safe
                        </span>
                      </div>
                    ) : (
                      <div className="p-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 space-y-1 max-h-44 overflow-y-auto">
                        {activeAccounts
                          .filter(a => a.accountKind === 'BANK')
                          .map(acc => {
                            const isChecked = selectedMethodsList.includes(
                              acc.id
                            );
                            return (
                              <button
                                key={acc.id}
                                type="button"
                                onClick={() =>
                                  setSelectedMethodsList(prev =>
                                    isChecked
                                      ? prev.filter(id => id !== acc.id)
                                      : [...prev, acc.id]
                                  )
                                }
                                className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between ${
                                  isChecked
                                    ? 'bg-blue-600 text-white'
                                    : 'text-velaza-800 dark:text-slate-200 hover:bg-white dark:hover:bg-neutral-700'
                                }`}
                              >
                                <span>
                                  {acc.name} ({acc.bankName})
                                </span>
                                {isChecked && <Check className="w-3.5 h-3.5" />}
                              </button>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* =============================================================
                  5. COMPLETE BANK / CASH ACCOUNT FIELDS (Bank Picker, Payment Methods, Funds)
              ============================================================= */}
              {modalMode.kind === 'BANK_ACCOUNT' && (
                <>
                  {modalMode.action === 'CREATE' && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountKindInput('BANK');
                          setSelectedMethodsList(prev =>
                            prev.filter(
                              m => m.trim().toLowerCase() !== 'cash'
                            )
                          );
                        }}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold ${
                          accountKindInput === 'BANK'
                            ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600'
                            : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                        }`}
                      >
                        Bank Account
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAccountKindInput('CASH');
                          setSelectedMethodsList(['Cash']);
                          setSelectedList([]);
                        }}
                        className={`py-2 px-3 rounded-xl border text-xs font-bold ${
                          accountKindInput === 'CASH'
                            ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600'
                            : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-slate-300'
                        }`}
                      >
                        Physical Cash Safe
                      </button>
                    </div>
                  )}

                  {accountKindInput === 'BANK' && (
                    <>
                      {/* Searchable Bank Picker with Real Bank Logo */}
                      <div>
                        <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                          Select Bank
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsBankPickerOpen(p => !p)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 flex items-center justify-between text-xs font-bold text-velaza-900 dark:text-white"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <BankLogo bankCode={bankCodeInput} size="sm" />
                            <span>
                              {INDIAN_BANKS.find(b => b.code === bankCodeInput)
                                ?.name || bankNameCustomInput}
                            </span>
                          </span>
                          <ChevronDown className="w-4 h-4 shrink-0" />
                        </button>

                        {isBankPickerOpen && (
                          <div className="mt-1.5 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-2 max-h-56 overflow-y-auto">
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={bankSearchQuery}
                                onChange={e =>
                                  setBankSearchQuery(e.target.value)
                                }
                                placeholder="Search SBI, HDFC, ICICI, Federal..."
                                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs text-velaza-900 dark:text-white"
                              />
                            </div>
                            <div className="space-y-1">
                              {filteredIndianBanks.map(b => (
                                <button
                                  key={b.code}
                                  type="button"
                                  onClick={() => {
                                    setBankCodeInput(b.code);
                                    setBankNameCustomInput(b.name);
                                    setIsBankPickerOpen(false);
                                  }}
                                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between ${
                                    bankCodeInput === b.code
                                      ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                                      : 'text-velaza-800 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                                  }`}
                                >
                                  <span className="flex items-center gap-2">
                                    <BankLogo bankCode={b.code} size="sm" />
                                    <span>{b.name}</span>
                                  </span>
                                  {bankCodeInput === b.code && (
                                    <Check className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase mb-1">
                            Account Type
                          </label>
                          <select
                            value={accountTypeInput}
                            onChange={e =>
                              setAccountTypeInput(
                                e.target.value as BankAccountType
                              )
                            }
                            className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs font-bold text-velaza-900 dark:text-white"
                          >
                            <option value="SAVINGS">Savings Account</option>
                            <option value="CURRENT">Current Account</option>
                            <option value="FCRA">FCRA Account</option>
                            <option value="FD">Fixed Deposit (FD)</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-velaza-500 uppercase mb-1">
                            Account Number
                          </label>
                          <input
                            type="text"
                            value={accountNoInput}
                            onChange={e => setAccountNoInput(e.target.value)}
                            placeholder="e.g. 5010029384"
                            className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs text-velaza-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold text-velaza-500 uppercase mb-1">
                            IFSC Code
                          </label>
                          <input
                            type="text"
                            value={ifscInput}
                            onChange={e =>
                              setIfscInput(e.target.value.toUpperCase())
                            }
                            placeholder="e.g. SBIN0001234"
                            className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs uppercase text-velaza-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-velaza-500 uppercase mb-1">
                            Branch Name
                          </label>
                          <input
                            type="text"
                            value={branchInput}
                            onChange={e => setBranchInput(e.target.value)}
                            placeholder="e.g. MG Road Branch"
                            className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs text-velaza-900 dark:text-white"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-velaza-500 uppercase mb-1">
                          Church UPI ID
                        </label>
                        <input
                          type="text"
                          value={upiIdInput}
                          onChange={e => setUpiIdInput(e.target.value)}
                          placeholder="e.g. church@sbi"
                          className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs text-velaza-900 dark:text-white"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 uppercase mb-1">
                      Opening Balance ({currencySymbol})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={secondaryInput}
                      onChange={e => setSecondaryInput(e.target.value)}
                      className="w-full px-3 py-2 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-xs font-bold text-velaza-900 dark:text-white"
                    />
                  </div>

                  {/* Connected Payment Methods */}
                  <div>
                    <label className="block text-[10px] font-bold text-velaza-500 uppercase mb-1">
                      Connected Payment Methods
                    </label>
                    {accountKindInput === 'CASH' ? (
                      <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 flex items-center justify-between text-xs font-bold text-amber-800 dark:text-amber-300">
                        <span>Cash (Exclusively Locked to Cash Safe)</span>
                        <Lock className="w-3.5 h-3.5" />
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setIsSecondMultiDropdownOpen(p => !p)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-left flex items-center justify-between text-xs font-bold text-velaza-900 dark:text-white"
                        >
                          <span className="truncate">
                            {selectedMethodsList.length === 0
                              ? 'Select Payment Methods...'
                              : `${selectedMethodsList.length} Method(s): ${selectedMethodsList.join(
                                  ', '
                                )}`}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 shrink-0 transition-transform ${
                              isSecondMultiDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isSecondMultiDropdownOpen && (
                          <div className="mt-1.5 p-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-1 max-h-44 overflow-y-auto">
                            {unifiedPaymentMethods.map(pm => {
                              const isCashMethod =
                                pm.name.trim().toLowerCase() === 'cash' ||
                                pm.iconType === 'CASH';
                              const otherAcc = activeAccounts.find(
                                a =>
                                  a.id !== modalMode.targetId &&
                                  (a.connectedPaymentMethods || []).some(
                                    m =>
                                      m.toLowerCase() === pm.name.toLowerCase()
                                  )
                              );
                              const isChecked = selectedMethodsList.some(
                                m => m.toLowerCase() === pm.name.toLowerCase()
                              );
                              return (
                                <button
                                  key={pm.id}
                                  type="button"
                                  disabled={isCashMethod}
                                  onClick={() => {
                                    if (isCashMethod) return;
                                    setSelectedMethodsList(prev =>
                                      isChecked
                                        ? prev.filter(
                                            m =>
                                              m.toLowerCase() !==
                                              pm.name.toLowerCase()
                                          )
                                        : [...prev, pm.name]
                                    );
                                  }}
                                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between ${
                                    isCashMethod
                                      ? 'opacity-50 cursor-not-allowed text-velaza-400'
                                      : isChecked
                                      ? 'bg-blue-600 text-white'
                                      : 'text-velaza-800 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                                  }`}
                                >
                                  <span>
                                    {pm.name}{' '}
                                    {isCashMethod
                                      ? '(Locked to Cash Safe)'
                                      : otherAcc
                                      ? `(Also in ${otherAcc.name})`
                                      : ''}
                                  </span>
                                  {isCashMethod ? (
                                    <Lock className="w-3.5 h-3.5" />
                                  ) : isChecked ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Multi-select Dropdown for Funds Routed to this Bank A/C (1 Bank per Fund lock, multiple Funds per Bank) */}
                  {accountKindInput === 'BANK' ? (
                    <div>
                      <label className="block text-[10px] font-bold text-velaza-500 uppercase mb-1">
                        Designated Church Funds (One Bank can hold Multiple Funds)
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsMultiDropdownOpen(p => !p)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-left flex items-center justify-between text-xs font-bold text-velaza-900 dark:text-white"
                      >
                        <span className="truncate">
                          {selectedList.length === 0
                            ? 'Select Funds to route here...'
                            : `${selectedList.length} Fund(s) routed here`}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isMultiDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isMultiDropdownOpen && (
                        <div className="mt-1.5 p-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 space-y-1">
                          {activeFunds.map(f => {
                            const ownerBank =
                              f.bankAccountId &&
                              f.bankAccountId !== modalMode.targetId
                                ? activeAccounts.find(
                                    a =>
                                      a.id === f.bankAccountId &&
                                      a.accountKind === 'BANK'
                                  )
                                : undefined;
                            const isChecked = selectedList.includes(f.id);
                            return (
                              <button
                                key={f.id}
                                type="button"
                                disabled={Boolean(ownerBank)}
                                onClick={() => {
                                  if (ownerBank) return;
                                  setSelectedList(prev =>
                                    isChecked
                                      ? prev.filter(id => id !== f.id)
                                      : [...prev, f.id]
                                  );
                                }}
                                className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between ${
                                  ownerBank
                                    ? 'opacity-50 cursor-not-allowed text-velaza-400'
                                    : isChecked
                                    ? 'bg-velaza-800 text-white dark:bg-emerald-600'
                                    : 'text-velaza-800 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                                }`}
                              >
                                <span>
                                  {f.name}{' '}
                                  {ownerBank
                                    ? `(Locked to ${ownerBank.name})`
                                    : ''}
                                </span>
                                {ownerBank ? (
                                  <Lock className="w-3.5 h-3.5" />
                                ) : isChecked ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : null}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      Cash Safe automatically holds physical cash across all{' '}
                      <strong>{activeFunds.length} Church Funds</strong>.
                    </div>
                  )}
                </>
              )}

              <div className="flex items-center gap-2 pt-2">
                {modalMode.action === 'EDIT' && selectedItem && (
                  <button
                    type="button"
                    onClick={() => handleRequestDeleteItem(selectedItem)}
                    className="px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold hover:bg-velaza-900"
                >
                  Review &amp; Save
                </button>
              </div>
            </form>
          </div>
        )}
      </SwipeableBottomSheet>

      {/* =====================================================================
          "HOW & WHY IT WORKS" EDUCATIONAL GUIDE MODAL
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        maxWidthClass="sm:max-w-2xl"
        zIndexClass="z-[95]"
        variant="overview"
      >
        <div className="p-5 sm:p-6 max-h-[85vh] overflow-y-auto custom-scrollbar space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-velaza-100 dark:border-neutral-800">
            <div className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600" />
              <h3 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
                How &amp; Why the Sequential Pipeline Works Under the Hood
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsGuideOpen(false)}
              className="p-1.5 rounded-xl text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-velaza-700 dark:text-slate-300">
            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
              <h4 className="font-bold text-sm text-emerald-900 dark:text-emerald-300 mb-1">
                1. Member Giving &amp; Income Pipeline (Green Flow)
              </h4>
              <p>
                <strong>Pipeline:</strong> Member ➔ Payment Method (Cash or UPI) &amp; Income Category (<em>Tithe</em>, <em>Offering</em>) ➔ Budget Check (if linked) ➔ Church Fund ➔ Physical Cash Safe (for Cash) or Designated Bank A/C (for UPI/Bank) ➔ Reconciliation.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50">
              <h4 className="font-bold text-sm text-red-900 dark:text-red-300 mb-1">
                2. Expense &amp; Budget Check Pipeline (Red &amp; Violet Flow)
              </h4>
              <p>
                <strong>Pipeline:</strong> Payee / Vendor ➔ Payment Method &amp; Expense Category (<em>Salary</em>, <em>Utilities</em>) ➔ Budget Check (tracks % spent against target) ➔ Deducted from Church Fund ➔ Withdrawn from Cash Safe or Bank Account ➔ Reconciliation.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50">
              <h4 className="font-bold text-sm text-blue-900 dark:text-blue-300 mb-1">
                3. Why Cash Routes to Cash Safe while UPI/Bank Routes to Bank A/C
              </h4>
              <p>
                Even when two offerings belong to the same Church Fund, physical <strong>Cash</strong> notes sit inside your <strong>Physical Cash Safe (Cash in Hand)</strong> until deposited at the bank, whereas digital payments (<strong>UPI, Bank Transfer, Check</strong>) settle directly into the Fund&apos;s <strong>Designated Bank Account</strong>.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-velaza-100/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700">
              <h4 className="font-bold text-sm text-velaza-900 dark:text-white mb-1">
                4. Smooth Drag-to-Connect Wiring
              </h4>
              <p>
                Press and drag from any right-side output port dot (<strong>o</strong>) on a Category, Budget, Fund, or Payment Method to any compatible left-side input port dot (<strong>o</strong>). The curved wire will magnetically snap into place and ask for confirmation before saving.
              </p>
            </div>
          </div>
        </div>
      </SwipeableBottomSheet>

      {/* =====================================================================
          LAYOUT PRESETS & SNAPSHOT DRAWER
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={isPresetsOpen}
        onClose={() => setIsPresetsOpen(false)}
        maxWidthClass="sm:max-w-lg"
        zIndexClass="z-[95]"
        variant="overview"
      >
        <div className="p-5 sm:p-6 max-h-[85vh] overflow-y-auto custom-scrollbar space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-velaza-100 dark:border-neutral-800">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-600" />
              <div>
                <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                  Layout Presets &amp; Screenshot
                </h3>
                <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                  Save your current node arrangement as a preset or export an image
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsPresetsOpen(false)}
              className="p-1.5 rounded-xl text-velaza-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 space-y-2.5">
            <label className="block text-[10px] font-bold text-velaza-500 dark:text-slate-400 uppercase">
              Save Current Canvas Arrangement as Preset
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={presetNameInput}
                onChange={e => setPresetNameInput(e.target.value)}
                placeholder="e.g., My Custom Church Layout..."
                className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleSavePreset}
                className="px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold whitespace-nowrap"
              >
                Save Preset
              </button>
            </div>
            <button
              type="button"
              onClick={handleDownloadSnapshotPng}
              className="w-full py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-slate-200 flex items-center justify-center gap-1.5 hover:bg-velaza-100"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Layout Screenshot (PNG)</span>
            </button>
          </div>

          <div className="space-y-2.5">
            <p className="text-[10px] font-bold text-velaza-400 uppercase tracking-wider">
              Available Presets
            </p>

            <div className="p-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-velaza-900 dark:text-white">
                  Default 6-Stage Sequential Pipeline
                </p>
                <p className="text-[10px] text-velaza-500">
                  Member/Payee ➔ Method &amp; Category ➔ Budget ➔ Fund ➔ Safe/Bank ➔ Reconciliation
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleApplyPreset({
                    id: 'default',
                    name: 'Default 6-Stage Sequential Pipeline',
                    createdAt: '',
                    positions: DEFAULT_NODE_POSITIONS,
                    zoom: 0.62,
                    pan: { x: 16, y: 14 },
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-white"
              >
                Restore
              </button>
            </div>

            {savedPresets.map(p => (
              <div
                key={p.id}
                className="p-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <svg
                    viewBox="0 0 2300 1200"
                    className="w-16 h-10 rounded-lg bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 shrink-0"
                  >
                    {(Object.keys(p.positions) as NodeCardId[]).map(k => {
                      const pos = p.positions[k];
                      return (
                        <rect
                          key={k}
                          x={pos.x}
                          y={pos.y}
                          width={240}
                          height={140}
                          rx={24}
                          fill="#10B981"
                          fillOpacity={0.7}
                        />
                      );
                    })}
                  </svg>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                      {p.name}
                    </p>
                    <p className="text-[10px] text-velaza-500">
                      Saved {p.createdAt} · Zoom {Math.round(p.zoom * 100)}%
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(p)}
                    className="px-3 py-1.5 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePreset(p.id)}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </SwipeableBottomSheet>

      {/* =====================================================================
          DOUBLE-CHECK CONFIRMATION MODAL (FOR ALL ADD, EDIT, DELETE & WIRE CHANGES)
      ===================================================================== */}
      <SwipeableBottomSheet
        isOpen={Boolean(pendingConfirm)}
        onClose={() => setPendingConfirm(null)}
        maxWidthClass="sm:max-w-sm"
        zIndexClass="z-[100]"
        variant="overview"
      >
        {pendingConfirm && (
          <div className="p-5 text-center space-y-4">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
                pendingConfirm.isDanger
                  ? 'bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400'
                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                {pendingConfirm.title}
              </h3>
              <p className="text-xs text-velaza-500 dark:text-slate-400 mt-1 leading-relaxed">
                {pendingConfirm.description}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="flex-1 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = pendingConfirm.onConfirm;
                  setPendingConfirm(null);
                  await action();
                }}
                className={`flex-1 py-2.5 rounded-xl text-white text-xs font-bold ${
                  pendingConfirm.isDanger
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900'
                }`}
              >
                {pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </SwipeableBottomSheet>
    </div>
  );
};

export default WorkflowDiagram;
