import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  DoorOpen,
  Plus,
  Search,
  Edit2,
  Trash2,
  Archive,
  X,
  ArrowLeft,
  Users,
  Building2,
  BookOpen,
  Boxes,
  MapPin,
  ExternalLink,
  ArrowRightLeft,
  Check,
  AlertTriangle,
  Speaker,
  Mic,
  Sliders,
  Lightbulb,
  Music,
  Monitor,
  Armchair,
  ChevronDown,
  ChevronUp,
  Lock,
  Unlock,
  Church,
  Home,
  Coffee,
  Heart,
  Briefcase,
  Landmark,
  Sparkles,
  Shield,
  Trees,
  Volume2,
  Radio,
  Tv,
  Video,
  Laptop,
  Headphones,
  Wifi,
  Printer,
  Camera,
} from 'lucide-react';
import {
  ChurchRoomResourceItem,
  ChurchRoomEquipmentAllocation,
  SundaySchoolClass,
  ChurchInventoryItem,
} from '../types';
import { CustomSelect } from './CustomSelect';
import { ActionMenu } from './ActionMenu';
import { PageTopActions } from './BulkActionSystem';
import { StandardToggleSwitch } from './StandardUIControls';

const ROOMS_STORAGE_KEY = 'cfb_church_rooms_resources_v1';

export const DEFAULT_ROOMS_RESOURCES: ChurchRoomResourceItem[] = [
  {
    id: 'rm_sanctuary',
    name: 'Main Sanctuary',
    category: 'HALL',
    capacity: 350,
    floorOrWing: 'Ground Floor',
    isOffSite: false,
    addressLocation: 'Main Church Campus • Ground Floor',
    mapUrl: 'https://maps.google.com/?q=Main+Church+Sanctuary',
    assignedEquipment: [
      { resourceId: 'res_main_speakers', name: 'QSC Line Array Speakers', quantity: 4 },
      { resourceId: 'res_main_mixer', name: 'Allen & Heath SQ-6 Digital Mixer', quantity: 1 },
      { resourceId: 'res_wireless_mics', name: 'Shure Wireless Microphones', quantity: 4 },
    ],
    notes: 'Main worship hall with stage, sound console, and LED wall',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rm_youth_hall',
    name: 'Fellowship & Small Hall',
    category: 'HALL',
    capacity: 120,
    floorOrWing: 'Ground Floor Annex',
    isOffSite: false,
    addressLocation: 'Main Church Campus • Annex Wing',
    mapUrl: 'https://maps.google.com/?q=Church+Fellowship+Hall',
    assignedEquipment: [
      { resourceId: 'res_small_speakers', name: 'Portable PA Speakers', quantity: 2 },
      { resourceId: 'res_small_mixer', name: 'Yamaha 12-Channel Analog Mixer', quantity: 1 },
    ],
    notes: 'Multi-purpose hall for Youth Ministry, Choir rehearsal, and fellowship',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rm_beginner_101',
    name: 'Room 101 • Beginner Class',
    category: 'CLASSROOM',
    capacity: 25,
    floorOrWing: '1st Floor • Kids Wing',
    isOffSite: false,
    addressLocation: 'Main Church Campus • 1st Floor',
    assignedEquipment: [
      { resourceId: 'res_classroom_tv', name: 'Smart Display Screen', quantity: 1 },
    ],
    notes: 'Equipped with activity tables and child safety gate',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rm_primary_102',
    name: 'Room 102 • Primary Class',
    category: 'CLASSROOM',
    capacity: 30,
    floorOrWing: '1st Floor • Kids Wing',
    isOffSite: false,
    addressLocation: 'Main Church Campus • 1st Floor',
    notes: 'Whiteboard, Bible story visuals, and audio speaker',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rm_junior_201',
    name: 'Room 201 • Junior & Intermediate',
    category: 'CLASSROOM',
    capacity: 35,
    floorOrWing: '2nd Floor • Education Wing',
    isOffSite: false,
    addressLocation: 'Main Church Campus • 2nd Floor',
    notes: 'Projector screen and classroom seating',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'rm_prayer_chapel',
    name: 'Prayer Chapel',
    category: 'ROOM',
    capacity: 40,
    floorOrWing: 'Ground Floor West',
    isOffSite: false,
    addressLocation: 'Main Church Campus • West Wing',
    notes: 'Quiet prayer room and counseling space',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'res_main_speakers',
    name: 'QSC Line Array Speakers',
    category: 'RESOURCE',
    quantity: 4,
    capacity: 4,
    floorOrWing: 'Main Sanctuary',
    assignedRoomId: 'rm_sanctuary',
    assignedRoomName: 'Main Sanctuary',
    conditionStatus: 'GOOD',
    notes: 'SPEAKERS • 4 main sanctuary speakers',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'res_main_mixer',
    name: 'Allen & Heath SQ-6 Digital Mixer',
    category: 'RESOURCE',
    quantity: 1,
    capacity: 1,
    floorOrWing: 'Main Sanctuary',
    assignedRoomId: 'rm_sanctuary',
    assignedRoomName: 'Main Sanctuary',
    conditionStatus: 'GOOD',
    notes: 'MIXERS • Main FOH digital mixing console',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'res_small_speakers',
    name: 'Portable PA Speakers',
    category: 'RESOURCE',
    quantity: 2,
    capacity: 2,
    floorOrWing: 'Fellowship & Small Hall',
    assignedRoomId: 'rm_youth_hall',
    assignedRoomName: 'Fellowship & Small Hall',
    conditionStatus: 'GOOD',
    notes: 'SPEAKERS • 2 speakers assigned to Fellowship & Small Hall (can be shifted for events)',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'res_small_mixer',
    name: 'Yamaha 12-Channel Analog Mixer',
    category: 'RESOURCE',
    quantity: 1,
    capacity: 1,
    floorOrWing: 'Fellowship & Small Hall',
    assignedRoomId: 'rm_youth_hall',
    assignedRoomName: 'Fellowship & Small Hall',
    conditionStatus: 'GOOD',
    notes: 'MIXERS • Normal mixer for small hall & outdoor events',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'res_wireless_mics',
    name: 'Shure Wireless Microphones',
    category: 'RESOURCE',
    quantity: 4,
    capacity: 4,
    floorOrWing: 'Main Sanctuary',
    assignedRoomId: 'rm_sanctuary',
    assignedRoomName: 'Main Sanctuary',
    conditionStatus: 'GOOD',
    notes: 'MICROPHONES • Handheld wireless microphones',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export function loadRoomsResourcesFromStorage(): ChurchRoomResourceItem[] {
  try {
    const raw = localStorage.getItem(ROOMS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_ROOMS_RESOURCES;
}

export function saveRoomsResourcesToStorage(items: ChurchRoomResourceItem[]) {
  try {
    localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

const RESOURCE_EQUIPMENT_CATEGORIES = [
  { value: 'SPEAKERS', label: 'Speakers & Stage Monitors' },
  { value: 'MICROPHONES', label: 'Microphones & Wireless' },
  { value: 'MIXERS', label: 'Mixers & Audio Consoles' },
  { value: 'STAGE_LIGHTS', label: 'DMX & Stage Lighting' },
  { value: 'INSTRUMENTS', label: 'Musical Instruments' },
  { value: 'PROJECTORS', label: 'Projectors, LED & Screens' },
  { value: 'FURNITURE', label: 'Chairs, Mats & Church Property' },
];

const ROOM_ONLY_ICON_OPTIONS = [
  { key: 'HALL', icon: Building2 },
  { key: 'CHURCH', icon: Church },
  { key: 'DOOR', icon: DoorOpen },
  { key: 'CLASSROOM', icon: BookOpen },
  { key: 'GROUP_ROOM', icon: Users },
  { key: 'HOME', icon: Home },
  { key: 'LANDMARK', icon: Landmark },
  { key: 'COFFEE', icon: Coffee },
  { key: 'HEART', icon: Heart },
  { key: 'BRIEFCASE', icon: Briefcase },
  { key: 'SPARKLES', icon: Sparkles },
  { key: 'SHIELD', icon: Shield },
  { key: 'TREES', icon: Trees },
  { key: 'FURNITURE', icon: Armchair },
];

const RESOURCE_ONLY_ICON_OPTIONS = [
  { key: 'PROJECTORS', icon: Monitor },
  { key: 'TV', icon: Tv },
  { key: 'MICROPHONES', icon: Mic },
  { key: 'SPEAKERS', icon: Speaker },
  { key: 'VOLUME', icon: Volume2 },
  { key: 'MIXERS', icon: Sliders },
  { key: 'CAMERA', icon: Video },
  { key: 'PHOTO_CAMERA', icon: Camera },
  { key: 'LAPTOP', icon: Laptop },
  { key: 'STAGE_LIGHTS', icon: Lightbulb },
  { key: 'INSTRUMENTS', icon: Music },
  { key: 'HEADPHONES', icon: Headphones },
  { key: 'RADIO', icon: Radio },
  { key: 'WIFI', icon: Wifi },
  { key: 'PRINTER', icon: Printer },
  { key: 'BOXES', icon: Boxes },
  { key: 'FURNITURE', icon: Armchair },
];

const ROOM_AND_RESOURCE_ICON_OPTIONS = [
  ...ROOM_ONLY_ICON_OPTIONS,
  ...RESOURCE_ONLY_ICON_OPTIONS,
];

const IconOnlyDropdownPicker: React.FC<{
  value: string;
  onChange: (key: string) => void;
  options: { key: string; icon: React.ElementType }[];
}> = ({ value, onChange, options }) => {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    if (wrapRef.current && typeof window !== 'undefined') {
      const rect = wrapRef.current.getBoundingClientRect();
      setAlignRight(rect.left + 260 > window.innerWidth - 12);
    }
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && e.target instanceof Node && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  const currentOpt = options.find(o => o.key === value) || options[0];
  const SelectedIcon = currentOpt ? currentOpt.icon : Building2;

  return (
    <div ref={wrapRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="h-11 px-3.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 hover:bg-velaza-100 dark:hover:bg-neutral-700 text-velaza-900 dark:text-white inline-flex items-center gap-2.5 transition-all cursor-pointer shadow-2xs"
        aria-label="Choose icon"
      >
        <div className="w-7 h-7 rounded-lg bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
          <SelectedIcon className="w-4 h-4" />
        </div>
        <ChevronDown
          className={`w-4 h-4 text-velaza-500 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute ${
            alignRight ? 'right-0' : 'left-0'
          } top-full mt-1.5 z-50 p-2 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl grid grid-cols-5 sm:grid-cols-6 gap-1.5 w-[224px] sm:w-[264px] max-w-[calc(100vw-2rem)]`}
        >
          {options.map(opt => {
            const OptIcon = opt.icon;
            const active = (currentOpt?.key || '') === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  onChange(opt.key);
                  setOpen(false);
                }}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                  active
                    ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-500 text-white shadow-xs scale-105'
                    : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200/80 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-700'
                }`}
              >
                <OptIcon className="w-4 h-4 shrink-0" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

function resolveCustomIconComponent(iconKey?: string) {
  if (!iconKey) return null;
  const found = ROOM_AND_RESOURCE_ICON_OPTIONS.find(o => o.key === iconKey);
  return found ? found.icon : null;
}

function extractIconKeyFromNotes(notes = ''): string {
  const m = notes.match(/\[ICON:([A-Z_]+)\]/);
  return m ? m[1] : '';
}

function detectEquipmentCategoryKey(name: string, notes = ''): string {
  const combined = `${name} ${notes}`.toUpperCase();
  if (combined.includes('MIC') || combined.includes('SHURE') || combined.includes('SENNHEISER')) {
    return 'MICROPHONES';
  }
  if (combined.includes('MIXER') || combined.includes('CONSOLE') || combined.includes('ALLEN') || combined.includes('YAMAHA 12')) {
    return 'MIXERS';
  }
  if (combined.includes('SPEAKER') || combined.includes('QSC') || combined.includes('PA ') || combined.includes('MONITOR')) {
    return 'SPEAKERS';
  }
  if (combined.includes('LIGHT') || combined.includes('DMX')) {
    return 'STAGE_LIGHTS';
  }
  if (combined.includes('INSTRUMENT') || combined.includes('SYNTH') || combined.includes('DRUM') || combined.includes('GUITAR') || combined.includes('KEYBOARD')) {
    return 'INSTRUMENTS';
  }
  if (combined.includes('PROJECTOR') || combined.includes('SCREEN') || combined.includes('DISPLAY') || combined.includes('TV') || combined.includes('LED')) {
    return 'PROJECTORS';
  }
  if (combined.includes('CHAIR') || combined.includes('MAT') || combined.includes('TABLE') || combined.includes('FURNITURE')) {
    return 'FURNITURE';
  }
  return 'SPEAKERS';
}

function getResourceVisualMeta(name: string, notes = '') {
  const key = detectEquipmentCategoryKey(name, notes);
  switch (key) {
    case 'MICROPHONES':
      return {
        key,
        label: 'Microphones & Wireless',
        icon: Mic,
        badgeClass:
          'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60',
      };
    case 'MIXERS':
      return {
        key,
        label: 'Mixers & Audio Consoles',
        icon: Sliders,
        badgeClass:
          'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60',
      };
    case 'SPEAKERS':
      return {
        key,
        label: 'Speakers & Stage Monitors',
        icon: Speaker,
        badgeClass:
          'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border border-cyan-200/80 dark:border-cyan-800/60',
      };
    case 'STAGE_LIGHTS':
      return {
        key,
        label: 'DMX & Stage Lighting',
        icon: Lightbulb,
        badgeClass:
          'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60',
      };
    case 'INSTRUMENTS':
      return {
        key,
        label: 'Musical Instruments',
        icon: Music,
        badgeClass:
          'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800/60',
      };
    case 'PROJECTORS':
      return {
        key,
        label: 'Projectors, LED & Screens',
        icon: Monitor,
        badgeClass:
          'bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800/60',
      };
    default:
      return {
        key: 'FURNITURE',
        label: 'Chairs, Mats & Property',
        icon: Armchair,
        badgeClass:
          'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60',
      };
  }
}

interface RoomsResourcesManagerProps {
  items?: ChurchRoomResourceItem[];
  onSaveItems?: (items: ChurchRoomResourceItem[]) => void;
  sundaySchoolClasses?: SundaySchoolClass[];
}

export const RoomsResourcesManager: React.FC<RoomsResourcesManagerProps> = ({
  items,
  onSaveItems,
}) => {
  const [localItems, setLocalItems] = useState<ChurchRoomResourceItem[]>(() =>
    loadRoomsResourcesFromStorage()
  );

  const allItems = useMemo(() => items ?? localItems, [items, localItems]);
  const activeItems = useMemo(
    () => allItems.filter(i => !i.isArchived),
    [allItems]
  );

  const persistItems = (next: ChurchRoomResourceItem[]) => {
    setLocalItems(next);
    saveRoomsResourcesToStorage(next);
    onSaveItems?.(next);
  };

  // Top Tab: 'ROOMS' vs 'RESOURCES'
  const [activeTab, setActiveTab] = useState<'ROOMS' | 'RESOURCES'>('ROOMS');
  const [displayMode, setDisplayMode] = useState<'LIST' | 'CARDS'>('CARDS');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Expanded room equipment IDs on Room cards/rows
  const [expandedEquipRoomIds, setExpandedEquipRoomIds] = useState<string[]>([]);

  const toggleExpandRoomEquip = (roomId: string) => {
    setExpandedEquipRoomIds(prev =>
      prev.includes(roomId) ? prev.filter(id => id !== roomId) : [...prev, roomId]
    );
  };

  const [workspaceMode, setWorkspaceMode] = useState<'LIST' | 'FORM'>('LIST');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [returnToRoomFormAfterResource, setReturnToRoomFormAfterResource] =
    useState(false);

  // Room / Resource Form fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<
    'ROOM' | 'CLASSROOM' | 'HALL' | 'RESOURCE'
  >('HALL');
  const [resourceEquipCategory, setResourceEquipCategory] =
    useState<string>('SPEAKERS');
  const [serialNumber, setSerialNumber] = useState('');
  const [assignedTeam, setAssignedTeam] = useState('Facilities & Media Team');
  const [syncToInventory, setSyncToInventory] = useState(true);
  const [capacity, setCapacity] = useState('100');
  const [quantity, setQuantity] = useState('1');
  const [floorOrWing, setFloorOrWing] = useState('');
  const [isOffSite, setIsOffSite] = useState(false);
  const [addressLocation, setAddressLocation] = useState('');
  const [mapUrl, setMapUrl] = useState('');
  const [isMapPickerModalOpen, setIsMapPickerModalOpen] = useState(false);
  const [mapSearchInput, setMapSearchInput] = useState('');
  const [assignedRoomId, setAssignedRoomId] = useState('');
  const [conditionStatus, setConditionStatus] = useState<
    'GOOD' | 'FAIR' | 'NEEDS_REPAIR' | 'UNDER_MAINTENANCE' | 'RETIRED'
  >('GOOD');
  const [assignedEquipment, setAssignedEquipment] = useState<
    ChurchRoomEquipmentAllocation[]
  >([]);
  const [isEditingRoomEquipment, setIsEditingRoomEquipment] = useState(false);
  const [notes, setNotes] = useState('');
  const [selectedIconKey, setSelectedIconKey] = useState<string>('HALL');

  // Quick equipment adder inside Room Form
  const [selectedEquipResId, setSelectedEquipResId] = useState('');
  const [customEquipName, setCustomEquipName] = useState('');
  const [equipQty, setEquipQty] = useState('2');

  // Shift Resource Modal
  const [shiftModalResource, setShiftModalResource] =
    useState<ChurchRoomResourceItem | null>(null);
  const [shiftTargetRoomId, setShiftTargetRoomId] = useState('');

  const allRoomsOnly = useMemo(
    () => activeItems.filter(i => i.category !== 'RESOURCE'),
    [activeItems]
  );

  const allResourcesOnly = useMemo(
    () => activeItems.filter(i => i.category === 'RESOURCE'),
    [activeItems]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseList = activeTab === 'ROOMS' ? allRoomsOnly : allResourcesOnly;
    return baseList.filter(item => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.floorOrWing || '').toLowerCase().includes(q) ||
        (item.addressLocation || '').toLowerCase().includes(q) ||
        (item.assignedRoomName || '').toLowerCase().includes(q) ||
        (item.notes || '').toLowerCase().includes(q)
      );
    });
  }, [activeTab, allRoomsOnly, allResourcesOnly, searchQuery]);

  const handleOpenCreate = (forceResource = false) => {
    setEditingId(null);
    setName('');
    if (forceResource || activeTab === 'RESOURCES') {
      setCategory('RESOURCE');
      setResourceEquipCategory('SPEAKERS');
      setSelectedIconKey('SPEAKERS');
      setSerialNumber(`RES-${Math.floor(10000 + Math.random() * 90000)}`);
      setAssignedTeam('Audio & Media Team');
      setSyncToInventory(true);
      setCapacity('');
      setQuantity('2');
    } else {
      setCategory('HALL');
      setSelectedIconKey('HALL');
      setCapacity('120');
      setQuantity('1');
      setIsEditingRoomEquipment(false);
    }
    setFloorOrWing('');
    setIsOffSite(false);
    setAddressLocation('Main Church Campus');
    setMapUrl('');
    setAssignedRoomId(allRoomsOnly[0]?.id || '');
    setConditionStatus('GOOD');
    setAssignedEquipment([]);
    setNotes('');
    setWorkspaceMode('FORM');
  };

  const handleOpenEdit = (item: ChurchRoomResourceItem) => {
    setEditingId(item.id);
    setName(item.name);
    setCategory(
      item.category === 'SUNDAY_SCHOOL' ? 'CLASSROOM' : item.category
    );
    const detectedCat = detectEquipmentCategoryKey(item.name, item.notes || '');
    setResourceEquipCategory(detectedCat);
    const savedIcon = extractIconKeyFromNotes(item.notes || '');
    setSelectedIconKey(
      savedIcon ||
        (item.category === 'RESOURCE'
          ? detectedCat
          : item.category === 'CLASSROOM' || item.category === 'SUNDAY_SCHOOL'
          ? 'CLASSROOM'
          : item.category === 'HALL'
          ? 'HALL'
          : 'DOOR')
    );
    setSerialNumber(`RES-${item.id.slice(-5).toUpperCase()}`);
    setAssignedTeam('Audio & Media Team');
    setSyncToInventory(Boolean(item.linkedInventoryItemId));
    setCapacity(item.capacity ? String(item.capacity) : '');
    setQuantity(item.quantity ? String(item.quantity) : '1');
    setFloorOrWing(item.floorOrWing || '');
    setIsOffSite(Boolean(item.isOffSite));
    setAddressLocation(item.addressLocation || 'Main Church Campus');
    setMapUrl(item.mapUrl || '');
    setAssignedRoomId(item.assignedRoomId || '');
    setConditionStatus(item.conditionStatus || 'GOOD');
    setAssignedEquipment(item.assignedEquipment || []);
    setIsEditingRoomEquipment(false);
    setNotes(
      (item.notes || '')
        .replace(/\[ICON:[A-Z_]+\]\s*/g, '')
        .replace(
          /^(SPEAKERS|MICROPHONES|MIXERS|STAGE_LIGHTS|INSTRUMENTS|PROJECTORS|FURNITURE)\s*•\s*/i,
          ''
        )
    );
    setWorkspaceMode('FORM');
  };

  const handleAddEquipmentToRoom = () => {
    const qtyNum = Math.max(1, parseInt(equipQty, 10) || 1);
    if (selectedEquipResId === 'CUSTOM') {
      if (!customEquipName.trim()) return;
      const newEntry: ChurchRoomEquipmentAllocation = {
        resourceId: `eq_${Date.now()}`,
        name: customEquipName.trim(),
        quantity: qtyNum,
      };
      setAssignedEquipment(prev => [...prev, newEntry]);
      setCustomEquipName('');
      setEquipQty('2');
      return;
    }

    const foundRes = allResourcesOnly.find(r => r.id === selectedEquipResId);
    if (!foundRes) return;
    setAssignedEquipment(prev => {
      const existing = prev.find(e => e.resourceId === foundRes.id);
      if (existing) {
        return prev.map(e =>
          e.resourceId === foundRes.id ? { ...e, quantity: qtyNum } : e
        );
      }
      return [
        ...prev,
        { resourceId: foundRes.id, name: foundRes.name, quantity: qtyNum },
      ];
    });
    setSelectedEquipResId('');
    setEquipQty('2');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const assignedRoomObj = allRoomsOnly.find(r => r.id === assignedRoomId);
    const resolvedMapUrl =
      mapUrl.trim() ||
      (addressLocation.trim()
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            addressLocation.trim()
          )}`
        : undefined);

    const iconPrefix = selectedIconKey ? `[ICON:${selectedIconKey}] ` : '';
    const formattedNotes =
      category === 'RESOURCE'
        ? `${iconPrefix}${resourceEquipCategory} • ${notes.trim() || 'Ready for room & event use'}`
        : `${iconPrefix}${notes.trim()}`.trim() || undefined;

    if (editingId) {
      const next = allItems.map(item =>
        item.id === editingId
          ? {
              ...item,
              name: name.trim(),
              category,
              capacity:
                category === 'RESOURCE'
                  ? parseInt(quantity, 10) || 1
                  : capacity
                  ? parseInt(capacity, 10) || undefined
                  : undefined,
              quantity:
                category === 'RESOURCE'
                  ? parseInt(quantity, 10) || 1
                  : undefined,
              floorOrWing:
                category === 'RESOURCE'
                  ? assignedRoomObj?.name || floorOrWing.trim() || undefined
                  : floorOrWing.trim() || undefined,
              isOffSite: category !== 'RESOURCE' ? isOffSite : undefined,
              addressLocation:
                category !== 'RESOURCE'
                  ? addressLocation.trim() || undefined
                  : undefined,
              mapUrl: category !== 'RESOURCE' ? resolvedMapUrl : undefined,
              assignedRoomId:
                category === 'RESOURCE' ? assignedRoomId || undefined : undefined,
              assignedRoomName:
                category === 'RESOURCE' ? assignedRoomObj?.name : undefined,
              conditionStatus:
                category === 'RESOURCE' ? conditionStatus : undefined,
              assignedEquipment:
                category !== 'RESOURCE' ? assignedEquipment : undefined,
              notes: formattedNotes,
            }
          : item
      );
      persistItems(next);
    } else {
      const newId =
        category === 'RESOURCE'
          ? `res_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
          : `rm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const linkedInvId =
        category === 'RESOURCE' && syncToInventory
          ? `inv_${Date.now()}`
          : undefined;

      const newItem: ChurchRoomResourceItem = {
        id: newId,
        name: name.trim(),
        category,
        capacity:
          category === 'RESOURCE'
            ? parseInt(quantity, 10) || 1
            : capacity
            ? parseInt(capacity, 10) || undefined
            : undefined,
        quantity:
          category === 'RESOURCE' ? parseInt(quantity, 10) || 1 : undefined,
        floorOrWing:
          category === 'RESOURCE'
            ? assignedRoomObj?.name || floorOrWing.trim() || undefined
            : floorOrWing.trim() || undefined,
        isOffSite: category !== 'RESOURCE' ? isOffSite : undefined,
        addressLocation:
          category !== 'RESOURCE'
            ? addressLocation.trim() || undefined
            : undefined,
        mapUrl: category !== 'RESOURCE' ? resolvedMapUrl : undefined,
        assignedRoomId:
          category === 'RESOURCE' ? assignedRoomId || undefined : undefined,
        assignedRoomName:
          category === 'RESOURCE' ? assignedRoomObj?.name : undefined,
        conditionStatus: category === 'RESOURCE' ? conditionStatus : undefined,
        assignedEquipment:
          category !== 'RESOURCE' ? assignedEquipment : undefined,
        linkedInventoryItemId: linkedInvId,
        notes: formattedNotes,
        createdAt: new Date().toISOString(),
      };

      // Also sync to Inventory if requested when adding a Resource
      if (category === 'RESOURCE' && syncToInventory && linkedInvId) {
        try {
          const rawInv = localStorage.getItem('cfb_church_inventory_v1');
          const parsedInv: ChurchInventoryItem[] = rawInv
            ? JSON.parse(rawInv)
            : [];
          const newInvItem: ChurchInventoryItem = {
            id: linkedInvId,
            name: name.trim(),
            category: resourceEquipCategory as any,
            serialNumber:
              serialNumber.trim() || `SN-${Date.now().toString().slice(-6)}`,
            location: assignedRoomObj?.name || floorOrWing.trim() || 'Main Sanctuary',
            quantity: parseInt(quantity, 10) || 1,
            purchaseDate: new Date().toISOString().split('T')[0],
            condition: conditionStatus,
            assignedTeam: assignedTeam.trim() || 'Audio & Media Team',
            notes: notes.trim() || undefined,
            isEventResource: true,
            linkedResourceId: newId,
            repairLogs: [],
            updatedAt: new Date().toISOString().split('T')[0],
          };
          localStorage.setItem(
            'cfb_church_inventory_v1',
            JSON.stringify([newInvItem, ...parsedInv])
          );
        } catch {
          // ignore
        }
      }

      // If assigned to a room, also add to that room's assignedEquipment
      let updatedAll = [newItem, ...allItems];
      if (category === 'RESOURCE' && assignedRoomId) {
        updatedAll = updatedAll.map(rm => {
          if (rm.id !== assignedRoomId) return rm;
          const existingEq = rm.assignedEquipment || [];
          return {
            ...rm,
            assignedEquipment: [
              ...existingEq,
              {
                resourceId: newId,
                name: newItem.name,
                quantity: newItem.quantity || 1,
              },
            ],
          };
        });
      }

      persistItems(updatedAll);

      if (returnToRoomFormAfterResource) {
        setReturnToRoomFormAfterResource(false);
        setAssignedEquipment(prev => [
          ...prev,
          {
            resourceId: newId,
            name: newItem.name,
            quantity: newItem.quantity || 1,
          },
        ]);
        setCategory('HALL');
        setName('');
        return;
      }
    }
    setWorkspaceMode('LIST');
  };

  const handleShiftResourceToRoom = () => {
    if (!shiftModalResource || !shiftTargetRoomId) return;
    const targetRoom = allRoomsOnly.find(r => r.id === shiftTargetRoomId);
    if (!targetRoom) return;

    const next = allItems.map(item => {
      if (item.id === shiftModalResource.id) {
        return {
          ...item,
          assignedRoomId: targetRoom.id,
          assignedRoomName: targetRoom.name,
          floorOrWing: targetRoom.name,
        };
      }
      if (item.id === targetRoom.id) {
        const existingEq = item.assignedEquipment || [];
        const alreadyHas = existingEq.some(
          e => e.resourceId === shiftModalResource.id
        );
        return {
          ...item,
          assignedEquipment: alreadyHas
            ? existingEq
            : [
                ...existingEq,
                {
                  resourceId: shiftModalResource.id,
                  name: shiftModalResource.name,
                  quantity: shiftModalResource.quantity || 1,
                },
              ],
        };
      }
      if (
        shiftModalResource.assignedRoomId &&
        item.id === shiftModalResource.assignedRoomId
      ) {
        return {
          ...item,
          assignedEquipment: (item.assignedEquipment || []).filter(
            e => e.resourceId !== shiftModalResource.id
          ),
        };
      }
      return item;
    });

    persistItems(next);
    setShiftModalResource(null);
    setShiftTargetRoomId('');
  };

  const handleArchive = (id: string) => {
    persistItems(
      allItems.map(item =>
        item.id === id ? { ...item, isArchived: true } : item
      )
    );
  };

  const handleDelete = (id: string) => {
    const target = allItems.find(item => item.id === id);
    if (target?.linkedInventoryItemId) {
      try {
        const rawInv = localStorage.getItem('cfb_church_inventory_v1');
        if (rawInv) {
          const parsedInv = JSON.parse(rawInv);
          if (Array.isArray(parsedInv)) {
            const nextInv = parsedInv.map((inv: any) =>
              inv.id === target.linkedInventoryItemId
                ? { ...inv, isEventResource: false, linkedResourceId: undefined }
                : inv
            );
            localStorage.setItem(
              'cfb_church_inventory_v1',
              JSON.stringify(nextInv)
            );
          }
        }
      } catch {
        // ignore
      }
    }
    persistItems(allItems.filter(item => item.id !== id));
  };

  const getRoomIconMeta = (cat: ChurchRoomResourceItem['category']) => {
    switch (cat) {
      case 'HALL':
        return {
          label: 'Sanctuary / Hall',
          icon: Building2,
          color:
            'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60',
        };
      case 'CLASSROOM':
        return {
          label: 'Classroom',
          icon: BookOpen,
          color:
            'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60',
        };
      default:
        return {
          label: 'Room / Hall',
          icon: DoorOpen,
          color:
            'bg-velaza-100 text-velaza-700 dark:bg-neutral-800 dark:text-neutral-300 border border-velaza-200 dark:border-neutral-700',
        };
    }
  };

  // ============================================================================
  // CREATE / EDIT ROOM OR RESOURCE WORKSPACE
  // ============================================================================
  if (workspaceMode === 'FORM') {
    const isResourceForm = category === 'RESOURCE';

    return (
      <div className="space-y-4 pb-24 animate-fade-in">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (returnToRoomFormAfterResource) {
                setReturnToRoomFormAfterResource(false);
                setCategory('HALL');
                return;
              }
              setWorkspaceMode('LIST');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h2 className="text-lg sm:text-xl font-extrabold text-velaza-900 dark:text-white truncate">
            {editingId
              ? isResourceForm
                ? 'Edit Resource & Equipment'
                : 'Edit Room / Hall'
              : isResourceForm
              ? 'Add Resource & Equipment'
              : 'Add Room / Hall'}
          </h2>
        </div>

        {isResourceForm ? (
          /* SEPARATED CARDS FORM FOR RESOURCES & EQUIPMENT */
          <form
            onSubmit={handleSave}
            data-skip-global-confirm="true"
            className="max-w-4xl space-y-4 pt-1"
          >
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                EQUIPMENT &amp; RESOURCE DETAILS
              </p>
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Equipment / Resource Name *
                </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g., QSC K12.2 Speakers, Shure Wireless Mic..."
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
                />
                <IconOnlyDropdownPicker
                  value={
                    RESOURCE_ONLY_ICON_OPTIONS.some(o => o.key === selectedIconKey)
                      ? selectedIconKey
                      : 'PROJECTORS'
                  }
                  onChange={setSelectedIconKey}
                  options={RESOURCE_ONLY_ICON_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Equipment Category
                </label>
                <CustomSelect
                  value={resourceEquipCategory}
                  onChange={setResourceEquipCategory}
                  options={RESOURCE_EQUIPMENT_CATEGORIES}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Serial / Asset Code
                </label>
                <input
                  type="text"
                  value={serialNumber}
                  onChange={e => setSerialNumber(e.target.value)}
                  placeholder="e.g., SN-884120"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-mono font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Quantity *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-mono font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                ROOM ASSIGNMENT, CONDITION &amp; NOTES
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Assigned Default Room / Hall
                </label>
                <CustomSelect
                  value={assignedRoomId}
                  onChange={setAssignedRoomId}
                  options={[
                    { value: '', label: 'Shared / Floating Event Equipment' },
                    ...allRoomsOnly.map(rm => ({
                      value: rm.id,
                      label: rm.name,
                    })),
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Condition Status
                </label>
                <CustomSelect
                  value={conditionStatus}
                  onChange={val => setConditionStatus(val as any)}
                  options={[
                    { value: 'GOOD', label: 'Good Condition' },
                    { value: 'NEEDS_REPAIR', label: 'Repair / Maintenance' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Assigned Team
                </label>
                <input
                  type="text"
                  value={assignedTeam}
                  onChange={e => setAssignedTeam(e.target.value)}
                  placeholder="e.g., Worship & Audio Team"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Specifications &amp; Handling Notes
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Setup notes, channel count, or room placement..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-medium text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            {!editingId && (
              <div className="pt-3 border-t border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-velaza-900 dark:text-white">
                    Also Add to Church Inventory
                  </p>
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                    Keep linked in Inventory for warranty &amp; service logs
                  </p>
                </div>
                <StandardToggleSwitch
                  checked={syncToInventory}
                  onChange={setSyncToInventory}
                  ariaLabel="Also Add to Church Inventory"
                />
              </div>
            )}
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setWorkspaceMode('LIST')}
                className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-brand-600 dark:hover:bg-brand-500 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                {editingId ? 'Update Equipment' : 'Save Equipment'}
              </button>
            </div>
          </form>
        ) : (
          /* SEPARATED CARDS FORM FOR ROOM / HALL */
          <form
            onSubmit={handleSave}
            data-skip-global-confirm="true"
            className="max-w-4xl space-y-4 pt-1"
          >
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                ROOM / HALL DETAILS
              </p>
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Room or Hall Name *
                </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g., Main Sanctuary, Fellowship Hall, Prayer Chapel..."
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
                />
                <IconOnlyDropdownPicker
                  value={
                    ROOM_ONLY_ICON_OPTIONS.some(o => o.key === selectedIconKey)
                      ? selectedIconKey
                      : 'HALL'
                  }
                  onChange={setSelectedIconKey}
                  options={ROOM_ONLY_ICON_OPTIONS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Seating Capacity
                </label>
                <input
                  type="number"
                  min={1}
                  value={capacity}
                  onChange={e => setCapacity(e.target.value)}
                  placeholder="e.g., 120"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-mono font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Building / Wing / Floor
                </label>
                <input
                  type="text"
                  value={floorOrWing}
                  onChange={e => setFloorOrWing(e.target.value)}
                  placeholder="e.g., Ground Floor • East Wing"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>

            </div>

            {/* ROOM LOCATION & MAP */}
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-velaza-700 dark:text-brand-400" />
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                    ROOM / VENUE LOCATION
                  </span>
                </div>

                <div className="inline-flex rounded-xl bg-white dark:bg-neutral-900 p-1 border border-velaza-200 dark:border-neutral-700">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOffSite(false);
                      if (!addressLocation) setAddressLocation('Main Church Campus');
                    }}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      !isOffSite
                        ? 'bg-velaza-800 dark:bg-brand-600 text-white'
                        : 'text-velaza-600 dark:text-neutral-400'
                    }`}
                  >
                    On Campus
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOffSite(true)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      isOffSite
                        ? 'bg-velaza-800 dark:bg-brand-600 text-white'
                        : 'text-velaza-600 dark:text-neutral-400'
                    }`}
                  >
                    Off Location
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5">
                <div className="flex-1">
                  <label className="block text-[11px] font-bold text-velaza-600 dark:text-neutral-400 mb-1">
                    {isOffSite ? 'Off Location Address / Venue' : 'Campus Location'}
                  </label>
                  <input
                    type="text"
                    value={addressLocation}
                    onChange={e => setAddressLocation(e.target.value)}
                    placeholder={
                      isOffSite
                        ? 'e.g., St. Thomas Convention Hall, MG Road'
                        : 'e.g., Main Church Campus'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMapSearchInput(addressLocation || 'Main Church Campus');
                    setIsMapPickerModalOpen(true);
                  }}
                  className="h-[42px] px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-brand-600 dark:hover:bg-brand-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Select on Map</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Room Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Acoustic setup, stage dimensions, or seating notes..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-medium text-velaza-900 dark:text-white focus:outline-none focus:border-brand-500"
              />
            </div>

            {/* ASSIGNED ROOM EQUIPMENT */}
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Speaker className="w-4 h-4 text-velaza-700 dark:text-brand-400" />
                  <h3 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                    ASSIGNED ROOM EQUIPMENT &amp; RESOURCES
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingRoomEquipment(prev => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                      isEditingRoomEquipment
                        ? 'bg-velaza-800 dark:bg-brand-600 border-velaza-800 dark:border-brand-600 text-white'
                        : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300'
                    }`}
                  >
                    {isEditingRoomEquipment ? (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Editing Equipment</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Edit Equipment</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setReturnToRoomFormAfterResource(true);
                      handleOpenCreate(true);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-brand-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create Equipment</span>
                  </button>
                </div>
              </div>

              {isEditingRoomEquipment && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-bold text-velaza-600 dark:text-neutral-400 mb-1">
                      Select Resource / Equipment
                    </label>
                    <CustomSelect
                      value={selectedEquipResId}
                      onChange={setSelectedEquipResId}
                      options={[
                        { value: '', label: 'Choose from Resources...' },
                        ...allResourcesOnly.map(r => ({
                          value: r.id,
                          label: `${r.name} (Qty: ${r.quantity || 1})`,
                        })),
                        { value: 'CUSTOM', label: '+ Type Custom Equipment' },
                      ]}
                    />
                  </div>

                  {selectedEquipResId === 'CUSTOM' && (
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-bold text-velaza-600 dark:text-neutral-400 mb-1">
                        Name
                      </label>
                      <input
                        type="text"
                        value={customEquipName}
                        onChange={e => setCustomEquipName(e.target.value)}
                        placeholder="e.g., Monitors"
                        className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-900 dark:text-white"
                      />
                    </div>
                  )}

                  <div
                    className={
                      selectedEquipResId === 'CUSTOM'
                        ? 'sm:col-span-2'
                        : 'sm:col-span-3'
                    }
                  >
                    <label className="block text-[11px] font-bold text-velaza-600 dark:text-neutral-400 mb-1">
                      Qty
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={equipQty}
                      onChange={e => setEquipQty(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-mono font-bold text-velaza-900 dark:text-white"
                    />
                  </div>

                  <div
                    className={
                      selectedEquipResId === 'CUSTOM'
                        ? 'sm:col-span-1'
                        : 'sm:col-span-3'
                    }
                  >
                    <button
                      type="button"
                      onClick={handleAddEquipmentToRoom}
                      className="w-full h-9 px-3 rounded-xl bg-velaza-800 dark:bg-brand-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Assign</span>
                    </button>
                  </div>
                </div>
              )}

              {assignedEquipment.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {assignedEquipment.map(eq => {
                    const vis = getResourceVisualMeta(eq.name || '');
                    const EqIcon = vis.icon;
                    return (
                      <div
                        key={eq.resourceId}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${vis.badgeClass}`}
                          >
                            <EqIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-velaza-900 dark:text-white truncate block">
                              {eq.name}
                            </span>
                            <span className="text-[11px] font-mono font-bold text-velaza-600 dark:text-brand-400">
                              Permanent Qty: {eq.quantity}
                            </span>
                          </div>
                        </div>
                        {isEditingRoomEquipment && (
                          <button
                            type="button"
                            onClick={() =>
                              setAssignedEquipment(prev =>
                                prev.filter(
                                  item => item.resourceId !== eq.resourceId
                                )
                              )
                            }
                            className="p-1 text-velaza-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-velaza-500 dark:text-neutral-400 py-2">
                  No permanent equipment assigned yet. Click <strong>Edit Equipment</strong> or{' '}
                  <strong>Create Equipment</strong> above to assign speakers, mixers, or mics.
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-velaza-200/80 dark:border-neutral-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setWorkspaceMode('LIST')}
                className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-brand-600 dark:hover:bg-brand-500 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                {editingId ? 'Update Room' : 'Save Room'}
              </button>
            </div>
          </form>
        )}

        {/* Interactive Select on Map Modal with Done / OK Button */}
        {isMapPickerModalOpen &&
          typeof document !== 'undefined' &&
          createPortal(
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 w-full max-w-lg p-5 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                      Select Location on Map
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMapPickerModalOpen(false)}
                    className="p-1 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={mapSearchInput}
                    onChange={e => setMapSearchInput(e.target.value)}
                    placeholder="Type venue name, street, or city..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none"
                  />

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      'Main Church Sanctuary',
                      'Church Annex & Youth Hall',
                      'Bethel Retreat Center',
                      'City Convention Hall',
                    ].map(preset => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setMapSearchInput(preset)}
                        className="px-2.5 py-1 rounded-lg bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-neutral-300 hover:border-emerald-500 cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl overflow-hidden border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 h-56">
                    <iframe
                      title="Interactive Location Picker"
                      width="100%"
                      height="100%"
                      loading="lazy"
                      src={`https://maps.google.com/maps?q=${encodeURIComponent(
                        mapSearchInput.trim() || 'Main Church Sanctuary'
                      )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                      className="w-full h-full border-0"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setIsMapPickerModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen =
                        mapSearchInput.trim() || 'Main Church Sanctuary';
                      setAddressLocation(chosen);
                      setMapUrl(
                        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          chosen
                        )}`
                      );
                      setIsMapPickerModalOpen(false);
                    }}
                    className="px-5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Done</span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    );
  }

  // ============================================================================
  // MAIN ROOMS & RESOURCES WORKSPACE
  // ============================================================================
  return (
    <div className="space-y-4 pb-24 animate-fade-in">
      {/* Desktop Single Header Row (No Subtitle) */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="hidden xl:block text-xl sm:text-2xl font-extrabold text-velaza-900 dark:text-white tracking-tight truncate">
          Rooms &amp; Resources
        </h2>

        <PageTopActions
          viewMode={displayMode}
          onViewModeChange={m => setDisplayMode(m as 'LIST' | 'CARDS')}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsSearchOpen(prev => {
                  const next = !prev;
                  if (next) {
                    setTimeout(() => searchInputRef.current?.focus(), 40);
                  } else {
                    setSearchQuery('');
                  }
                  return next;
                });
              }}
              title="Search rooms and resources"
              aria-label="Search rooms and resources"
              className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                isSearchOpen || Boolean(searchQuery)
                  ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-xs'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleOpenCreate(false)}
              className="hidden sm:inline-flex items-center gap-1.5 bg-velaza-800 dark:bg-emerald-600 text-white px-3.5 py-2 rounded-xl hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-all shadow-xs font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{activeTab === 'ROOMS' ? 'Add Room' : 'Add Resource'}</span>
            </button>
          </div>
        </PageTopActions>
      </div>

      {/* STANDARD RECESSED 2-TAB SWITCHER (Rooms | Resources) */}
      <div className="relative grid grid-cols-2 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full gap-1 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-white dark:bg-neutral-900 shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transform: `translate3d(${activeTab === 'ROOMS' ? '0%' : 'calc(100% + 0.25rem)'}, 0, 0)`,
          }}
        />
        <button
          type="button"
          onClick={() => setActiveTab('ROOMS')}
          className={`relative z-10 w-full py-2 sm:py-2.5 px-3 text-xs sm:text-sm font-bold rounded-lg transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'ROOMS'
              ? 'text-velaza-900 dark:text-white'
              : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
          }`}
        >
          <DoorOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="truncate">Rooms</span>
          <span className="px-1.5 py-0.2 rounded-md text-[10px] font-mono bg-velaza-100/80 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400">
            {allRoomsOnly.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('RESOURCES')}
          className={`relative z-10 w-full py-2 sm:py-2.5 px-3 text-xs sm:text-sm font-bold rounded-lg transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'RESOURCES'
              ? 'text-velaza-900 dark:text-white'
              : 'text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white'
          }`}
        >
          <Boxes className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="truncate">Resources</span>
          <span className="px-1.5 py-0.2 rounded-md text-[10px] font-mono bg-velaza-100/80 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400">
            {allResourcesOnly.length}
          </span>
        </button>
      </div>

      {/* Expandable Search Input */}
      {isSearchOpen && (
        <div className="relative">
          <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'ROOMS'
                ? 'Search room name, wing, location, or assigned equipment...'
                : 'Search speaker, mixer, microphone, or assigned room...'
            }
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* ROOMS OR RESOURCES DISPLAY (CARDS OR LIST VIEW) */}
      <div
        key={activeTab}
        className={`animate-fade-in ${
          displayMode === 'LIST'
            ? 'grid grid-cols-1 gap-2.5'
            : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5'
        }`}
      >
        {filteredItems.map(item => {
          const isResource = item.category === 'RESOURCE';
          const resourceVisual = isResource
            ? getResourceVisualMeta(item.name, item.notes || '')
            : null;
          const roomVisual = !isResource
            ? getRoomIconMeta(item.category)
            : null;
          const customIconComp = resolveCustomIconComponent(
            extractIconKeyFromNotes(item.notes || '')
          );
          const Icon =
            customIconComp ||
            (isResource ? resourceVisual!.icon : roomVisual!.icon);
          const iconBoxStyle = isResource
            ? resourceVisual!.badgeClass
            : roomVisual!.color;

          const isRepairCondition =
            isResource &&
            item.conditionStatus &&
            item.conditionStatus !== 'GOOD' &&
            item.conditionStatus !== 'FAIR';

          const isEquipExpanded = expandedEquipRoomIds.includes(item.id);
          const cleanNotes = (item.notes || '')
            .replace(/\[ICON:[A-Z_]+\]\s*/g, '')
            .replace(
              /^(SPEAKERS|MICROPHONES|MIXERS|STAGE_LIGHTS|INSTRUMENTS|PROJECTORS|FURNITURE)\s*•\s*/i,
              ''
            );

          return (
            <div
              key={item.id}
              className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 flex flex-col justify-between gap-3 shadow-2xs hover:border-velaza-300 dark:hover:border-neutral-700 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconBoxStyle}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white leading-snug break-words">
                        {item.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-velaza-500 dark:text-neutral-400 mt-0.5">
                        <span>
                          {isResource
                            ? resourceVisual!.label
                            : item.floorOrWing || 'Main Campus'}
                        </span>
                        {!isResource && item.capacity && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-bold">
                              <Users className="w-3 h-3" />
                              {item.capacity}
                            </span>
                          </>
                        )}
                        {isResource && (
                          <>
                            <span>·</span>
                            <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                              Qty: {item.quantity || item.capacity || 1}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isResource && (
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          isRepairCondition
                            ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
                        }`}
                      >
                        {isRepairCondition ? 'Repair' : 'Good'}
                      </span>
                    )}

                    <ActionMenu
                      items={[
                        {
                          label: isResource ? 'Edit Equipment' : 'Edit Room',
                          icon: Edit2,
                          onClick: () => handleOpenEdit(item),
                        },
                        ...(isResource
                          ? [
                              {
                                label: 'Shift Room',
                                icon: ArrowRightLeft,
                                onClick: () => {
                                  setShiftModalResource(item);
                                  setShiftTargetRoomId(
                                    item.assignedRoomId ||
                                      allRoomsOnly[0]?.id ||
                                      ''
                                  );
                                },
                              },
                            ]
                          : []),
                        {
                          label: 'Archive',
                          icon: Archive,
                          onClick: () => handleArchive(item.id),
                        },
                        {
                          label: isResource
                            ? 'Remove from Resources'
                            : 'Delete Room',
                          icon: Trash2,
                          variant: 'danger' as const,
                          onClick: () => handleDelete(item.id),
                        },
                      ]}
                    />
                  </div>
                </div>

                {/* Room Location / Map Row */}
                {!isResource && (item.addressLocation || item.mapUrl) && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-100 dark:border-neutral-800 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span className="truncate font-semibold text-velaza-700 dark:text-neutral-300">
                        {item.isOffSite ? 'Off Location: ' : 'On Campus: '}
                        {item.addressLocation || 'Church Campus'}
                      </span>
                    </div>
                    {(item.mapUrl || item.addressLocation) && (
                      <a
                        href={
                          item.mapUrl ||
                          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            item.addressLocation || item.name
                          )}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline shrink-0"
                      >
                        <span>Map</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {/* Room Installed Equipment inside Expand / Collapse Button */}
                {!isResource &&
                  item.assignedEquipment &&
                  item.assignedEquipment.length > 0 && (
                    <div className="rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleExpandRoomEquip(item.id)}
                        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-emerald-50/80 dark:hover:bg-emerald-950/40 transition-colors"
                      >
                        <span className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                          <Speaker className="w-3.5 h-3.5" />
                          <span>
                            Installed Room Equipment (
                            {item.assignedEquipment.length})
                          </span>
                        </span>
                        {isEquipExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                        )}
                      </button>

                      {isEquipExpanded && (
                        <div className="px-3 pb-2.5 pt-1 flex flex-wrap gap-1.5 border-t border-emerald-200/50 dark:border-emerald-900/40">
                          {item.assignedEquipment.map(eq => (
                            <span
                              key={eq.resourceId}
                              className="text-[11px] font-semibold text-velaza-800 dark:text-neutral-200 bg-white dark:bg-neutral-900 px-2.5 py-1 rounded-lg border border-velaza-200 dark:border-neutral-700"
                            >
                              {eq.name} ·{' '}
                              <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                                {eq.quantity}
                              </strong>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                {/* Resource Assigned Room Info Grid (Matches Inventory Card Style, Shift Room in 3-dot menu) */}
                {isResource && (
                  <div className="grid grid-cols-2 gap-2.5 bg-velaza-50/70 dark:bg-neutral-800/50 p-3 rounded-xl border border-velaza-100 dark:border-neutral-800 text-xs">
                    <div>
                      <span className="text-velaza-400 dark:text-neutral-500 block text-[11px]">
                        Assigned Room / Hall
                      </span>
                      <span className="font-bold text-velaza-800 dark:text-neutral-200 truncate block">
                        {item.assignedRoomName ||
                          item.floorOrWing ||
                          'Shared Event Pool'}
                      </span>
                    </div>
                    <div>
                      <span className="text-velaza-400 dark:text-neutral-500 block text-[11px]">
                        Available Units
                      </span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {item.quantity || item.capacity || 1} Ready
                      </span>
                    </div>
                  </div>
                )}

                {isRepairCondition && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs">
                    <span className="text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Under Repair / Maintenance</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-[11px] font-extrabold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      Remove from Resources
                    </button>
                  </div>
                )}
              </div>

              {cleanNotes && (
                <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800 text-xs">
                  <p className="text-velaza-600 dark:text-neutral-400 line-clamp-2">
                    {cleanNotes}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal to Shift Resource from One Room to Another */}
      {shiftModalResource &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 w-full max-w-md p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-velaza-900 dark:text-white flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-emerald-600" />
                  <span>Shift Equipment to Another Room</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShiftModalResource(null)}
                  className="p-1 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 rounded-xl bg-velaza-50 dark:bg-neutral-800 text-xs space-y-1">
                <p className="font-bold text-velaza-900 dark:text-white">
                  {shiftModalResource.name} (Qty:{' '}
                  {shiftModalResource.quantity || 1})
                </p>
                <p className="text-velaza-500 dark:text-neutral-400">
                  Currently in:{' '}
                  <strong>
                    {shiftModalResource.assignedRoomName ||
                      shiftModalResource.floorOrWing ||
                      'Shared Pool'}
                  </strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Select Destination Room / Hall
                </label>
                <CustomSelect
                  value={shiftTargetRoomId}
                  onChange={setShiftTargetRoomId}
                  options={allRoomsOnly.map(r => ({
                    value: r.id,
                    label: `${r.name} (${r.floorOrWing || 'Campus'})`,
                  }))}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShiftModalResource(null)}
                  className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleShiftResourceToRoom}
                  className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Confirm Room Shift</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Floating + Button */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="sm:hidden fixed bottom-20 right-4 z-40 no-print">
            <button
              type="button"
              onClick={() => handleOpenCreate(false)}
              aria-label="Add Room or Resource"
              className="w-14 h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 border-2 border-white dark:border-neutral-900 shadow-xl transition-transform active:scale-95 cursor-pointer"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>,
          document.body
        )}
    </div>
  );
};

export default RoomsResourcesManager;
