import React, { useState, useMemo, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Users,
  ArrowLeftRight,
  Crown,
  Calendar,
  UserCheck,
  RefreshCw,
  Check,
  X,
  FileDown,
  Sparkles,
  Trash2,
  Plus,
  Link2,
  ChevronDown,
  ChevronUp,
  Database,
} from 'lucide-react';
import {
  Member,
  Transaction,
  TransactionType,
  PaymentMethod,
  IncomeCategory,
  ExpenseCategory,
  CustomTeam,
  ChurchEvent,
  NewcomerFollowUp,
  Fund,
  CustomMemberField,
  CustomFieldType,
  AuditLogEntry,
} from '../types';
import { PageTopActions, MobileHeaderMenu, exportRowsToCsv } from './BulkActionSystem';
import { CustomSelect } from './CustomSelect';

export type ImportExportModule = 'PEOPLE' | 'GIVING' | 'TEAMS' | 'EVENTS' | 'FOLLOW_UPS';

export type PlatformPreset =
  | 'CHMEETINGS'
  | 'CHURCHTRAC'
  | 'PLANNING_CENTER'
  | 'TITHELY'
  | 'BREEZE'
  | 'WORSHIPTOOLS'
  | 'GENERIC_CSV';

interface ImportExportManagerProps {
  members: Member[];
  transactions: Transaction[];
  teams: CustomTeam[];
  events: ChurchEvent[];
  followUps: NewcomerFollowUp[];
  funds: Fund[];
  currencySymbol: string;
  customMemberFields?: CustomMemberField[];
  onSaveCustomMemberFields?: (fields: CustomMemberField[]) => Promise<any> | any;
  onAddMember: (member: Omit<Member, 'id'>) => Promise<any> | any;
  onUpdateMember: (member: Member) => Promise<any> | any;
  onAddTransaction: (tx: Omit<Transaction, 'id'>) => Promise<any> | any;
  onSaveTeams: (teams: CustomTeam[]) => Promise<any> | any;
  onSaveEvents: (events: ChurchEvent[]) => Promise<any> | any;
  onSaveFollowUps: (followUps: NewcomerFollowUp[]) => Promise<any> | any;
  onRecordAuditLog?: (
    entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'actorName'>
  ) => void;
}

interface FieldDef {
  key: string;
  label: string;
  required?: boolean;
  isCustom?: boolean;
  aliases: string[];
}

const BASE_MODULE_FIELDS: Record<ImportExportModule, FieldDef[]> = {
  PEOPLE: [
    {
      key: 'name',
      label: 'Full Name',
      required: true,
      aliases: [
        'full name',
        'name',
        'member name',
        'person',
        'first_name',
        'firstname',
        'display name',
        'app member name',
      ],
    },
    {
      key: 'firstName',
      label: 'First Name',
      aliases: ['first name', 'firstname', 'given name'],
    },
    {
      key: 'lastName',
      label: 'Last Name',
      aliases: ['last name', 'lastname', 'surname', 'family name'],
    },
    {
      key: 'phone',
      label: 'Mobile / Phone',
      aliases: [
        'phone',
        'mobile',
        'mobile number',
        'cell',
        'cell phone',
        'phone number',
        'primary phone',
      ],
    },
    {
      key: 'email',
      label: 'Email',
      aliases: ['email', 'email address', 'e-mail', 'primary email'],
    },
    {
      key: 'baptismDate',
      label: 'Baptism Date',
      aliases: [
        'baptism date',
        'baptised date',
        'baptized date',
        'baptism',
        'water baptism',
        'date of baptism',
      ],
    },
    {
      key: 'status',
      label: 'Member Status',
      aliases: ['status', 'member status', 'membership status', 'people type', 'role'],
    },
    {
      key: 'gender',
      label: 'Gender',
      aliases: ['gender', 'sex'],
    },
    {
      key: 'dob',
      label: 'Birthdate',
      aliases: ['dob', 'date of birth', 'birthdate', 'birthday', 'birth date'],
    },
    {
      key: 'familyName',
      label: 'Household / Family',
      aliases: ['family', 'family name', 'household', 'household name'],
    },
    {
      key: 'fatherName',
      label: 'Father Name (Under-18 Routing)',
      aliases: ['father', 'father name', 'dad name', 'parent father'],
    },
    {
      key: 'fatherPhone',
      label: 'Father Phone',
      aliases: ['father phone', 'father mobile', 'dad phone'],
    },
    {
      key: 'motherName',
      label: 'Mother Name (Under-18 Routing)',
      aliases: ['mother', 'mother name', 'mom name', 'parent mother'],
    },
    {
      key: 'motherPhone',
      label: 'Mother Phone',
      aliases: ['mother phone', 'mother mobile', 'mom phone'],
    },
    {
      key: 'ministryGroup',
      label: 'Group / Ministry',
      aliases: ['group', 'groups', 'ministry', 'ministry group', 'department'],
    },
    {
      key: 'address',
      label: 'Address',
      aliases: ['address', 'street', 'street address', 'home address', 'location'],
    },
    {
      key: 'joinDate',
      label: 'Join Date',
      aliases: ['join date', 'joined', 'membership date', 'created at', 'date added'],
    },
    {
      key: 'notes',
      label: 'Notes',
      aliases: ['notes', 'note', 'comments', 'bio'],
    },
  ],
  GIVING: [
    {
      key: 'date',
      label: 'Date',
      required: true,
      aliases: ['date', 'transaction date', 'contribution date', 'received date', 'given on'],
    },
    {
      key: 'amount',
      label: 'Amount',
      required: true,
      aliases: ['amount', 'total', 'net amount', 'gross amount', 'contribution amount', 'value'],
    },
    {
      key: 'type',
      label: 'Type (INCOME / EXPENSE)',
      aliases: ['type', 'transaction type', 'entry type', 'kind'],
    },
    {
      key: 'category',
      label: 'Category / Fund',
      aliases: ['category', 'fund', 'fund name', 'giving fund', 'designation', 'envelope'],
    },
    {
      key: 'memberCode',
      label: 'Donor Member ID / Code',
      aliases: ['member id', 'member code', 'donor id', 'person id', 'id', 'envelope number'],
    },
    {
      key: 'memberName',
      label: 'Donor / Member Name',
      aliases: ['member', 'member name', 'donor', 'donor name', 'contributor', 'person', 'name'],
    },
    {
      key: 'memberPhone',
      label: 'Donor Phone',
      aliases: ['donor phone', 'member phone', 'phone', 'mobile', 'mobile number'],
    },
    {
      key: 'memberEmail',
      label: 'Donor Email',
      aliases: ['donor email', 'member email', 'email', 'email address'],
    },
    {
      key: 'payee',
      label: 'Payee / Vendor',
      aliases: ['payee', 'vendor', 'merchant', 'paid to'],
    },
    {
      key: 'paymentMethod',
      label: 'Payment Method',
      aliases: ['payment method', 'method', 'payment type', 'source', 'tender'],
    },
    {
      key: 'description',
      label: 'Description / Memo',
      aliases: ['description', 'memo', 'notes', 'note', 'reference'],
    },
  ],
  TEAMS: [
    {
      key: 'name',
      label: 'Team Name',
      required: true,
      aliases: ['team', 'team name', 'ministry team', 'service team', 'name'],
    },
    {
      key: 'leader',
      label: 'Leader Name',
      aliases: ['leader', 'team leader', 'coordinator', 'head'],
    },
    {
      key: 'membersList',
      label: 'Team Members (Comma/Semicolon Separated)',
      aliases: ['members', 'volunteers', 'roster', 'team members'],
    },
    {
      key: 'description',
      label: 'Schedule / Notes',
      aliases: ['description', 'schedule', 'notes', 'role'],
    },
  ],
  EVENTS: [
    {
      key: 'title',
      label: 'Event Title',
      required: true,
      aliases: ['title', 'event title', 'event name', 'name', 'event'],
    },
    {
      key: 'date',
      label: 'Start Date',
      required: true,
      aliases: ['date', 'start date', 'event date', 'starts at'],
    },
    {
      key: 'time',
      label: 'Start Time',
      aliases: ['time', 'start time', 'event time'],
    },
    {
      key: 'category',
      label: 'Category',
      aliases: ['category', 'event type', 'type'],
    },
    {
      key: 'location',
      label: 'Location / Venue',
      aliases: ['location', 'venue', 'room', 'place', 'address'],
    },
    {
      key: 'capacity',
      label: 'Capacity',
      aliases: ['capacity', 'max attendees', 'limit'],
    },
    {
      key: 'description',
      label: 'Description',
      aliases: ['description', 'details', 'notes', 'summary'],
    },
  ],
  FOLLOW_UPS: [
    {
      key: 'name',
      label: 'Person Name',
      required: true,
      aliases: ['name', 'full name', 'person', 'visitor name', 'member name'],
    },
    {
      key: 'phone',
      label: 'Phone',
      aliases: ['phone', 'mobile', 'cell', 'contact number'],
    },
    {
      key: 'email',
      label: 'Email',
      aliases: ['email', 'email address'],
    },
    {
      key: 'stage',
      label: 'Stage / Status',
      aliases: ['stage', 'status', 'pipeline stage', 'follow up status'],
    },
    {
      key: 'assignedTo',
      label: 'Assigned Leader',
      aliases: ['assigned to', 'assignee', 'leader', 'responsible', 'pastor'],
    },
    {
      key: 'visitDate',
      label: 'Visit / Created Date',
      aliases: ['visit date', 'date', 'created date', 'first visit'],
    },
    {
      key: 'nextFollowUpDate',
      label: 'Due / Next Follow-Up Date',
      aliases: ['due date', 'next follow up', 'follow up date', 'reminder date'],
    },
    {
      key: 'prayerRequest',
      label: 'Prayer Request / Notes',
      aliases: ['prayer request', 'notes', 'comment', 'details'],
    },
  ],
};

const PLATFORM_PRESETS: { id: PlatformPreset; label: string }[] = [
  { id: 'CHMEETINGS', label: 'ChMeetings' },
  { id: 'CHURCHTRAC', label: 'ChurchTrac' },
  { id: 'PLANNING_CENTER', label: 'Planning Center' },
  { id: 'TITHELY', label: 'Tithe.ly' },
  { id: 'BREEZE', label: 'Breeze ChMS' },
  { id: 'WORSHIPTOOLS', label: 'WorshipTools' },
  { id: 'GENERIC_CSV', label: 'Standard CSV' },
];

const MODULE_TABS: {
  id: ImportExportModule;
  label: string;
  icon: React.ElementType;
}[] = [
  { id: 'PEOPLE', label: 'People', icon: Users },
  { id: 'GIVING', label: 'Giving', icon: ArrowLeftRight },
  { id: 'TEAMS', label: 'Teams', icon: Crown },
  { id: 'EVENTS', label: 'Events', icon: Calendar },
  { id: 'FOLLOW_UPS', label: 'Follow-Ups', icon: UserCheck },
];

function parseCsvText(rawText: string): { headers: string[]; rows: string[][] } {
  const clean = rawText.replace(/^\uFEFF/, '').trim();
  if (!clean) return { headers: [], rows: [] };

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
        if (ch === '\r') i++;
        currentRow.push(currentCell.trim());
        if (currentRow.some(c => c.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += ch;
      }
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some(c => c.length > 0)) {
    rows.push(currentRow);
  }

  if (rows.length === 0) return { headers: [], rows: [] };
  return {
    headers: rows[0],
    rows: rows.slice(1),
  };
}

function normalizeDateStr(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const slashParts = trimmed.split(/[/-]/);
  if (slashParts.length === 3) {
    const [a, b, c] = slashParts;
    if (c.length === 4) {
      const m = a.padStart(2, '0');
      const d = b.padStart(2, '0');
      if (Number(m) <= 12) return `${c}-${m}-${d}`;
      return `${c}-${d}-${m}`;
    }
  }
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

const ImportExportManager: React.FC<ImportExportManagerProps> = ({
  members,
  transactions,
  teams,
  events,
  followUps,
  funds,
  customMemberFields = [],
  onSaveCustomMemberFields,
  onAddMember,
  onUpdateMember,
  onAddTransaction,
  onSaveTeams,
  onSaveEvents,
  onSaveFollowUps,
  onRecordAuditLog,
}) => {
  const [mode, setMode] = useState<'IMPORT' | 'EXPORT'>('IMPORT');
  const [isExportPanelOpen, setIsExportPanelOpen] = useState(false);
  const [exportSelectedModules, setExportSelectedModules] = useState<
    ImportExportModule[]
  >(['PEOPLE', 'GIVING', 'TEAMS', 'EVENTS', 'FOLLOW_UPS']);
  const [exportOutputFormat, setExportOutputFormat] = useState<
    'JSON_BACKUP' | 'ALL_IN_ONE_CSV' | 'SEPARATE_CSVS'
  >('ALL_IN_ONE_CSV');
  const [activeModule, setActiveModule] = useState<ImportExportModule>('PEOPLE');
  const [preset, setPreset] = useState<PlatformPreset>('CHMEETINGS');
  const [duplicateHandling, setDuplicateHandling] = useState<'SKIP' | 'UPDATE'>('UPDATE');

  const [csvFileName, setCsvFileName] = useState<string>('');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [fieldMap, setFieldMap] = useState<Record<string, number>>({});
  const [isImporting, setIsImporting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Interactive "Match the Following" Wire Connector state
  const [selectedLeftFieldKey, setSelectedLeftFieldKey] = useState<string | null>(null);
  const [selectedRightHeaderIdx, setSelectedRightHeaderIdx] = useState<number | null>(null);
  const [draggingFromLeftKey, setDraggingFromLeftKey] = useState<string | null>(null);
  const [draggingFromRightIdx, setDraggingFromRightIdx] = useState<number | null>(null);
  const [hoveredLeftFieldKey, setHoveredLeftFieldKey] = useState<string | null>(null);
  const [hoveredRightHeaderIdx, setHoveredRightHeaderIdx] = useState<number | null>(null);
  const [dragCursorPos, setDragCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [expandedSplitCols, setExpandedSplitCols] = useState<Record<number, boolean>>({});

  // Custom Field Creator in Left Column ("Our App Fields")
  const [isAddingCustomField, setIsAddingCustomField] = useState(false);
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomFieldType>('TEXT');
  const [extraModuleCustomFields, setExtraModuleCustomFields] = useState<
    Record<ImportExportModule, FieldDef[]>
  >({
    PEOPLE: [],
    GIVING: [],
    TEAMS: [],
    EVENTS: [],
    FOLLOW_UPS: [],
  });

  // DOM refs for SVG wire geometry
  const wireBoardRef = useRef<HTMLDivElement | null>(null);
  const leftPortRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const rightPortRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [wireCoords, setWireCoords] = useState<
    {
      fieldKey: string;
      headerIdx: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      isAutoSplit?: boolean;
    }[]
  >([]);
  const [boardSize, setBoardSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 460,
  });

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bundleInputRef = useRef<HTMLInputElement | null>(null);

  const activeFields = useMemo<FieldDef[]>(() => {
    const base = BASE_MODULE_FIELDS[activeModule];
    const extra = extraModuleCustomFields[activeModule] || [];
    if (activeModule === 'PEOPLE') {
      const fromSettings: FieldDef[] = customMemberFields
        .filter(cf => !base.some(b => b.label.toLowerCase() === cf.name.toLowerCase()))
        .map(cf => ({
          key: `custom_${cf.id}`,
          label: cf.name,
          isCustom: true,
          aliases: [cf.name.toLowerCase(), cf.id.toLowerCase()],
        }));
      return [...base, ...fromSettings, ...extra];
    }
    return [...base, ...extra];
  }, [activeModule, customMemberFields, extraModuleCustomFields]);

  const autoMapHeaders = useCallback((headers: string[], fields: FieldDef[]) => {
    const nextMap: Record<string, number> = {};
    fields.forEach(f => {
      const idx = headers.findIndex(h => {
        const norm = h.toLowerCase().replace(/[_-]/g, ' ').trim();
        // Avoid mapping "First Name" or "Last Name" directly to "Full Name" if separate columns exist
        if (f.key === 'name' && (norm === 'first name' || norm === 'firstname' || norm === 'last name' || norm === 'lastname')) {
          return false;
        }
        return (
          norm === f.label.toLowerCase() ||
          norm === f.key.toLowerCase() ||
          f.aliases.some(alias => norm === alias || norm.includes(alias))
        );
      });
      if (idx !== -1) {
        nextMap[f.key] = idx;
      }
    });

    // Smart Auto-Split: If a single Full Name column exists in PEOPLE, and no separate First/Last Name columns exist,
    // also wire First Name and Last Name to that Full Name column for automatic splitting!
    const hasFullNameIdx = nextMap['name'];
    if (hasFullNameIdx !== undefined) {
      if (nextMap['firstName'] === undefined && fields.some(f => f.key === 'firstName')) {
        nextMap['firstName'] = hasFullNameIdx;
      }
      if (nextMap['lastName'] === undefined && fields.some(f => f.key === 'lastName')) {
        nextMap['lastName'] = hasFullNameIdx;
      }
    }
    return nextMap;
  }, []);

  const buildPresetSampleData = useCallback(
    (mod: ImportExportModule, targetPreset: PlatformPreset) => {
      const presetLabel =
        PLATFORM_PRESETS.find(p => p.id === targetPreset)?.label || 'Standard CSV';
      const usesSplitName =
        targetPreset === 'PLANNING_CENTER' ||
        targetPreset === 'BREEZE' ||
        targetPreset === 'TITHELY';

      if (mod === 'PEOPLE') {
        const sampleHeaders = usesSplitName
          ? [
              'First Name',
              'Last Name',
              'Mobile Number',
              'Email Address',
              'Baptism Date',
              'Member Status',
              'Gender',
              'Birthday',
              'Household Name',
              'Father Name',
              'Father Phone',
              'Ministry Group',
              'Home Address',
            ]
          : [
              'Full Name',
              'Mobile Number',
              'Email Address',
              'Baptism Date',
              'Member Status',
              'Gender',
              'Birthday',
              'Household Name',
              'Father Name',
              'Father Phone',
              'Ministry Group',
              'Home Address',
            ];

        const sampleRows = usesSplitName
          ? [
              [
                'Grace',
                'Matthew',
                '+1 555-234-5678',
                'grace@example.org',
                '2021-08-15',
                'Active',
                'Female',
                '1992-05-14',
                'Matthew Family',
                '',
                '',
                'Worship Team',
                '120 Sanctuary Way',
              ],
              [
                'Kevin',
                'Thomas',
                '+1 555-876-5432',
                'kevin@example.org',
                '2019-04-21',
                'Active',
                'Male',
                '1988-11-03',
                'Thomas Family',
                'John Thomas',
                '+1 555-111-2222',
                'Media & Sound Team',
                '45 Fellowship Ave',
              ],
            ]
          : [
              [
                'Grace Matthew',
                '+1 555-234-5678',
                'grace@example.org',
                '2021-08-15',
                'Active',
                'Female',
                '1992-05-14',
                'Matthew Family',
                '',
                '',
                'Worship Team',
                '120 Sanctuary Way',
              ],
              [
                'Kevin Thomas',
                '+1 555-876-5432',
                'kevin@example.org',
                '2019-04-21',
                'Active',
                'Male',
                '1988-11-03',
                'Thomas Family',
                'John Thomas',
                '+1 555-111-2222',
                'Media & Sound Team',
                '45 Fellowship Ave',
              ],
            ];
        return {
          fileName: `${presetLabel}_People_Import.csv`,
          headers: sampleHeaders,
          rows: sampleRows,
        };
      }

      if (mod === 'GIVING') {
        const sampleHeaders = [
          'Contribution Date',
          'Contribution Amount',
          'Transaction Type',
          'Giving Fund',
          'Member ID',
          'Donor Name',
          'Donor Phone',
          'Donor Email',
          'Payment Type',
          'Memo',
        ];
        const sampleRows = [
          [
            new Date().toISOString().slice(0, 10),
            '250.00',
            'INCOME',
            'Tithe',
            'MEM-001',
            'Grace Matthew',
            '+1 555-234-5678',
            'grace@example.org',
            'UPI',
            'Sunday Morning Tithe',
          ],
          [
            new Date().toISOString().slice(0, 10),
            '120.00',
            'INCOME',
            'Missions Offering',
            'MEM-002',
            'Kevin Thomas',
            '+1 555-876-5432',
            'kevin@example.org',
            'Bank Transfer',
            'Monthly Missions Support',
          ],
        ];
        return {
          fileName: `${presetLabel}_Giving_Import.csv`,
          headers: sampleHeaders,
          rows: sampleRows,
        };
      }

      if (mod === 'TEAMS') {
        const sampleHeaders = ['Team Name', 'Leader Name', 'Team Members', 'Schedule / Notes'];
        const sampleRows = [
          [
            'Worship & Band Team',
            'Grace Matthew',
            'Grace Matthew; Kevin Thomas',
            'Sunday Morning 9:30 AM Service',
          ],
          [
            'Production & Tech Team',
            'Kevin Thomas',
            'Kevin Thomas; Fiona',
            'FOH Sound, Stage Lighting & Lyrics',
          ],
        ];
        return {
          fileName: `${presetLabel}_Teams_Import.csv`,
          headers: sampleHeaders,
          rows: sampleRows,
        };
      }

      if (mod === 'EVENTS') {
        const sampleHeaders = [
          'Event Title',
          'Start Date',
          'Start Time',
          'Category',
          'Location / Venue',
          'Capacity',
          'Description',
        ];
        const sampleRows = [
          [
            'Sunday Morning Worship Service',
            new Date().toISOString().slice(0, 10),
            '09:30',
            'Worship Service',
            'Main Sanctuary',
            '350',
            'Weekly congregation worship gathering',
          ],
        ];
        return {
          fileName: `${presetLabel}_Events_Import.csv`,
          headers: sampleHeaders,
          rows: sampleRows,
        };
      }

      const sampleHeaders = [
        'Person Name',
        'Phone',
        'Email',
        'Stage / Status',
        'Assigned Leader',
        'Visit Date',
        'Next Follow-Up Date',
        'Prayer Request / Notes',
      ];
      const sampleRows = [
        [
          'Daniel Thomas',
          '+1 555-987-6543',
          'daniel@example.org',
          'NEW',
          'Pastor David',
          new Date().toISOString().slice(0, 10),
          new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
          'First-time Sunday visitor requesting prayer for family',
        ],
      ];
      return {
        fileName: `${presetLabel}_FollowUps_Import.csv`,
        headers: sampleHeaders,
        rows: sampleRows,
      };
    },
    []
  );

  // Auto-populate preset columns on initial mount so the Match the Following wire connector is immediately interactive
  useEffect(() => {
    if (csvHeaders.length === 0) {
      const sample = buildPresetSampleData(activeModule, preset);
      setCsvFileName(sample.fileName);
      setCsvHeaders(sample.headers);
      setCsvRows(sample.rows);
      setFieldMap(autoMapHeaders(sample.headers, activeFields));
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusBanner(null);
    setCsvFileName(file.name);

    const reader = new FileReader();
    reader.onload = ev => {
      const text = String(ev.target?.result || '');
      const parsed = parseCsvText(text);
      setCsvHeaders(parsed.headers);
      setCsvRows(parsed.rows);
      setFieldMap(autoMapHeaders(parsed.headers, activeFields));
      setSelectedLeftFieldKey(null);
      setSelectedRightHeaderIdx(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleLoadSampleMatcher = (
    targetMod: ImportExportModule = activeModule,
    targetPreset: PlatformPreset = preset
  ) => {
    const sample = buildPresetSampleData(targetMod, targetPreset);
    const fieldsForMod =
      targetMod === 'PEOPLE'
        ? [
            ...BASE_MODULE_FIELDS.PEOPLE,
            ...customMemberFields.map(cf => ({
              key: `custom_${cf.id}`,
              label: cf.name,
              isCustom: true,
              aliases: [cf.name.toLowerCase()],
            })),
            ...(extraModuleCustomFields.PEOPLE || []),
          ]
        : [...BASE_MODULE_FIELDS[targetMod], ...(extraModuleCustomFields[targetMod] || [])];

    setCsvFileName(sample.fileName);
    setCsvHeaders(sample.headers);
    setCsvRows(sample.rows);
    setFieldMap(autoMapHeaders(sample.headers, fieldsForMod));
    setSelectedLeftFieldKey(null);
    setSelectedRightHeaderIdx(null);
  };

  const handleCreateCustomAppField = async () => {
    const trimmed = newFieldName.trim();
    if (!trimmed) return;

    let createdFieldKey = '';
    if (activeModule === 'PEOPLE' && onSaveCustomMemberFields) {
      const newCf: CustomMemberField = {
        id: `cf_${Date.now()}`,
        name: trimmed,
        type: newFieldType,
        order: customMemberFields.length + 1,
      };
      await onSaveCustomMemberFields([...customMemberFields, newCf]);
      createdFieldKey = `custom_${newCf.id}`;
    } else {
      createdFieldKey = `extra_${Date.now()}`;
      const newDef: FieldDef = {
        key: createdFieldKey,
        label: trimmed,
        isCustom: true,
        aliases: [trimmed.toLowerCase()],
      };
      setExtraModuleCustomFields(prev => ({
        ...prev,
        [activeModule]: [...(prev[activeModule] || []), newDef],
      }));
    }

    // Auto-connect if a right column is currently selected or matches the new custom field name
    const matchingHeaderIdx =
      selectedRightHeaderIdx !== null
        ? selectedRightHeaderIdx
        : csvHeaders.findIndex(
            h => h.toLowerCase().trim() === trimmed.toLowerCase()
          );

    if (matchingHeaderIdx !== -1 && matchingHeaderIdx !== null) {
      setFieldMap(prev => ({ ...prev, [createdFieldKey]: matchingHeaderIdx }));
    }

    setNewFieldName('');
    setIsAddingCustomField(false);
    setSelectedRightHeaderIdx(null);
    setStatusBanner({
      type: 'success',
      text:
        matchingHeaderIdx !== -1 && matchingHeaderIdx !== null
          ? `Added custom field "${trimmed}" (${newFieldType}) and wired it to "${csvHeaders[matchingHeaderIdx]}".`
          : `Added custom field "${trimmed}" (${newFieldType}) to Our App Fields.`,
    });
  };

  const handleModuleSwitch = (nextMod: ImportExportModule) => {
    setActiveModule(nextMod);
    setStatusBanner(null);
    setSelectedLeftFieldKey(null);
    setSelectedRightHeaderIdx(null);
    handleLoadSampleMatcher(nextMod, preset);
  };

  const handlePresetSwitch = (nextPreset: PlatformPreset) => {
    setPreset(nextPreset);
    setStatusBanner(null);
    setSelectedLeftFieldKey(null);
    setSelectedRightHeaderIdx(null);
    handleLoadSampleMatcher(activeModule, nextPreset);
  };

  const connectHeaderToField = (fieldKey: string, headerIdx: number) => {
    setFieldMap(prev => {
      const next = { ...prev, [fieldKey]: headerIdx };
      // If connecting a Full Name column to 'name' and firstName/lastName are unmapped, auto-split wire them too
      if (fieldKey === 'name') {
        const hdrNorm = (csvHeaders[headerIdx] || '').toLowerCase();
        if (hdrNorm.includes('name') && !hdrNorm.includes('first') && !hdrNorm.includes('last')) {
          if (next['firstName'] === undefined && activeFields.some(f => f.key === 'firstName')) {
            next['firstName'] = headerIdx;
          }
          if (next['lastName'] === undefined && activeFields.some(f => f.key === 'lastName')) {
            next['lastName'] = headerIdx;
          }
        }
      }
      return next;
    });
    setSelectedLeftFieldKey(null);
    setSelectedRightHeaderIdx(null);
    setDraggingFromLeftKey(null);
    setDraggingFromRightIdx(null);
    setHoveredLeftFieldKey(null);
    setHoveredRightHeaderIdx(null);
  };

  const disconnectField = (fieldKey: string) => {
    setFieldMap(prev => {
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
  };

  // Recompute SVG wire positions whenever mappings, columns, fields, or window size change
  const recomputeWireGeometry = useCallback(() => {
    const boardEl = wireBoardRef.current;
    if (!boardEl) return;
    const boardRect = boardEl.getBoundingClientRect();
    if (boardRect.width === 0 || boardRect.height === 0) return;

    setBoardSize({
      width: boardRect.width,
      height: boardRect.height,
    });

    const nextWires: {
      fieldKey: string;
      headerIdx: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      isAutoSplit?: boolean;
    }[] = [];

    activeFields.forEach(field => {
      const mappedIdx = fieldMap[field.key];
      if (mappedIdx === undefined) return;
      const leftBtn = leftPortRefs.current[field.key];
      const rightBtn = rightPortRefs.current[mappedIdx];
      if (!leftBtn || !rightBtn) return;

      const lRect = leftBtn.getBoundingClientRect();
      const rRect = rightBtn.getBoundingClientRect();

      const x1 = lRect.left + lRect.width / 2 - boardRect.left;
      const y1 = lRect.top + lRect.height / 2 - boardRect.top;
      const x2 = rRect.left + rRect.width / 2 - boardRect.left;
      const y2 = rRect.top + rRect.height / 2 - boardRect.top;

      const isAutoSplit =
        (field.key === 'firstName' || field.key === 'lastName') &&
        fieldMap['name'] === mappedIdx;

      nextWires.push({
        fieldKey: field.key,
        headerIdx: mappedIdx,
        x1,
        y1,
        x2,
        y2,
        isAutoSplit,
      });
    });

    setWireCoords(nextWires);
  }, [activeFields, fieldMap, csvHeaders]);

  useLayoutEffect(() => {
    recomputeWireGeometry();
    const timer = window.setTimeout(recomputeWireGeometry, 60);
    return () => window.clearTimeout(timer);
  }, [recomputeWireGeometry, isAddingCustomField, activeModule, preset]);

  useEffect(() => {
    const onResize = () => recomputeWireGeometry();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [recomputeWireGeometry]);

  // Pointer-based Port-Dot-Only Wire Dragging
  useEffect(() => {
    if (!draggingFromLeftKey && draggingFromRightIdx === null) return;
    const handlePointerMove = (e: MouseEvent) => {
      const boardEl = wireBoardRef.current;
      if (!boardEl) return;
      const rect = boardEl.getBoundingClientRect();
      setDragCursorPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    };
    const handlePointerUp = () => {
      if (draggingFromLeftKey && hoveredRightHeaderIdx !== null) {
        connectHeaderToField(draggingFromLeftKey, hoveredRightHeaderIdx);
      } else if (draggingFromRightIdx !== null && hoveredLeftFieldKey) {
        connectHeaderToField(hoveredLeftFieldKey, draggingFromRightIdx);
      }
      setDraggingFromLeftKey(null);
      setDraggingFromRightIdx(null);
      setDragCursorPos(null);
    };
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    return () => {
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
    };
  }, [
    draggingFromLeftKey,
    draggingFromRightIdx,
    hoveredLeftFieldKey,
    hoveredRightHeaderIdx,
  ]);

  const handleDownloadTemplate = () => {
    const headers = activeFields.map(f => f.label);

    let sampleRow: string[] = [];
    if (activeModule === 'PEOPLE') {
      sampleRow = activeFields.map(f => {
        if (f.key === 'name') return 'Grace Matthew';
        if (f.key === 'firstName') return 'Grace';
        if (f.key === 'lastName') return 'Matthew';
        if (f.key === 'phone') return '+1 555-234-5678';
        if (f.key === 'email') return 'grace@example.org';
        if (f.key === 'baptismDate') return '2021-08-15';
        if (f.key === 'status') return 'Active';
        if (f.key === 'gender') return 'Female';
        if (f.key === 'dob') return '1990-05-14';
        if (f.key === 'familyName') return 'Matthew Family';
        if (f.key === 'fatherName') return '';
        if (f.key === 'fatherPhone') return '';
        if (f.key === 'motherName') return '';
        if (f.key === 'motherPhone') return '';
        if (f.key === 'ministryGroup') return 'Worship Ministry';
        if (f.key === 'address') return '120 Sanctuary Way';
        if (f.key === 'joinDate') return new Date().toISOString().slice(0, 10);
        if (f.key === 'notes') return `Imported from ${preset}`;
        return '';
      });
    } else if (activeModule === 'GIVING') {
      sampleRow = [
        new Date().toISOString().slice(0, 10),
        '250.00',
        'INCOME',
        'Tithe',
        'Grace Matthew',
        '',
        'UPI',
        'Sunday Tithe Contribution',
      ];
    } else if (activeModule === 'TEAMS') {
      sampleRow = [
        'Sunday Hospitality Team',
        'Grace Matthew',
        'Grace Matthew; John Paul',
        'Main Sanctuary Welcome Desk',
      ];
    } else if (activeModule === 'EVENTS') {
      sampleRow = [
        'Sunday Morning Worship',
        new Date().toISOString().slice(0, 10),
        '09:30',
        'Worship Service',
        'Main Sanctuary',
        '300',
        'Weekly congregation service',
      ];
    } else {
      sampleRow = [
        'Daniel Thomas',
        '+91 9876543210',
        'daniel@example.org',
        'NEW',
        'Pastor David',
        new Date().toISOString().slice(0, 10),
        new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
        'First-time Sunday visitor',
      ];
    }

    exportRowsToCsv(
      `${preset.toLowerCase()}_${activeModule.toLowerCase()}_template.csv`,
      headers,
      [sampleRow]
    );
  };

  const handleExportModuleCsv = (targetModule: ImportExportModule = activeModule) => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    if (targetModule === 'PEOPLE') {
      const activeList = members.filter(m => !m.isArchived);
      exportRowsToCsv(
        `${preset.toLowerCase()}_people_export_${dateStamp}.csv`,
        [
          'Member ID',
          'Full Name',
          'Mobile / Phone',
          'Email',
          'Baptism Date',
          'Member Status',
          'Gender',
          'Birthdate',
          'Household / Family',
          'Father Name',
          'Father Phone',
          'Mother Name',
          'Mother Phone',
          'Group / Ministry',
          'Address',
          'Join Date',
          'Notes',
          ...customMemberFields.map(cf => cf.name),
        ],
        activeList.map(m => [
          m.memberCode || m.id,
          m.name,
          m.phone || '',
          m.email || '',
          m.baptismDate || '',
          m.status || 'Active',
          m.gender || '',
          m.dob || '',
          m.familyName || '',
          m.fatherName || '',
          m.fatherPhone || '',
          m.motherName || '',
          m.motherPhone || '',
          m.ministryGroup || (m.groups || []).join('; '),
          m.address || '',
          m.joinDate || '',
          m.notes || '',
          ...customMemberFields.map(cf => m.customFieldValues?.[cf.id] || ''),
        ])
      );
    } else if (targetModule === 'GIVING') {
      const activeList = transactions.filter(t => !t.isArchived);
      exportRowsToCsv(
        `${preset.toLowerCase()}_giving_export_${dateStamp}.csv`,
        [
          'Date',
          'Amount',
          'Type',
          'Category / Fund',
          'Donor Member ID / Code',
          'Donor / Member Name',
          'Donor Phone',
          'Donor Email',
          'Payee / Vendor',
          'Payment Method',
          'Batch',
          'Description / Memo',
        ],
        activeList.map(t => {
          const mem = members.find(m => m.id === t.memberId);
          const fund = funds.find(f => f.id === t.fundId);
          return [
            t.date,
            t.amount,
            t.type,
            fund?.name || t.category,
            mem?.memberCode || mem?.id || '',
            mem?.name || t.donorName || '',
            mem?.mobile || mem?.phone || '',
            mem?.email || '',
            t.payee || '',
            t.paymentMethod,
            t.batchName || '',
            t.description || '',
          ];
        })
      );
    } else if (targetModule === 'TEAMS') {
      exportRowsToCsv(
        `${preset.toLowerCase()}_teams_export_${dateStamp}.csv`,
        ['Team Name', 'Leader Name', 'Team Members', 'Schedule / Notes'],
        teams.map(tm => [
          tm.name,
          tm.leaderName || '',
          (tm.memberIds || [])
            .map(id => members.find(m => m.id === id)?.name || '')
            .filter(Boolean)
            .join('; '),
          tm.description || '',
        ])
      );
    } else if (targetModule === 'EVENTS') {
      exportRowsToCsv(
        `${preset.toLowerCase()}_events_export_${dateStamp}.csv`,
        [
          'Event Title',
          'Start Date',
          'Start Time',
          'Category',
          'Location / Venue',
          'Capacity',
          'Description',
        ],
        events.map(ev => [
          ev.title,
          ev.date,
          ev.time || '',
          ev.category || 'Service',
          ev.location || '',
          ev.capacity || '',
          ev.description || '',
        ])
      );
    } else {
      exportRowsToCsv(
        `${preset.toLowerCase()}_followups_export_${dateStamp}.csv`,
        [
          'Person Name',
          'Phone',
          'Email',
          'Stage / Status',
          'Assigned Leader',
          'Visit Date',
          'Next Follow-Up Date',
          'Prayer Request / Notes',
        ],
        followUps.map(f => [
          f.name,
          f.phone || '',
          f.email || '',
          f.status || 'NEW',
          f.assignedTo || '',
          f.visitDate || '',
          f.nextFollowUpDate || '',
          f.prayerRequest || f.notes || '',
        ])
      );
    }

    onRecordAuditLog?.({
      module: 'SETTINGS',
      action: 'EXPORT',
      targetLabel: `${MODULE_TABS.find(m => m.id === targetModule)?.label} CSV Export`,
      details: `Exported ${targetModule} records in ${preset} format.`,
    });

    setStatusBanner({
      type: 'success',
      text: `Exported ${MODULE_TABS.find(m => m.id === targetModule)?.label} CSV.`,
    });
  };

  const handleExportAllChurchCsv = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const headers = [
      'Module',
      'ID / Code',
      'Name / Title',
      'Date',
      'Category / Status',
      'Amount / Capacity',
      'Phone / Leader',
      'Email / Location',
      'Notes / Description',
    ];

    const rows: (string | number)[][] = [];

    members
      .filter(m => !m.isArchived)
      .forEach(m => {
        rows.push([
          'PEOPLE',
          m.memberCode || m.id,
          m.name,
          m.joinDate || m.dob || '',
          m.status || 'Active',
          '',
          m.phone || m.mobile || '',
          m.email || '',
          m.notes || m.ministryGroup || '',
        ]);
      });

    transactions
      .filter(t => !t.isArchived)
      .forEach(t => {
        const mem = members.find(m => m.id === t.memberId);
        const fund = funds.find(f => f.id === t.fundId);
        rows.push([
          'GIVING',
          t.id,
          mem?.name || t.donorName || t.payee || 'Anonymous',
          t.date,
          `${t.type} - ${fund?.name || t.category}`,
          t.amount,
          mem?.phone || mem?.mobile || '',
          mem?.email || '',
          t.description || '',
        ]);
      });

    teams.forEach(tm => {
      rows.push([
        'TEAMS',
        tm.id,
        tm.name,
        '',
        tm.category || 'Service Team',
        (tm.memberIds || []).length,
        tm.leaderName || '',
        '',
        tm.description || '',
      ]);
    });

    events.forEach(ev => {
      rows.push([
        'EVENTS',
        ev.id,
        ev.title,
        ev.date,
        ev.category || 'Worship Service',
        ev.capacity || '',
        ev.time || ev.startTime || '',
        ev.location || '',
        ev.description || '',
      ]);
    });

    followUps.forEach(fu => {
      rows.push([
        'FOLLOW_UPS',
        fu.id,
        fu.name,
        fu.visitDate || '',
        fu.status || 'NEW',
        '',
        fu.phone || '',
        fu.email || '',
        fu.prayerRequest || fu.notes || '',
      ]);
    });

    exportRowsToCsv(`all_in_one_church_export_${dateStamp}.csv`, headers, rows);

    onRecordAuditLog?.({
      module: 'SETTINGS',
      action: 'EXPORT',
      targetLabel: 'All-in-One Church CSV Export',
      details: `Exported ${rows.length} total church records across People, Giving, Teams, Events, and Follow-Ups to CSV.`,
    });

    setStatusBanner({
      type: 'success',
      text: `Downloaded All-in-One Church Export (.csv) containing ${rows.length} records across People, Giving, Teams, Events & Follow-Ups.`,
    });
  };

  const handleExportAllChurchBundle = () => {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const bundlePayload = {
      schemaVersion: '1.0',
      exportedAt: new Date().toISOString(),
      preset,
      people: members.filter(m => !m.isArchived),
      giving: transactions.filter(t => !t.isArchived),
      teams,
      events,
      followUps,
      customMemberFields,
    };
    const blob = new Blob([JSON.stringify(bundlePayload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `all_in_one_church_backup_${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    onRecordAuditLog?.({
      module: 'SETTINGS',
      action: 'EXPORT',
      targetLabel: 'All-in-One Church Backup Bundle',
      details: `Exported full church data bundle (${bundlePayload.people.length} people, ${bundlePayload.giving.length} transactions, ${teams.length} teams, ${events.length} events, ${followUps.length} follow-ups).`,
    });

    setStatusBanner({
      type: 'success',
      text: 'Downloaded All-in-One Church Backup (.json) containing People, Giving, Teams, Events, and Follow-Ups.',
    });
  };

  const handleImportAllChurchBundle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setIsImporting(true);
    setStatusBanner(null);

    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText);
      let peopleAdded = 0;
      let givingAdded = 0;

      if (Array.isArray(parsed.people)) {
        for (const p of parsed.people) {
          if (!p?.name) continue;
          const existing = members.find(
            m =>
              !m.isArchived &&
              ((p.memberCode && m.memberCode === p.memberCode) ||
                (p.email && m.email?.toLowerCase() === String(p.email).toLowerCase()) ||
                (p.mobile &&
                  m.mobile &&
                  m.mobile.replace(/\D/g, '') === String(p.mobile).replace(/\D/g, '')) ||
                m.name.trim().toLowerCase() === String(p.name).trim().toLowerCase())
          );
          if (!existing) {
            const { id: _ignoreId, ...restMember } = p;
            await onAddMember(restMember);
            peopleAdded++;
          } else if (duplicateHandling === 'UPDATE') {
            await onUpdateMember({ ...existing, ...p, id: existing.id });
          }
        }
      }

      if (Array.isArray(parsed.giving)) {
        for (const tx of parsed.giving) {
          if (!tx?.amount) continue;
          const { id: _ignoreId, ...restTx } = tx;
          await onAddTransaction(restTx);
          givingAdded++;
        }
      }

      if (Array.isArray(parsed.teams) && parsed.teams.length > 0) {
        await onSaveTeams(parsed.teams);
      }
      if (Array.isArray(parsed.events) && parsed.events.length > 0) {
        await onSaveEvents(parsed.events);
      }
      if (Array.isArray(parsed.followUps) && parsed.followUps.length > 0) {
        await onSaveFollowUps(parsed.followUps);
      }

      setStatusBanner({
        type: 'success',
        text: `Restored All-in-One Backup: ${peopleAdded} people added, ${givingAdded} giving entries imported, plus Teams, Events & Follow-Ups synced.`,
      });
    } catch {
      setStatusBanner({
        type: 'error',
        text: 'Invalid All-in-One Backup file. Please select a valid .json backup bundle.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const getCell = (row: string[], key: string): string => {
    const idx = fieldMap[key];
    if (idx !== undefined && idx >= 0 && idx < row.length) {
      const rawVal = (row[idx] || '').trim();
      // Smart Auto-Split when a single Full Name column is wired to First Name or Last Name
      if (key === 'firstName' && fieldMap['name'] === idx) {
        return rawVal.split(/\s+/)[0] || '';
      }
      if (key === 'lastName' && fieldMap['name'] === idx) {
        const parts = rawVal.split(/\s+/);
        return parts.length > 1 ? parts.slice(1).join(' ') : '';
      }
      return rawVal;
    }
    // Smart Auto-Merge when First Name + Last Name are wired separately and Full Name is queried
    if (key === 'name' && (fieldMap['firstName'] !== undefined || fieldMap['lastName'] !== undefined)) {
      const fIdx = fieldMap['firstName'];
      const lIdx = fieldMap['lastName'];
      const first = fIdx !== undefined && fIdx >= 0 && fIdx < row.length ? (row[fIdx] || '').trim() : '';
      const last = lIdx !== undefined && lIdx >= 0 && lIdx < row.length ? (row[lIdx] || '').trim() : '';
      return [first, last].filter(Boolean).join(' ').trim();
    }
    return '';
  };

  const previewSummary = useMemo(() => {
    if (csvRows.length === 0) return { validCount: 0, skippedCount: 0 };
    let validCount = 0;
    let skippedCount = 0;

    csvRows.forEach(row => {
      if (activeModule === 'PEOPLE') {
        const fullName =
          getCell(row, 'name') ||
          [getCell(row, 'firstName'), getCell(row, 'lastName')].filter(Boolean).join(' ').trim();
        if (fullName) validCount++;
        else skippedCount++;
      } else if (activeModule === 'GIVING') {
        const amt = parseFloat(getCell(row, 'amount').replace(/[^0-9.-]/g, ''));
        if (!isNaN(amt) && amt > 0) validCount++;
        else skippedCount++;
      } else if (activeModule === 'TEAMS') {
        if (getCell(row, 'name')) validCount++;
        else skippedCount++;
      } else if (activeModule === 'EVENTS') {
        if (getCell(row, 'title')) validCount++;
        else skippedCount++;
      } else {
        if (getCell(row, 'name')) validCount++;
        else skippedCount++;
      }
    });

    return { validCount, skippedCount };
  }, [csvRows, fieldMap, activeModule]);

  const handleCommitImport = async () => {
    if (csvRows.length === 0 || isImporting) return;
    setIsImporting(true);
    setStatusBanner(null);

    try {
      let created = 0;
      let updated = 0;

      if (activeModule === 'PEOPLE') {
        for (const row of csvRows) {
          const fullName =
            getCell(row, 'name') ||
            [getCell(row, 'firstName'), getCell(row, 'lastName')].filter(Boolean).join(' ').trim();
          if (!fullName) continue;

          const phone = getCell(row, 'phone');
          const email = getCell(row, 'email');
          const baptismDateRaw = getCell(row, 'baptismDate');
          const fatherName = getCell(row, 'fatherName');
          const fatherPhone = getCell(row, 'fatherPhone');
          const motherName = getCell(row, 'motherName');
          const motherPhone = getCell(row, 'motherPhone');

          // Collect custom field values mapped in fieldMap
          const customValues: Record<string, string> = {};
          customMemberFields.forEach(cf => {
            const val = getCell(row, `custom_${cf.id}`);
            if (val) customValues[cf.id] = val;
          });

          const existing = members.find(
            m =>
              !m.isArchived &&
              (m.name.trim().toLowerCase() === fullName.toLowerCase() ||
                (email && m.email?.trim().toLowerCase() === email.toLowerCase()) ||
                (phone && m.phone && m.phone.replace(/\D/g, '') === phone.replace(/\D/g, '')))
          );

          const rawStatus = getCell(row, 'status');
          const normalizedStatus: Member['status'] = /visit/i.test(rawStatus)
            ? 'Visitor'
            : /inact/i.test(rawStatus)
            ? 'Inactive'
            : 'Active';

          if (existing) {
            if (duplicateHandling === 'UPDATE') {
              await onUpdateMember({
                ...existing,
                phone: phone || existing.phone,
                email: email || existing.email,
                baptismDate: baptismDateRaw
                  ? normalizeDateStr(baptismDateRaw)
                  : existing.baptismDate,
                baptized: Boolean(baptismDateRaw || existing.baptismDate || existing.baptized),
                status: rawStatus ? normalizedStatus : existing.status,
                gender: (getCell(row, 'gender') as any) || existing.gender,
                dob: getCell(row, 'dob') ? normalizeDateStr(getCell(row, 'dob')) : existing.dob,
                familyName: getCell(row, 'familyName') || existing.familyName,
                fatherName: fatherName || existing.fatherName,
                fatherPhone: fatherPhone || existing.fatherPhone,
                motherName: motherName || existing.motherName,
                motherPhone: motherPhone || existing.motherPhone,
                ministryGroup: getCell(row, 'ministryGroup') || existing.ministryGroup,
                address: getCell(row, 'address') || existing.address,
                notes: getCell(row, 'notes') || existing.notes,
                customFieldValues: {
                  ...(existing.customFieldValues || {}),
                  ...customValues,
                },
              });
              updated++;
            }
          } else {
            await onAddMember({
              name: fullName,
              mobile: phone || '',
              phone: phone || '',
              email: email || undefined,
              baptismDate: baptismDateRaw ? normalizeDateStr(baptismDateRaw) : undefined,
              baptized: Boolean(baptismDateRaw),
              status: normalizedStatus,
              gender: (getCell(row, 'gender') as any) || undefined,
              dob: getCell(row, 'dob') ? normalizeDateStr(getCell(row, 'dob')) : undefined,
              familyName: getCell(row, 'familyName') || undefined,
              fatherName: fatherName || undefined,
              fatherPhone: fatherPhone || undefined,
              motherName: motherName || undefined,
              motherPhone: motherPhone || undefined,
              ministryGroup: getCell(row, 'ministryGroup') || undefined,
              address: getCell(row, 'address') || undefined,
              joinDate: getCell(row, 'joinDate')
                ? normalizeDateStr(getCell(row, 'joinDate'))
                : new Date().toISOString().slice(0, 10),
              notes: getCell(row, 'notes') || undefined,
              customFieldValues: Object.keys(customValues).length > 0 ? customValues : undefined,
            });
            created++;
          }
        }
      } else if (activeModule === 'GIVING') {
        const defaultFund = funds.find(f => f.isDefault) || funds[0];
        let duplicateNameWarnings = 0;
        for (const row of csvRows) {
          const rawAmt = parseFloat(getCell(row, 'amount').replace(/[^0-9.-]/g, ''));
          if (isNaN(rawAmt) || rawAmt <= 0) continue;

          const date = normalizeDateStr(getCell(row, 'date'));
          const rawType = getCell(row, 'type').toUpperCase();
          const txType =
            rawType === 'EXPENSE' ? TransactionType.EXPENSE : TransactionType.INCOME;
          const catText =
            getCell(row, 'category') ||
            (txType === TransactionType.INCOME
              ? IncomeCategory.TITHE
              : ExpenseCategory.OTHER);

          const donorCode = getCell(row, 'memberCode').trim();
          const donorPhone = getCell(row, 'memberPhone').replace(/\D/g, '');
          const donorEmail = getCell(row, 'memberEmail').trim().toLowerCase();
          const donorName = getCell(row, 'memberName').trim();

          const activePool = members.filter(m => !m.isArchived);
          let matchedMember: Member | undefined;

          // Priority 1: Exact Member Code / ID
          if (donorCode) {
            matchedMember = activePool.find(
              m =>
                (m.memberCode && m.memberCode.toLowerCase() === donorCode.toLowerCase()) ||
                m.id.toLowerCase() === donorCode.toLowerCase()
            );
          }
          // Priority 2: Phone Number (last 10 digits)
          if (!matchedMember && donorPhone.length >= 7) {
            matchedMember = activePool.find(m => {
              const mDigits = (m.mobile || m.phone || '').replace(/\D/g, '');
              return mDigits.length >= 7 && mDigits.slice(-10) === donorPhone.slice(-10);
            });
          }
          // Priority 3: Email Address
          if (!matchedMember && donorEmail) {
            matchedMember = activePool.find(
              m => (m.email || '').trim().toLowerCase() === donorEmail
            );
          }
          // Priority 4: Full Name (with duplicate name check)
          if (!matchedMember && donorName) {
            const nameMatches = activePool.filter(
              m => m.name.trim().toLowerCase() === donorName.toLowerCase()
            );
            if (nameMatches.length === 1) {
              matchedMember = nameMatches[0];
            } else if (nameMatches.length > 1) {
              duplicateNameWarnings++;
              matchedMember = nameMatches[0];
            }
          }

          const matchedFund =
            funds.find(f => f.name.trim().toLowerCase() === catText.toLowerCase()) ||
            defaultFund;
          const pmRaw = getCell(row, 'paymentMethod');
          const paymentMethod = /upi/i.test(pmRaw)
            ? PaymentMethod.UPI
            : /bank|transfer|wire/i.test(pmRaw)
            ? PaymentMethod.BANK_TRANSFER
            : /check|cheque/i.test(pmRaw)
            ? PaymentMethod.CHECK
            : PaymentMethod.CASH;

          await onAddTransaction({
            date,
            amount: Math.abs(rawAmt),
            type: txType,
            category: catText,
            paymentMethod,
            memberId: matchedMember?.id,
            donorName: matchedMember ? undefined : donorName || undefined,
            payee: getCell(row, 'payee') || undefined,
            fundId: matchedFund?.id,
            description: getCell(row, 'description') || `${preset} CSV Import`,
          });
          created++;
        }
        if (duplicateNameWarnings > 0) {
          setStatusBanner({
            type: 'success',
            text: `Imported ${created} Giving rows. Note: ${duplicateNameWarnings} row(s) matched a duplicate Full Name — include Member ID, Phone, or Email for exact linking.`,
          });
          setCsvHeaders([]);
          setCsvRows([]);
          setCsvFileName('');
          setIsImporting(false);
          return;
        }
      } else if (activeModule === 'TEAMS') {
        const nextTeams = [...teams];
        for (const row of csvRows) {
          const name = getCell(row, 'name');
          if (!name) continue;
          const leaderName = getCell(row, 'leader');
          const membersRaw = getCell(row, 'membersList');
          const matchedMemberIds = membersRaw
            .split(/[;,]/)
            .map(s => s.trim())
            .filter(Boolean)
            .map(mName => members.find(m => m.name.toLowerCase() === mName.toLowerCase())?.id)
            .filter((id): id is string => Boolean(id));

          const existingIdx = nextTeams.findIndex(
            t => t.name.trim().toLowerCase() === name.toLowerCase()
          );
          if (existingIdx !== -1) {
            if (duplicateHandling === 'UPDATE') {
              nextTeams[existingIdx] = {
                ...nextTeams[existingIdx],
                leaderName: leaderName || nextTeams[existingIdx].leaderName,
                description: getCell(row, 'description') || nextTeams[existingIdx].description,
                memberIds: Array.from(
                  new Set([...(nextTeams[existingIdx].memberIds || []), ...matchedMemberIds])
                ),
              };
              updated++;
            }
          } else {
            nextTeams.push({
              id: `team_${Date.now()}_${created}`,
              name,
              category: 'Service Team',
              leaderName: leaderName || undefined,
              description: getCell(row, 'description') || undefined,
              memberIds: matchedMemberIds,
            });
            created++;
          }
        }
        await onSaveTeams(nextTeams);
      } else if (activeModule === 'EVENTS') {
        const nextEvents = [...events];
        for (const row of csvRows) {
          const title = getCell(row, 'title');
          if (!title) continue;
          const date = normalizeDateStr(getCell(row, 'date'));
          const capacityNum = parseInt(getCell(row, 'capacity'), 10);

          const startTimeVal = getCell(row, 'time') || '09:30';
          nextEvents.unshift({
            id: `evt_${Date.now()}_${created}`,
            title,
            date,
            time: startTimeVal,
            startTime: startTimeVal,
            category: (getCell(row, 'category') as any) || 'Worship Service',
            location: getCell(row, 'location') || 'Main Sanctuary',
            capacity: !isNaN(capacityNum) && capacityNum > 0 ? capacityNum : undefined,
            description: getCell(row, 'description') || '',
            recurrence: 'ONCE',
            attendeeIds: [],
            attendees: [],
            volunteers: [],
            createdAt: new Date().toISOString(),
          });
          created++;
        }
        await onSaveEvents(nextEvents);
      } else if (activeModule === 'FOLLOW_UPS') {
        const nextFollowUps = [...followUps];
        for (const row of csvRows) {
          const name = getCell(row, 'name');
          if (!name) continue;
          const visitDateStr = normalizeDateStr(getCell(row, 'visitDate'));
          nextFollowUps.unshift({
            id: `fu_${Date.now()}_${created}`,
            name,
            phone: getCell(row, 'phone') || '',
            email: getCell(row, 'email') || undefined,
            status: (getCell(row, 'stage') as any) || 'NEW',
            stageId: 'stage_new',
            source: 'MANUAL',
            firstVisitDate: visitDateStr,
            visitDate: visitDateStr,
            assignedTo: getCell(row, 'assignedTo') || undefined,
            nextFollowUpDate: getCell(row, 'nextFollowUpDate')
              ? normalizeDateStr(getCell(row, 'nextFollowUpDate'))
              : undefined,
            prayerRequest: getCell(row, 'prayerRequest') || undefined,
            interactions: [],
            createdAt: new Date().toISOString(),
          });
          created++;
        }
        await onSaveFollowUps(nextFollowUps);
      }

      onRecordAuditLog?.({
        module: activeModule === 'GIVING' ? 'FINANCE' : 'PEOPLE',
        action: 'IMPORT',
        targetLabel: `${MODULE_TABS.find(m => m.id === activeModule)?.label} CSV Import`,
        details: `Imported ${created} new and updated ${updated} ${activeModule} records from ${
          csvFileName || preset
        }.`,
      });

      setStatusBanner({
        type: 'success',
        text: `Import complete: ${created} added${updated > 0 ? `, ${updated} updated` : ''}.`,
      });
      setCsvHeaders([]);
      setCsvRows([]);
      setCsvFileName('');
    } catch {
      setStatusBanner({
        type: 'error',
        text: 'Could not import CSV rows. Please check column mapping.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const moduleCounts: Record<ImportExportModule, number> = {
    PEOPLE: members.filter(m => !m.isArchived).length,
    GIVING: transactions.filter(t => !t.isArchived).length,
    TEAMS: teams.length,
    EVENTS: events.length,
    FOLLOW_UPS: followUps.length,
  };

  return (
    <div className="space-y-4">
      {/* Single-Row Inline Header: Title on Left, Action Buttons on Right */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="hidden lg:flex items-center">
          <h2 className="text-xl font-extrabold tracking-tight text-velaza-900 dark:text-white">
            Import &amp; Export
          </h2>
        </div>

        <PageTopActions>
          <div className="col-span-2 grid grid-cols-2 sm:inline-flex rounded-xl bg-white dark:bg-neutral-900 p-1 border border-velaza-200 dark:border-neutral-800 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setMode('IMPORT')}
              className={`h-9 px-4 sm:px-5 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'IMPORT'
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                  : 'text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
              }`}
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>Import</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('EXPORT')}
              className={`h-9 px-4 sm:px-5 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                mode === 'EXPORT'
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-2xs'
                  : 'text-velaza-600 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
              }`}
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Export</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            data-mobile-label="Choose File"
            className="h-9 px-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-800 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Choose File</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExportPanelOpen(true)}
            data-mobile-label="Export Data"
            className="h-9 px-3.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Export Data</span>
          </button>

          <input
            ref={bundleInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportAllChurchBundle}
            className="hidden"
          />

          <MobileHeaderMenu
            extraItems={[
              {
                id: 'selective-export-panel',
                label: 'Custom Export Panel',
                icon: Download,
                onClick: () => setIsExportPanelOpen(true),
                variant: 'emerald',
              },
              {
                id: 'all-in-one-backup',
                label: 'Export All-in-One Backup (.json)',
                icon: Database,
                onClick: handleExportAllChurchBundle,
                variant: 'emerald',
              },
              {
                id: 'restore-backup',
                label: 'Restore All-in-One Backup (.json)',
                icon: Upload,
                onClick: () => bundleInputRef.current?.click(),
              },
              {
                id: 'download-template',
                label: 'Download CSV Template',
                icon: FileDown,
                onClick: handleDownloadTemplate,
              },
            ]}
          />
        </PageTopActions>
      </div>

      {statusBanner && (
        <div
          className={`px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-xs font-bold ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile CustomSelect Dropdown for Module Selection */}
      <div className="sm:hidden">
        <CustomSelect
          value={activeModule}
          onChange={val => handleModuleSwitch(val as ImportExportModule)}
          options={MODULE_TABS.map(tab => ({
            value: tab.id,
            label: `${tab.label} (${moduleCounts[tab.id]})`,
          }))}
        />
      </div>

      {/* Desktop Module Selector Tabs (People, Giving, Teams, Events, Follow-Ups) */}
      <div className="hidden sm:grid sm:grid-cols-5 gap-2">
        {MODULE_TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleModuleSwitch(tab.id)}
              className={`px-3.5 py-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                active
                  ? 'bg-velaza-800 dark:bg-emerald-600 border-velaza-800 dark:border-emerald-500 text-white shadow-sm'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-800 dark:text-white hover:bg-velaza-50 dark:hover:bg-neutral-800'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-xs font-extrabold truncate">{tab.label}</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-400'
                }`}
              >
                {moduleCounts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {mode === 'IMPORT' ? (
        <div className="space-y-4">
          {/* Clean Toolbar: Source Software Dropdown + Duplicate Toggle + Upload Controls */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5">
              <div
                className={`grid ${
                  activeModule === 'PEOPLE' || activeModule === 'TEAMS'
                    ? 'grid-cols-2'
                    : 'grid-cols-1'
                } sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto`}
              >
                {/* Design-System CustomSelect Dropdown for Church Software Source */}
                <div className="w-full sm:w-56 min-w-0">
                  <CustomSelect
                    value={preset}
                    onChange={val => handlePresetSwitch(val as PlatformPreset)}
                    options={PLATFORM_PRESETS.map(p => ({
                      value: p.id,
                      label: `Source: ${p.label}`,
                    }))}
                    buttonClassName="!py-2 !px-2.5 sm:!px-3 !rounded-xl !text-xs !font-extrabold"
                  />
                </div>

                {(activeModule === 'PEOPLE' || activeModule === 'TEAMS') && (
                  <div className="grid grid-cols-2 sm:inline-flex items-center rounded-xl bg-velaza-50 dark:bg-neutral-800 p-1 border border-velaza-200 dark:border-neutral-700 min-w-0">
                    <button
                      type="button"
                      onClick={() => setDuplicateHandling('UPDATE')}
                      className={`px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold truncate cursor-pointer ${
                        duplicateHandling === 'UPDATE'
                          ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                          : 'text-velaza-500 dark:text-neutral-400'
                      }`}
                    >
                      Update Dupes
                    </button>
                    <button
                      type="button"
                      onClick={() => setDuplicateHandling('SKIP')}
                      className={`px-1.5 sm:px-2.5 py-1.5 sm:py-1 rounded-lg text-[10px] sm:text-[11px] font-bold truncate cursor-pointer ${
                        duplicateHandling === 'SKIP'
                          ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-2xs'
                          : 'text-velaza-500 dark:text-neutral-400'
                      }`}
                    >
                      Skip Dupes
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleLoadSampleMatcher(activeModule, preset)}
                  className="h-9 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Reset Sample Columns</span>
                </button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-col gap-3 p-3.5 rounded-2xl border-2 border-dashed border-velaza-200 dark:border-neutral-700 bg-velaza-50/50 dark:bg-neutral-800/40">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                    {csvFileName ||
                      `${PLATFORM_PRESETS.find(p => p.id === preset)?.label} — ${
                        MODULE_TABS.find(m => m.id === activeModule)?.label
                      } CSV`}
                  </p>
                  {csvRows.length > 0 && (
                    <p className="text-[11px] font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {csvRows.length} rows loaded ({previewSummary.validCount} ready)
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-velaza-200/70 dark:border-neutral-700/70">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold hover:opacity-95 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{csvHeaders.length > 0 ? 'Choose Another File' : 'Choose File'}</span>
                </button>

                {csvHeaders.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCsvFileName('');
                      setCsvHeaders([]);
                      setCsvRows([]);
                      setFieldMap({});
                      setSelectedLeftFieldKey(null);
                      setSelectedRightHeaderIdx(null);
                    }}
                    className="px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    title="Clear file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Interactive "Match the Following" Wire Connector */}
          {csvHeaders.length > 0 && (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white">
                    Match the Following — Connect Fields
                  </h3>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300">
                    {Object.keys(fieldMap).length} Wired
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Mobile Horizontal Slide Controls for Match the Following */}
                  <div className="flex sm:hidden items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        wireBoardRef.current?.scrollBy({ left: -240, behavior: 'smooth' });
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-neutral-200"
                    >
                      ← App Fields
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        wireBoardRef.current?.scrollBy({ left: 240, behavior: 'smooth' });
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-neutral-200"
                    >
                      File Columns →
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFieldMap(autoMapHeaders(csvHeaders, activeFields))}
                    className="px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-100 cursor-pointer"
                  >
                    Auto-Wire All
                  </button>
                  <button
                    type="button"
                    disabled={previewSummary.validCount === 0 || isImporting}
                    onClick={handleCommitImport}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {isImporting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Import {previewSummary.validCount} Rows</span>
                  </button>
                </div>
              </div>

              {/* 3-Column Wire Connector Board: Horizontally Swipeable on Mobile */}
              <div
                ref={wireBoardRef}
                onScroll={recomputeWireGeometry}
                className="relative rounded-2xl bg-velaza-50/50 dark:bg-neutral-950/50 border border-velaza-200/80 dark:border-neutral-800 p-3 sm:p-4 overflow-x-auto touch-pan-x"
              >
                {/* SVG Wire Overlay */}
                <svg
                  width={Math.max(boardSize.width, 560)}
                  height={boardSize.height}
                  className="pointer-events-none absolute inset-0 z-10 overflow-visible"
                >
                  {wireCoords.map(wire => {
                    const dx = Math.max(40, Math.abs(wire.x2 - wire.x1) * 0.48);
                    const pathData = `M ${wire.x1} ${wire.y1} C ${wire.x1 + dx} ${wire.y1}, ${
                      wire.x2 - dx
                    } ${wire.y2}, ${wire.x2} ${wire.y2}`;
                    const isHighlighted =
                      selectedLeftFieldKey === wire.fieldKey ||
                      selectedRightHeaderIdx === wire.headerIdx ||
                      hoveredLeftFieldKey === wire.fieldKey ||
                      hoveredRightHeaderIdx === wire.headerIdx;

                    return (
                      <g key={`${wire.fieldKey}-${wire.headerIdx}`}>
                        {/* Invisible wider stroke so clicking a wire disconnects it */}
                        <path
                          d={pathData}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={12}
                          className="pointer-events-auto cursor-pointer"
                          onClick={() => disconnectField(wire.fieldKey)}
                        >
                          <title>Click wire to disconnect</title>
                        </path>
                        <path
                          d={pathData}
                          fill="none"
                          stroke={
                            isHighlighted
                              ? '#059669'
                              : wire.isAutoSplit
                              ? '#0284c7'
                              : '#10b981'
                          }
                          strokeWidth={isHighlighted ? 2.75 : 2}
                          strokeDasharray={wire.isAutoSplit ? '5 3' : undefined}
                          strokeLinecap="round"
                          className="transition-all duration-150"
                        />
                        <circle
                          cx={wire.x1}
                          cy={wire.y1}
                          r={3.5}
                          fill={wire.isAutoSplit ? '#0284c7' : '#10b981'}
                        />
                        <circle
                          cx={wire.x2}
                          cy={wire.y2}
                          r={3.5}
                          fill={wire.isAutoSplit ? '#0284c7' : '#10b981'}
                        />
                      </g>
                    );
                  })}

                  {/* Live Rubber-Band Wire while dragging from a Port Dot */}
                  {dragCursorPos &&
                    (() => {
                      const boardEl = wireBoardRef.current;
                      if (!boardEl) return null;
                      const boardRect = boardEl.getBoundingClientRect();
                      let startX = 0;
                      let startY = 0;

                      if (draggingFromLeftKey) {
                        const btn = leftPortRefs.current[draggingFromLeftKey];
                        if (!btn) return null;
                        const r = btn.getBoundingClientRect();
                        startX = r.left + r.width / 2 - boardRect.left;
                        startY = r.top + r.height / 2 - boardRect.top;
                      } else if (draggingFromRightIdx !== null) {
                        const btn = rightPortRefs.current[draggingFromRightIdx];
                        if (!btn) return null;
                        const r = btn.getBoundingClientRect();
                        startX = r.left + r.width / 2 - boardRect.left;
                        startY = r.top + r.height / 2 - boardRect.top;
                      } else {
                        return null;
                      }

                      const dx = Math.max(36, Math.abs(dragCursorPos.x - startX) * 0.45);
                      const c1x =
                        draggingFromLeftKey !== null ? startX + dx : startX - dx;
                      const c2x =
                        draggingFromLeftKey !== null
                          ? dragCursorPos.x - dx
                          : dragCursorPos.x + dx;
                      const d = `M ${startX} ${startY} C ${c1x} ${startY}, ${c2x} ${dragCursorPos.y}, ${dragCursorPos.x} ${dragCursorPos.y}`;

                      return (
                        <g>
                          <path
                            d={d}
                            fill="none"
                            stroke="#059669"
                            strokeWidth={2.5}
                            strokeDasharray="4 3"
                            strokeLinecap="round"
                          />
                          <circle cx={startX} cy={startY} r={4} fill="#059669" />
                          <circle
                            cx={dragCursorPos.x}
                            cy={dragCursorPos.y}
                            r={4.5}
                            fill="#10b981"
                          />
                        </g>
                      );
                    })()}
                </svg>

                <div className="relative z-20 min-w-[540px] sm:min-w-0 grid grid-cols-[210px_80px_210px] sm:grid-cols-[1fr_96px_1fr] lg:grid-cols-[1fr_140px_1fr] gap-0 items-start">
                  {/* LEFT COLUMN: Our App Fields + Custom Field button */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1 pb-1">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-velaza-700 dark:text-neutral-300">
                        Our App Fields
                      </span>
                      <span className="text-[10px] font-mono font-bold text-velaza-400">
                        {activeFields.length}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {activeFields.map(field => {
                        const mappedIdx = fieldMap[field.key];
                        const isConnected = mappedIdx !== undefined;
                        const isSelected = selectedLeftFieldKey === field.key;
                        const isAutoSplitField =
                          (field.key === 'firstName' || field.key === 'lastName') &&
                          isConnected &&
                          fieldMap['name'] === mappedIdx;

                        return (
                          <div
                            key={field.key}
                            onMouseEnter={() => setHoveredLeftFieldKey(field.key)}
                            onMouseLeave={() => setHoveredLeftFieldKey(null)}
                            className={`h-10 px-2.5 sm:px-3 rounded-xl border transition-all flex items-center justify-between gap-1.5 select-none ${
                              isSelected
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                : hoveredLeftFieldKey === field.key && draggingFromRightIdx !== null
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500'
                                : isConnected
                                ? 'bg-white dark:bg-neutral-900 border-emerald-300 dark:border-emerald-800/80 text-velaza-900 dark:text-white'
                                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-800 dark:text-neutral-200'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold truncate">{field.label}</span>
                              {field.required && (
                                <span
                                  className={`text-xs font-extrabold ${
                                    isSelected ? 'text-white' : 'text-red-500'
                                  }`}
                                >
                                  *
                                </span>
                              )}
                              {field.isCustom && (
                                <span
                                  className={`px-1.5 py-0.2 rounded text-[9px] font-bold shrink-0 ${
                                    isSelected
                                      ? 'bg-white/20 text-white'
                                      : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                  }`}
                                >
                                  Custom
                                </span>
                              )}
                              {isAutoSplitField && !isSelected && (
                                <span className="hidden sm:inline-block px-1.5 py-0.2 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-[9px] font-bold shrink-0">
                                  Auto-Split
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {isConnected && (
                                <button
                                  type="button"
                                  onClick={e => {
                                    e.stopPropagation();
                                    disconnectField(field.key);
                                  }}
                                  className={`p-0.5 rounded hover:bg-red-50 dark:hover:bg-red-950/40 ${
                                    isSelected
                                      ? 'text-white/80 hover:text-white'
                                      : 'text-velaza-400 hover:text-red-500'
                                  }`}
                                  title="Disconnect wire"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}

                              {/* Right-side Port Dot for Left Column (Strictly Port-Only Drag & Click) */}
                              <button
                                ref={el => {
                                  leftPortRefs.current[field.key] = el;
                                }}
                                type="button"
                                onMouseDown={e => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  const boardEl = wireBoardRef.current;
                                  if (boardEl) {
                                    const rect = boardEl.getBoundingClientRect();
                                    setDragCursorPos({
                                      x: e.clientX - rect.left,
                                      y: e.clientY - rect.top,
                                    });
                                  }
                                  setDraggingFromLeftKey(field.key);
                                }}
                                onClick={e => {
                                  e.stopPropagation();
                                  if (selectedRightHeaderIdx !== null) {
                                    connectHeaderToField(field.key, selectedRightHeaderIdx);
                                  } else {
                                    setSelectedLeftFieldKey(prev =>
                                      prev === field.key ? null : field.key
                                    );
                                  }
                                }}
                                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-transform cursor-grab active:cursor-grabbing ${
                                  isSelected || draggingFromLeftKey === field.key
                                    ? 'bg-emerald-600 border-emerald-300 scale-125'
                                    : isConnected
                                    ? 'bg-emerald-500 border-emerald-600 dark:border-emerald-300 hover:scale-110'
                                    : 'bg-velaza-100 dark:bg-neutral-800 border-velaza-300 dark:border-neutral-600 hover:border-emerald-500 hover:scale-110'
                                }`}
                                title="Drag or click this port dot to connect wire"
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${
                                    isSelected || draggingFromLeftKey === field.key
                                      ? 'bg-white'
                                      : isConnected
                                      ? 'bg-white'
                                      : 'bg-transparent'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* + Custom Field Button & Inline Creator in Left Column */}
                    <div className="pt-1">
                      {!isAddingCustomField ? (
                        <button
                          type="button"
                          onClick={() => setIsAddingCustomField(true)}
                          className="w-full h-10 px-3 rounded-xl border border-dashed border-emerald-400 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/60 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+ Custom Field</span>
                        </button>
                      ) : (
                        <div className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-emerald-300 dark:border-emerald-800 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                              New Custom Field
                            </span>
                            <button
                              type="button"
                              onClick={() => setIsAddingCustomField(false)}
                              className="text-velaza-400 hover:text-velaza-700"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={newFieldName}
                            onChange={e => setNewFieldName(e.target.value)}
                            placeholder="Field name (e.g. Anniversary, Spiritual Gift)"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-900 dark:text-white outline-none"
                          />
                          <CustomSelect
                            value={newFieldType}
                            onChange={val => setNewFieldType(val as CustomFieldType)}
                            options={[
                              { value: 'TEXT', label: 'Text' },
                              { value: 'DATE', label: 'Date' },
                              { value: 'EMAIL', label: 'Email' },
                              { value: 'PHONE', label: 'Phone' },
                              { value: 'NUMBER', label: 'Number' },
                              { value: 'YES_NO', label: 'Yes / No' },
                            ]}
                            buttonClassName="!py-1.5 !px-2.5 !rounded-lg !text-xs !font-bold"
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setIsAddingCustomField(false)}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-velaza-600 dark:text-neutral-400"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleCreateCustomAppField}
                              className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>Add Field</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* CENTER COLUMN: Spacer for SVG Wire Lines */}
                  <div className="h-full min-h-[240px]" />

                  {/* RIGHT COLUMN: Imported File Columns (Port-dot-only drag + expandable Split preview) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1 pb-1">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-velaza-700 dark:text-neutral-300">
                        Imported File Columns
                      </span>
                      <span className="text-[10px] font-mono font-bold text-velaza-400">
                        {csvHeaders.length}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {csvHeaders.map((hdr, idx) => {
                        const connectedFields = activeFields.filter(f => fieldMap[f.key] === idx);
                        const isConnected = connectedFields.length > 0;
                        const isSelected = selectedRightHeaderIdx === idx;
                        const isSplitExpanded = Boolean(expandedSplitCols[idx]);
                        const sampleRow = csvRows[0] || [];

                        return (
                          <div key={`${hdr}-${idx}`} className="space-y-1">
                            <div
                              onMouseEnter={() => setHoveredRightHeaderIdx(idx)}
                              onMouseLeave={() => setHoveredRightHeaderIdx(null)}
                              className={`h-10 px-2.5 sm:px-3 rounded-xl border transition-all flex items-center justify-between gap-2 select-none ${
                                isSelected
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                  : hoveredRightHeaderIdx === idx && draggingFromLeftKey !== null
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500'
                                  : isConnected
                                  ? 'bg-white dark:bg-neutral-900 border-emerald-300 dark:border-emerald-800/80 text-velaza-900 dark:text-white'
                                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-800 dark:text-neutral-200'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                {/* Left-side Port Dot for Right Column (Strictly Port-Only Drag & Click) */}
                                <button
                                  ref={el => {
                                    rightPortRefs.current[idx] = el;
                                  }}
                                  type="button"
                                  onMouseDown={e => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    const boardEl = wireBoardRef.current;
                                    if (boardEl) {
                                      const rect = boardEl.getBoundingClientRect();
                                      setDragCursorPos({
                                        x: e.clientX - rect.left,
                                        y: e.clientY - rect.top,
                                      });
                                    }
                                    setDraggingFromRightIdx(idx);
                                  }}
                                  onClick={e => {
                                    e.stopPropagation();
                                    if (selectedLeftFieldKey) {
                                      connectHeaderToField(selectedLeftFieldKey, idx);
                                    } else {
                                      setSelectedRightHeaderIdx(prev =>
                                        prev === idx ? null : idx
                                      );
                                    }
                                  }}
                                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-transform cursor-grab active:cursor-grabbing ${
                                    isSelected || draggingFromRightIdx === idx
                                      ? 'bg-emerald-600 border-emerald-300 scale-125'
                                      : isConnected
                                      ? 'bg-emerald-500 border-emerald-600 dark:border-emerald-300 hover:scale-110'
                                      : 'bg-velaza-100 dark:bg-neutral-800 border-velaza-300 dark:border-neutral-600 hover:border-emerald-500 hover:scale-110'
                                  }`}
                                  title="Drag or click this port dot to connect wire"
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      isSelected || draggingFromRightIdx === idx
                                        ? 'bg-white'
                                        : isConnected
                                        ? 'bg-white'
                                        : 'bg-transparent'
                                    }`}
                                  />
                                </button>

                                <span className="text-xs font-bold truncate">{hdr}</span>
                              </div>

                              {connectedFields.length > 1 && !isSelected && (
                                <button
                                  type="button"
                                  onClick={e => {
                                    e.stopPropagation();
                                    setExpandedSplitCols(prev => ({
                                      ...prev,
                                      [idx]: !prev[idx],
                                    }));
                                    window.setTimeout(recomputeWireGeometry, 40);
                                  }}
                                  className="px-2 py-0.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer hover:bg-sky-100"
                                  title="Click to inspect split fields"
                                >
                                  <span>Split ({connectedFields.length})</span>
                                  {isSplitExpanded ? (
                                    <ChevronUp className="w-3 h-3" />
                                  ) : (
                                    <ChevronDown className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                            </div>

                            {connectedFields.length > 1 && isSplitExpanded && (
                              <div className="ml-6 p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-800/70 space-y-1 text-[11px]">
                                <div className="font-extrabold text-sky-800 dark:text-sky-300 uppercase tracking-wider text-[9px]">
                                  Auto-Split Preview (Row 1: &ldquo;{sampleRow[idx] || '—'}&rdquo;)
                                </div>
                                {connectedFields.map(cf => (
                                  <div
                                    key={cf.key}
                                    className="flex items-center justify-between gap-2 text-velaza-700 dark:text-neutral-300"
                                  >
                                    <span className="font-bold">{cf.label}:</span>
                                    <span className="font-mono font-bold text-sky-700 dark:text-sky-300 truncate">
                                      {sampleRow.length > 0 ? getCell(sampleRow, cf.key) || '—' : '—'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Preview Table (First 8 rows) */}
              <div className="overflow-x-auto rounded-xl border border-velaza-200 dark:border-neutral-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-velaza-50 dark:bg-neutral-800 border-b border-velaza-200 dark:border-neutral-700">
                      {activeFields
                        .filter(
                          f =>
                            fieldMap[f.key] !== undefined ||
                            (f.key === 'name' &&
                              (fieldMap['firstName'] !== undefined ||
                                fieldMap['lastName'] !== undefined))
                        )
                        .map(f => (
                          <th
                            key={f.key}
                            className="px-3 py-2 font-extrabold text-velaza-700 dark:text-neutral-300 whitespace-nowrap"
                          >
                            {f.label}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {csvRows.slice(0, 8).map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="hover:bg-velaza-50/40 dark:hover:bg-neutral-800/40"
                      >
                        {activeFields
                          .filter(
                            f =>
                              fieldMap[f.key] !== undefined ||
                              (f.key === 'name' &&
                                (fieldMap['firstName'] !== undefined ||
                                  fieldMap['lastName'] !== undefined))
                          )
                          .map(f => (
                            <td
                              key={f.key}
                              className="px-3 py-2 text-velaza-800 dark:text-neutral-200 whitespace-nowrap max-w-[200px] truncate"
                            >
                              {getCell(row, f.key) || '—'}
                            </td>
                          ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* EXPORT VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* All-in-One Church CSV Export Card */}
          <div className="bg-emerald-50/70 dark:bg-emerald-950/30 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                  All-in-One Church Export
                </h3>
                <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  People, Giving, Teams, Events &amp; Follow-Ups (.csv)
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportAllChurchCsv}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export All (.csv)</span>
            </button>
          </div>

          {MODULE_TABS.map(tab => {
            const Icon = tab.icon;
            const count = moduleCounts[tab.id];
            return (
              <div
                key={tab.id}
                className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                      {tab.label}
                    </h3>
                    <span className="text-xs font-mono font-bold text-velaza-500 dark:text-neutral-400">
                      {count} records
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveModule(tab.id);
                    handleExportModuleCsv(tab.id);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold hover:opacity-95 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Right-Side Selective Export Panel */}
      {isExportPanelOpen && (
        <div
          className="fixed inset-0 z-[320] flex justify-end bg-black/30 dark:bg-black/50 backdrop-blur-[2px]"
          onClick={() => setIsExportPanelOpen(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-md h-full bg-white dark:bg-neutral-900 border-l border-velaza-200 dark:border-neutral-800 shadow-2xl flex flex-col animate-fade-in"
          >
            <div className="px-5 py-4 border-b border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white">
                  Selective Church Export
                </h3>
                <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                  Choose which church modules and file format to export
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsExportPanelOpen(false)}
                className="p-2 rounded-xl text-velaza-500 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                aria-label="Close Export Panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5">
              {/* Format Selection */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Export Format
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {(
                    [
                      {
                        id: 'ALL_IN_ONE_CSV',
                        title: 'All-in-One Spreadsheet (.csv)',
                        desc: 'Single Excel / Google Sheets file combining selected modules',
                      },
                      {
                        id: 'SEPARATE_CSVS',
                        title: 'Separate CSV Per Module (.csv)',
                        desc: 'Downloads one clean CSV file for each checked module',
                      },
                      {
                        id: 'JSON_BACKUP',
                        title: 'Full Church Data Backup (.json)',
                        desc: 'Structured backup ready for instant restore in this app',
                      },
                    ] as const
                  ).map(fmt => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setExportOutputFormat(fmt.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        exportOutputFormat === fmt.id
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 text-velaza-900 dark:text-white'
                          : 'bg-velaza-50/50 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-300 hover:border-velaza-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold">{fmt.title}</span>
                        {exportOutputFormat === fmt.id && (
                          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-velaza-500 dark:text-neutral-400 mt-0.5">
                        {fmt.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Module Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    Modules to Include ({exportSelectedModules.length}/{MODULE_TABS.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setExportSelectedModules(prev =>
                        prev.length === MODULE_TABS.length
                          ? []
                          : MODULE_TABS.map(t => t.id)
                      )
                    }
                    className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    {exportSelectedModules.length === MODULE_TABS.length
                      ? 'Clear All'
                      : 'Select All'}
                  </button>
                </div>

                <div className="space-y-2">
                  {MODULE_TABS.map(tab => {
                    const Icon = tab.icon;
                    const checked = exportSelectedModules.includes(tab.id);
                    const count = moduleCounts[tab.id];
                    return (
                      <button
                        key={`exp-mod-${tab.id}`}
                        type="button"
                        onClick={() =>
                          setExportSelectedModules(prev =>
                            prev.includes(tab.id)
                              ? prev.filter(m => m !== tab.id)
                              : [...prev, tab.id]
                          )
                        }
                        className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          checked
                            ? 'bg-white dark:bg-neutral-800/80 border-emerald-500/70'
                            : 'bg-velaza-50/40 dark:bg-neutral-950 border-velaza-200 dark:border-neutral-800 opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-velaza-300 dark:border-neutral-600'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </div>
                          <Icon className="w-4 h-4 text-velaza-600 dark:text-emerald-400 shrink-0" />
                          <span className="text-xs font-extrabold text-velaza-900 dark:text-white truncate">
                            {tab.label}
                          </span>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-velaza-500 dark:text-neutral-400 shrink-0">
                          {count} records
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-velaza-200/80 dark:border-neutral-800 flex items-center justify-between gap-3">
              <div className="text-xs text-velaza-600 dark:text-neutral-400 font-mono tabular-nums">
                {exportSelectedModules.reduce((acc, m) => acc + moduleCounts[m], 0)} total
                records
              </div>
              <button
                type="button"
                disabled={exportSelectedModules.length === 0}
                onClick={() => {
                  if (exportSelectedModules.length === 0) return;
                  if (exportOutputFormat === 'JSON_BACKUP') {
                    const payload: Record<string, any> = {
                      version: 1,
                      exportedAt: new Date().toISOString(),
                      modules: exportSelectedModules,
                    };
                    if (exportSelectedModules.includes('PEOPLE')) {
                      payload.people = members.filter(m => !m.isArchived);
                    }
                    if (exportSelectedModules.includes('GIVING')) {
                      payload.giving = transactions.filter(t => !t.isArchived);
                    }
                    if (exportSelectedModules.includes('TEAMS')) payload.teams = teams;
                    if (exportSelectedModules.includes('EVENTS')) payload.events = events;
                    if (exportSelectedModules.includes('FOLLOW_UPS')) {
                      payload.followUps = followUps;
                    }
                    const blob = new Blob([JSON.stringify(payload, null, 2)], {
                      type: 'application/json;charset=utf-8',
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `Church_Selective_Export_${new Date()
                      .toISOString()
                      .slice(0, 10)}.json`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    setStatusBanner({
                      type: 'success',
                      text: `Exported ${exportSelectedModules.length} selected module(s) to JSON backup.`,
                    });
                  } else if (exportOutputFormat === 'ALL_IN_ONE_CSV') {
                    if (exportSelectedModules.length === MODULE_TABS.length) {
                      handleExportAllChurchCsv();
                    } else {
                      const rows: Record<string, any>[] = [];
                      if (exportSelectedModules.includes('PEOPLE')) {
                        members
                          .filter(m => !m.isArchived)
                          .forEach(m =>
                            rows.push({
                              Module: 'People',
                              Name: m.name,
                              Phone: m.phone || '',
                              Email: m.email || '',
                              Status: m.status,
                              Details: m.ministryGroup || '',
                            })
                          );
                      }
                      if (exportSelectedModules.includes('GIVING')) {
                        transactions
                          .filter(t => !t.isArchived)
                          .forEach(t =>
                            rows.push({
                              Module: 'Giving',
                              Name: t.donorName || t.payee || t.category,
                              Phone: '',
                              Email: '',
                              Status: t.type,
                              Details: `${t.date} · ${t.amount} · ${t.category}`,
                            })
                          );
                      }
                      if (exportSelectedModules.includes('TEAMS')) {
                        teams.forEach(tm =>
                          rows.push({
                            Module: 'Teams',
                            Name: tm.name,
                            Phone: '',
                            Email: '',
                            Status: tm.category || 'Team',
                            Details: `${tm.memberIds?.length || 0} members`,
                          })
                        );
                      }
                      if (exportSelectedModules.includes('EVENTS')) {
                        events.forEach(ev =>
                          rows.push({
                            Module: 'Events',
                            Name: ev.title,
                            Phone: '',
                            Email: '',
                            Status: ev.category,
                            Details: `${ev.date} ${ev.startTime || ''}`,
                          })
                        );
                      }
                      if (exportSelectedModules.includes('FOLLOW_UPS')) {
                        followUps.forEach(fu =>
                          rows.push({
                            Module: 'Follow-Ups',
                            Name: fu.name,
                            Phone: fu.phone || '',
                            Email: fu.email || '',
                            Status: fu.status,
                            Details: fu.notes || '',
                          })
                        );
                      }
                      exportRowsToCsv(
                        `Church_Selected_Modules_${new Date().toISOString().slice(0, 10)}`,
                        rows
                      );
                      setStatusBanner({
                        type: 'success',
                        text: `Exported ${rows.length} records from ${exportSelectedModules.length} selected module(s) to CSV.`,
                      });
                    }
                  } else {
                    exportSelectedModules.forEach(mod => handleExportModuleCsv(mod));
                  }
                  setIsExportPanelOpen(false);
                }}
                className="px-4 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Export</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ImportExportManager;
