import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  QrCode,
  Printer,
  Bluetooth,
  Wifi,
  Search,
  UserCheck,
  ShieldCheck,
  Check,
  X,
  ArrowLeft,
  Phone,
  Users,
  Baby,
  Maximize2,
  Download,
  Hash,
  Calendar,
  BookOpen,
  DoorOpen,
  UserPlus,
  Copy,
  CheckCircle2,
} from 'lucide-react';
import {
  Member,
  ChurchEvent,
  SundaySchoolClass,
  ChurchRoomResourceItem,
  PrinterHardwareConfig,
  ConnectionCardConfig,
  getHouseholdGuardiansForMember,
  resolveMemberContact,
  isMemberUnder18,
  stripLeadingZeroFromPhone,
} from '../types';
import {
  formatAppDate,
  getMemberInitials,
  getMemberAvatarColor,
} from '../constants';
import { CustomSelect } from './CustomSelect';
import { PageTopActions } from './BulkActionSystem';
import { StandardToggleSwitch } from './StandardUIControls';
import { loadRoomsResourcesFromStorage } from './RoomsResourcesManager';

export { getHouseholdGuardiansForMember };

export interface SecurityTagCheckInRecord {
  id: string;
  targetType: 'EVENT' | 'SUNDAY_SCHOOL';
  targetId: string;
  targetTitle: string;
  childMemberId?: string;
  childName: string;
  guardianMemberId?: string;
  guardianName: string;
  guardianRelation: string;
  guardianPhone: string;
  roomOrClass: string;
  medicalOrAllergyNote?: string;
  securityCode: string;
  codeDigits: 4 | 6;
  checkedInAt: string;
  checkedOutAt?: string;
}

const KIOSK_RECORDS_STORAGE_KEY = 'cfb_kiosk_security_tags_v1';
export const PRINTER_CONFIG_STORAGE_KEY = 'cfb_printer_hardware_config_v1';

export const DEFAULT_PRINTER_CONFIG: PrinterHardwareConfig = {
  connectionMode: 'BROWSER',
  bluetoothDeviceName: 'Mobile Thermal Sticker Printer',
  wifiPrinterIp: '192.168.1.200',
  wifiPrinterPort: '9100',
  paperSize: '3x2_THERMAL',
  autoDownloadStickerOnPrint: true,
  defaultCodeDigits: 4,
};

export function loadPrinterHardwareConfig(): PrinterHardwareConfig {
  try {
    const raw = localStorage.getItem(PRINTER_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_PRINTER_CONFIG, ...parsed };
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_PRINTER_CONFIG;
}

export function savePrinterHardwareConfig(config: PrinterHardwareConfig) {
  try {
    localStorage.setItem(PRINTER_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore
  }
}

export function loadKioskTagRecords(): SecurityTagCheckInRecord[] {
  try {
    const raw = localStorage.getItem(KIOSK_RECORDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveKioskTagRecords(records: SecurityTagCheckInRecord[]) {
  try {
    localStorage.setItem(KIOSK_RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore
  }
}

export function generateSecurityTagCode(digits: 4 | 6 = 4): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const l1 = letters[Math.floor(Math.random() * letters.length)];
  const l2 = letters[Math.floor(Math.random() * letters.length)];
  const max = digits === 6 ? 900000 : 9000;
  const min = digits === 6 ? 100000 : 1000;
  const num = Math.floor(min + Math.random() * max);
  return `${l1}${l2}-${num}`;
}

export function downloadStickerSvgFile(
  record: SecurityTagCheckInRecord,
  churchName: string
) {
  if (typeof document === 'undefined') return;
  const dateStr = formatAppDate(record.checkedInAt.slice(0, 10));
  const cleanPhone = stripLeadingZeroFromPhone(record.guardianPhone) || 'On File';
  const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="380" viewBox="0 0 600 380">
    <rect width="600" height="380" fill="#f8fafc" rx="16"/>
    <!-- CHILD STICKER -->
    <rect x="20" y="18" width="560" height="162" fill="#ffffff" stroke="#0f172a" stroke-width="2.5" rx="12"/>
    <text x="38" y="46" font-family="sans-serif" font-size="11" font-weight="bold" fill="#047857">${(churchName || 'CHURCH').toUpperCase()} • CHILD SECURITY STICKER • ${dateStr}</text>
    <text x="38" y="84" font-family="sans-serif" font-size="24" font-weight="bold" fill="#0f172a">${record.childName}</text>
    <text x="38" y="112" font-family="sans-serif" font-size="13" font-weight="bold" fill="#334155">${record.roomOrClass} • ${record.targetTitle}</text>
    <text x="38" y="138" font-family="sans-serif" font-size="12" fill="#475569">Guardian: ${record.guardianName} (${record.guardianRelation}) • Tel: ${cleanPhone}</text>
    ${record.medicalOrAllergyNote ? `<text x="38" y="162" font-family="sans-serif" font-size="11" font-weight="bold" fill="#be123c">NOTE: ${record.medicalOrAllergyNote}</text>` : ''}
    <rect x="425" y="42" width="135" height="96" fill="#065f46" rx="10"/>
    <text x="492" y="68" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#a7f3d0">SECURITY CODE</text>
    <text x="492" y="110" text-anchor="middle" font-family="monospace" font-size="22" font-weight="bold" fill="#ffffff">${record.securityCode}</text>
    <!-- PARENT PICK-UP STICKER -->
    <rect x="20" y="198" width="560" height="162" fill="#ffffff" stroke="#334155" stroke-width="2" stroke-dasharray="6,5" rx="12"/>
    <text x="38" y="226" font-family="sans-serif" font-size="11" font-weight="bold" fill="#475569">${(churchName || 'CHURCH').toUpperCase()} • PARENT / GUARDIAN PICK-UP RECEIPT</text>
    <text x="38" y="262" font-family="sans-serif" font-size="19" font-weight="bold" fill="#0f172a">Guardian: ${record.guardianName} (${record.guardianRelation})</text>
    <text x="38" y="292" font-family="sans-serif" font-size="14" font-weight="bold" fill="#334155">Child: ${record.childName} • ${record.roomOrClass}</text>
    <text x="38" y="320" font-family="sans-serif" font-size="12" fill="#64748b">Present this matching code stub at pick-up • ${dateStr}</text>
    <rect x="425" y="222" width="135" height="96" fill="#0f172a" rx="10"/>
    <text x="492" y="248" text-anchor="middle" font-family="sans-serif" font-size="10" font-weight="bold" fill="#cbd5e1">MATCH CODE</text>
    <text x="492" y="290" text-anchor="middle" font-family="monospace" font-size="22" font-weight="bold" fill="#ffffff">${record.securityCode}</text>
  </svg>`;
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `security-sticker-${record.childName.replace(/\s+/g, '-').toLowerCase()}-${record.securityCode}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function printChildParentStickerLabel(
  record: SecurityTagCheckInRecord,
  churchName: string,
  printerMode: 'BROWSER' | 'BLUETOOTH' | 'WIFI' = 'BROWSER',
  wifiPrinterIp?: string
) {
  if (typeof window === 'undefined') return;
  const hwConfig = loadPrinterHardwareConfig();
  if (hwConfig.autoDownloadStickerOnPrint !== false) {
    downloadStickerSvgFile(record, churchName);
  }

  const oldFrame = document.getElementById('cfb-sticker-print-frame');
  if (oldFrame) oldFrame.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'cfb-sticker-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;

  const dateStr = formatAppDate(record.checkedInAt.slice(0, 10));
  const timeStr = new Date(record.checkedInAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const cleanPhone = stripLeadingZeroFromPhone(record.guardianPhone) || 'On File';

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Child & Parent Security Sticker — ${record.childName}</title>
        <style>
          @page {
            size: 3in 2in;
            margin: 0.08in;
          }
          body {
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
            margin: 0;
            padding: 8px;
            color: #111827;
          }
          .label-sheet {
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .sticker {
            border: 2px solid #111827;
            border-radius: 10px;
            padding: 10px 12px;
            page-break-inside: avoid;
            background: #ffffff;
          }
          .sticker-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1.5px dashed #9ca3af;
            padding-bottom: 4px;
            margin-bottom: 6px;
            font-size: 10px;
            font-weight: 800;
            text-transform: uppercase;
          }
          .child-name {
            font-size: 20px;
            font-weight: 900;
            line-height: 1.15;
            margin: 2px 0 4px 0;
          }
          .code-box {
            display: inline-block;
            font-family: monospace;
            font-size: 18px;
            font-weight: 900;
            padding: 3px 8px;
            border: 2px solid #111827;
            border-radius: 6px;
            letter-spacing: 1px;
          }
          .meta-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 6px;
            font-size: 11px;
            font-weight: 700;
          }
          .allergy {
            margin-top: 4px;
            font-size: 10px;
            font-weight: 800;
            padding: 2px 6px;
            border: 1px solid #111827;
            border-radius: 4px;
          }
        </style>
      </head>
      <body>
        <div class="label-sheet">
          <!-- STICKER 1: CHILD NAME BADGE -->
          <div class="sticker">
            <div class="sticker-header">
              <span>${churchName} • CHILD STICKER</span>
              <span>${dateStr} ${timeStr}</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <div class="child-name">${record.childName}</div>
                <div style="font-size:11px;font-weight:700;">${record.roomOrClass} • ${record.targetTitle}</div>
              </div>
              <div class="code-box">${record.securityCode}</div>
            </div>
            <div class="meta-row">
              <span>Guardian: ${record.guardianName} (${record.guardianRelation})</span>
              <span>Tel: ${cleanPhone}</span>
            </div>
            ${
              record.medicalOrAllergyNote
                ? `<div class="allergy">NOTE: ${record.medicalOrAllergyNote}</div>`
                : ''
            }
          </div>

          <!-- STICKER 2: PARENT / GUARDIAN PICK-UP STUB -->
          <div class="sticker">
            <div class="sticker-header">
              <span>${churchName} • PARENT PICK-UP RECEIPT</span>
              <span>PRESENT AT PICK-UP</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <div style="font-size:12px;font-weight:800;">Child: ${record.childName}</div>
                <div style="font-size:11px;font-weight:700;">Guardian: ${record.guardianName} (${record.guardianRelation})</div>
                <div style="font-size:10px;color:#4b5563;">${record.targetTitle} • ${dateStr}</div>
              </div>
              <div class="code-box">${record.securityCode}</div>
            </div>
          </div>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.focus();
              window.print();
              setTimeout(function() {
                if (window.frameElement) window.frameElement.remove();
              }, 1000);
            }, 200);
          };
        </script>
      </body>
    </html>
  `);
  doc.close();
}

export function printThermalSecuritySticker(opts: {
  childName: string;
  groupOrEventName: string;
  guardianName: string;
  guardianPhone?: string;
  securityCode: string;
  dateLabel?: string;
  churchName?: string;
}) {
  const hw = loadPrinterHardwareConfig();
  printChildParentStickerLabel(
    {
      id: `tag_${Date.now()}`,
      targetType: 'EVENT',
      targetId: 'event',
      targetTitle: opts.groupOrEventName,
      childName: opts.childName,
      guardianName: opts.guardianName,
      guardianRelation: 'Guardian',
      guardianPhone: stripLeadingZeroFromPhone(opts.guardianPhone),
      roomOrClass: opts.groupOrEventName,
      securityCode: opts.securityCode,
      codeDigits: opts.securityCode.replace(/\D/g, '').length === 6 ? 6 : 4,
      checkedInAt: new Date().toISOString(),
    },
    opts.churchName || 'Church',
    hw.connectionMode,
    hw.wifiPrinterIp
  );
}

// Deterministic clean SVG QR visual matrix so each Event / Class / Date has a unique QR pattern
export const CleanQrCodeMatrix: React.FC<{ value: string; size?: number }> = ({
  value,
  size = 180,
}) => {
  const cells = 25;
  const grid = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const matrix: boolean[][] = Array.from({ length: cells }, () =>
      Array(cells).fill(false)
    );
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[r0 + r][c0 + c] = border || center;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, cells - 7);
    drawFinder(cells - 7, 0);

    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inFinder =
          (r < 8 && c < 8) ||
          (r < 8 && c >= cells - 8) ||
          (r >= cells - 8 && c < 8);
        if (inFinder) continue;
        const charFactor = value.charCodeAt((r * cells + c) % Math.max(1, value.length)) || 17;
        const seed = (hash ^ (r * 37 + c * 23 + r * c * charFactor)) >>> 0;
        matrix[r][c] = seed % 2 === 0;
      }
    }
    return matrix;
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cells} ${cells}`}
      className="bg-white p-3 rounded-2xl border border-velaza-200 shadow-xs"
      shapeRendering="crispEdges"
    >
      {grid.map((row, rIdx) =>
        row.map((filled, cIdx) =>
          filled ? (
            <rect
              key={`${rIdx}_${cIdx}`}
              x={cIdx}
              y={rIdx}
              width={1}
              height={1}
              fill="#0f172a"
            />
          ) : null
        )
      )}
    </svg>
  );
};

interface CheckInKioskManagerProps {
  members: Member[];
  events?: ChurchEvent[];
  onSaveEvents?: (events: ChurchEvent[]) => void;
  sundaySchoolClasses?: SundaySchoolClass[];
  roomsResources?: ChurchRoomResourceItem[];
  printerConfig?: PrinterHardwareConfig;
  connectionCardConfig?: ConnectionCardConfig;
  groups?: string[];
  teams?: string[];
  onOpenPrinterSettings?: () => void;
  churchName?: string;
  initialTargetType?: 'EVENT' | 'SUNDAY_SCHOOL' | 'CONNECTION_CARD';
  initialTargetId?: string;
  defaultEventId?: string;
  embedded?: boolean;
  embeddedMode?: boolean;
  autoLaunchFullScreenKiosk?: boolean;
  onBack?: () => void;
  onCheckInEventMember?: (eventId: string, memberId: string) => void;
  onSubmitConnectionCard?: (payload: {
    fullName: string;
    phone: string;
    email: string;
    visitType: string;
    familySize: string;
    interests: string[];
    prayerRequest: string;
    alreadyBaptized?: boolean;
    wantsBaptism?: boolean;
    assignedMemberId?: string;
    assignedMemberName?: string;
    customFieldValues?: Record<string, string | boolean>;
  }) => void;
}

const DEFAULT_KIOSK_CC_CONFIG: ConnectionCardConfig = {
  showBaptizedSwitch: true,
  showWantsBaptismSwitch: true,
  showMinistryInterests: true,
  showAdminAssignment: true,
  customFields: [],
};

export const CheckInKioskManager: React.FC<CheckInKioskManagerProps> = ({
  members,
  events = [],
  onSaveEvents,
  sundaySchoolClasses = [],
  roomsResources,
  printerConfig: propPrinterConfig,
  connectionCardConfig,
  groups = [],
  teams = [],
  onOpenPrinterSettings,
  churchName = 'Church',
  initialTargetType = 'EVENT',
  initialTargetId,
  defaultEventId,
  embedded = false,
  embeddedMode = false,
  autoLaunchFullScreenKiosk = false,
  onBack,
  onCheckInEventMember,
  onSubmitConnectionCard,
}) => {
  const isEmbedded = embedded || embeddedMode;
  const hwConfig = useMemo(
    () => propPrinterConfig || loadPrinterHardwareConfig(),
    [propPrinterConfig]
  );

  const effectiveCcConfig = useMemo<ConnectionCardConfig>(() => {
    let localFallback: Partial<ConnectionCardConfig> = {};
    try {
      const raw = localStorage.getItem('velaza_connection_card_config_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') localFallback = parsed;
      }
    } catch {
      // ignore
    }
    return {
      ...DEFAULT_KIOSK_CC_CONFIG,
      ...localFallback,
      ...(connectionCardConfig || {}),
    };
  }, [connectionCardConfig]);

  const ministryOptions = useMemo(() => {
    const merged = Array.from(
      new Set([
        ...groups,
        ...teams,
        ...(groups.length === 0 && teams.length === 0
          ? [
              'Sunday School',
              'Small Groups',
              'Worship & Choir',
              'Youth Ministry',
              'Baptism',
              'Volunteering',
            ]
          : []),
      ])
    ).filter(Boolean);
    return merged;
  }, [groups, teams]);

  const [kioskMode, setKioskMode] = useState<
    'CHILD_SECURITY_TAG' | 'QR_SELF_CHECKIN' | 'ROSTER'
  >('QR_SELF_CHECKIN');

  const [isFullScreenKioskOpen, setIsFullScreenKioskOpen] = useState<boolean>(
    autoLaunchFullScreenKiosk
  );

  const [targetType, setTargetType] = useState<
    'EVENT' | 'SUNDAY_SCHOOL' | 'CONNECTION_CARD'
  >(initialTargetType);

  // Newcomer Connection Card kiosk state
  const [ccName, setCcName] = useState('');
  const [ccPhone, setCcPhone] = useState('');
  const [ccEmail, setCcEmail] = useState('');
  const [ccVisitType, setCcVisitType] = useState('First-Time Guest');
  const [ccFamilySize, setCcFamilySize] = useState('1');
  const [ccInterests, setCcInterests] = useState<string[]>([]);
  const [ccPrayer, setCcPrayer] = useState('');
  const [ccAlreadyBaptized, setCcAlreadyBaptized] = useState(false);
  const [ccWantsBaptism, setCcWantsBaptism] = useState(false);
  const [ccAssignedMemberId, setCcAssignedMemberId] = useState('');
  const [ccCustomValues, setCcCustomValues] = useState<
    Record<string, string | boolean>
  >({});
  const [ccSubmittedName, setCcSubmittedName] = useState<string | null>(null);
  const [ccCopiedLink, setCcCopiedLink] = useState(false);
  const [recentNewcomers, setRecentNewcomers] = useState<
    Array<{ id: string; fullName: string; phone: string; visitType: string; submittedAt: string }>
  >([]);

  const connectionCardUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://church-connect.local/connection-card';
    return `${window.location.origin}${window.location.pathname}?kiosk=connection-card`;
  }, []);

  const handleSubmitKioskConnectionCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ccName.trim()) return;
    const assignedMember = members.find(m => m.id === ccAssignedMemberId);
    const customFieldPayload: Record<string, string | boolean> = {};
    (effectiveCcConfig.customFields || []).forEach(cf => {
      const val = ccCustomValues[cf.id];
      if (val !== undefined && val !== '') {
        customFieldPayload[cf.name] = val;
      }
    });
    const payload = {
      fullName: ccName.trim(),
      phone: ccPhone.trim(),
      email: ccEmail.trim(),
      visitType: ccVisitType,
      familySize: ccFamilySize,
      interests: effectiveCcConfig.showMinistryInterests ? ccInterests : [],
      prayerRequest: ccPrayer.trim(),
      alreadyBaptized: effectiveCcConfig.showBaptizedSwitch
        ? ccAlreadyBaptized
        : undefined,
      wantsBaptism: effectiveCcConfig.showWantsBaptismSwitch
        ? ccWantsBaptism
        : undefined,
      assignedMemberId: effectiveCcConfig.showAdminAssignment
        ? ccAssignedMemberId || undefined
        : undefined,
      assignedMemberName: effectiveCcConfig.showAdminAssignment
        ? assignedMember?.name
        : undefined,
      customFieldValues:
        Object.keys(customFieldPayload).length > 0
          ? customFieldPayload
          : undefined,
    };
    if (onSubmitConnectionCard) {
      onSubmitConnectionCard(payload);
    }
    setRecentNewcomers(prev => [
      {
        id: `cc_${Date.now()}`,
        fullName: payload.fullName,
        phone: payload.phone,
        visitType: payload.visitType,
        submittedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
      ...prev,
    ]);
    setCcSubmittedName(payload.fullName);
    setCcName('');
    setCcPhone('');
    setCcEmail('');
    setCcFamilySize('1');
    setCcInterests([]);
    setCcPrayer('');
    setCcAlreadyBaptized(false);
    setCcWantsBaptism(false);
    setCcAssignedMemberId('');
    setCcCustomValues({});
  };

  const activeEvents = useMemo(
    () => events.filter(e => !e.isArchived),
    [events]
  );
  const activeClasses = useMemo(
    () => sundaySchoolClasses.filter(c => !c.isArchived),
    [sundaySchoolClasses]
  );

  const availableRooms = useMemo(() => {
    const rooms = roomsResources || loadRoomsResourcesFromStorage();
    return rooms.filter(r => !r.isArchived && r.category !== 'RESOURCE');
  }, [roomsResources]);

  const [selectedTargetId, setSelectedTargetId] = useState<string>(() => {
    if (initialTargetId || defaultEventId)
      return initialTargetId || defaultEventId || '';
    if (initialTargetType === 'SUNDAY_SCHOOL') {
      return activeClasses[0]?.id || '';
    }
    return activeEvents[0]?.id || '';
  });

  // Sunday dates for Sunday School check-in (Present / Upcoming 5 Sundays + Previous 2 Sundays)
  const sundayDateOptions = useMemo(() => {
    const list: { value: string; label: string }[] = [];
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diffToThisSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
    const baseSunday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + diffToThisSunday
    );

    for (let offset = -2; offset <= 5; offset++) {
      const d = new Date(baseSunday);
      d.setDate(baseSunday.getDate() + offset * 7);
      const iso = d.toISOString().slice(0, 10);
      const prefix =
        offset === 0
          ? 'This Sunday • '
          : offset === 1
          ? 'Next Sunday • '
          : offset < 0
          ? 'Past Sunday • '
          : 'Upcoming • ';
      list.push({
        value: iso,
        label: `${prefix}${formatAppDate(iso)}`,
      });
    }
    return list;
  }, []);

  const [selectedSundayDate, setSelectedSundayDate] = useState<string>(
    () => sundayDateOptions[2]?.value || new Date().toISOString().slice(0, 10)
  );

  const [codeDigits, setCodeDigits] = useState<4 | 6>(
    hwConfig.defaultCodeDigits || 4
  );
  const [previewSecurityCode, setPreviewSecurityCode] = useState<string>(() =>
    generateSecurityTagCode(hwConfig.defaultCodeDigits || 4)
  );

  // Child & Parent Security Tag form state
  const [childSearchText, setChildSearchText] = useState('');
  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [isChildDropdownOpen, setIsChildDropdownOpen] = useState(false);
  const childPickerRef = useRef<HTMLDivElement | null>(null);

  const [guardianSearchText, setGuardianSearchText] = useState('');
  const [selectedGuardianId, setSelectedGuardianId] = useState<string>('');
  const [guardianRelation, setGuardianRelation] = useState<string>('Parent');
  const [guardianPhone, setGuardianPhone] = useState<string>('');
  const [isGuardianDropdownOpen, setIsGuardianDropdownOpen] = useState(false);
  const guardianPickerRef = useRef<HTMLDivElement | null>(null);

  const [roomOrClass, setRoomOrClass] = useState<string>(() => {
    return availableRooms[0]?.name || 'Main Sanctuary';
  });
  const [medicalNote, setMedicalNote] = useState<string>('');

  // QR & Phone Self Check-In Lookup state
  const [selfLookupQuery, setSelfLookupQuery] = useState('');
  const [selfCheckedInIds, setSelfCheckedInIds] = useState<string[]>(() => {
    const currentEv = activeEvents.find(
      e => e.id === (initialTargetId || defaultEventId || activeEvents[0]?.id)
    );
    if (currentEv) {
      return (currentEv.attendees || [])
        .filter(a => a.checkedIn && a.memberId)
        .map(a => a.memberId as string);
    }
    return [];
  });

  // Persisted security tag check-in records
  const [tagRecords, setTagRecords] = useState<SecurityTagCheckInRecord[]>(() =>
    loadKioskTagRecords()
  );
  const [verifyCodeQuery, setVerifyCodeQuery] = useState('');

  useEffect(() => {
    setPreviewSecurityCode(generateSecurityTagCode(codeDigits));
  }, [codeDigits, selectedChildId]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        childPickerRef.current &&
        !childPickerRef.current.contains(e.target as Node)
      ) {
        setIsChildDropdownOpen(false);
      }
      if (
        guardianPickerRef.current &&
        !guardianPickerRef.current.contains(e.target as Node)
      ) {
        setIsGuardianDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  const selectedChildMember = useMemo(
    () => activeMembers.find(m => m.id === selectedChildId) || null,
    [activeMembers, selectedChildId]
  );

  const householdGuardians = useMemo(() => {
    if (!selectedChildMember) return [];
    return getHouseholdGuardiansForMember(selectedChildMember, activeMembers);
  }, [selectedChildMember, activeMembers]);

  // Room & Class dropdown options combining Rooms (no resources/inventory) + Sunday School Classes
  const roomAndClassOptions = useMemo(() => {
    const set = new Map<string, string>();
    availableRooms.forEach(r => {
      set.set(r.name, r.name);
    });
    activeClasses.forEach(c => {
      const label = c.room ? `${c.name} • ${c.room}` : c.name;
      set.set(label, label);
    });
    if (set.size === 0) {
      set.set('Main Sanctuary', 'Main Sanctuary');
      set.set('Beginner Class', 'Beginner Class');
    }
    return Array.from(set.entries()).map(([val, label]) => ({
      value: val,
      label,
    }));
  }, [availableRooms, activeClasses]);

  const handleSelectChildMember = (child: Member) => {
    setSelectedChildId(child.id);
    setChildSearchText(child.name);
    setIsChildDropdownOpen(false);

    // Auto-select Sunday School room if child is assigned to a class
    if (child.sundaySchoolClassId) {
      const assignedClass = activeClasses.find(
        c => c.id === child.sundaySchoolClassId
      );
      if (assignedClass) {
        const classRoomLabel = assignedClass.room
          ? `${assignedClass.name} • ${assignedClass.room}`
          : assignedClass.name;
        setRoomOrClass(classRoomLabel);
      }
    }

    const guardians = getHouseholdGuardiansForMember(child, activeMembers);
    const primary = guardians.find(g => g.isPrimary) || guardians[0];
    if (primary) {
      setSelectedGuardianId(primary.member.id);
      setGuardianSearchText(primary.member.name);
      setGuardianRelation(primary.relation);
      setGuardianPhone(
        stripLeadingZeroFromPhone(
          primary.member.mobile || primary.member.phone || ''
        )
      );
    } else {
      const resolved = resolveMemberContact(child, activeMembers);
      setSelectedGuardianId(resolved.parentMemberId || '');
      setGuardianSearchText(
        resolved.parentName || child.fatherName || child.motherName || ''
      );
      setGuardianRelation(resolved.parentRelationLabel || 'Parent');
      setGuardianPhone(stripLeadingZeroFromPhone(resolved.phone || ''));
    }
  };

  const matchingChildren = useMemo(() => {
    const q = childSearchText.trim().toLowerCase();
    const sorted = [...activeMembers].sort((a, b) => {
      const aChild = isMemberUnder18(a) ? 0 : 1;
      const bChild = isMemberUnder18(b) ? 0 : 1;
      if (aChild !== bChild) return aChild - bChild;
      return a.name.localeCompare(b.name);
    });
    if (!q) return sorted.slice(0, 35);
    return sorted
      .filter(
        m =>
          m.name.toLowerCase().includes(q) ||
          (m.familyName || '').toLowerCase().includes(q) ||
          (m.mobile || '').toLowerCase().includes(q)
      )
      .slice(0, 35);
  }, [activeMembers, childSearchText]);

  const matchingAdults = useMemo(() => {
    const q = guardianSearchText.trim().toLowerCase();
    const adults = activeMembers.filter(m => m.id !== selectedChildId);
    if (!q) return adults.slice(0, 30);
    return adults
      .filter(
        m =>
          m.name.toLowerCase().includes(q) ||
          (m.mobile || '').toLowerCase().includes(q) ||
          (m.familyName || '').toLowerCase().includes(q)
      )
      .slice(0, 30);
  }, [activeMembers, guardianSearchText, selectedChildId]);

  const currentTargetTitle = useMemo(() => {
    if (targetType === 'SUNDAY_SCHOOL') {
      return (
        activeClasses.find(c => c.id === selectedTargetId)?.name ||
        'Sunday School'
      );
    }
    return (
      activeEvents.find(e => e.id === selectedTargetId)?.title ||
      'Sunday Service'
    );
  }, [targetType, selectedTargetId, activeClasses, activeEvents]);

  const currentTargetDate = useMemo(() => {
    if (targetType === 'SUNDAY_SCHOOL') {
      return selectedSundayDate || new Date().toISOString().slice(0, 10);
    }
    const targetEv = activeEvents.find(e => e.id === selectedTargetId);
    return targetEv?.date || new Date().toISOString().slice(0, 10);
  }, [targetType, selectedSundayDate, activeEvents, selectedTargetId]);

  // Unique QR payload for each Event / Sunday School class + Date
  const uniqueQrValue = useMemo(() => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://churchfinbook.app';
    return `${origin}/?kiosk=checkin&type=${targetType}&id=${encodeURIComponent(
      selectedTargetId || 'default'
    )}&title=${encodeURIComponent(currentTargetTitle)}&date=${currentTargetDate}`;
  }, [targetType, selectedTargetId, currentTargetTitle, currentTargetDate]);

  const handleToggleGeneralMemberCheckIn = (member: Member) => {
    const alreadyCheckedIn = selfCheckedInIds.includes(member.id);
    if (alreadyCheckedIn) {
      // Cancel accidental check-in
      setSelfCheckedInIds(prev => prev.filter(id => id !== member.id));
      if (targetType === 'EVENT' && selectedTargetId && onSaveEvents) {
        const nextEvents = events.map(ev => {
          if (ev.id !== selectedTargetId) return ev;
          return {
            ...ev,
            attendees: (ev.attendees || []).map(a =>
              a.memberId === member.id ? { ...a, checkedIn: false } : a
            ),
          };
        });
        onSaveEvents(nextEvents);
      }
      return;
    }

    setSelfCheckedInIds(prev => [...prev, member.id]);
    if (targetType === 'EVENT' && selectedTargetId) {
      if (onCheckInEventMember) {
        onCheckInEventMember(selectedTargetId, member.id);
      } else if (onSaveEvents) {
        const nextEvents = events.map(ev => {
          if (ev.id !== selectedTargetId) return ev;
          const exists = (ev.attendees || []).some(
            a => a.memberId === member.id
          );
          const nextAttendees = exists
            ? (ev.attendees || []).map(a =>
                a.memberId === member.id
                  ? {
                      ...a,
                      checkedIn: true,
                      checkedInAt: new Date().toISOString(),
                    }
                  : a
              )
            : [
                {
                  id: `att_${Date.now()}_${member.id}`,
                  memberId: member.id,
                  name: member.name,
                  phone: stripLeadingZeroFromPhone(member.mobile),
                  email: member.email,
                  rsvpStatus: 'CONFIRMED' as const,
                  checkedIn: true,
                  checkedInAt: new Date().toISOString(),
                },
                ...(ev.attendees || []),
              ];
          return { ...ev, attendees: nextAttendees };
        });
        onSaveEvents(nextEvents);
      }
    }
  };

  const handleCancelTagRecord = (recordId: string, childMemId?: string) => {
    const next = tagRecords.filter(r => r.id !== recordId);
    setTagRecords(next);
    saveKioskTagRecords(next);
    if (childMemId) {
      setSelfCheckedInIds(prev => prev.filter(id => id !== childMemId));
    }
  };

  const handleIssueAndPrintSticker = (e: React.FormEvent) => {
    e.preventDefault();
    const finalChildName = childSearchText.trim();
    const finalGuardianName = guardianSearchText.trim() || 'Parent / Guardian';
    if (!finalChildName) return;

    const code = previewSecurityCode || generateSecurityTagCode(codeDigits);
    const cleanPhone = stripLeadingZeroFromPhone(guardianPhone);
    const newRecord: SecurityTagCheckInRecord = {
      id: `ktag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      targetType: targetType === 'SUNDAY_SCHOOL' ? 'SUNDAY_SCHOOL' : 'EVENT',
      targetId: selectedTargetId,
      targetTitle: currentTargetTitle,
      childMemberId: selectedChildId || undefined,
      childName: finalChildName,
      guardianMemberId: selectedGuardianId || undefined,
      guardianName: finalGuardianName,
      guardianRelation: guardianRelation || 'Parent',
      guardianPhone: cleanPhone,
      roomOrClass: roomOrClass.trim() || currentTargetTitle,
      medicalOrAllergyNote: medicalNote.trim() || undefined,
      securityCode: code,
      codeDigits,
      checkedInAt: new Date().toISOString(),
    };

    const next = [newRecord, ...tagRecords];
    setTagRecords(next);
    saveKioskTagRecords(next);

    if (selectedChildId && !selfCheckedInIds.includes(selectedChildId)) {
      setSelfCheckedInIds(prev => [...prev, selectedChildId]);
    }

    if (
      targetType === 'EVENT' &&
      selectedTargetId &&
      selectedChildId &&
      onCheckInEventMember
    ) {
      onCheckInEventMember(selectedTargetId, selectedChildId);
    }

    printChildParentStickerLabel(
      newRecord,
      churchName,
      hwConfig.connectionMode,
      hwConfig.wifiPrinterIp
    );

    setChildSearchText('');
    setSelectedChildId('');
    setMedicalNote('');
    setPreviewSecurityCode(generateSecurityTagCode(codeDigits));
  };

  const selfLookupMatches = useMemo(() => {
    const q = selfLookupQuery.trim().toLowerCase();
    if (!q) return activeMembers.slice(0, 14);
    return activeMembers
      .filter(
        m =>
          m.name.toLowerCase().includes(q) ||
          stripLeadingZeroFromPhone(m.mobile).toLowerCase().includes(q) ||
          (m.familyName || '').toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [activeMembers, selfLookupQuery]);

  const filteredTagRecords = useMemo(() => {
    const q = verifyCodeQuery.trim().toLowerCase();
    return tagRecords.filter(r => {
      if (selectedTargetId && r.targetId !== selectedTargetId) return false;
      if (!q) return true;
      return (
        r.securityCode.toLowerCase().includes(q) ||
        r.childName.toLowerCase().includes(q) ||
        r.guardianName.toLowerCase().includes(q)
      );
    });
  }, [tagRecords, selectedTargetId, verifyCodeQuery]);

  // Full-Screen Split Kiosk Mode (Warm Ivory & Alabaster Light Theme, Static Event/Date/Count Header, Large QR on Left, Compact Search on Right)
  const renderFullScreenSplitKiosk = () => {
    if (!isFullScreenKioskOpen || typeof document === 'undefined') return null;
    const totalCheckedInCount =
      filteredTagRecords.length + selfCheckedInIds.length;
    return createPortal(
      <div
        style={{ backgroundColor: '#FAF8F5' }}
        className="fixed inset-0 z-[9999] text-velaza-950 flex flex-col overflow-y-auto animate-fade-in"
      >
        {/* Top Bar with Active Event / Class Name, Date, Checked-In Count, 4/6-Digit Dropdown, & Close (X) Button */}
        <div
          style={{ backgroundColor: '#FFFFFF' }}
          className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8 py-3.5 border-b border-[#E6E1D6] shadow-2xs shrink-0"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-velaza-800 text-white flex items-center justify-center shrink-0 shadow-xs">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-velaza-600 truncate">
                {churchName} •{' '}
                {targetType === 'SUNDAY_SCHOOL'
                  ? 'Sunday School Check-In'
                  : 'Event Check-In'}
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-0.5">
                <h2 className="text-base sm:text-xl font-extrabold text-velaza-950 truncate">
                  {currentTargetTitle}
                </h2>
                <span className="text-velaza-400">·</span>
                <span className="text-xs sm:text-sm font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                  {formatAppDate(currentTargetDate)}
                </span>
                <span className="text-xs sm:text-sm font-mono font-bold text-velaza-800 bg-[#F3EFE6] border border-[#E6E1D6] px-2.5 py-0.5 rounded-lg tabular-nums">
                  {totalCheckedInCount} Checked In
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsFullScreenKioskOpen(false)}
              aria-label="Exit Full-Screen Kiosk Mode"
              title="Close Kiosk Mode"
              className="w-10 h-10 rounded-xl bg-[#F3EFE6] hover:bg-rose-600 hover:text-white border border-[#E6E1D6] flex items-center justify-center text-velaza-900 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Split-Screen Content: Left Extra-Large QR Scan + Right Touchscreen Search & Check-In */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-8 max-w-7xl w-full mx-auto items-stretch">
          {/* LEFT PANEL: Extra-Large Scannable QR Code */}
          <div
            style={{ backgroundColor: '#FFFFFF' }}
            className="lg:col-span-5 border border-[#E6E1D6] rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-5 shadow-sm"
          >
            <div className="space-y-1">
              <span className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">
                Option 1 • Scan with Phone Camera
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-velaza-950">
                QR Self Check-In
              </h3>
              <p className="text-xs sm:text-sm text-velaza-600 max-w-xs mx-auto">
                Scan this QR code with your phone camera to check in for{' '}
                <strong className="text-velaza-950">{currentTargetTitle}</strong> on{' '}
                <strong className="font-mono text-velaza-950">
                  {formatAppDate(currentTargetDate)}
                </strong>
                .
              </p>
            </div>

            <div className="p-5 rounded-3xl bg-[#FAF8F5] border-2 border-[#E6E1D6] shadow-md">
              <CleanQrCodeMatrix value={uniqueQrValue} size={280} />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const firstUnchecked = activeMembers.find(
                    m => !selfCheckedInIds.includes(m.id)
                  );
                  if (firstUnchecked) {
                    handleToggleGeneralMemberCheckIn(firstUnchecked);
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-[#F3EFE6] hover:bg-velaza-800 hover:text-white text-velaza-900 border border-[#E6E1D6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Simulate Mobile QR Check-In</span>
              </button>
            </div>
          </div>

          {/* RIGHT PANEL: Touchscreen Search by Name or Phone (Big Lengthy Search Box) */}
          <div
            style={{ backgroundColor: '#FFFFFF' }}
            className="lg:col-span-7 border border-[#E6E1D6] rounded-3xl p-6 sm:p-8 flex flex-col space-y-5 shadow-sm"
          >
            <div className="space-y-3">
              <div>
                <span className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">
                  Option 2 • Touchscreen Check-In
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold text-velaza-950">
                  Search Member or Family
                </h3>
              </div>

              {/* Big Lengthy Search Input */}
              <div className="relative w-full">
                <Search className="w-5 h-5 text-velaza-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={selfLookupQuery}
                  onChange={e => setSelfLookupQuery(e.target.value)}
                  placeholder="Search member name or phone number..."
                  style={{ backgroundColor: '#FAF8F5' }}
                  className="w-full pl-12 pr-11 py-3.5 sm:py-4 rounded-2xl border-2 border-[#D8D1C5] text-base sm:text-lg font-bold text-velaza-950 placeholder:text-velaza-500 focus:outline-none focus:border-velaza-800 shadow-2xs"
                />
                {selfLookupQuery && (
                  <button
                    type="button"
                    onClick={() => setSelfLookupQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-velaza-500 hover:text-velaza-900 p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 divide-y divide-[#EFECE6] max-h-[450px] overflow-y-auto pr-1 custom-scrollbar">
              {selfLookupMatches.map(m => {
                const isCheckedIn = selfCheckedInIds.includes(m.id);
                const isChild = isMemberUnder18(m);
                const cleanPhone = stripLeadingZeroFromPhone(m.mobile);
                return (
                  <div
                    key={m.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                          m.name
                        )}`}
                      >
                        {getMemberInitials(m.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-velaza-950 truncate">
                          {m.name}
                        </p>
                        <p className="text-xs text-velaza-600 truncate">
                          {isChild ? 'Child / Youth (Sticker Tag)' : 'Member'}
                          {m.familyName ? ` · ${m.familyName}` : ''}
                          {cleanPhone
                            ? ` · ••••${cleanPhone.slice(-4)}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isCheckedIn ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>Checked In</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleGeneralMemberCheckIn(m)}
                            title="Cancel accidental check-in"
                            aria-label="Cancel check-in"
                            className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleGeneralMemberCheckIn(m)}
                            className="px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 text-white text-xs font-bold cursor-pointer"
                          >
                            Check In
                          </button>
                          {isChild && (
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectChildMember(m);
                                const guardians = getHouseholdGuardiansForMember(
                                  m,
                                  activeMembers
                                );
                                const primary =
                                  guardians.find(g => g.isPrimary) ||
                                  guardians[0];
                                const code = generateSecurityTagCode(codeDigits);
                                const rec: SecurityTagCheckInRecord = {
                                  id: `ktag_${Date.now()}`,
                                  targetType: targetType === 'SUNDAY_SCHOOL' ? 'SUNDAY_SCHOOL' : 'EVENT',
                                  targetId: selectedTargetId,
                                  targetTitle: currentTargetTitle,
                                  childMemberId: m.id,
                                  childName: m.name,
                                  guardianName:
                                    primary?.member.name || 'Guardian',
                                  guardianRelation:
                                    primary?.relation || 'Parent',
                                  guardianPhone: stripLeadingZeroFromPhone(
                                    primary?.member.mobile || m.mobile
                                  ),
                                  roomOrClass,
                                  securityCode: code,
                                  codeDigits,
                                  checkedInAt: new Date().toISOString(),
                                };
                                const next = [rec, ...tagRecords];
                                setTagRecords(next);
                                saveKioskTagRecords(next);
                                handleToggleGeneralMemberCheckIn(m);
                                printChildParentStickerLabel(
                                  rec,
                                  churchName,
                                  hwConfig.connectionMode,
                                  hwConfig.wifiPrinterIp
                                );
                              }}
                              className="px-3 py-2 rounded-xl bg-[#F3EFE6] hover:bg-[#E6E1D6] text-velaza-900 border border-[#D8D1C5] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Print Tag</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  return (
    <div className="space-y-4 pb-24 animate-fade-in">
      {renderFullScreenSplitKiosk()}

      {/* Desktop Single Header Row (Mobile/Tablet uses App.tsx single header + PageTopActions portal) */}
      {!isEmbedded && (
        <div className="hidden xl:flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            )}
            <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
              Check-In Kiosk
            </h2>
          </div>

          <PageTopActions>
            {/* Top-Right 4/6-Digit Security Code Dropdown */}
            <div className="w-32 sm:w-36">
              <CustomSelect
                value={String(codeDigits)}
                onChange={val => setCodeDigits(val === '6' ? 6 : 4)}
                options={[
                  { value: '4', label: '4-Digit Code' },
                  { value: '6', label: '6-Digit Code' },
                ]}
              />
            </div>

            <button
              type="button"
              onClick={() => setIsFullScreenKioskOpen(true)}
              title="Open Full-Screen Self Check-In Kiosk"
              className="px-3 h-9 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs hover:bg-velaza-900 cursor-pointer shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Full-Screen Kiosk</span>
            </button>
          </PageTopActions>
        </div>
      )}

      {/* HIGH-VISIBILITY SESSION SELECTOR BANNER (Event Check-In vs Sunday School vs Connection Card) */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-3.5 sm:p-4 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Prominent 3-Option Check-In Scope Cards */}
          <div className="grid grid-cols-3 gap-2 sm:w-auto sm:min-w-[480px]">
            <button
              type="button"
              onClick={() => {
                setTargetType('EVENT');
                setSelectedTargetId(activeEvents[0]?.id || '');
              }}
              className={`px-3 py-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                targetType === 'EVENT'
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600 shadow-xs'
                  : 'bg-velaza-50/70 dark:bg-neutral-800/70 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">Event Check-In</p>
                <p className="text-[10px] opacity-80 truncate hidden sm:block">
                  Services &amp; Events
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setTargetType('SUNDAY_SCHOOL');
                setSelectedTargetId(activeClasses[0]?.id || '');
              }}
              className={`px-3 py-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                targetType === 'SUNDAY_SCHOOL'
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600 shadow-xs'
                  : 'bg-velaza-50/70 dark:bg-neutral-800/70 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">
                  Sunday School
                </p>
                <p className="text-[10px] opacity-80 truncate hidden sm:block">
                  Classes &amp; Kids
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setTargetType('CONNECTION_CARD');
                setCcSubmittedName(null);
              }}
              className={`px-3 py-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                targetType === 'CONNECTION_CARD'
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600 shadow-xs'
                  : 'bg-velaza-50/70 dark:bg-neutral-800/70 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
              }`}
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">
                  Connection Card
                </p>
                <p className="text-[10px] opacity-80 truncate hidden sm:block">
                  Newcomer Welcome
                </p>
              </div>
            </button>
          </div>

          {/* Active Event or Class Picker + Sunday Date Dropdown */}
          {targetType !== 'CONNECTION_CARD' && (
            <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <div className="flex-1 sm:max-w-xs">
                <CustomSelect
                  value={selectedTargetId}
                  onChange={setSelectedTargetId}
                  options={
                    targetType === 'SUNDAY_SCHOOL'
                      ? activeClasses.map(c => ({
                          value: c.id,
                          label: `${c.name}${c.room ? ` (${c.room})` : ''}`,
                        }))
                      : activeEvents.map(e => ({
                          value: e.id,
                          label: `${e.title} (${formatAppDate(e.date)})`,
                        }))
                  }
                />
              </div>

              {targetType === 'SUNDAY_SCHOOL' && (
                <div className="sm:w-56">
                  <CustomSelect
                    value={selectedSundayDate}
                    onChange={setSelectedSundayDate}
                    options={sundayDateOptions}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* CONNECTION CARD (NEWCOMER) KIOSK EXPERIENCE */}
      {targetType === 'CONNECTION_CARD' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Scannable Newcomer QR Code Card */}
          <div className="lg:col-span-4 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 text-center">
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-velaza-900 dark:text-white">
                Scan to Connect
              </h3>
              <p className="text-xs text-velaza-500 dark:text-neutral-400">
                Newcomers can scan with their phone camera to fill out the {churchName} Connection Card.
              </p>
            </div>
            <div className="mx-auto w-48 h-48 rounded-2xl bg-white p-3 border border-velaza-200 shadow-xs flex items-center justify-center">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
                  connectionCardUrl
                )}`}
                alt="Connection Card QR Code"
                className="w-full h-full object-contain"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(connectionCardUrl);
                setCcCopiedLink(true);
                setTimeout(() => setCcCopiedLink(false), 2000);
              }}
              className="w-full py-2 px-3 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-neutral-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-velaza-200 dark:hover:bg-neutral-700 cursor-pointer"
            >
              {ccCopiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Connection Card Link</span>
                </>
              )}
            </button>

            {recentNewcomers.length > 0 && (
              <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 text-left space-y-2">
                <p className="text-[11px] font-bold text-velaza-500 dark:text-neutral-400">
                  Checked In Today ({recentNewcomers.length})
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
                  {recentNewcomers.map(nc => (
                    <div
                      key={nc.id}
                      className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-velaza-50 dark:bg-neutral-800/60"
                    >
                      <span className="font-bold text-velaza-900 dark:text-white truncate">
                        {nc.fullName}
                      </span>
                      <span className="text-[11px] text-velaza-500 dark:text-neutral-400 shrink-0 tabular-nums">
                        {nc.submittedAt}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Direct Kiosk Tap-to-Fill Connection Card Form */}
          <div className="lg:col-span-8 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6">
            {ccSubmittedName ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold text-velaza-900 dark:text-white">
                    Welcome, {ccSubmittedName}!
                  </h3>
                  <p className="text-sm text-velaza-600 dark:text-neutral-400">
                    Thank you for connecting with {churchName}. Our welcome team has received your card.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCcSubmittedName(null)}
                  className="px-5 py-2.5 rounded-xl bg-velaza-900 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Submit Another Guest
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitKioskConnectionCard}
                data-skip-global-confirm="true"
                className="space-y-4"
              >
                <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-3">
                  <h3 className="text-base font-extrabold text-velaza-900 dark:text-white">
                    Newcomer Connection Card
                  </h3>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {churchName}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={ccName}
                      onChange={e => setCcName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={ccPhone}
                      onChange={e => setCcPhone(e.target.value)}
                      placeholder="Phone number"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={ccEmail}
                      onChange={e => setCcEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                        Visit Type
                      </label>
                      <CustomSelect
                        value={ccVisitType}
                        onChange={setCcVisitType}
                        options={[
                          { value: 'First-Time Guest', label: 'First-Time Guest' },
                          { value: 'Returning Visitor', label: 'Returning Visitor' },
                          { value: 'New to Area', label: 'New to Area' },
                          { value: 'Looking for Church Home', label: 'Church Home' },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                        Family Size
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={ccFamilySize}
                        onChange={e => setCcFamilySize(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>

                {(effectiveCcConfig.showBaptizedSwitch ||
                  effectiveCcConfig.showWantsBaptismSwitch) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {effectiveCcConfig.showBaptizedSwitch && (
                      <div className="px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-800/60 flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-velaza-800 dark:text-neutral-200">
                          Already Baptized
                        </span>
                        <StandardToggleSwitch
                          checked={ccAlreadyBaptized}
                          onChange={setCcAlreadyBaptized}
                          ariaLabel="Already Baptized"
                        />
                      </div>
                    )}
                    {effectiveCcConfig.showWantsBaptismSwitch && (
                      <div className="px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-800/60 flex items-center justify-between gap-3">
                        <span className="text-xs font-bold text-velaza-800 dark:text-neutral-200">
                          Interested in Baptism / Believers Class
                        </span>
                        <StandardToggleSwitch
                          checked={ccWantsBaptism}
                          onChange={setCcWantsBaptism}
                          ariaLabel="Interested in Baptism"
                        />
                      </div>
                    )}
                  </div>
                )}

                {effectiveCcConfig.showMinistryInterests && (
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                      Connect with Ministry / Fellowship
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {ministryOptions.map(topic => {
                        const active = ccInterests.includes(topic);
                        return (
                          <button
                            key={topic}
                            type="button"
                            onClick={() =>
                              setCcInterests(prev =>
                                prev.includes(topic)
                                  ? prev.filter(t => t !== topic)
                                  : [...prev, topic]
                              )
                            }
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                            }`}
                          >
                            {topic}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(effectiveCcConfig.customFields || []).length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {(effectiveCcConfig.customFields || []).map(cf => {
                      const val = ccCustomValues[cf.id];
                      if (cf.type === 'CHECKBOX') {
                        const checked = Boolean(val);
                        return (
                          <div
                            key={cf.id}
                            className="px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-velaza-50/50 dark:bg-neutral-800/60 flex items-center justify-between gap-3"
                          >
                            <span className="text-xs font-bold text-velaza-800 dark:text-neutral-200">
                              {cf.name}
                            </span>
                            <StandardToggleSwitch
                              checked={checked}
                              onChange={next =>
                                setCcCustomValues(prev => ({
                                  ...prev,
                                  [cf.id]: next,
                                }))
                              }
                              ariaLabel={cf.name}
                            />
                          </div>
                        );
                      }
                      if (cf.type === 'DROPDOWN') {
                        return (
                          <div key={cf.id}>
                            <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                              {cf.name}
                            </label>
                            <CustomSelect
                              value={typeof val === 'string' ? val : ''}
                              onChange={next =>
                                setCcCustomValues(prev => ({
                                  ...prev,
                                  [cf.id]: next,
                                }))
                              }
                              options={[
                                { value: '', label: `Select ${cf.name}...` },
                                ...(cf.options || []).map(o => ({
                                  value: o,
                                  label: o,
                                })),
                              ]}
                            />
                          </div>
                        );
                      }
                      return (
                        <div key={cf.id}>
                          <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                            {cf.name}
                          </label>
                          <input
                            type={cf.type === 'DATE' ? 'date' : 'text'}
                            value={typeof val === 'string' ? val : ''}
                            onChange={e =>
                              setCcCustomValues(prev => ({
                                ...prev,
                                [cf.id]: e.target.value,
                              }))
                            }
                            placeholder={cf.name}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white outline-none focus:border-emerald-500"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {effectiveCcConfig.showAdminAssignment && (
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                      Usher / Admin Follow-Up Assignment (Optional)
                    </label>
                    <CustomSelect
                      value={ccAssignedMemberId}
                      onChange={setCcAssignedMemberId}
                      options={[
                        { value: '', label: 'Unassigned' },
                        ...members
                          .filter(m => !m.isArchived)
                          .slice(0, 60)
                          .map(m => ({ value: m.id, label: m.name })),
                      ]}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                    Prayer Request or Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={ccPrayer}
                    onChange={e => setCcPrayer(e.target.value)}
                    placeholder="How can our pastors pray for you today?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-velaza-900 dark:bg-emerald-600 hover:bg-velaza-800 dark:hover:bg-emerald-700 text-white text-sm font-extrabold cursor-pointer transition-colors"
                >
                  Submit Connection Card
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Mode Switcher Tabs (Event & Sunday School Check-In) */}
      {targetType !== 'CONNECTION_CARD' && (
        <div className="grid grid-cols-3 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl w-full gap-1">
          {(
            [
              {
                id: 'QR_SELF_CHECKIN',
                label: 'QR & Self Kiosk',
                icon: QrCode,
              },
              {
                id: 'CHILD_SECURITY_TAG',
                label: 'Child + Parent Tag',
                icon: ShieldCheck,
              },
              {
                id: 'ROSTER',
                label: `Checked-In (${filteredTagRecords.length + selfCheckedInIds.length})`,
                icon: UserCheck,
              },
            ] as const
          ).map(tab => {
            const Icon = tab.icon;
            const isActive = kioskMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKioskMode(tab.id)}
                className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap truncate cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                    : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          MODE 1: CHILD & PARENT SECURITY TAG + LIVE DUAL STICKER PREVIEW
      ===================================================================== */}
      {targetType !== 'CONNECTION_CARD' && kioskMode === 'CHILD_SECURITY_TAG' && (
        <form
          onSubmit={handleIssueAndPrintSticker}
          data-skip-global-confirm="true"
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-6 space-y-5 shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                Issue Child &amp; Parent Matching Security Sticker
              </h3>
              <p className="text-xs text-velaza-500 dark:text-neutral-400">
                Active Session: <span className="font-bold text-velaza-800 dark:text-neutral-200">{currentTargetTitle}</span>
              </p>
            </div>

            <div className="w-40">
              <CustomSelect
                value={String(codeDigits)}
                onChange={val => setCodeDigits(val === '6' ? 6 : 4)}
                options={[
                  { value: '4', label: '4-Digit Code' },
                  { value: '6', label: '6-Digit Code' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Searchable Child / Student Picker */}
            <div ref={childPickerRef} className="relative">
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Child / Student Name *
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={childSearchText}
                  onFocus={() => setIsChildDropdownOpen(true)}
                  onChange={e => {
                    setChildSearchText(e.target.value);
                    setIsChildDropdownOpen(true);
                  }}
                  placeholder="Search child or type visitor child name..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
                {childSearchText && (
                  <button
                    type="button"
                    onClick={() => {
                      setChildSearchText('');
                      setSelectedChildId('');
                      setIsChildDropdownOpen(true);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {isChildDropdownOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 max-h-60 overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-30 p-1.5 divide-y divide-velaza-100 dark:divide-neutral-800">
                  {matchingChildren.map(child => {
                    const under18 = isMemberUnder18(child);
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => handleSelectChildMember(child)}
                        className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                              child.name
                            )}`}
                          >
                            {getMemberInitials(child.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                              {child.name}
                            </p>
                            <p className="text-[10px] text-velaza-500 dark:text-neutral-400 truncate">
                              {under18 ? 'Child / Youth' : 'Member'}
                              {child.familyName ? ` · ${child.familyName}` : ''}
                            </p>
                          </div>
                        </div>
                        {selectedChildId === child.id && (
                          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Searchable Parent / Guardian Picker + Household Switcher */}
            <div ref={guardianPickerRef} className="relative space-y-2">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Parent / Guardian Name *
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={guardianSearchText}
                    onFocus={() => setIsGuardianDropdownOpen(true)}
                    onChange={e => {
                      setGuardianSearchText(e.target.value);
                      setIsGuardianDropdownOpen(true);
                    }}
                    placeholder="Auto-filled from household or search adult..."
                    className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  {guardianSearchText && (
                    <button
                      type="button"
                      onClick={() => {
                        setGuardianSearchText('');
                        setSelectedGuardianId('');
                        setIsGuardianDropdownOpen(true);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {isGuardianDropdownOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 max-h-56 overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl z-30 p-1.5 divide-y divide-velaza-100 dark:divide-neutral-800">
                    {matchingAdults.map(adult => {
                      const cleanTel = stripLeadingZeroFromPhone(adult.mobile);
                      return (
                        <button
                          key={adult.id}
                          type="button"
                          onClick={() => {
                            setSelectedGuardianId(adult.id);
                            setGuardianSearchText(adult.name);
                            setGuardianPhone(cleanTel);
                            setIsGuardianDropdownOpen(false);
                          }}
                          className="w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                              {adult.name}
                            </p>
                            {cleanTel && (
                              <p className="text-[10px] font-mono text-velaza-500">
                                {cleanTel}
                              </p>
                            )}
                          </div>
                          {selectedGuardianId === adult.id && (
                            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Household Guardian Quick Switcher */}
              {householdGuardians.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-velaza-500">
                    Household:
                  </span>
                  {householdGuardians.map(g => {
                    const active = selectedGuardianId === g.member.id;
                    return (
                      <button
                        key={g.member.id}
                        type="button"
                        onClick={() => {
                          setSelectedGuardianId(g.member.id);
                          setGuardianSearchText(g.member.name);
                          setGuardianRelation(g.relation);
                          setGuardianPhone(
                            stripLeadingZeroFromPhone(
                              g.member.mobile || g.member.phone || ''
                            )
                          );
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                        }`}
                      >
                        {g.member.name} ({g.relation})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Guardian Phone (No Leading Zero) */}
            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Guardian Phone Number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="tel"
                  value={guardianPhone}
                  onChange={e =>
                    setGuardianPhone(stripLeadingZeroFromPhone(e.target.value))
                  }
                  placeholder="9840512345"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm font-mono font-bold text-velaza-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>

            {/* Class / Room Selector from Rooms & Resources + Sunday School Classes */}
            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Class / Room
              </label>
              <CustomSelect
                value={roomOrClass}
                onChange={setRoomOrClass}
                options={roomAndClassOptions}
              />
            </div>

            {/* Allergy / Medical Note */}
            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Allergy / Care Note (Optional)
              </label>
              <input
                type="text"
                value={medicalNote}
                onChange={e => setMedicalNote(e.target.value)}
                placeholder="e.g., Peanut allergy, Call parent if crying"
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none"
              />
            </div>
          </div>

          {/* LIVE DUAL STICKER PREVIEW AT THE BOTTOM BEFORE PRINTING */}
          <div className="pt-2 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-velaza-800 dark:text-neutral-200">
                Live Sticker Label Preview (Child Sticker + Parent Pick-Up Stub)
              </span>
              <span className="text-[11px] text-velaza-500 font-mono">
                Printer: {hwConfig.connectionMode}
                {onOpenPrinterSettings && (
                  <button
                    type="button"
                    onClick={onOpenPrinterSettings}
                    className="ml-2 text-emerald-600 dark:text-emerald-400 font-sans font-bold hover:underline cursor-pointer"
                  >
                    Configure in App Settings
                  </button>
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-velaza-50/70 dark:bg-neutral-950/60 border border-velaza-200 dark:border-neutral-800">
              {/* Child Sticker Preview */}
              <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border-2 border-dashed border-emerald-500/80 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400">
                    CHILD STICKER • {churchName}
                  </span>
                  <p className="text-base font-extrabold text-velaza-900 dark:text-white truncate">
                    {childSearchText.trim() || 'Select Child Name'}
                  </p>
                  <p className="text-xs font-bold text-velaza-600 dark:text-neutral-300 truncate">
                    {roomOrClass} · {currentTargetTitle}
                  </p>
                  <p className="text-[11px] text-velaza-500 truncate">
                    Guardian: {guardianSearchText.trim() || 'Parent'} (
                    {guardianRelation}) · Tel:{' '}
                    {stripLeadingZeroFromPhone(guardianPhone) || 'On File'}
                  </p>
                </div>
                <div className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-center shrink-0">
                  <span className="block text-[9px] font-bold">CODE</span>
                  <span className="text-base font-mono font-extrabold tracking-wider">
                    {previewSecurityCode}
                  </span>
                </div>
              </div>

              {/* Parent Pick-Up Sticker Preview */}
              <div className="p-3.5 rounded-xl bg-white dark:bg-neutral-900 border-2 border-dashed border-velaza-300 dark:border-neutral-700 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <span className="text-[10px] font-extrabold text-velaza-500">
                    PARENT PICK-UP RECEIPT • PRESENT AT PICK-UP
                  </span>
                  <p className="text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                    Guardian: {guardianSearchText.trim() || 'Parent'} (
                    {guardianRelation})
                  </p>
                  <p className="text-xs font-bold text-velaza-600 dark:text-neutral-300 truncate">
                    Child: {childSearchText.trim() || 'Select Child'} ·{' '}
                    {roomOrClass}
                  </p>
                  <p className="text-[11px] text-velaza-500 truncate">
                    {currentTargetTitle}
                  </p>
                </div>
                <div className="px-3 py-2 rounded-xl bg-velaza-900 dark:bg-neutral-800 text-white text-center shrink-0">
                  <span className="block text-[9px] font-bold">MATCH</span>
                  <span className="text-base font-mono font-extrabold tracking-wider">
                    {previewSecurityCode}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Check In, Download &amp; Print Security Stickers</span>
            </button>
          </div>
        </form>
      )}

      {/* =====================================================================
          MODE 2: QR & SELF CHECK-IN (GENERAL MEMBERS + CHILDREN)
      ===================================================================== */}
      {targetType !== 'CONNECTION_CARD' && kioskMode === 'QR_SELF_CHECKIN' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Unique Event/Session QR Code + Full-Screen Kiosk Mode Button */}
          <div className="lg:col-span-5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 flex flex-col items-center justify-center text-center space-y-4">
            <div className="space-y-1">
              <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                Scan QR for Mobile Self Check-In
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-velaza-900 dark:text-white">
                {currentTargetTitle}
              </h3>
              <p className="text-xs text-velaza-500 dark:text-neutral-400 max-w-xs">
                Invited members can scan to check in on their phone, or launch Full-Screen Kiosk Mode for an iPad/Tablet stand.
              </p>
            </div>

            <CleanQrCodeMatrix value={uniqueQrValue} size={200} />

            <button
              type="button"
              onClick={() => setIsFullScreenKioskOpen(true)}
              className="w-full max-w-xs py-2.5 px-4 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Open Full-Screen Kiosk Mode</span>
            </button>
          </div>

          {/* Right: Touchscreen Member & Child Self Check-In with Cancel (X) Button */}
          <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 flex flex-col space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                  Touchscreen Self Check-In (Members &amp; Children)
                </h3>
                <p className="text-xs text-velaza-500 dark:text-neutral-400">
                  General members check in with 1 tap (no sticker needed). Children can also print a security sticker.
                </p>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={selfLookupQuery}
                onChange={e => setSelfLookupQuery(e.target.value)}
                placeholder="Search member by name, family, or phone number..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs sm:text-sm font-bold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
              {selfLookupQuery && (
                <button
                  type="button"
                  onClick={() => setSelfLookupQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="divide-y divide-velaza-100 dark:divide-neutral-800 max-h-80 overflow-y-auto pr-1">
              {selfLookupMatches.map(m => {
                const isCheckedIn = selfCheckedInIds.includes(m.id);
                const isChild = isMemberUnder18(m);
                const cleanTel = stripLeadingZeroFromPhone(m.mobile);
                return (
                  <div
                    key={m.id}
                    className="py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                          m.name
                        )}`}
                      >
                        {getMemberInitials(m.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                          {m.name}
                        </p>
                        <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                          {isChild ? 'Child / Youth' : 'General Member'}
                          {m.familyName ? ` · ${m.familyName}` : ''}
                          {cleanTel ? ` · ••••${cleanTel.slice(-4)}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isCheckedIn ? (
                        <div className="inline-flex items-center gap-1">
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>Checked In</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleGeneralMemberCheckIn(m)}
                            title="Cancel check-in"
                            aria-label="Cancel check-in"
                            className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => handleToggleGeneralMemberCheckIn(m)}
                            className="px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Check In
                          </button>
                          {isChild && (
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectChildMember(m);
                                setKioskMode('CHILD_SECURITY_TAG');
                              }}
                              className="px-2.5 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Tag</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODE 3: CHECKED-IN ROSTER & TAG PICK-UP VERIFICATION
      ===================================================================== */}
      {targetType !== 'CONNECTION_CARD' && kioskMode === 'ROSTER' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white">
              Issued Security Tags &amp; Checked-In Roster ({currentTargetTitle})
            </h3>
            <div className="relative sm:w-64">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={verifyCodeQuery}
                onChange={e => setVerifyCodeQuery(e.target.value)}
                placeholder="Verify security code or name..."
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs font-bold text-velaza-900 dark:text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
            {filteredTagRecords.map(rec => (
              <div
                key={rec.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                      #{rec.securityCode}
                    </span>
                    <span className="text-sm font-extrabold text-velaza-900 dark:text-white">
                      {rec.childName}
                    </span>
                  </div>
                  <p className="text-xs text-velaza-500">
                    {rec.roomOrClass} · Guardian: {rec.guardianName} (
                    {rec.guardianRelation}){' '}
                    {rec.guardianPhone
                      ? `· ${stripLeadingZeroFromPhone(rec.guardianPhone)}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      printChildParentStickerLabel(
                        rec,
                        churchName,
                        hwConfig.connectionMode,
                        hwConfig.wifiPrinterIp
                      )
                    }
                    className="px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Reprint / Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleCancelTagRecord(rec.id, rec.childMemberId)
                    }
                    title="Cancel Check-In"
                    aria-label="Cancel Check-In"
                    className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            {filteredTagRecords.length === 0 && (
              <p className="py-6 text-center text-xs text-velaza-500">
                No security stickers issued for this session yet.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
