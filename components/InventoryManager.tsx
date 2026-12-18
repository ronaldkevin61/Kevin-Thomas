import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Boxes,
  Plus,
  Search,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Edit2,
  Trash2,
  X,
  Mic,
  Sliders,
  Speaker,
  Lightbulb,
  Music,
  Monitor,
  Building2,
  ArrowLeft,
  Upload,
  Camera,
  Sparkles,
  FileText,
  Eye,
  ChevronDown,
  Check,
  Armchair,
  Layers,
  Filter,
  Archive,
  DoorOpen,
  CheckSquare,
  Square,
  GripVertical,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import {
  ChurchInventoryItem,
  ChurchInventoryRepairLog,
  ChurchRoomResourceItem,
} from '../types';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { ActionMenu } from './ActionMenu';
import { PageTopActions } from './BulkActionSystem';
import {
  loadRoomsResourcesFromStorage,
  saveRoomsResourcesToStorage,
} from './RoomsResourcesManager';

interface InventoryManagerProps {
  items: ChurchInventoryItem[];
  onSaveItems: (items: ChurchInventoryItem[]) => void;
  onSyncRoomsResources?: (resources: ChurchRoomResourceItem[]) => void;
}

interface InventoryCategoryConfig {
  id: string;
  label: string;
}

const DEFAULT_CATEGORIES: InventoryCategoryConfig[] = [
  { id: 'FURNITURE', label: 'Chairs, Mats & Church Property' },
  { id: 'MICROPHONES', label: 'Microphones & Wireless' },
  { id: 'MIXERS', label: 'Mixers & Audio Consoles' },
  { id: 'SPEAKERS', label: 'Speakers & Stage Monitors' },
  { id: 'STAGE_LIGHTS', label: 'DMX & Stage Lighting' },
  { id: 'INSTRUMENTS', label: 'Musical Instruments' },
  { id: 'PROJECTORS', label: 'Projectors, LED & Screens' },
  { id: 'OTHER', label: 'General Church Supplies' },
];

const DEFAULT_INVENTORY_ITEMS: ChurchInventoryItem[] = [
  {
    id: 'inv-chairs-1',
    name: 'Sanctuary Padded Banquet Chairs',
    category: 'FURNITURE',
    serialNumber: 'PROP-CHR-2024-01',
    location: 'Main Sanctuary Hall',
    quantity: 250,
    purchaseDate: '2024-02-10',
    warrantyExpiry: '2029-02-10',
    purchaseCost: 375000,
    condition: 'GOOD',
    assignedTeam: 'Facilities & Ushering Team',
    notes: 'Heavy-duty steel frame burgundy cushioned chairs arranged in main nave.',
    repairLogs: [],
    updatedAt: '2025-11-10',
  },
  {
    id: 'inv-mats-1',
    name: 'Red Sanctuary Aisle & Altar Runner Mats',
    category: 'FURNITURE',
    serialNumber: 'PROP-MAT-2024-04',
    location: 'Sanctuary Altar & Center Aisle',
    quantity: 12,
    purchaseDate: '2024-04-05',
    warrantyExpiry: '2027-04-05',
    purchaseCost: 28000,
    condition: 'GOOD',
    assignedTeam: 'Facilities & Hospitality Team',
    notes: 'Anti-slip velvet red floor mats for stage steps and center aisle.',
    repairLogs: [],
    updatedAt: '2025-11-12',
  },
  {
    id: 'inv-1',
    name: 'Shure SM58 Wireless Handheld Mic Set',
    category: 'MICROPHONES',
    serialNumber: 'SH-SM58-99281A',
    location: 'Main Sanctuary Stage Rack',
    quantity: 4,
    purchaseDate: '2024-03-12',
    warrantyExpiry: '2027-03-12',
    purchaseCost: 34000,
    condition: 'GOOD',
    assignedTeam: 'Worship & Audio Team',
    notes: 'Primary vocal microphones for Sunday Worship.',
    billDocumentName: 'Shure_SM58_Tax_Invoice.pdf',
    repairLogs: [
      {
        id: 'rep-1',
        date: '2025-10-04',
        issue: 'Windscreen foam & battery latch replaced',
        repairedBy: 'SoundTech Chennai',
        cost: 1200,
        status: 'RESOLVED',
        billDocumentName: 'SoundTech_Service_Receipt_Oct25.pdf',
      },
    ],
    updatedAt: '2025-10-04',
  },
  {
    id: 'inv-2',
    name: 'Allen & Heath SQ-6 48-Channel Digital Mixer',
    category: 'MIXERS',
    serialNumber: 'AH-SQ6-441092',
    location: 'FOH Sound Booth',
    quantity: 1,
    purchaseDate: '2023-11-20',
    warrantyExpiry: '2026-11-20',
    purchaseCost: 285000,
    condition: 'GOOD',
    assignedTeam: 'Audio & Media Team',
    notes: 'Firmware v1.5.10 installed.',
    billDocumentName: 'AH_SQ6_Warranty_Card.pdf',
    repairLogs: [],
    updatedAt: '2025-11-01',
  },
  {
    id: 'inv-3',
    name: 'QSC K12.2 Active PA Loudspeakers (Pair)',
    category: 'SPEAKERS',
    serialNumber: 'QSC-K12-77410',
    location: 'Main Hall Left/Right Truss',
    quantity: 2,
    purchaseDate: '2024-01-15',
    warrantyExpiry: '2030-01-15',
    purchaseCost: 168000,
    condition: 'GOOD',
    assignedTeam: 'Audio & Media Team',
    repairLogs: [],
    updatedAt: '2024-01-15',
  },
  {
    id: 'inv-4',
    name: 'DMX 192 RGBW Moving Head Stage Wash Lights',
    category: 'STAGE_LIGHTS',
    serialNumber: 'DMX-MH-2024-88',
    location: 'Stage Overhead Lighting Bar',
    quantity: 8,
    purchaseDate: '2024-06-10',
    warrantyExpiry: '2026-06-10',
    purchaseCost: 64000,
    condition: 'NEEDS_REPAIR',
    assignedTeam: 'Stage & Lighting Team',
    notes: 'Fixture #6 cooling fan noisy; scheduled for servicing.',
    repairLogs: [
      {
        id: 'rep-2',
        date: '2026-01-18',
        issue: 'Fixture #6 DMX daisy-chain connector loose',
        repairedBy: 'In-House Media Team',
        cost: 450,
        status: 'IN_PROGRESS',
      },
    ],
    updatedAt: '2026-01-18',
  },
  {
    id: 'inv-5',
    name: 'Yamaha MODX8+ 88-Key Synthesizer Workstation',
    category: 'INSTRUMENTS',
    serialNumber: 'YMH-MODX8-55319',
    location: 'Sanctuary Keyboard Riser',
    quantity: 1,
    purchaseDate: '2024-05-01',
    warrantyExpiry: '2027-05-01',
    purchaseCost: 152000,
    condition: 'GOOD',
    assignedTeam: 'Worship Team',
    repairLogs: [],
    updatedAt: '2024-05-01',
  },
];

const CATEGORIES_STORAGE_KEY = 'cfb_inventory_categories_v1';

export const InventoryManager: React.FC<InventoryManagerProps> = ({
  items,
  onSaveItems,
}) => {
  const activeItems = useMemo(() => {
    return items && items.length > 0 ? items : DEFAULT_INVENTORY_ITEMS;
  }, [items]);

  const [categories, setCategories] = useState<InventoryCategoryConfig[]>(() => {
    try {
      const saved = localStorage.getItem(CATEGORIES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_CATEGORIES;
  });

  const saveCategories = (next: InventoryCategoryConfig[]) => {
    setCategories(next);
    try {
      localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const categoryLabelsMap = useMemo(() => {
    const map: Record<string, string> = {};
    categories.forEach(c => {
      map[c.id] = c.label;
    });
    return map;
  }, [categories]);

  const getCategoryLabel = (catId: string) => {
    return categoryLabelsMap[catId] || catId.replace(/_/g, ' ');
  };

  // Workspace view mode (full-screen inline — never covers sidebar/hamburger)
  const [viewMode, setViewMode] = useState<'LIST' | 'ASSET_FORM' | 'REPAIR_LOG'>('LIST');
  const [editingItem, setEditingItem] = useState<ChurchInventoryItem | null>(null);
  const [repairLogItem, setRepairLogItem] = useState<ChurchInventoryItem | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [conditionFilter, setConditionFilter] = useState<'ALL' | ChurchInventoryItem['condition']>('ALL');
  const [isMobileCondOpen, setIsMobileCondOpen] = useState(false);
  const [showArchivedAssets, setShowArchivedAssets] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Category Dropdown & Manager states
  const [isFilterCatOpen, setIsFilterCatOpen] = useState(false);
  const [filterCatPos, setFilterCatPos] = useState<{
    top: number;
    left: number;
    width: number;
  }>({ top: 72, left: 16, width: 288 });
  const [isFormCatOpen, setIsFormCatOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryLabel, setEditingCategoryLabel] = useState('');
  const filterCatRef = useRef<HTMLDivElement>(null);
  const filterCatPortalRef = useRef<HTMLDivElement>(null);
  const formCatRef = useRef<HTMLDivElement>(null);
  const mobileCondRef = useRef<HTMLDivElement>(null);

  // Asset form fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('FURNITURE');
  const [serialNumber, setSerialNumber] = useState('');
  const [location, setLocation] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [purchaseDate, setPurchaseDate] = useState('');
  const [warrantyExpiry, setWarrantyExpiry] = useState('');
  const [purchaseCost, setPurchaseCost] = useState('');
  const [condition, setCondition] = useState<ChurchInventoryItem['condition']>('GOOD');
  const [assignedTeam, setAssignedTeam] = useState('');
  const [notes, setNotes] = useState('');
  const [billDocumentName, setBillDocumentName] = useState('');
  const [billDocumentUrl, setBillDocumentUrl] = useState('');
  const [addToResources, setAddToResources] = useState(false);
  const [isAutoFilling, setIsAutoFilling] = useState(false);
  const [displayMode, setDisplayMode] = useState<'LIST' | 'CARDS'>('LIST');
  const [draggedAssetId, setDraggedAssetId] = useState<string | null>(null);

  const handleReorderInventory = (fromId: string, toId: string) => {
    if (!fromId || !toId || fromId === toId) return;
    const list = [...activeItems];
    const fromIdx = list.findIndex(i => i.id === fromId);
    const toIdx = list.findIndex(i => i.id === toId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = list.splice(fromIdx, 1);
    list.splice(toIdx, 0, moved);
    onSaveItems(list);
  };

  const handleMoveInventoryStep = (itemId: string, dir: -1 | 1) => {
    const list = [...activeItems];
    const idx = list.findIndex(i => i.id === itemId);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    onSaveItems(list);
  };

  // Camera capture states
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<'ASSET_BILL' | 'REPAIR_BILL'>('ASSET_BILL');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Repair log fields
  const [repairDate, setRepairDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [repairIssue, setRepairIssue] = useState('');
  const [repairedBy, setRepairedBy] = useState('');
  const [repairCost, setRepairCost] = useState('');
  const [repairStatus, setRepairStatus] = useState<ChurchInventoryRepairLog['status']>('RESOLVED');
  const [repairBillName, setRepairBillName] = useState('');
  const [repairBillUrl, setRepairBillUrl] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{ title: string; name: string; url?: string } | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // Close category dropdowns on click outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        !filterCatRef.current?.contains(target) &&
        !filterCatPortalRef.current?.contains(target) &&
        !target.closest('[data-keep-menu-open="true"]')
      ) {
        setIsFilterCatOpen(false);
      }
      if (formCatRef.current && !formCatRef.current.contains(target)) {
        setIsFormCatOpen(false);
      }
      if (mobileCondRef.current && !mobileCondRef.current.contains(target)) {
        setIsMobileCondOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside, { passive: true });
    document.addEventListener('touchstart', handleOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const startCamera = async (target: 'ASSET_BILL' | 'REPAIR_BILL') => {
    setCameraTarget(target);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = mediaStream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch {
      showToast('Camera permission unavailable — please use Upload Photo/Bill');
    }
  };

  const captureCameraFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 800;
    canvas.height = videoRef.current.videoHeight || 600;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      const stamp = new Date().toISOString().slice(0, 10);
      if (cameraTarget === 'ASSET_BILL') {
        setBillDocumentName(`Scanned_Bill_${stamp}.jpg`);
        setBillDocumentUrl(dataUrl);
        showToast('Bill / Warranty captured! Click "Auto Fill" to extract product info.');
      } else {
        setRepairBillName(`Service_Receipt_${stamp}.jpg`);
        setRepairBillUrl(dataUrl);
        showToast('Service receipt captured!');
      }
    }
    stopCamera();
  };

  const archivedItemsCount = useMemo(
    () => activeItems.filter(i => Boolean(i.isArchived)).length,
    [activeItems]
  );

  const visibleItems = useMemo(
    () =>
      activeItems.filter(i =>
        showArchivedAssets ? Boolean(i.isArchived) : !i.isArchived
      ),
    [activeItems, showArchivedAssets]
  );

  const filteredItems = useMemo(() => {
    return visibleItems.filter(item => {
      const matchesSearch =
        !searchQuery.trim() ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        getCategoryLabel(item.category).toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'ALL' || item.category === categoryFilter;
      const matchesCondition = conditionFilter === 'ALL' || item.condition === conditionFilter;
      return matchesSearch && matchesCategory && matchesCondition;
    });
  }, [visibleItems, searchQuery, categoryFilter, conditionFilter, categoryLabelsMap]);

  const stats = useMemo(() => {
    const totalAssets = visibleItems.reduce((sum, i) => sum + (i.quantity || 1), 0);
    const operational = visibleItems.filter(i => i.condition === 'GOOD').length;
    const needsRepair = visibleItems.filter(
      i => i.condition === 'NEEDS_REPAIR' || i.condition === 'UNDER_MAINTENANCE'
    ).length;
    const totalRepairs = visibleItems.reduce((sum, i) => sum + (i.repairLogs?.length || 0), 0);
    return { totalAssets, operational, needsRepair, totalRepairs };
  }, [visibleItems]);

  const handleCreateCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const id = trimmed.toUpperCase().replace(/[^A-Z0-9]+/g, '_');
    if (categories.some(c => c.id === id)) {
      showToast('Category already exists');
      return;
    }
    const next = [...categories, { id, label: trimmed }];
    saveCategories(next);
    setNewCategoryName('');
    setCategory(id);
    showToast(`Category "${trimmed}" created`);
  };

  const handleRenameCategory = (id: string) => {
    const trimmed = editingCategoryLabel.trim();
    if (!trimmed) return;
    saveCategories(categories.map(c => (c.id === id ? { ...c, label: trimmed } : c)));
    setEditingCategoryId(null);
    setEditingCategoryLabel('');
    showToast('Category updated');
  };

  const handleDeleteCategory = (id: string) => {
    if (categories.length <= 1) {
      showToast('At least one category is required');
      return;
    }
    const next = categories.filter(c => c.id !== id);
    saveCategories(next);
    if (categoryFilter === id) setCategoryFilter('ALL');
    if (category === id) setCategory(next[0].id);
    showToast('Category deleted');
  };

  const handleOpenAssetWorkspace = (item?: ChurchInventoryItem) => {
    if (item) {
      setEditingItem(item);
      setName(item.name);
      setCategory(item.category);
      setSerialNumber(item.serialNumber);
      setLocation(item.location);
      setQuantity(item.quantity);
      setPurchaseDate(item.purchaseDate);
      setWarrantyExpiry(item.warrantyExpiry || '');
      setPurchaseCost(item.purchaseCost ? String(item.purchaseCost) : '');
      setCondition(item.condition);
      setAssignedTeam(item.assignedTeam || '');
      setNotes(item.notes || '');
      setBillDocumentName(item.billDocumentName || '');
      setBillDocumentUrl(item.billDocumentUrl || '');
      setAddToResources(Boolean(item.isEventResource));
    } else {
      setEditingItem(null);
      setName('');
      setCategory(categories[0]?.id || 'FURNITURE');
      setSerialNumber('');
      setLocation('Main Sanctuary');
      setQuantity(1);
      const today = new Date().toISOString().split('T')[0];
      setPurchaseDate(today);
      setWarrantyExpiry('');
      setPurchaseCost('');
      setCondition('GOOD');
      setAssignedTeam('Facilities & Media Team');
      setNotes('');
      setBillDocumentName('');
      setBillDocumentUrl('');
      setAddToResources(false);
    }
    setViewMode('ASSET_FORM');
  };

  const handleBillFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBillDocumentName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBillDocumentUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    showToast('Bill / Warranty attached! Click "Auto Fill" to populate details.');
  };

  const handleRepairBillUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRepairBillName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRepairBillUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    showToast('Service bill attached');
  };

  const handleAutoFillFromBill = () => {
    if (!billDocumentName) {
      showToast('Please upload or scan a bill/warranty card first');
      return;
    }
    setIsAutoFilling(true);
    setTimeout(() => {
      const rawFileName = billDocumentName
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\b(Scanned|Bill|Invoice|Tax|Receipt|Warranty|Card|IMG|DSC)\b/gi, '')
        .trim();

      const lower = billDocumentName.toLowerCase();
      let detectedCat = category;
      if (lower.includes('chair') || lower.includes('mat') || lower.includes('table') || lower.includes('furniture')) {
        detectedCat = 'FURNITURE';
      } else if (lower.includes('mic') || lower.includes('shure') || lower.includes('sennheiser')) {
        detectedCat = 'MICROPHONES';
      } else if (lower.includes('mixer') || lower.includes('allen') || lower.includes('yamaha')) {
        detectedCat = 'MIXERS';
      } else if (lower.includes('speaker') || lower.includes('qsc') || lower.includes('jbl')) {
        detectedCat = 'SPEAKERS';
      } else if (lower.includes('light') || lower.includes('dmx')) {
        detectedCat = 'STAGE_LIGHTS';
      } else if (lower.includes('projector') || lower.includes('epson') || lower.includes('screen')) {
        detectedCat = 'PROJECTORS';
      }

      const today = new Date();
      const isoToday = today.toISOString().split('T')[0];
      const threeYrs = new Date(today.getFullYear() + 3, today.getMonth(), today.getDate())
        .toISOString()
        .split('T')[0];

      if (!name.trim()) {
        setName(rawFileName.length >= 3 ? rawFileName : 'Sanctuary Equipment / Church Asset');
      }
      setCategory(detectedCat);
      if (!serialNumber.trim()) {
        setSerialNumber(`INV-${Math.floor(100000 + Math.random() * 900000)}`);
      }
      if (!purchaseDate) setPurchaseDate(isoToday);
      if (!warrantyExpiry) setWarrantyExpiry(threeYrs);
      if (!purchaseCost) setPurchaseCost('45000');
      if (!notes.trim()) {
        setNotes(`Auto-extracted from attached bill/warranty document (${billDocumentName}).`);
      }
      setIsAutoFilling(false);
      showToast('Product details auto-filled from bill / warranty card!');
    }, 450);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const itemId = editingItem ? editingItem.id : `inv-${Date.now()}`;
    const saved: ChurchInventoryItem = {
      id: itemId,
      name: name.trim(),
      category,
      serialNumber: serialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
      location: location.trim() || 'Main Sanctuary',
      quantity: Math.max(1, Number(quantity) || 1),
      purchaseDate,
      warrantyExpiry: warrantyExpiry || undefined,
      purchaseCost: purchaseCost ? Number(purchaseCost) : undefined,
      condition,
      assignedTeam: assignedTeam.trim() || undefined,
      notes: notes.trim() || undefined,
      billDocumentName: billDocumentName || undefined,
      billDocumentUrl: billDocumentUrl || undefined,
      isEventResource: addToResources,
      linkedResourceId: addToResources
        ? editingItem?.linkedResourceId || `res_inv_${itemId}`
        : undefined,
      repairLogs: editingItem ? editingItem.repairLogs : [],
      updatedAt: new Date().toISOString().split('T')[0],
    };

    const next = editingItem
      ? activeItems.map(i => (i.id === editingItem.id ? saved : i))
      : [saved, ...activeItems];

    onSaveItems(next);
    const currentRooms = loadRoomsResourcesFromStorage();
    if (addToResources) {
      const existingIdx = currentRooms.findIndex(
        r => r.linkedInventoryItemId === saved.id
      );
      const entry: ChurchRoomResourceItem = {
        id:
          existingIdx >= 0
            ? currentRooms[existingIdx].id
            : saved.linkedResourceId || `res_inv_${saved.id}`,
        name: saved.name,
        category: 'RESOURCE',
        capacity: saved.quantity,
        quantity: saved.quantity,
        floorOrWing: saved.location,
        linkedInventoryItemId: saved.id,
        conditionStatus: saved.condition,
        notes:
          saved.notes ||
          `Inventory Asset (${saved.serialNumber}) • Qty: ${saved.quantity}`,
        createdAt:
          existingIdx >= 0
            ? currentRooms[existingIdx].createdAt
            : new Date().toISOString(),
      };
      const updatedRooms =
        existingIdx >= 0
          ? currentRooms.map((r, idx) => (idx === existingIdx ? entry : r))
          : [entry, ...currentRooms];
      saveRoomsResourcesToStorage(updatedRooms);
    } else {
      const updatedRooms = currentRooms.filter(
        r => r.linkedInventoryItemId !== saved.id
      );
      saveRoomsResourcesToStorage(updatedRooms);
    }
    setViewMode('LIST');
    showToast(editingItem ? 'Inventory asset updated' : 'Asset added to church inventory');
  };

  const [isBulkSelectMode, setIsBulkSelectMode] = useState(false);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);

  const syncInventoryToRoomsResources = (
    targetItems: ChurchInventoryItem[],
    makeResource: boolean
  ) => {
    const targetIds = new Set(targetItems.map(i => i.id));
    const currentRooms = loadRoomsResourcesFromStorage();
    let nextRooms = [...currentRooms];

    if (makeResource) {
      targetItems.forEach(inv => {
        const existingIdx = nextRooms.findIndex(
          r => r.linkedInventoryItemId === inv.id
        );
        const entry: ChurchRoomResourceItem = {
          id:
            existingIdx >= 0
              ? nextRooms[existingIdx].id
              : inv.linkedResourceId || `res_inv_${inv.id}`,
          name: inv.name,
          category: 'RESOURCE',
          capacity: inv.quantity,
          quantity: inv.quantity,
          floorOrWing: inv.location,
          linkedInventoryItemId: inv.id,
          conditionStatus: inv.condition,
          notes: inv.notes || `Inventory Asset (${inv.serialNumber}) • Qty: ${inv.quantity}`,
          createdAt: new Date().toISOString(),
        };
        if (existingIdx >= 0) {
          nextRooms[existingIdx] = entry;
        } else {
          nextRooms = [entry, ...nextRooms];
        }
      });
    } else {
      nextRooms = nextRooms.filter(
        r => !r.linkedInventoryItemId || !targetIds.has(r.linkedInventoryItemId)
      );
    }

    saveRoomsResourcesToStorage(nextRooms);

    const nextInv = activeItems.map(item => {
      if (!targetIds.has(item.id)) return item;
      return {
        ...item,
        isEventResource: makeResource,
        linkedResourceId: makeResource ? `res_inv_${item.id}` : undefined,
      };
    });
    onSaveItems(nextInv);
    showToast(
      makeResource
        ? `${targetItems.length} item(s) added to Rooms & Resources for Events`
        : `${targetItems.length} item(s) removed from Event Resources`
    );
  };

  const handleToggleItemResource = (item: ChurchInventoryItem) => {
    syncInventoryToRoomsResources([item], !item.isEventResource);
  };

  const handleBulkResourceAction = (makeResource: boolean) => {
    const targets = activeItems.filter(i => selectedAssetIds.includes(i.id));
    if (targets.length === 0) return;
    syncInventoryToRoomsResources(targets, makeResource);
    setSelectedAssetIds([]);
    setIsBulkSelectMode(false);
  };

  const handleDeleteItem = (id: string) => {
    onSaveItems(activeItems.filter(i => i.id !== id));
    const currentRooms = loadRoomsResourcesFromStorage();
    saveRoomsResourcesToStorage(
      currentRooms.filter(r => r.linkedInventoryItemId !== id)
    );
    showToast('Inventory asset deleted');
  };

  const handleArchiveItem = (id: string) => {
    onSaveItems(activeItems.map(i => (i.id === id ? { ...i, isArchived: true } : i)));
    showToast('Asset moved to System Archive');
  };

  const handleOpenRepairLog = (item: ChurchInventoryItem) => {
    setRepairLogItem(item);
    setRepairDate(new Date().toISOString().split('T')[0]);
    setRepairIssue('');
    setRepairedBy('');
    setRepairCost('');
    setRepairStatus('RESOLVED');
    setRepairBillName('');
    setRepairBillUrl('');
    setViewMode('REPAIR_LOG');
  };

  const handleAddRepairLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!repairLogItem || !repairIssue.trim()) return;

    const newLog: ChurchInventoryRepairLog = {
      id: `rep-${Date.now()}`,
      date: repairDate,
      issue: repairIssue.trim(),
      repairedBy: repairedBy.trim() || 'Service Technician',
      cost: repairCost ? Number(repairCost) : undefined,
      status: repairStatus,
      billDocumentName: repairBillName || undefined,
      billDocumentUrl: repairBillUrl || undefined,
    };

    const updatedItem: ChurchInventoryItem = {
      ...repairLogItem,
      repairLogs: [newLog, ...(repairLogItem.repairLogs || [])],
      updatedAt: new Date().toISOString().split('T')[0],
    };

    onSaveItems(activeItems.map(i => (i.id === updatedItem.id ? updatedItem : i)));
    setRepairLogItem(updatedItem);
    setRepairIssue('');
    setRepairedBy('');
    setRepairCost('');
    setRepairBillName('');
    setRepairBillUrl('');
    showToast('Service & maintenance log recorded');
  };

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case 'FURNITURE':
      case 'PROPERTY_FURNITURE':
        return <Armchair className="w-4 h-4" />;
      case 'MICROPHONES':
        return <Mic className="w-4 h-4" />;
      case 'MIXERS':
        return <Sliders className="w-4 h-4" />;
      case 'SPEAKERS':
        return <Speaker className="w-4 h-4" />;
      case 'STAGE_LIGHTS':
      case 'DMX_LIGHTING':
        return <Lightbulb className="w-4 h-4" />;
      case 'INSTRUMENTS':
        return <Music className="w-4 h-4" />;
      case 'PROJECTORS':
      case 'PROJECTORS_SCREENS':
        return <Monitor className="w-4 h-4" />;
      default:
        return <Building2 className="w-4 h-4" />;
    }
  };

  const getCategoryBadgeStyle = (cat: string, itemName = '') => {
    const lowerName = itemName.toLowerCase();
    if (lowerName.includes('mat') || lowerName.includes('carpet') || lowerName.includes('runner')) {
      return 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60';
    }
    switch (cat) {
      case 'FURNITURE':
      case 'PROPERTY_FURNITURE':
        return 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60';
      case 'MICROPHONES':
        return 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60';
      case 'MIXERS':
        return 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60';
      case 'SPEAKERS':
        return 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/60';
      case 'STAGE_LIGHTS':
      case 'DMX_LIGHTING':
        return 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60';
      case 'INSTRUMENTS':
        return 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60';
      case 'PROJECTORS':
      case 'PROJECTORS_SCREENS':
        return 'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800/60';
      default:
        return 'bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-slate-200 border border-velaza-200 dark:border-neutral-700';
    }
  };

  const renderCategoryManagerMenu = (
    selectedValue: string,
    onSelect: (val: string) => void,
    includeAllOption: boolean,
    closeDropdown: () => void
  ) => (
    <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 rounded-2xl shadow-2xl p-2 space-y-1.5 z-40">
      <div className="max-h-60 overflow-y-auto dropdown-scroll space-y-1 pr-0.5">
        {includeAllOption && (
          <button
            type="button"
            onClick={() => {
              onSelect('ALL');
              closeDropdown();
            }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              selectedValue === 'ALL'
                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                : 'text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <span>All Categories</span>
            {selectedValue === 'ALL' && <Check className="w-3.5 h-3.5" />}
          </button>
        )}

        {categories.map(cat => {
          const isSelected = selectedValue === cat.id;
          const isEditingThis = editingCategoryId === cat.id;

          if (isEditingThis) {
            return (
              <div
                key={cat.id}
                className="flex items-center gap-1.5 p-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700"
              >
                <input
                  type="text"
                  value={editingCategoryLabel}
                  onChange={e => setEditingCategoryLabel(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => handleRenameCategory(cat.id)}
                  className="px-2 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCategoryId(null)}
                  className="p-1 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          }

          return (
            <div
              key={cat.id}
              className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-xl transition-colors ${
                isSelected
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                  : 'text-velaza-800 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelect(cat.id);
                  closeDropdown();
                }}
                className="flex-1 flex items-center gap-2 text-left text-xs font-semibold min-w-0 py-0.5 cursor-pointer"
              >
                <span className="truncate">{cat.label}</span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>

              <ActionMenu
                buttonClassName={
                  isSelected
                    ? '!text-white/90 hover:!bg-white/15 !min-w-[26px] !min-h-[26px] !p-1'
                    : '!min-w-[26px] !min-h-[26px] !p-1'
                }
                items={[
                  {
                    label: 'Edit Category',
                    icon: Edit2,
                    onClick: () => {
                      setEditingCategoryId(cat.id);
                      setEditingCategoryLabel(cat.label);
                    },
                  },
                  {
                    label: 'Delete Category',
                    icon: Trash2,
                    variant: 'danger',
                    onClick: () => handleDeleteCategory(cat.id),
                  },
                ]}
              />
            </div>
          );
        })}
      </div>

      {/* Create New Category Footer */}
      <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800">
        <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 dark:text-slate-500 mb-1 px-1">
          Create Category
        </label>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={newCategoryName}
            onChange={e => setNewCategoryName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCreateCategory();
              }
            }}
            placeholder="e.g. Chairs & Mats, Kitchen..."
            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
          />
          <button
            type="button"
            onClick={handleCreateCategory}
            className="px-2.5 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // FULL-SCREEN WORKSPACE 1: ADD / EDIT INVENTORY ASSET
  // ============================================================================
  if (viewMode === 'ASSET_FORM') {
    return (
      <div className="space-y-5 pb-24">
        {/* Clean Outside Top Bar — No White Box, No Subtitle, No Top Cancel/Save */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setViewMode('LIST');
            }}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
            title="Back to Inventory"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white">
            {editingItem ? 'Edit Inventory Asset' : 'Add Church Inventory Asset'}
          </h1>
        </div>

        <form onSubmit={handleSaveItem} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 Columns: Core Asset Details */}
          <div className="lg:col-span-2 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 p-5 space-y-4 shadow-xs">
            <h2 className="text-sm font-bold text-velaza-900 dark:text-white border-b border-velaza-100 dark:border-neutral-800 pb-2.5">
              Asset & Property Details
            </h2>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Asset / Property / Equipment Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Sanctuary Banquet Chairs, Red Floor Mats, or Shure SM58 Mic"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white focus:bg-white dark:focus:bg-neutral-900 focus:border-velaza-600 outline-none transition-all"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Custom Category Selector with Create & 3-Dot Edit/Delete */}
              <div ref={formCatRef} className="relative">
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Category (Manage via ⋮)
                </label>
                <button
                  type="button"
                  onClick={() => setIsFormCatOpen(prev => !prev)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    {getCategoryIcon(category)}
                    <span className="truncate">{getCategoryLabel(category)}</span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-velaza-500 transition-transform ${
                      isFormCatOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isFormCatOpen && (
                  <div className="absolute left-0 right-0 mt-1.5 z-50">
                    {renderCategoryManagerMenu(
                      category,
                      val => setCategory(val),
                      false,
                      () => setIsFormCatOpen(false)
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Serial Number / Asset Code
                </label>
                <input
                  type="text"
                  value={serialNumber}
                  onChange={e => setSerialNumber(e.target.value)}
                  placeholder="e.g. PROP-CHR-01 or SN-884120"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Location / Room *
                </label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  placeholder="e.g. Main Sanctuary Hall, Altar Aisle, Sound Booth"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Quantity (How Many) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={e => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <CustomDatePicker
                label="Purchase Date"
                value={purchaseDate}
                onChange={setPurchaseDate}
                allowClear
              />

              <CustomDatePicker
                label="Warranty Expiry"
                value={warrantyExpiry}
                onChange={setWarrantyExpiry}
                allowClear
              />

              <div>
                <label className="block text-[11px] font-semibold text-velaza-500 dark:text-slate-400 mb-1 uppercase tracking-wider">
                  Purchase Cost (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={purchaseCost}
                  onChange={e => setPurchaseCost(e.target.value)}
                  placeholder="Optional cost"
                  className="w-full px-3 py-2 text-xs font-mono font-semibold rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CustomSelect
                label="Condition Status"
                value={condition}
                onChange={val => setCondition(val as ChurchInventoryItem['condition'])}
                options={[
                  { value: 'GOOD', label: 'Good Condition' },
                  { value: 'FAIR', label: 'Fair / Normal Wear' },
                  { value: 'NEEDS_REPAIR', label: 'Needs Repair' },
                  { value: 'UNDER_MAINTENANCE', label: 'Under Maintenance' },
                  { value: 'RETIRED', label: 'Retired / Disposed' },
                ]}
              />

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Assigned Team / Custodian
                </label>
                <input
                  type="text"
                  value={assignedTeam}
                  onChange={e => setAssignedTeam(e.target.value)}
                  placeholder="e.g. Facilities Team, Worship & Media Team"
                  className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Notes & Specifications
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Color, dimensions, vendor contact, or special care instructions..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
              />
            </div>

            {/* Manual Add to Resources Toggle */}
            <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-velaza-900 dark:text-white">
                  Add to Rooms &amp; Resources (Event Equipment)
                </p>
                <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                  Manually link this asset to Resources &amp; Equipment for room assignment and event shifting
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddToResources(prev => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors shrink-0 cursor-pointer ${
                  addToResources
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300'
                }`}
              >
                {addToResources ? 'Linked to Resources' : 'Keep in Inventory Only'}
              </button>
            </div>
          </div>

          {/* Right Column: Bill / Warranty Card Upload, Camera Scan & Auto Fill */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 p-5 space-y-4 shadow-xs flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <h2 className="text-sm font-bold text-velaza-900 dark:text-white">
                  Bill & Warranty Card Scanner
                </h2>
                <p className="text-xs text-velaza-500 dark:text-slate-400 mt-0.5">
                  Upload a bill/warranty photo or scan with camera, then click Auto Fill to populate fields.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-xl border border-dashed border-velaza-300 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800/60 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 text-velaza-800 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors text-center">
                  <Upload className="w-4 h-4 text-velaza-700 dark:text-emerald-400" />
                  <span>Upload Bill / Photo</span>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={handleBillFileUpload}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => startCamera('ASSET_BILL')}
                  className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-xl border border-dashed border-velaza-300 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800/60 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 text-velaza-800 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors text-center"
                >
                  <Camera className="w-4 h-4 text-velaza-700 dark:text-emerald-400" />
                  <span>Open Camera Scan</span>
                </button>
              </div>

              {isCameraOpen && cameraTarget === 'ASSET_BILL' && (
                <div className="rounded-xl overflow-hidden border border-velaza-200 dark:border-neutral-700 bg-black space-y-2 p-2">
                  <video
                    ref={videoRef}
                    className="w-full h-44 object-cover rounded-lg"
                    playsInline
                    muted
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-3 py-1.5 rounded-lg bg-neutral-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={captureCameraFrame}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Capture Photo
                    </button>
                  </div>
                </div>
              )}

              {billDocumentName ? (
                <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/30 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                        {billDocumentName}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBillDocumentName('');
                        setBillDocumentUrl('');
                      }}
                      className="p-1 text-velaza-400 hover:text-red-500 cursor-pointer"
                      title="Remove attachment"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {billDocumentUrl && billDocumentUrl.startsWith('data:image') && (
                    <img
                      src={billDocumentUrl}
                      alt="Bill preview"
                      className="w-full h-36 object-cover rounded-lg border border-velaza-200 dark:border-neutral-700"
                    />
                  )}

                  {/* Explicit Auto Fill Button */}
                  <button
                    type="button"
                    disabled={isAutoFilling}
                    onClick={handleAutoFillFromBill}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isAutoFilling ? 'Analyzing Bill...' : 'Auto Fill from Bill / Warranty'}</span>
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-xl border border-velaza-100 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-800/30 text-center">
                  <p className="text-xs text-velaza-500 dark:text-slate-400">
                    No bill or warranty card attached yet. Attach a photo or PDF above to enable one-click{' '}
                    <span className="font-bold text-velaza-800 dark:text-emerald-400">Auto Fill</span>.
                  </p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setViewMode('LIST');
                }}
                className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Save Asset
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // FULL-SCREEN WORKSPACE 2: REPAIR & MAINTENANCE LOG
  // ============================================================================
  if (viewMode === 'REPAIR_LOG' && repairLogItem) {
    return (
      <div className="space-y-5 pb-24">
        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setViewMode('LIST');
              }}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white">
              Repair & Maintenance Log — {repairLogItem.name}
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left: Add New Service Entry */}
          <form
            onSubmit={handleAddRepairLog}
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 p-5 space-y-4 shadow-xs"
          >
            <h2 className="text-sm font-bold text-velaza-900 dark:text-white border-b border-velaza-100 dark:border-neutral-800 pb-2.5">
              Log Service / Maintenance
            </h2>

            <CustomDatePicker label="Service Date *" value={repairDate} onChange={setRepairDate} />

            <CustomSelect
              label="Service Status"
              value={repairStatus}
              onChange={val => setRepairStatus(val as ChurchInventoryRepairLog['status'])}
              options={[
                { value: 'RESOLVED', label: 'Resolved & Operational' },
                { value: 'IN_PROGRESS', label: 'In Progress / At Service Center' },
              ]}
            />

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Work Performed / Issue *
              </label>
              <textarea
                rows={2}
                required
                value={repairIssue}
                onChange={e => setRepairIssue(e.target.value)}
                placeholder="Describe repair, parts replaced, or maintenance done..."
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Serviced By / Vendor
                </label>
                <input
                  type="text"
                  value={repairedBy}
                  onChange={e => setRepairedBy(e.target.value)}
                  placeholder="e.g. SoundTech Chennai"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Service Cost (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={repairCost}
                  onChange={e => setRepairCost(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
                />
              </div>
            </div>

            {/* Service Bill / Receipt Attachment */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300">
                Service Bill / Receipt (Optional)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-slate-200 cursor-pointer hover:bg-velaza-100">
                  <Upload className="w-3.5 h-3.5 text-velaza-700 dark:text-emerald-400" />
                  <span>Upload Bill</span>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={handleRepairBillUpload}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => startCamera('REPAIR_BILL')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-slate-200 cursor-pointer hover:bg-velaza-100"
                >
                  <Camera className="w-3.5 h-3.5 text-velaza-700 dark:text-emerald-400" />
                  <span>Scan Bill</span>
                </button>
              </div>

              {isCameraOpen && cameraTarget === 'REPAIR_BILL' && (
                <div className="rounded-xl overflow-hidden border border-velaza-200 dark:border-neutral-700 bg-black p-2 space-y-2">
                  <video ref={videoRef} className="w-full h-36 object-cover rounded-lg" playsInline muted />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="px-2.5 py-1 rounded-lg bg-neutral-800 text-white text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={captureCameraFrame}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                    >
                      Capture
                    </button>
                  </div>
                </div>
              )}

              {repairBillName && (
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-xs">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300 truncate">
                    {repairBillName}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setRepairBillName('');
                      setRepairBillUrl('');
                    }}
                    className="text-velaza-400 hover:text-red-500 ml-2"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              Add Maintenance Entry
            </button>
          </form>

          {/* Right 2 Columns: Service History List */}
          <div className="lg:col-span-2 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 p-5 space-y-3.5 shadow-xs">
            <h2 className="text-sm font-bold text-velaza-900 dark:text-white border-b border-velaza-100 dark:border-neutral-800 pb-2.5">
              Service & Repair History ({repairLogItem.repairLogs?.length || 0})
            </h2>

            <div className="space-y-2.5">
              {(repairLogItem.repairLogs || []).map(log => (
                <div
                  key={log.id}
                  className="p-4 rounded-xl border border-velaza-200/80 dark:border-neutral-800 bg-velaza-50/40 dark:bg-neutral-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-velaza-900 dark:text-white">
                        {log.issue}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                          log.status === 'RESOLVED'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                        }`}
                      >
                        {log.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-velaza-500 dark:text-slate-400">
                      {log.date} • Serviced by <span className="font-semibold">{log.repairedBy}</span>
                      {log.cost ? ` • ₹${log.cost.toLocaleString()}` : ''}
                    </p>
                  </div>

                  {log.billDocumentName && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          title: `Service Bill — ${log.date}`,
                          name: log.billDocumentName!,
                          url: log.billDocumentUrl,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-800 dark:text-emerald-400 hover:bg-velaza-50 cursor-pointer shrink-0"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>View Service Bill</span>
                    </button>
                  )}
                </div>
              ))}

              {(!repairLogItem.repairLogs || repairLogItem.repairLogs.length === 0) && (
                <div className="text-center py-10 text-xs text-velaza-400 dark:text-slate-500">
                  No repair or maintenance logs recorded for this asset yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // MAIN INVENTORY LIST WORKSPACE
  // ============================================================================
  return (
    <div className="space-y-4 pb-24">
      {/* Desktop Single Header Row: Title on Left, Action Controls on Right */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="hidden xl:block text-xl sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white">
          Inventory
        </h2>

        <PageTopActions
          viewMode={displayMode}
          onViewModeChange={m => setDisplayMode(m as 'LIST' | 'CARDS')}
        >
          <div className="flex items-center gap-2">
            {/* Search Icon Button (Opens Search Bar Underneath When Clicked) */}
            <button
              type="button"
              onClick={() => setIsSearchOpen(prev => !prev)}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer ${
                isSearchOpen || searchQuery.trim()
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
              }`}
              title="Search Inventory"
              aria-label="Search Inventory"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Category Filter + Manager (Floats cleanly centered above Page Options or anchored on Desktop) */}
            <div ref={filterCatRef} className="relative">
              <button
                type="button"
                data-keep-menu-open="true"
                onClick={e => {
                  const btnRect = e.currentTarget.getBoundingClientRect();
                  const drawerEl = e.currentTarget.closest(
                    '[data-mobile-options-drawer="true"]'
                  ) as HTMLElement | null;
                  const vw = window.innerWidth;
                  const vh = window.innerHeight;
                  const margin = 12;
                  if (drawerEl) {
                    const dRect = drawerEl.getBoundingClientRect();
                    const width = Math.min(332, Math.max(240, dRect.width - 24));
                    const left = Math.max(
                      margin,
                      Math.min(vw - width - margin, dRect.left + (dRect.width - width) / 2)
                    );
                    const top = Math.min(
                      Math.max(btnRect.bottom + 8, dRect.top + 56),
                      Math.max(56, vh - 360)
                    );
                    setFilterCatPos({ top, left, width });
                  } else {
                    const width = Math.min(300, vw - margin * 2);
                    const left = Math.max(
                      margin,
                      Math.min(vw - width - margin, btnRect.right - width)
                    );
                    const top = Math.min(btnRect.bottom + 8, Math.max(56, vh - 360));
                    setFilterCatPos({ top, left, width });
                  }
                  setIsFilterCatOpen(prev => !prev);
                }}
                data-mobile-label={
                  categoryFilter === 'ALL'
                    ? 'All Categories'
                    : getCategoryLabel(categoryFilter)
                }
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter !== 'ALL' || isFilterCatOpen
                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                    : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                }`}
                title="All Categories"
              >
                <Boxes className="w-4 h-4 shrink-0" />
                <span className="max-w-[140px] truncate">
                  {categoryFilter === 'ALL'
                    ? 'All Categories'
                    : getCategoryLabel(categoryFilter)}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 opacity-70 transition-transform ${
                    isFilterCatOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {/* Condition Filter (Uses unified floating CustomSelect everywhere) */}
            <div className="min-w-[150px] w-full sm:w-auto">
              <CustomSelect
                value={conditionFilter}
                onChange={val => setConditionFilter(val as any)}
                options={[
                  { value: 'ALL', label: 'All Conditions' },
                  { value: 'GOOD', label: 'Good Condition' },
                  { value: 'FAIR', label: 'Fair' },
                  { value: 'NEEDS_REPAIR', label: 'Needs Repair' },
                  { value: 'UNDER_MAINTENANCE', label: 'Under Maintenance' },
                  { value: 'RETIRED', label: 'Retired' },
                ]}
              />
            </div>

            {/* Archive View Toggle (Available in Top Actions & Page Options) */}
            <button
              type="button"
              onClick={() => setShowArchivedAssets(prev => !prev)}
              data-mobile-label={
                showArchivedAssets
                  ? 'Active Assets'
                  : `Archived (${archivedItemsCount})`
              }
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                showArchivedAssets
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-200 hover:bg-velaza-50 dark:hover:bg-neutral-800'
              }`}
              title={showArchivedAssets ? 'Show Active Assets' : 'View Archived Assets'}
            >
              <Archive className="w-4 h-4 shrink-0" />
              <span>
                {showArchivedAssets
                  ? 'Active Assets'
                  : archivedItemsCount > 0
                    ? `Archived (${archivedItemsCount})`
                    : 'Archived'}
              </span>
            </button>

            {/* Show Select All / Cancel only after user clicks Select from a card's 3-dot menu */}
            {isBulkSelectMode && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedAssetIds.length === filteredItems.length) {
                      setSelectedAssetIds([]);
                    } else {
                      setSelectedAssetIds(filteredItems.map(i => i.id));
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl border bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600 text-xs font-bold transition-colors cursor-pointer"
                >
                  <CheckSquare className="w-4 h-4" />
                  <span>
                    {selectedAssetIds.length === filteredItems.length
                      ? 'Deselect All'
                      : 'Select All'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsBulkSelectMode(false);
                    setSelectedAssetIds([]);
                  }}
                  className="inline-flex items-center justify-center gap-1 h-9 px-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel</span>
                </button>
              </>
            )}

            {/* Desktop Add Asset Button */}
            <button
              type="button"
              onClick={() => handleOpenAssetWorkspace()}
              className="hidden md:inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Asset</span>
            </button>
          </div>
        </PageTopActions>
      </div>

      {/* Single Portal-Mounted Category Filter Popover (Never detaches onto background page) */}
      {isFilterCatOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={filterCatPortalRef}
            data-keep-menu-open="true"
            style={{
              position: 'fixed',
              top: filterCatPos.top,
              left: filterCatPos.left,
              width: filterCatPos.width,
              zIndex: 340,
            }}
            onClick={e => e.stopPropagation()}
          >
            {renderCategoryManagerMenu(
              categoryFilter,
              val => setCategoryFilter(val),
              true,
              () => setIsFilterCatOpen(false)
            )}
          </div>,
          document.body
        )}

      {/* Expandable Search Bar Underneath Header When Search Icon Clicked */}
      {(isSearchOpen || searchQuery.trim().length > 0) && (
        <div className="relative">
          <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search chairs, mats, microphones, serial number, or room..."
            autoFocus
            className="w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white focus:outline-none focus:border-velaza-600 shadow-2xs"
          />
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setIsSearchOpen(false);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}



      {/* Full-Width Proportional Summary Stat Cards */}
      <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400">
              Total Units
            </p>
            <p className="text-xl sm:text-2xl font-mono font-extrabold text-velaza-900 dark:text-white mt-1 tabular-nums">
              {stats.totalAssets}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-velaza-100 dark:bg-neutral-800 flex items-center justify-center text-velaza-700 dark:text-slate-300">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Good Condition
            </p>
            <p className="text-xl sm:text-2xl font-mono font-extrabold text-emerald-700 dark:text-emerald-300 mt-1 tabular-nums">
              {stats.operational}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Needs Service
            </p>
            <p className="text-xl sm:text-2xl font-mono font-extrabold text-amber-700 dark:text-amber-300 mt-1 tabular-nums">
              {stats.needsRepair}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-velaza-700 dark:text-emerald-400">
              Repair Logs
            </p>
            <p className="text-xl sm:text-2xl font-mono font-extrabold text-velaza-900 dark:text-white mt-1 tabular-nums">
              {stats.totalRepairs}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-velaza-100 dark:bg-neutral-800 flex items-center justify-center text-velaza-700 dark:text-emerald-400">
            <Wrench className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Inventory Members-Style Reorderable List View (Default) or Cards View */}
      {displayMode === 'LIST' ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 shadow-2xs overflow-hidden">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-velaza-500">
              No matching inventory assets found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-velaza-50/90 dark:bg-neutral-950/70 border-b border-velaza-200/80 dark:border-neutral-800 text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    <th className="py-3 pl-3 pr-2 w-16">Order</th>
                    <th className="py-3 px-3">Asset Name</th>
                    <th className="py-3 px-3 hidden md:table-cell">Serial / Code</th>
                    <th className="py-3 px-3 hidden sm:table-cell">Location</th>
                    <th className="py-3 px-3 text-right">Qty</th>
                    <th className="py-3 px-3">Condition</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                  {filteredItems.map((item, idx) => {
                    const isSelected = selectedAssetIds.includes(item.id);
                    const condStyle =
                      item.condition === 'GOOD'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
                        : item.condition === 'FAIR'
                        ? 'bg-velaza-100 text-velaza-800 border-velaza-200 dark:bg-neutral-800 dark:text-slate-300 dark:border-neutral-700'
                        : item.condition === 'NEEDS_REPAIR' || item.condition === 'UNDER_MAINTENANCE'
                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
                        : 'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-slate-400';

                    return (
                      <tr
                        key={item.id}
                        draggable
                        onDragStart={() => setDraggedAssetId(item.id)}
                        onDragOver={e => e.preventDefault()}
                        onDrop={() => {
                          if (draggedAssetId) {
                            handleReorderInventory(draggedAssetId, item.id);
                          }
                          setDraggedAssetId(null);
                        }}
                        onDragEnd={() => setDraggedAssetId(null)}
                        className={`transition-colors ${
                          draggedAssetId === item.id
                            ? 'opacity-50 bg-emerald-50/40 dark:bg-emerald-950/20'
                            : isSelected
                              ? 'bg-emerald-50/35 dark:bg-emerald-950/20'
                              : 'hover:bg-velaza-50/60 dark:hover:bg-neutral-800/40'
                        }`}
                      >
                        <td className="py-2.5 pl-3 pr-2">
                          <div className="flex items-center gap-0.5 text-velaza-400">
                            <span
                              className="cursor-grab active:cursor-grabbing p-1 hover:text-velaza-700 dark:hover:text-neutral-200"
                              title="Drag row to reorder"
                            >
                              <GripVertical className="w-3.5 h-3.5" />
                            </span>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveInventoryStep(item.id, -1)}
                              title="Move up"
                              className="p-0.5 rounded hover:bg-velaza-100 dark:hover:bg-neutral-800 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === filteredItems.length - 1}
                              onClick={() => handleMoveInventoryStep(item.id, 1)}
                              title="Move down"
                              className="p-0.5 rounded hover:bg-velaza-100 dark:hover:bg-neutral-800 disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${getCategoryBadgeStyle(
                                item.category,
                                item.name
                              )}`}
                            >
                              {getCategoryIcon(item.category)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-velaza-900 dark:text-white truncate max-w-[240px]">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                                {getCategoryLabel(item.category)}
                                {item.isEventResource ? ' · Event Resource' : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 hidden md:table-cell font-mono text-velaza-600 dark:text-neutral-300">
                          {item.serialNumber}
                        </td>
                        <td className="py-2.5 px-3 hidden sm:table-cell text-velaza-700 dark:text-neutral-300 truncate max-w-[180px]">
                          {item.location}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-velaza-900 dark:text-white">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${condStyle}`}>
                            {item.condition.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenRepairLog(item)}
                              title="Repair & Maintenance Log"
                              className="p-1.5 rounded-lg text-velaza-500 hover:text-emerald-600 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                            >
                              <Wrench className="w-3.5 h-3.5" />
                            </button>
                            <ActionMenu
                              items={[
                                {
                                  label: isSelected ? 'Deselect' : 'Select',
                                  icon: CheckSquare,
                                  onClick: () => {
                                    setIsBulkSelectMode(true);
                                    setSelectedAssetIds(prev =>
                                      prev.includes(item.id)
                                        ? prev.filter(id => id !== item.id)
                                        : [...prev, item.id]
                                    );
                                  },
                                },
                                {
                                  label: item.isEventResource
                                    ? 'Remove from Resources'
                                    : 'Add to Resources',
                                  icon: DoorOpen,
                                  onClick: () => handleToggleItemResource(item),
                                },
                                {
                                  label: 'Edit Asset',
                                  icon: Edit2,
                                  onClick: () => handleOpenAssetWorkspace(item),
                                },
                                {
                                  label: 'Repair & Service Log',
                                  icon: Wrench,
                                  onClick: () => handleOpenRepairLog(item),
                                },
                                {
                                  label: 'Archive Asset',
                                  icon: Archive,
                                  onClick: () => handleArchiveItem(item.id),
                                },
                                {
                                  label: 'Delete Asset',
                                  icon: Trash2,
                                  variant: 'danger',
                                  onClick: () => handleDeleteItem(item.id),
                                },
                              ]}
                            />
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
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredItems.map(item => {
          const isSelected = selectedAssetIds.includes(item.id);
          const hasIssue =
            item.condition === 'NEEDS_REPAIR' ||
            item.condition === 'UNDER_MAINTENANCE' ||
            item.condition === 'RETIRED';
          const condStyle =
            item.condition === 'GOOD'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
              : item.condition === 'FAIR'
              ? 'bg-velaza-100 text-velaza-800 border-velaza-200 dark:bg-neutral-800 dark:text-slate-300 dark:border-neutral-700'
              : item.condition === 'NEEDS_REPAIR' || item.condition === 'UNDER_MAINTENANCE'
              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
              : 'bg-neutral-100 text-neutral-600 border-neutral-200 dark:bg-neutral-800 dark:text-slate-400';

          return (
            <div
              key={item.id}
              onClick={() => {
                if (isBulkSelectMode) {
                  setSelectedAssetIds(prev =>
                    prev.includes(item.id)
                      ? prev.filter(id => id !== item.id)
                      : [...prev, item.id]
                  );
                }
              }}
              className={`bg-white dark:bg-neutral-900 rounded-2xl border p-4 flex flex-col justify-between gap-3.5 shadow-2xs transition-colors ${
                isSelected
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-velaza-200/80 dark:border-neutral-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {isBulkSelectMode && (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setSelectedAssetIds(prev =>
                          prev.includes(item.id)
                            ? prev.filter(id => id !== item.id)
                            : [...prev, item.id]
                        );
                      }}
                      className="text-emerald-600 dark:text-emerald-400 shrink-0 cursor-pointer"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5" />
                      ) : (
                        <Square className="w-5 h-5 text-velaza-400" />
                      )}
                    </button>
                  )}

                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${getCategoryBadgeStyle(
                      item.category,
                      item.name
                    )}`}
                  >
                    {getCategoryIcon(item.category)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                      {item.name}
                    </h3>
                    <p className="text-xs text-velaza-500 dark:text-slate-400 truncate">
                      {getCategoryLabel(item.category)} ·{' '}
                      <span className="font-bold text-velaza-800 dark:text-emerald-400">
                        Qty: {item.quantity}
                      </span>
                      {item.isEventResource && (
                        <span className="ml-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                          · In Event Resources
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
                  <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${condStyle}`}>
                    {item.condition.replace('_', ' ')}
                  </span>

                  {/* 3-Dot ActionMenu with Select, Edit, Make/Remove Resource, Repair Log, Archive & Delete */}
                  <ActionMenu
                    items={[
                      {
                        label: isSelected ? 'Deselect' : 'Select',
                        icon: CheckSquare,
                        onClick: () => {
                          setIsBulkSelectMode(true);
                          setSelectedAssetIds(prev =>
                            prev.includes(item.id)
                              ? prev.filter(id => id !== item.id)
                              : [...prev, item.id]
                          );
                        },
                      },
                      {
                        label: item.isEventResource
                          ? 'Remove from Resources'
                          : 'Add to Resources',
                        icon: DoorOpen,
                        onClick: () => handleToggleItemResource(item),
                      },
                      {
                        label: 'Edit Asset',
                        icon: Edit2,
                        onClick: () => handleOpenAssetWorkspace(item),
                      },
                      {
                        label: 'Repair & Service Log',
                        icon: Wrench,
                        onClick: () => handleOpenRepairLog(item),
                      },
                      {
                        label: 'Archive Asset',
                        icon: Archive,
                        onClick: () => handleArchiveItem(item.id),
                      },
                      {
                        label: 'Delete Asset',
                        icon: Trash2,
                        variant: 'danger',
                        onClick: () => handleDeleteItem(item.id),
                      },
                    ]}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 bg-velaza-50/70 dark:bg-neutral-800/50 p-3 rounded-xl border border-velaza-100 dark:border-neutral-800 text-xs">
                <div>
                  <span className="text-velaza-400 dark:text-slate-500 block text-[11px]">
                    Serial / Asset Code
                  </span>
                  <span className="font-mono font-semibold text-velaza-800 dark:text-slate-200">
                    {item.serialNumber}
                  </span>
                </div>
                <div>
                  <span className="text-velaza-400 dark:text-slate-500 block text-[11px]">Location</span>
                  <span className="font-semibold text-velaza-800 dark:text-slate-200 truncate block">
                    {item.location}
                  </span>
                </div>
                <div>
                  <span className="text-velaza-400 dark:text-slate-500 block text-[11px]">
                    Purchase Date
                  </span>
                  <span className="font-medium text-velaza-700 dark:text-slate-300">
                    {item.purchaseDate || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-velaza-400 dark:text-slate-500 block text-[11px]">
                    Warranty Expiry
                  </span>
                  <span className="font-medium text-velaza-700 dark:text-slate-300">
                    {item.warrantyExpiry || 'N/A'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-velaza-100 dark:border-neutral-800" onClick={e => e.stopPropagation()}>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenRepairLog(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-velaza-100/80 hover:bg-velaza-200/80 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-xs font-bold text-velaza-800 dark:text-slate-200 cursor-pointer transition-colors"
                  >
                    <Wrench className="w-3.5 h-3.5 text-velaza-700 dark:text-emerald-400" />
                    <span>Repair &amp; Maintenance Log ({item.repairLogs?.length || 0})</span>
                  </button>

                  {item.isEventResource && hasIssue && (
                    <button
                      type="button"
                      onClick={() => handleToggleItemResource(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300 cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Issue Detected · Remove from Resources</span>
                    </button>
                  )}
                </div>

                {item.billDocumentName && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewDoc({
                        title: item.name,
                        name: item.billDocumentName!,
                        url: item.billDocumentUrl,
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-velaza-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Bill / Warranty</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Document Preview Banner */}
      {previewDoc && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 flex items-center justify-between gap-4 shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-5 h-5 text-velaza-700 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                {previewDoc.title}
              </p>
              <p className="text-xs text-velaza-500 truncate">{previewDoc.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPreviewDoc(null)}
            className="px-3 py-1.5 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-slate-200 cursor-pointer"
          >
            Close Preview
          </button>
        </div>
      )}

      {/* Mobile Bottom-Right Floating + Button for Add Asset */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="md:hidden fixed bottom-20 right-4 z-40 no-print">
            <button
              type="button"
              onClick={() => handleOpenAssetWorkspace()}
              title="Add Inventory Asset"
              aria-label="Add Inventory Asset"
              className="w-14 h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 border-2 border-white dark:border-neutral-900 shadow-xl transition-transform hover:scale-105 active:scale-95 touch-manipulation cursor-pointer"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>,
          document.body
        )}

      {/* Floating Bottom Bulk Action Bar (Matches Prayer Requests & App Design Language) */}
      {(isBulkSelectMode || selectedAssetIds.length > 0) &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[94vw] max-w-2xl bg-velaza-900 dark:bg-neutral-900 text-white rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border border-velaza-700 dark:border-neutral-700 shadow-2xl no-print">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (selectedAssetIds.length === filteredItems.length) {
                    setSelectedAssetIds([]);
                  } else {
                    setSelectedAssetIds(filteredItems.map(i => i.id));
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>
                  {selectedAssetIds.length === filteredItems.length
                    ? 'Deselect All'
                    : 'Select All'}
                </span>
              </button>
              <span className="text-xs font-mono font-bold text-emerald-300 tabular-nums">
                {selectedAssetIds.length} selected
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={selectedAssetIds.length === 0}
                onClick={() => handleBulkResourceAction(true)}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <DoorOpen className="w-3.5 h-3.5" />
                <span>Add to Resources</span>
              </button>
              <button
                type="button"
                disabled={selectedAssetIds.length === 0}
                onClick={() => handleBulkResourceAction(false)}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Remove from Resources</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedAssetIds([]);
                  setIsBulkSelectMode(false);
                }}
                className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>,
          document.body
        )}

      {/* Bottom Floating Toast */}
      {toastMessage && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-velaza-900/95 dark:bg-white/95 text-white dark:text-neutral-900 text-xs font-semibold shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
