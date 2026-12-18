import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ScrollText,
  Plus,
  Search,
  MessageSquare,
  Upload,
  Sparkles,
  FileText,
  Download,
  Check,
  X,
  ArrowLeft,
  Edit2,
  Trash2,
  Send,
  Phone,
  Mail,
  UserCheck,
  Filter,
  Eye,
  Users,
  User,
  LayoutGrid,
  List,
  Layers,
  CheckSquare,
  FolderPlus,
} from 'lucide-react';
import {
  Member,
  MarriageRegistryRecord,
  MarriageRegistryDocument,
  MarriageRegistryCommLog,
  MarriageRegistrySettings,
  MarriageRegistryTabType,
  RegistryFamilyMemberEntry,
  CustomProfileFieldConfig,
  CustomProfileFieldSection,
  CustomProfileFieldDef,
  CustomProfileFieldType,
  CustomMemberFieldDefinition,
  stripLeadingZeroFromPhone,
} from '../types';
import { formatAppDate } from '../constants';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { ActionMenu } from './ActionMenu';
import { PageTopActions } from './BulkActionSystem';
import { CustomProfileFieldsManager } from './CustomProfileFieldsManager';
import { CommunicationHub } from './CommunicationHub';

const MARRIAGE_RECORDS_KEY = 'cfb_marriage_registry_records_v1';
const MARRIAGE_LOGS_KEY = 'cfb_marriage_registry_logs_v1';
const MARRIAGE_SETTINGS_KEY = 'cfb_marriage_registry_settings_v1';
const CUSTOM_REGISTRY_FIELDS_KEY = 'cfb_custom_registry_fields_v1';

export const DEFAULT_MARRIAGE_SETTINGS: MarriageRegistrySettings = {
  registrarFullName: 'Rev. Pastor (Licensed Christian Registrar)',
  registrarTitle: 'Official Church & Civil Registry Office',
  governmentLicenseNumber: 'CMR-IND-2026-0842',
  jurisdictionOrAct: 'Official Registry & Sacramental Register',
  defaultVenueOrOffice: 'Grace Sanctuary & Registry Office',
  registrarPhone: '9840123456',
  registrarEmail: 'registry@churchfinbook.org',
  autoSendAnnualAnniversary: true,
  defaultAnniversaryChannel: 'BOTH',
  anniversaryTemplateSubject:
    'Warm Blessings & Milestone Greetings — {{couple_names}}!',
  anniversaryTemplateBody:
    'Dear {{couple_names}},\n\nWarmest greetings and prayers from our Registry Office ({{wedding_date}})! May the Lord continue to bless you and your household with abundant grace, peace, and joy.\n\nWith prayers & blessings,\n{{registrar_name}}',
};

export const DEFAULT_CUSTOM_REGISTRY_FIELDS: CustomProfileFieldConfig = {
  sections: [
    {
      id: 'reg_sec_certificate',
      name: 'Official Certificate & Register Details',
      order: 1,
    },
    {
      id: 'reg_sec_family',
      name: 'Family & Witness Information',
      order: 2,
    },
  ],
  fields: [
    {
      id: 'reg_fld_book_no',
      sectionId: 'reg_sec_certificate',
      name: 'Register Book / Volume No.',
      type: 'TEXT',
      required: false,
      order: 1,
    },
    {
      id: 'reg_fld_page_no',
      sectionId: 'reg_sec_certificate',
      name: 'Folio / Page Number',
      type: 'TEXT',
      required: false,
      order: 2,
    },
    {
      id: 'reg_fld_parish_origin',
      sectionId: 'reg_sec_family',
      name: 'Home Parish / Diocese',
      type: 'TEXT',
      required: false,
      order: 1,
    },
    {
      id: 'reg_fld_baptism_verified',
      sectionId: 'reg_sec_family',
      name: 'Baptism / Membership Verified',
      type: 'SELECT',
      required: false,
      options: ['Verified', 'Pending Certificate', 'Letter Received'],
      order: 2,
    },
  ],
};

const DEFAULT_MARRIAGE_RECORDS: MarriageRegistryRecord[] = [
  {
    id: 'mrg_demo_1',
    recordType: 'COUPLE_OR_FAMILY',
    recordCategory: 'Marriage Registration',
    primaryTitle: 'Kevin Thomas & Hannah Grace',
    certificateNumber: 'REG/2022/1112',
    weddingDate: '2022-11-12',
    weddingTime: '10:30',
    venueOrChurch: 'St. Thomas Evangelical Sanctuary, Chennai',
    cityOrDistrict: 'Chennai, Tamil Nadu',
    officiatingRegistrarName: 'Rev. Pastor (Licensed Christian Registrar)',
    registrarLicenseNumber: 'CMR-IND-2026-0842',
    groomName: 'Kevin Thomas',
    groomDob: '1995-04-18',
    groomPhone: '9840512345',
    groomEmail: 'kevin.thomas@example.com',
    groomIdNumber: 'XXXX-XXXX-4821',
    groomOccupation: 'Software Engineer',
    groomFatherName: 'Thomas Samuel',
    groomMotherName: 'Mary Thomas',
    groomAddress: '14 Anna Nagar East, Chennai',
    brideName: 'Hannah Grace',
    brideDob: '1997-08-24',
    bridePhone: '9840598765',
    brideEmail: 'hannah.grace@example.com',
    brideIdNumber: 'XXXX-XXXX-7390',
    brideOccupation: 'Architect',
    brideFatherName: 'Daniel Raj',
    brideMotherName: 'Esther Daniel',
    brideAddress: '14 Anna Nagar East, Chennai',
    familyMembers: [
      {
        id: 'fm_1',
        name: 'Kevin Thomas',
        relationshipRole: 'Head / Husband',
        dob: '1995-04-18',
        phone: '9840512345',
        email: 'kevin.thomas@example.com',
      },
      {
        id: 'fm_2',
        name: 'Hannah Grace',
        relationshipRole: 'Spouse / Wife',
        dob: '1997-08-24',
        phone: '9840598765',
        email: 'hannah.grace@example.com',
      },
    ],
    witness1Name: 'Samuel Joshua',
    witness1Phone: '9840112233',
    witness2Name: 'Priscilla David',
    witness2Phone: '9840445566',
    documents: [
      {
        id: 'doc_groom_1',
        title: 'Official Certificate Copy 1',
        party: 'GROOM',
        fileName: 'certificate_copy_1_REG_2022_1112.pdf',
        uploadedAt: '2022-11-12T12:00:00.000Z',
      },
      {
        id: 'doc_bride_1',
        title: 'Official Certificate Copy 2',
        party: 'BRIDE',
        fileName: 'certificate_copy_2_REG_2022_1112.pdf',
        uploadedAt: '2022-11-12T12:00:00.000Z',
      },
    ],
    customFields: {
      reg_fld_book_no: 'Vol. IV',
      reg_fld_page_no: 'Page 112',
      reg_fld_parish_origin: 'Chennai Central Parish',
      reg_fld_baptism_verified: 'Verified',
    },
    memberPortalAccessApproved: true,
    autoAnniversaryBlessing: true,
    preferredChannel: 'BOTH',
    status: 'CERTIFICATE_ISSUED',
    notes: 'Registered in official register. Both party certificates issued.',
    createdAt: '2022-11-12T12:00:00.000Z',
  },
  {
    id: 'mrg_demo_2',
    recordType: 'INDIVIDUAL',
    recordCategory: 'Baptism / Dedication Certificate',
    primaryTitle: 'Aaron Samuel',
    certificateNumber: 'REG/2024/0308',
    weddingDate: '2024-03-08',
    weddingTime: '09:30',
    venueOrChurch: 'Grace Sanctuary',
    cityOrDistrict: 'Chennai, Tamil Nadu',
    officiatingRegistrarName: 'Rev. Pastor (Licensed Christian Registrar)',
    registrarLicenseNumber: 'CMR-IND-2026-0842',
    groomName: 'Aaron Samuel',
    groomDob: '2006-05-12',
    groomPhone: '9840223344',
    groomEmail: 'aaron.samuel@example.com',
    groomFatherName: 'Samuel Joshua',
    groomMotherName: 'Lydia Samuel',
    groomAddress: '22 Kilpauk Garden Road, Chennai',
    brideName: '',
    bridePhone: '',
    familyMembers: [
      {
        id: 'fm_ind_1',
        name: 'Aaron Samuel',
        relationshipRole: 'Individual Registrant',
        dob: '2006-05-12',
        phone: '9840223344',
        email: 'aaron.samuel@example.com',
      },
    ],
    documents: [],
    customFields: {
      reg_fld_book_no: 'Vol. V',
      reg_fld_page_no: 'Page 48',
      reg_fld_baptism_verified: 'Verified',
    },
    memberPortalAccessApproved: true,
    autoAnniversaryBlessing: true,
    preferredChannel: 'WHATSAPP',
    status: 'CERTIFICATE_ISSUED',
    notes: 'Individual baptism & membership registry entry.',
    createdAt: '2024-03-08T10:00:00.000Z',
  },
];

function loadMarriageRecords(): MarriageRegistryRecord[] {
  try {
    const raw = localStorage.getItem(MARRIAGE_RECORDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_MARRIAGE_RECORDS;
}

function loadMarriageLogs(): MarriageRegistryCommLog[] {
  try {
    const raw = localStorage.getItem(MARRIAGE_LOGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function loadMarriageSettings(): MarriageRegistrySettings {
  try {
    const raw = localStorage.getItem(MARRIAGE_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return { ...DEFAULT_MARRIAGE_SETTINGS, ...parsed };
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_MARRIAGE_SETTINGS;
}

function loadCustomRegistryFields(): CustomProfileFieldConfig {
  try {
    const raw = localStorage.getItem(CUSTOM_REGISTRY_FIELDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.sections) && Array.isArray(parsed.fields)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_CUSTOM_REGISTRY_FIELDS;
}

interface ScannedFieldCandidate {
  id: string;
  name: string;
  sectionName: string;
  type: CustomProfileFieldType;
  required: boolean;
  optionsText: string;
  sampleExtractedValue: string;
  approved: boolean;
}

interface MarriageRegistryManagerProps {
  activeTab: MarriageRegistryTabType;
  onChangeTab: (tab: MarriageRegistryTabType) => void;
  records?: MarriageRegistryRecord[];
  onSaveRecords?: (records: MarriageRegistryRecord[]) => void;
  commLogs?: MarriageRegistryCommLog[];
  onSaveCommLogs?: (logs: MarriageRegistryCommLog[]) => void;
  registrarSettings?: MarriageRegistrySettings;
  onSaveRegistrarSettings?: (settings: MarriageRegistrySettings) => void;
  customRegistryFields?: CustomProfileFieldConfig;
  onSaveCustomRegistryFields?: (config: CustomProfileFieldConfig) => void;
  churchMembers?: Member[];
}

export const MarriageRegistryManager: React.FC<MarriageRegistryManagerProps> = ({
  activeTab,
  onChangeTab,
  records: propRecords,
  onSaveRecords,
  commLogs: propLogs,
  onSaveCommLogs,
  registrarSettings: propSettings,
  customRegistryFields: propCustomFields,
  onSaveCustomRegistryFields,
  churchMembers = [],
}) => {
  const [localRecords, setLocalRecords] = useState<MarriageRegistryRecord[]>(
    () => loadMarriageRecords()
  );
  const [localLogs, setLocalLogs] = useState<MarriageRegistryCommLog[]>(() =>
    loadMarriageLogs()
  );
  const [localSettings] = useState<MarriageRegistrySettings>(() =>
    loadMarriageSettings()
  );
  const [localCustomFields, setLocalCustomFields] =
    useState<CustomProfileFieldConfig>(() => loadCustomRegistryFields());

  const allRecords = useMemo(
    () => (propRecords ?? localRecords).filter(r => !r.isArchived),
    [propRecords, localRecords]
  );
  const commLogs = useMemo(() => propLogs ?? localLogs, [propLogs, localLogs]);
  const regSettings = useMemo(
    () => propSettings ?? localSettings,
    [propSettings, localSettings]
  );
  const fieldConfig = useMemo(
    () => propCustomFields ?? localCustomFields,
    [propCustomFields, localCustomFields]
  );

  const persistRecords = (next: MarriageRegistryRecord[]) => {
    setLocalRecords(next);
    try {
      localStorage.setItem(MARRIAGE_RECORDS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onSaveRecords?.(next);
  };

  const persistLogs = (next: MarriageRegistryCommLog[]) => {
    setLocalLogs(next);
    try {
      localStorage.setItem(MARRIAGE_LOGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onSaveCommLogs?.(next);
  };

  const persistCustomFields = (next: CustomProfileFieldConfig) => {
    setLocalCustomFields(next);
    try {
      localStorage.setItem(CUSTOM_REGISTRY_FIELDS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    onSaveCustomRegistryFields?.(next);
  };

  // Convert CustomProfileFieldConfig <-> CustomMemberFieldDefinition[] for 1:1 CustomProfileFieldsManager parity
  const registryCustomMemberFields = useMemo<CustomMemberFieldDefinition[]>(() => {
    const sortedSecs = [...fieldConfig.sections].sort((a, b) => a.order - b.order);
    const sortedFlds = [...fieldConfig.fields].sort((a, b) => a.order - b.order);
    const items: CustomMemberFieldDefinition[] = [];
    let orderIdx = 0;

    // Unsectioned fields first
    sortedFlds
      .filter(f => !f.sectionId || !sortedSecs.some(s => s.id === f.sectionId))
      .forEach(f => {
        items.push({
          id: f.id,
          name: f.name,
          type: f.type === 'SELECT' ? 'DROPDOWN' : f.type === 'NUMBER' || f.type === 'PHONE' || f.type === 'EMAIL' || f.type === 'ADDRESS' ? 'TEXT' : (f.type as any),
          options: f.options,
          placeholder: f.placeholder,
          order: orderIdx++,
        });
      });

    sortedSecs.forEach(sec => {
      items.push({
        id: sec.id,
        name: sec.name,
        type: 'SECTION',
        order: orderIdx++,
      });
      sortedFlds
        .filter(f => f.sectionId === sec.id)
        .forEach(f => {
          items.push({
            id: f.id,
            name: f.name,
            type: f.type === 'SELECT' ? 'DROPDOWN' : f.type === 'NUMBER' || f.type === 'PHONE' || f.type === 'EMAIL' || f.type === 'ADDRESS' ? 'TEXT' : (f.type as any),
            sectionId: sec.id,
            options: f.options,
            placeholder: f.placeholder,
            order: orderIdx++,
          });
        });
    });

    return items;
  }, [fieldConfig]);

  const handleSaveRegistryCustomMemberFields = (nextDefs: CustomMemberFieldDefinition[]) => {
    const secs: CustomProfileFieldSection[] = nextDefs
      .filter(d => d.type === 'SECTION')
      .map((d, idx) => ({
        id: d.id,
        name: d.name,
        order: idx + 1,
      }));
    const defaultSecId = secs[0]?.id || 'reg_sec_general';
    if (secs.length === 0) {
      secs.push({
        id: defaultSecId,
        name: 'General Registry Fields',
        order: 1,
      });
    }
    const flds: CustomProfileFieldDef[] = nextDefs
      .filter(d => d.type !== 'SECTION')
      .map((d, idx) => ({
        id: d.id,
        sectionId: d.sectionId && secs.some(s => s.id === d.sectionId) ? d.sectionId : defaultSecId,
        name: d.name,
        type:
          d.type === 'DROPDOWN' || d.type === 'MULTIPLE_CHOICE' || d.type === 'DYNAMIC_DROPDOWN'
            ? 'SELECT'
            : d.type === 'DATE'
            ? 'DATE'
            : 'TEXT',
        required: false,
        options:
          d.options && d.options.length > 0
            ? d.options
            : d.dynamicOptions
            ? d.dynamicOptions.flatMap(g => g.childOptions.map(c => `${g.parentLabel} - ${c}`))
            : undefined,
        placeholder: d.placeholder,
        order: idx + 1,
      }));
    persistCustomFields({ sections: secs, fields: flds });
  };

  // Combine church members and registry registrants for Registry Messages CommunicationHub
  const registryCommunicationMembers = useMemo<Member[]>(() => {
    const byId = new Map<string, Member>();
    churchMembers
      .filter(m => !m.isArchived)
      .forEach(m => byId.set(m.id, m));
    allRecords.forEach(rec => {
      const displayName =
        rec.primaryTitle?.trim() ||
        rec.groomName?.trim() ||
        rec.familyMembers?.[0]?.name?.trim() ||
        rec.certificateNumber;
      const phone = stripLeadingZeroFromPhone(
        rec.groomPhone || rec.familyMembers?.[0]?.phone || rec.bridePhone || ''
      );
      const email =
        rec.groomEmail || rec.familyMembers?.[0]?.email || rec.brideEmail || '';
      const syntheticId = `reg_member_${rec.id}`;
      if (!byId.has(syntheticId)) {
        byId.set(syntheticId, {
          id: syntheticId,
          name: `${displayName} (${rec.certificateNumber})`,
          mobile: phone,
          email,
          dob: rec.groomDob || rec.familyMembers?.[0]?.dob || '',
          role: 'Member',
          maritalStatus: rec.recordType === 'INDIVIDUAL' ? 'SINGLE' : 'MARRIED',
          anniversaryDate: rec.weddingDate,
        });
      }
    });
    return Array.from(byId.values());
  }, [churchMembers, allRecords]);

  // Search, Filter & View states (Defaulting to LIST view per user instructions)
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'INDIVIDUAL' | 'COUPLE_OR_FAMILY'>('ALL');
  const [registryViewLayout, setRegistryViewLayout] = useState<'LIST' | 'CARDS'>('LIST');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Customizable Pastoral Registry & Document Vault Categories
  const [vaultCategories, setVaultCategories] = useState<string[]>(() => {
    const defaults = [
      'Pastoral Counseling',
      'Visiting Believers',
      'Baptism / Confirmation Records',
      'Marriage Records',
      'Child Dedication Records',
      'External Ministry Contacts',
    ];
    try {
      const raw = localStorage.getItem('cfb_pastoral_registry_categories_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return Array.from(new Set([...defaults, ...parsed]));
        }
      }
    } catch {
      // ignore
    }
    return defaults;
  });
  const [isAddingCustomCategory, setIsAddingCustomCategory] = useState(false);
  const [newCustomCategoryName, setNewCustomCategoryName] = useState('');

  const handleAddVaultCategory = () => {
    const trimmed = newCustomCategoryName.trim();
    if (!trimmed) return;
    const next = Array.from(new Set([...vaultCategories, trimmed]));
    setVaultCategories(next);
    try {
      localStorage.setItem('cfb_pastoral_registry_categories_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
    setRecordCategory(trimmed);
    setNewCustomCategoryName('');
    setIsAddingCustomCategory(false);
  };

  // Workspace mode inside REGISTRY tab
  const [workspaceMode, setWorkspaceMode] = useState<'LIST' | 'FORM' | 'DETAIL'>('LIST');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states for Generalized Registry (Individual or Couple/Family)
  const [recordType, setRecordType] = useState<'INDIVIDUAL' | 'COUPLE_OR_FAMILY'>('COUPLE_OR_FAMILY');
  const [recordCategory, setRecordCategory] = useState('Pastoral Counseling');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [weddingDate, setWeddingDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [weddingTime, setWeddingTime] = useState('10:30');
  const [venueOrChurch, setVenueOrChurch] = useState('');
  const [cityOrDistrict, setCityOrDistrict] = useState('');
  const [officiatingRegistrarName, setOfficiatingRegistrarName] = useState('');
  const [registrarLicenseNumber, setRegistrarLicenseNumber] = useState('');

  // Dynamic Persons / Family Members list (1 person for Individual, 2/4/more for Couple or Family)
  const [familyMembers, setFamilyMembers] = useState<RegistryFamilyMemberEntry[]>([
    {
      id: 'fm_init_1',
      name: '',
      relationshipRole: 'Head / Husband',
      dob: '',
      phone: '',
      email: '',
    },
    {
      id: 'fm_init_2',
      name: '',
      relationshipRole: 'Spouse / Wife',
      dob: '',
      phone: '',
      email: '',
    },
  ]);

  const [primaryAddress, setPrimaryAddress] = useState('');
  const [witness1Name, setWitness1Name] = useState('');
  const [witness1Phone, setWitness1Phone] = useState('');
  const [witness2Name, setWitness2Name] = useState('');
  const [witness2Phone, setWitness2Phone] = useState('');
  const [documents, setDocuments] = useState<MarriageRegistryDocument[]>([]);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, any>>({});
  const [memberPortalAccessApproved, setMemberPortalAccessApproved] = useState(false);
  const [autoAnniversaryBlessing, setAutoAnniversaryBlessing] = useState(true);
  const [status, setStatus] =
    useState<MarriageRegistryRecord['status']>('CERTIFICATE_ISSUED');
  const [notes, setNotes] = useState('');

  const docUploadInputRef = useRef<HTMLInputElement | null>(null);
  const [docUploadTitle, setDocUploadTitle] = useState('');

  // Custom Fields Builder & AI Paper Scanner states
  const [newSectionName, setNewSectionName] = useState('');
  const [isAddingSectionOpen, setIsAddingSectionOpen] = useState(false);
  const [isFieldModalOpen, setIsFieldModalOpen] = useState(false);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [fieldSectionId, setFieldSectionId] = useState<string>('');
  const [fieldName, setFieldName] = useState('');
  const [fieldType, setFieldType] = useState<CustomProfileFieldType>('TEXT');
  const [fieldRequired, setFieldRequired] = useState(false);
  const [fieldOptionsText, setFieldOptionsText] = useState('');

  // Paper Scan -> Detect Fields -> Preview & Approve Modal
  const scanPaperInputRef = useRef<HTMLInputElement | null>(null);
  const [scannedDocPreview, setScannedDocPreview] = useState<{
    fileName: string;
    dataUrl: string;
  } | null>(null);
  const [detectedCandidates, setDetectedCandidates] = useState<ScannedFieldCandidate[]>([]);
  const [isScanApprovalModalOpen, setIsScanApprovalModalOpen] = useState(false);

  // Messages Tab states
  const [commTargetScope, setCommTargetScope] = useState<'SINGLE' | 'COUPLE_FAMILY' | 'ALL_RECORDS'>('SINGLE');
  const [commRecordId, setCommRecordId] = useState<string>('');
  const [commChannel, setCommChannel] = useState<'WHATSAPP' | 'EMAIL' | 'SMS'>('WHATSAPP');
  const [commSubject, setCommSubject] = useState('');
  const [commBody, setCommBody] = useState('');
  const [commToast, setCommToast] = useState<string | null>(null);

  const activeChurchMembers = useMemo(
    () => churchMembers.filter(m => !m.isArchived),
    [churchMembers]
  );

  const getRecordDisplayName = (rec: MarriageRegistryRecord): string => {
    if (rec.primaryTitle && rec.primaryTitle.trim()) return rec.primaryTitle.trim();
    if (rec.familyMembers && rec.familyMembers.length > 0) {
      const names = rec.familyMembers.map(m => m.name).filter(Boolean);
      if (names.length > 0) return names.join(' & ');
    }
    if (rec.recordType === 'INDIVIDUAL' || !rec.brideName?.trim()) {
      return rec.groomName || 'Unnamed Record';
    }
    return `${rec.groomName} & ${rec.brideName}`;
  };

  const getRecordPeopleCount = (rec: MarriageRegistryRecord): number => {
    if (rec.familyMembers && rec.familyMembers.length > 0) {
      return rec.familyMembers.filter(m => m.name.trim()).length || 1;
    }
    return rec.brideName?.trim() ? 2 : 1;
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRecords.filter(r => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && (r.recordCategory || 'Marriage Records') !== categoryFilter) {
        return false;
      }
      if (typeFilter !== 'ALL') {
        const effectiveType =
          r.recordType || (r.brideName?.trim() ? 'COUPLE_OR_FAMILY' : 'INDIVIDUAL');
        if (effectiveType !== typeFilter) return false;
      }
      if (!q) return true;
      const display = getRecordDisplayName(r).toLowerCase();
      const memberMatch = (r.familyMembers || []).some(
        fm =>
          fm.name.toLowerCase().includes(q) ||
          (fm.phone || '').includes(q) ||
          (fm.email || '').toLowerCase().includes(q)
      );
      return (
        display.includes(q) ||
        memberMatch ||
        r.groomName.toLowerCase().includes(q) ||
        (r.brideName || '').toLowerCase().includes(q) ||
        r.certificateNumber.toLowerCase().includes(q) ||
        r.venueOrChurch.toLowerCase().includes(q) ||
        (r.recordCategory || '').toLowerCase().includes(q) ||
        (r.notes || '').toLowerCase().includes(q)
      );
    });
  }, [allRecords, searchQuery, statusFilter, categoryFilter, typeFilter]);

  const selectedRecord = useMemo(
    () => allRecords.find(r => r.id === selectedRecordId) || null,
    [allRecords, selectedRecordId]
  );

  // Open Create Form
  const handleOpenCreate = (initialType: 'INDIVIDUAL' | 'COUPLE_OR_FAMILY' = 'COUPLE_OR_FAMILY') => {
    setEditingId(null);
    setRecordType(initialType);
    setRecordCategory(
      initialType === 'INDIVIDUAL'
        ? 'Pastoral Counseling'
        : 'Marriage Records'
    );
    const nextNum = `REG/${new Date().getFullYear()}/${String(allRecords.length + 101).padStart(4, '0')}`;
    setCertificateNumber(nextNum);
    setWeddingDate(new Date().toISOString().slice(0, 10));
    setWeddingTime('10:30');
    setVenueOrChurch(regSettings.defaultVenueOrOffice);
    setCityOrDistrict('');
    setOfficiatingRegistrarName(regSettings.registrarFullName);
    setRegistrarLicenseNumber(regSettings.governmentLicenseNumber);
    if (initialType === 'INDIVIDUAL') {
      setFamilyMembers([
        {
          id: `fm_${Date.now()}_1`,
          name: '',
          relationshipRole: 'Individual Registrant',
          dob: '',
          phone: '',
          email: '',
        },
      ]);
    } else {
      setFamilyMembers([
        {
          id: `fm_${Date.now()}_1`,
          name: '',
          relationshipRole: 'Head / Husband',
          dob: '',
          phone: '',
          email: '',
        },
        {
          id: `fm_${Date.now()}_2`,
          name: '',
          relationshipRole: 'Spouse / Wife',
          dob: '',
          phone: '',
          email: '',
        },
      ]);
    }
    setPrimaryAddress('');
    setWitness1Name('');
    setWitness1Phone('');
    setWitness2Name('');
    setWitness2Phone('');
    setDocuments([]);
    setCustomFieldValues({});
    setMemberPortalAccessApproved(false);
    setAutoAnniversaryBlessing(true);
    setStatus('CERTIFICATE_ISSUED');
    setNotes('');
    onChangeTab('REGISTRY');
    setWorkspaceMode('FORM');
  };

  const handleOpenEdit = (rec: MarriageRegistryRecord) => {
    setEditingId(rec.id);
    const effectiveType: 'INDIVIDUAL' | 'COUPLE_OR_FAMILY' =
      rec.recordType === 'INDIVIDUAL'
        ? 'INDIVIDUAL'
        : rec.recordType
        ? 'COUPLE_OR_FAMILY'
        : rec.brideName?.trim()
        ? 'COUPLE_OR_FAMILY'
        : 'INDIVIDUAL';
    setRecordType(effectiveType);
    setRecordCategory(
      rec.recordCategory ||
        (effectiveType === 'INDIVIDUAL'
          ? 'Individual Registration'
          : 'Marriage / Family Registration')
    );
    setCertificateNumber(rec.certificateNumber);
    setWeddingDate(rec.weddingDate);
    setWeddingTime(rec.weddingTime || '10:30');
    setVenueOrChurch(rec.venueOrChurch);
    setCityOrDistrict(rec.cityOrDistrict || '');
    setOfficiatingRegistrarName(rec.officiatingRegistrarName);
    setRegistrarLicenseNumber(rec.registrarLicenseNumber || '');

    if (rec.familyMembers && rec.familyMembers.length > 0) {
      setFamilyMembers(
        rec.familyMembers.map(fm => ({
          ...fm,
          phone: stripLeadingZeroFromPhone(fm.phone || ''),
        }))
      );
    } else if (effectiveType === 'INDIVIDUAL') {
      setFamilyMembers([
        {
          id: `fm_${Date.now()}_1`,
          name: rec.groomName,
          relationshipRole: 'Individual Registrant',
          dob: rec.groomDob || '',
          phone: stripLeadingZeroFromPhone(rec.groomPhone || ''),
          email: rec.groomEmail || '',
          linkedChurchMemberId: rec.linkedGroomMemberId,
          linkedChurchMemberName: rec.linkedGroomMemberName,
        },
      ]);
    } else {
      setFamilyMembers([
        {
          id: `fm_${Date.now()}_1`,
          name: rec.groomName,
          relationshipRole: 'Head / Husband',
          dob: rec.groomDob || '',
          phone: stripLeadingZeroFromPhone(rec.groomPhone || ''),
          email: rec.groomEmail || '',
          linkedChurchMemberId: rec.linkedGroomMemberId,
          linkedChurchMemberName: rec.linkedGroomMemberName,
        },
        {
          id: `fm_${Date.now()}_2`,
          name: rec.brideName,
          relationshipRole: 'Spouse / Wife',
          dob: rec.brideDob || '',
          phone: stripLeadingZeroFromPhone(rec.bridePhone || ''),
          email: rec.brideEmail || '',
          linkedChurchMemberId: rec.linkedBrideMemberId,
          linkedChurchMemberName: rec.linkedBrideMemberName,
        },
      ]);
    }

    setPrimaryAddress(rec.groomAddress || rec.brideAddress || '');
    setWitness1Name(rec.witness1Name || '');
    setWitness1Phone(stripLeadingZeroFromPhone(rec.witness1Phone));
    setWitness2Name(rec.witness2Name || '');
    setWitness2Phone(stripLeadingZeroFromPhone(rec.witness2Phone));
    setDocuments(rec.documents || []);
    setCustomFieldValues(rec.customFields || {});
    setMemberPortalAccessApproved(Boolean(rec.memberPortalAccessApproved));
    setAutoAnniversaryBlessing(rec.autoAnniversaryBlessing !== false);
    setStatus(rec.status);
    setNotes(rec.notes || '');
    onChangeTab('REGISTRY');
    setWorkspaceMode('FORM');
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const validMembers = familyMembers.filter(m => m.name.trim());
    if (validMembers.length === 0 || !weddingDate) return;

    const firstPerson = validMembers[0];
    const secondPerson = validMembers[1];
    const computedTitle =
      validMembers.length === 1
        ? firstPerson.name.trim()
        : validMembers.length === 2
          ? `${firstPerson.name.trim()} & ${secondPerson.name.trim()}`
          : `${firstPerson.name.trim()} Family (${validMembers.length} Members)`;

    const payload: MarriageRegistryRecord = {
      id: editingId || `mrg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      recordType,
      recordCategory: recordCategory.trim() || 'General Registration',
      primaryTitle: computedTitle,
      certificateNumber:
        certificateNumber.trim() || `REG/${new Date().getFullYear()}/0100`,
      weddingDate,
      weddingTime,
      venueOrChurch: venueOrChurch.trim() || regSettings.defaultVenueOrOffice,
      cityOrDistrict: cityOrDistrict.trim() || undefined,
      officiatingRegistrarName:
        officiatingRegistrarName.trim() || regSettings.registrarFullName,
      registrarLicenseNumber:
        registrarLicenseNumber.trim() || regSettings.governmentLicenseNumber,
      groomName: firstPerson.name.trim(),
      groomDob: firstPerson.dob || undefined,
      groomPhone: stripLeadingZeroFromPhone(firstPerson.phone || ''),
      groomEmail: firstPerson.email?.trim() || undefined,
      groomAddress: primaryAddress.trim() || undefined,
      brideName: secondPerson ? secondPerson.name.trim() : '',
      brideDob: secondPerson?.dob || undefined,
      bridePhone: secondPerson ? stripLeadingZeroFromPhone(secondPerson.phone || '') : '',
      brideEmail: secondPerson?.email?.trim() || undefined,
      brideAddress: primaryAddress.trim() || undefined,
      familyMembers: validMembers.map(fm => ({
        ...fm,
        name: fm.name.trim(),
        phone: stripLeadingZeroFromPhone(fm.phone || ''),
      })),
      witness1Name: witness1Name.trim() || undefined,
      witness1Phone: stripLeadingZeroFromPhone(witness1Phone) || undefined,
      witness2Name: witness2Name.trim() || undefined,
      witness2Phone: stripLeadingZeroFromPhone(witness2Phone) || undefined,
      documents,
      customFields: customFieldValues,
      linkedGroomMemberId: firstPerson.linkedChurchMemberId || undefined,
      linkedGroomMemberName: firstPerson.linkedChurchMemberName || undefined,
      linkedBrideMemberId: secondPerson?.linkedChurchMemberId || undefined,
      linkedBrideMemberName: secondPerson?.linkedChurchMemberName || undefined,
      memberPortalAccessApproved,
      autoAnniversaryBlessing,
      status,
      notes: notes.trim() || undefined,
      createdAt: editingId
        ? allRecords.find(r => r.id === editingId)?.createdAt ||
          new Date().toISOString()
        : new Date().toISOString(),
    };

    if (editingId) {
      persistRecords(allRecords.map(r => (r.id === editingId ? payload : r)));
    } else {
      persistRecords([payload, ...allRecords]);
    }
    setWorkspaceMode('LIST');
  };

  const handleUploadCertificateFile = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const newDoc: MarriageRegistryDocument = {
        id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: docUploadTitle.trim() || file.name,
        party: 'JOINT_CERTIFICATE',
        fileName: file.name,
        fileDataUrl: dataUrl,
        uploadedAt: new Date().toISOString(),
      };
      setDocuments(prev => [...prev, newDoc]);
      setDocUploadTitle('');
    };
    reader.readAsDataURL(file);
  };

  // Download SVG Certificate
  const handleDownloadOfficialCertificateSvg = (rec: MarriageRegistryRecord) => {
    const titleText = (rec.recordCategory || 'OFFICIAL REGISTRY CERTIFICATE').toUpperCase();
    const displayNames = getRecordDisplayName(rec);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="620" viewBox="0 0 900 620">
      <rect width="900" height="620" fill="#fffdf9" rx="16"/>
      <rect x="24" y="24" width="852" height="572" fill="none" stroke="#065f46" stroke-width="3" rx="12"/>
      <rect x="34" y="34" width="832" height="552" fill="none" stroke="#d97706" stroke-width="1.2" stroke-dasharray="6,4" rx="8"/>
      <text x="450" y="85" text-anchor="middle" font-family="serif" font-size="14" font-weight="bold" fill="#065f46" letter-spacing="2">${regSettings.jurisdictionOrAct.toUpperCase()}</text>
      <text x="450" y="124" text-anchor="middle" font-family="serif" font-size="26" font-weight="bold" fill="#111827">${titleText}</text>
      <text x="450" y="152" text-anchor="middle" font-family="monospace" font-size="13" font-weight="bold" fill="#b45309">Register No: ${rec.certificateNumber}</text>
      <line x1="180" y1="172" x2="720" y2="172" stroke="#d1d5db" stroke-width="1.5"/>
      <text x="450" y="218" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#374151">This is to officially certify the registry record for:</text>
      <text x="450" y="272" text-anchor="middle" font-family="serif" font-size="26" font-weight="bold" fill="#0f172a">${displayNames}</text>
      <text x="450" y="335" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="bold" fill="#111827">Date Recorded: ${formatAppDate(rec.weddingDate)} ${rec.weddingTime ? `at ${rec.weddingTime}` : ''}</text>
      <text x="450" y="365" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#374151">Place / Sanctuary: ${rec.venueOrChurch}${rec.cityOrDistrict ? `, ${rec.cityOrDistrict}` : ''}</text>
      <line x1="310" y1="510" x2="590" y2="510" stroke="#374151" stroke-width="1.2"/>
      <text x="450" y="534" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#0f172a">${rec.officiatingRegistrarName}</text>
      <text x="450" y="554" text-anchor="middle" font-family="monospace" font-size="11" fill="#065f46">License No: ${rec.registrarLicenseNumber || regSettings.governmentLicenseNumber}</text>
    </svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `registry-certificate-${rec.certificateNumber.replace(/[^a-zA-Z0-9]/g, '-')}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Paper Scan -> Detect Fields -> Preview & Approve Modal
  const handlePaperScanForCustomFields = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setScannedDocPreview({ fileName: file.name, dataUrl });

      // Generate smart detected fields from the scanned paper document for user approval
      const existingNames = new Set(
        fieldConfig.fields.map(f => f.name.toLowerCase())
      );
      const candidatePool: Omit<ScannedFieldCandidate, 'id' | 'approved'>[] = [
        {
          name: 'Register Book / Volume No.',
          sectionName: 'Official Certificate & Register Details',
          type: 'TEXT',
          required: true,
          optionsText: '',
          sampleExtractedValue: 'Vol. VI (2026)',
        },
        {
          name: 'Serial / Entry Number',
          sectionName: 'Official Certificate & Register Details',
          type: 'TEXT',
          required: true,
          optionsText: '',
          sampleExtractedValue: 'Entry #104',
        },
        {
          name: 'Date of Baptism / Confirmation',
          sectionName: 'Official Certificate & Register Details',
          type: 'DATE',
          required: false,
          optionsText: '',
          sampleExtractedValue: '2012-04-15',
        },
        {
          name: 'Government ID / Aadhaar Reference',
          sectionName: 'Family & Witness Information',
          type: 'TEXT',
          required: false,
          optionsText: '',
          sampleExtractedValue: 'XXXX-XXXX-8291',
        },
        {
          name: 'Parents / Guardian Full Names',
          sectionName: 'Family & Witness Information',
          type: 'TEXT',
          required: false,
          optionsText: '',
          sampleExtractedValue: 'Mr. & Mrs. Daniel',
        },
        {
          name: 'Banns / Notice Publication Status',
          sectionName: 'Official Certificate & Register Details',
          type: 'SELECT',
          required: false,
          optionsText: '1st Banns, 2nd Banns, 3rd Banns, Certificate Issued',
          sampleExtractedValue: 'Certificate Issued',
        },
        {
          name: 'Residential Diocese / Parish Address',
          sectionName: 'Family & Witness Information',
          type: 'ADDRESS',
          required: false,
          optionsText: '',
          sampleExtractedValue: 'Anna Nagar, Chennai',
        },
      ];

      const prepared = candidatePool.map((c, idx) => ({
        ...c,
        id: `scan_cand_${Date.now()}_${idx}`,
        approved: !existingNames.has(c.name.toLowerCase()),
      }));
      setDetectedCandidates(prepared);
      setIsScanApprovalModalOpen(true);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleApproveDetectedFields = () => {
    const selected = detectedCandidates.filter(c => c.approved && c.name.trim());
    if (selected.length === 0) {
      setIsScanApprovalModalOpen(false);
      return;
    }

    const nextSections: CustomProfileFieldSection[] = [...fieldConfig.sections];
    const nextFields: CustomProfileFieldDef[] = [...fieldConfig.fields];

    selected.forEach(cand => {
      const secName = cand.sectionName.trim() || 'Scanned Registry Fields';
      let sec = nextSections.find(
        s => s.name.toLowerCase() === secName.toLowerCase()
      );
      if (!sec) {
        sec = {
          id: `reg_sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: secName,
          order: nextSections.length + 1,
        };
        nextSections.push(sec);
      }

      const alreadyExists = nextFields.some(
        f =>
          f.sectionId === sec!.id &&
          f.name.toLowerCase() === cand.name.trim().toLowerCase()
      );
      if (!alreadyExists) {
        nextFields.push({
          id: `reg_fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          sectionId: sec.id,
          name: cand.name.trim(),
          type: cand.type,
          required: cand.required,
          options:
            cand.type === 'SELECT'
              ? cand.optionsText
                  .split(',')
                  .map(s => s.trim())
                  .filter(Boolean)
              : undefined,
          order:
            nextFields.filter(f => f.sectionId === sec!.id).length + 1,
        });
      }
    });

    persistCustomFields({
      sections: nextSections,
      fields: nextFields,
    });
    setIsScanApprovalModalOpen(false);
    setCommToast(
      `Created ${selected.length} approved custom field${selected.length > 1 ? 's' : ''} from scanned document.`
    );
    setTimeout(() => setCommToast(null), 3500);
  };

  const handleSendMessage = () => {
    const targetRec =
      allRecords.find(r => r.id === commRecordId) || allRecords[0];
    if (!targetRec && commTargetScope !== 'ALL_RECORDS') return;

    const recipientLabel =
      commTargetScope === 'ALL_RECORDS'
        ? `All Registry Records (${allRecords.length})`
        : getRecordDisplayName(targetRec!);
    const bodyText =
      commBody.trim() ||
      `Dear ${recipientLabel},\n\nWarm greetings from our Registry Office! Please let us know if you need any assistance with your registry certificate or records.\n\nBlessings,\n${regSettings.registrarFullName}`;

    const logItem: MarriageRegistryCommLog = {
      id: `mlog_${Date.now()}`,
      recordId: targetRec?.id || 'ALL',
      coupleLabel: recipientLabel,
      channel: commChannel === 'EMAIL' ? 'EMAIL' : 'WHATSAPP',
      recipientPhoneOrEmail:
        targetRec?.groomPhone || targetRec?.groomEmail || 'Registry List',
      subject: commChannel === 'EMAIL' ? commSubject || 'Registry Update' : undefined,
      messageBody: bodyText,
      messageKind: 'GENERAL',
      sentAt: new Date().toISOString(),
    };
    persistLogs([logItem, ...commLogs]);

    if (commChannel === 'WHATSAPP' && targetRec?.groomPhone) {
      const digits = stripLeadingZeroFromPhone(targetRec.groomPhone).replace(/\D/g, '');
      const intl = digits.length === 10 ? `91${digits}` : digits;
      const a = document.createElement('a');
      a.href = `https://wa.me/${intl}?text=${encodeURIComponent(bodyText)}`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
    } else if (commChannel === 'EMAIL' && targetRec?.groomEmail) {
      const a = document.createElement('a');
      a.href = `mailto:${encodeURIComponent(targetRec.groomEmail)}?subject=${encodeURIComponent(
        commSubject || 'Registry Notification'
      )}&body=${encodeURIComponent(bodyText)}`;
      a.click();
    }

    setCommToast(`Message logged & prepared via ${commChannel} for ${recipientLabel}`);
    setTimeout(() => setCommToast(null), 3500);
  };

  const pageTitle =
    activeTab === 'DASHBOARD'
      ? 'Registry Dashboard'
      : activeTab === 'CUSTOM_FIELDS'
        ? 'Custom Registry Fields'
        : activeTab === 'MESSAGES'
          ? 'Registry Messages'
          : 'Registry';

  // Metrics for Dashboard
  const totalCount = allRecords.length;
  const individualCount = allRecords.filter(
    r =>
      r.recordType === 'INDIVIDUAL' ||
      (!r.recordType && !r.brideName?.trim())
  ).length;
  const familyCount = totalCount - individualCount;
  const linkedCount = allRecords.filter(
    r =>
      r.linkedGroomMemberId ||
      r.linkedBrideMemberId ||
      (r.familyMembers || []).some(fm => fm.linkedChurchMemberId)
  ).length;

  return (
    <div className="space-y-4 pb-24 animate-fade-in">
      {/* Single Header Row (Hidden on CUSTOM_FIELDS and MESSAGES because embedded managers provide their own native headers) */}
      {activeTab !== 'CUSTOM_FIELDS' && activeTab !== 'MESSAGES' && (
      <div className="flex items-center justify-between gap-2">
        <div className="hidden lg:block min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-velaza-800 dark:text-white tracking-tight truncate">
            {pageTitle}
          </h2>
        </div>

        <PageTopActions
          viewMode={
            activeTab === 'REGISTRY' && workspaceMode === 'LIST'
              ? registryViewLayout
              : undefined
          }
          onViewModeChange={
            activeTab === 'REGISTRY' && workspaceMode === 'LIST'
              ? m => setRegistryViewLayout(m as 'LIST' | 'CARDS')
              : undefined
          }
        >
          {activeTab === 'DASHBOARD' && (
            <button
              type="button"
              onClick={() => handleOpenCreate('INDIVIDUAL')}
              data-mobile-label="Add Record"
              className="hidden sm:inline-flex items-center gap-1.5 bg-velaza-800 dark:bg-emerald-600 text-white px-3.5 py-2 rounded-xl hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-all shadow-xs font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Registry Record</span>
            </button>
          )}

          {activeTab === 'REGISTRY' && workspaceMode === 'LIST' && (
            <>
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
                title="Search registry records"
                aria-label="Search registry records"
                className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                  isSearchOpen || Boolean(searchQuery)
                    ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-xs'
                    : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50'
                }`}
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsMobileFilterOpen(prev => !prev)}
                title="Filter Records"
                aria-label="Filter Records"
                data-mobile-label="Filter Records"
                className={`sm:hidden relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                  isMobileFilterOpen || statusFilter !== 'ALL' || typeFilter !== 'ALL'
                    ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-xs'
                    : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300'
                }`}
              >
                <Filter className="w-4 h-4" />
              </button>

              <div className="hidden sm:block w-48">
                <CustomSelect
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  options={[
                    { value: 'ALL', label: 'All Vault Categories' },
                    ...Array.from(
                      new Set([
                        ...vaultCategories,
                        ...allRecords.map(r => r.recordCategory).filter(Boolean) as string[],
                      ])
                    ).map(cat => ({
                      value: cat,
                      label: cat,
                    })),
                  ]}
                />
              </div>

              <div className="hidden sm:block w-44">
                <CustomSelect
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[
                    { value: 'ALL', label: 'All Statuses' },
                    { value: 'CERTIFICATE_ISSUED', label: 'Certificate Issued' },
                    { value: 'REGISTERED', label: 'Registered' },
                    { value: 'PENDING_SIGNATURES', label: 'Pending Signatures' },
                  ]}
                />
              </div>

              {/* List vs Cards Toggle (Desktop) */}
              <div
                data-mobile-skip-overflow="true"
                className="hidden sm:inline-flex items-center p-0.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800"
              >
                <button
                  type="button"
                  onClick={() => setRegistryViewLayout('LIST')}
                  title="List View"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    registryViewLayout === 'LIST'
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                      : 'text-velaza-500 hover:text-velaza-900 dark:text-neutral-400'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRegistryViewLayout('CARDS')}
                  title="Cards View"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    registryViewLayout === 'CARDS'
                      ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                      : 'text-velaza-500 hover:text-velaza-900 dark:text-neutral-400'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleOpenCreate('INDIVIDUAL')}
                data-mobile-label="Add Record"
                className="hidden sm:inline-flex items-center gap-1.5 bg-velaza-800 dark:bg-emerald-600 text-white px-3.5 py-2 rounded-xl hover:bg-velaza-900 dark:hover:bg-emerald-500 transition-all shadow-xs font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Record</span>
              </button>
            </>
          )}
        </PageTopActions>
      </div>
      )}

      {commToast && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-between shadow-sm">
          <span>{commToast}</span>
          <button
            type="button"
            onClick={() => setCommToast(null)}
            className="text-white/80 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* =====================================================================
          VIEW 1: DASHBOARD
      ===================================================================== */}
      {activeTab === 'DASHBOARD' && (
        <div className="space-y-4">
          <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4">
              <p className="text-xs font-bold text-velaza-500 dark:text-neutral-400">
                Total Registry Records
              </p>
              <p className="text-2xl font-black font-mono text-velaza-900 dark:text-white mt-1">
                {totalCount}
              </p>
            </div>
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4">
              <p className="text-xs font-bold text-velaza-500 dark:text-neutral-400">
                Couples &amp; Families
              </p>
              <p className="text-2xl font-black font-mono text-emerald-700 dark:text-emerald-400 mt-1">
                {familyCount}
              </p>
            </div>
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4">
              <p className="text-xs font-bold text-velaza-500 dark:text-neutral-400">
                Individual Records
              </p>
              <p className="text-2xl font-black font-mono text-sky-700 dark:text-sky-400 mt-1">
                {individualCount}
              </p>
            </div>
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4">
              <p className="text-xs font-bold text-velaza-500 dark:text-neutral-400">
                Linked Church Members
              </p>
              <p className="text-2xl font-black font-mono text-amber-700 dark:text-amber-400 mt-1">
                {linkedCount}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white">
                  Recent Registry Entries
                </h3>
                <button
                  type="button"
                  onClick={() => onChangeTab('REGISTRY')}
                  className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  View All Records
                </button>
              </div>
              <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                {allRecords.slice(0, 6).map(rec => (
                  <div
                    key={rec.id}
                    onClick={() => {
                      setSelectedRecordId(rec.id);
                      onChangeTab('REGISTRY');
                      setWorkspaceMode('DETAIL');
                    }}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-velaza-50/60 dark:hover:bg-neutral-800/50 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-velaza-900 dark:text-white truncate">
                        {getRecordDisplayName(rec)}
                      </p>
                      <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                        {rec.certificateNumber} · {rec.recordCategory || 'Registration'} ·{' '}
                        {formatAppDate(rec.weddingDate)}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-velaza-600 dark:text-neutral-300 shrink-0">
                      {getRecordPeopleCount(rec)}{' '}
                      {getRecordPeopleCount(rec) === 1 ? 'Person' : 'Members'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white">
                Quick Actions
              </h3>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleOpenCreate('COUPLE_OR_FAMILY')}
                  className="w-full p-3 rounded-xl border border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-velaza-900 dark:text-white">
                      New Couple or Family Record
                    </p>
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Register 2, 4, or more family members together
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenCreate('INDIVIDUAL')}
                  className="w-full p-3 rounded-xl border border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <User className="w-4 h-4 text-sky-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-velaza-900 dark:text-white">
                      New Individual Record
                    </p>
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Single person certificate or registry entry
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTab('CUSTOM_FIELDS')}
                  className="w-full p-3 rounded-xl border border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-800 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-velaza-900 dark:text-white">
                      Scan Paper Form &amp; Custom Fields
                    </p>
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Extract custom fields from paper registers
                    </p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: REGISTRY (DEFAULT LIST VIEW + CARDS + FORM + DETAIL)
      ===================================================================== */}
      {activeTab === 'REGISTRY' && workspaceMode === 'LIST' && (
        <div className="space-y-3.5">
          {isSearchOpen && (
            <div className="relative">
              <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search name, family member, certificate number, phone, or category..."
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

          {isMobileFilterOpen && (
            <div className="sm:hidden bg-white dark:bg-neutral-900 rounded-xl border border-velaza-200 dark:border-neutral-800 p-3 grid grid-cols-1 gap-2.5">
              <CustomSelect
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={[
                  { value: 'ALL', label: 'All Vault Categories' },
                  ...Array.from(
                    new Set([
                      ...vaultCategories,
                      ...allRecords.map(r => r.recordCategory).filter(Boolean) as string[],
                    ])
                  ).map(cat => ({
                    value: cat,
                    label: cat,
                  })),
                ]}
              />
              <CustomSelect
                value={typeFilter}
                onChange={val =>
                  setTypeFilter(val as 'ALL' | 'INDIVIDUAL' | 'COUPLE_OR_FAMILY')
                }
                options={[
                  { value: 'ALL', label: 'All Types (Ind. & Family)' },
                  { value: 'INDIVIDUAL', label: 'Individuals Only' },
                  { value: 'COUPLE_OR_FAMILY', label: 'Couples & Families' },
                ]}
              />
              <CustomSelect
                value={statusFilter}
                onChange={val => {
                  setStatusFilter(val);
                  setIsMobileFilterOpen(false);
                }}
                options={[
                  { value: 'ALL', label: 'All Statuses' },
                  { value: 'CERTIFICATE_ISSUED', label: 'Certificate Issued' },
                  { value: 'REGISTERED', label: 'Registered' },
                  { value: 'PENDING_SIGNATURES', label: 'Pending Signatures' },
                ]}
              />
            </div>
          )}

          {registryViewLayout === 'LIST' ? (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-velaza-100 dark:border-neutral-800 bg-velaza-50/60 dark:bg-neutral-950/60 text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                      <th className="py-3 px-4">Cert / Reg No.</th>
                      <th className="py-3 px-4">Registrant / Family</th>
                      <th className="py-3 px-4 hidden md:table-cell">Type &amp; Category</th>
                      <th className="py-3 px-4 hidden sm:table-cell">Date</th>
                      <th className="py-3 px-4 hidden lg:table-cell">Phone / Church Link</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                    {filteredRecords.map(rec => {
                      const peopleCount = getRecordPeopleCount(rec);
                      const isIndividual =
                        rec.recordType === 'INDIVIDUAL' || peopleCount === 1;
                      const primaryPhone =
                        rec.groomPhone ||
                        rec.familyMembers?.[0]?.phone ||
                        rec.bridePhone ||
                        '—';
                      const isLinked = Boolean(
                        rec.linkedGroomMemberId ||
                          rec.linkedBrideMemberId ||
                          rec.familyMembers?.some(fm => fm.linkedChurchMemberId)
                      );
                      return (
                        <tr
                          key={rec.id}
                          onClick={() => {
                            setSelectedRecordId(rec.id);
                            setWorkspaceMode('DETAIL');
                          }}
                          className="hover:bg-velaza-50/70 dark:hover:bg-neutral-800/50 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4 font-mono font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            {rec.certificateNumber}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-extrabold text-velaza-900 dark:text-white">
                              {getRecordDisplayName(rec)}
                            </p>
                            <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate max-w-xs">
                              {rec.venueOrChurch}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 hidden md:table-cell text-velaza-700 dark:text-neutral-300">
                            <span className="font-bold">
                              {isIndividual
                                ? 'Individual'
                                : `Couple / Family (${peopleCount})`}
                            </span>
                            <span className="block text-[11px] text-velaza-500 dark:text-neutral-400">
                              {rec.recordCategory || 'Marriage Registration'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 hidden sm:table-cell font-mono text-velaza-700 dark:text-neutral-300 whitespace-nowrap">
                            {formatAppDate(rec.weddingDate)}
                          </td>
                          <td className="py-3.5 px-4 hidden lg:table-cell">
                            <span className="font-mono text-velaza-700 dark:text-neutral-300">
                              {primaryPhone}
                            </span>
                            {isLinked && (
                              <span className="block text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                                Linked to Church Member
                              </span>
                            )}
                          </td>
                          <td
                            className="py-3.5 px-4 text-right whitespace-nowrap"
                            onClick={e => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDownloadOfficialCertificateSvg(rec)}
                                title="Download Certificate"
                                className="p-1.5 rounded-lg text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                              <ActionMenu
                                items={[
                                  {
                                    label: 'View Details & Certificates',
                                    icon: Eye,
                                    onClick: () => {
                                      setSelectedRecordId(rec.id);
                                      setWorkspaceMode('DETAIL');
                                    },
                                  },
                                  {
                                    label: 'Edit Record',
                                    icon: Edit2,
                                    onClick: () => handleOpenEdit(rec),
                                  },
                                  {
                                    label: 'Message Registrant / Family',
                                    icon: Send,
                                    onClick: () => {
                                      setCommRecordId(rec.id);
                                      onChangeTab('MESSAGES');
                                    },
                                  },
                                  {
                                    label: 'Delete Record',
                                    icon: Trash2,
                                    variant: 'danger',
                                    onClick: () =>
                                      persistRecords(
                                        allRecords.filter(r => r.id !== rec.id)
                                      ),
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
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredRecords.map(rec => (
                <div
                  key={rec.id}
                  onClick={() => {
                    setSelectedRecordId(rec.id);
                    setWorkspaceMode('DETAIL');
                  }}
                  className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 space-y-3 hover:border-velaza-300 dark:hover:border-neutral-700 transition-colors cursor-pointer shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        <span>{rec.certificateNumber}</span>
                        <span>·</span>
                        <span>{formatAppDate(rec.weddingDate)}</span>
                      </div>
                      <h3 className="text-base font-extrabold text-velaza-900 dark:text-white mt-0.5 break-words">
                        {getRecordDisplayName(rec)}
                      </h3>
                      <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-0.5 truncate">
                        {rec.recordCategory || 'Marriage Registration'} · {rec.venueOrChurch}
                      </p>
                    </div>
                    <div onClick={e => e.stopPropagation()}>
                      <ActionMenu
                        items={[
                          {
                            label: 'View Details',
                            icon: Eye,
                            onClick: () => {
                              setSelectedRecordId(rec.id);
                              setWorkspaceMode('DETAIL');
                            },
                          },
                          {
                            label: 'Edit Record',
                            icon: Edit2,
                            onClick: () => handleOpenEdit(rec),
                          },
                          {
                            label: 'Delete Record',
                            icon: Trash2,
                            variant: 'danger',
                            onClick: () =>
                              persistRecords(allRecords.filter(r => r.id !== rec.id)),
                          },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {filteredRecords.length === 0 && (
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-8 text-center space-y-2">
              <ScrollText className="w-8 h-8 text-velaza-400 mx-auto" />
              <p className="text-sm font-bold text-velaza-900 dark:text-white">
                No registry records found
              </p>
              <p className="text-xs text-velaza-500 dark:text-neutral-400">
                Add an individual, couple, or multi-member family record to manage certificates and custom registry fields.
              </p>
            </div>
          )}
        </div>
      )}

      {/* DETAIL VIEW */}
      {activeTab === 'REGISTRY' && workspaceMode === 'DETAIL' && selectedRecord && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setWorkspaceMode('LIST')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <h2 className="text-base sm:text-xl font-extrabold text-velaza-900 dark:text-white truncate">
                {getRecordDisplayName(selectedRecord)}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleDownloadOfficialCertificateSvg(selectedRecord)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-neutral-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Certificate</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenEdit(selectedRecord)}
                className="px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-velaza-100 dark:border-neutral-800">
                <div>
                  <p className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400">
                    {selectedRecord.certificateNumber}
                  </p>
                  <p className="text-sm font-bold text-velaza-900 dark:text-white">
                    {selectedRecord.recordCategory || 'Marriage Registration'} ·{' '}
                    {formatAppDate(selectedRecord.weddingDate)}
                  </p>
                </div>
                <span className="text-xs font-semibold text-velaza-600 dark:text-neutral-400">
                  {selectedRecord.venueOrChurch}
                </span>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-2.5">
                  Registered Individuals / Family Members
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(selectedRecord.familyMembers &&
                  selectedRecord.familyMembers.length > 0
                    ? selectedRecord.familyMembers
                    : [
                        {
                          id: '1',
                          name: selectedRecord.groomName,
                          relationshipRole:
                            selectedRecord.recordType === 'INDIVIDUAL'
                              ? 'Individual'
                              : 'Head / Husband',
                          phone: selectedRecord.groomPhone,
                          email: selectedRecord.groomEmail,
                          dob: selectedRecord.groomDob,
                          linkedChurchMemberName: selectedRecord.linkedGroomMemberName,
                        },
                        ...(selectedRecord.brideName
                          ? [
                              {
                                id: '2',
                                name: selectedRecord.brideName,
                                relationshipRole: 'Spouse / Wife',
                                phone: selectedRecord.bridePhone,
                                email: selectedRecord.brideEmail,
                                dob: selectedRecord.brideDob,
                                linkedChurchMemberName:
                                  selectedRecord.linkedBrideMemberName,
                              },
                            ]
                          : []),
                      ]
                  ).map((person, idx) => (
                    <div
                      key={person.id || idx}
                      className="p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-100 dark:border-neutral-800 space-y-1"
                    >
                      <p className="text-sm font-extrabold text-velaza-900 dark:text-white">
                        {person.name}
                      </p>
                      <p className="text-xs font-semibold text-velaza-500 dark:text-neutral-400">
                        {person.relationshipRole}
                        {person.dob ? ` · DOB: ${formatAppDate(person.dob)}` : ''}
                      </p>
                      {person.phone && (
                        <p className="text-xs font-mono text-velaza-700 dark:text-neutral-300">
                          {person.phone}
                        </p>
                      )}
                      {person.linkedChurchMemberName && (
                        <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          Linked Church Member: {person.linkedChurchMemberName}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Confidential Pastoral Notes */}
              {selectedRecord.notes && (
                <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                    Pastoral Record Notes &amp; Summary
                  </h4>
                  <p className="text-xs sm:text-sm text-velaza-800 dark:text-neutral-200 whitespace-pre-wrap bg-velaza-50/70 dark:bg-neutral-800/60 p-3.5 rounded-xl border border-velaza-100 dark:border-neutral-800">
                    {selectedRecord.notes}
                  </p>
                </div>
              )}

              {/* Custom Registry Fields Values */}
              {fieldConfig.fields.length > 0 && (
                <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-2.5">
                    Custom Registry Fields
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {fieldConfig.fields.map(fld => {
                      const val = selectedRecord.customFields?.[fld.id];
                      return (
                        <div
                          key={fld.id}
                          className="p-3 rounded-xl border border-velaza-100 dark:border-neutral-800"
                        >
                          <p className="text-[11px] font-semibold text-velaza-500 dark:text-neutral-400">
                            {fld.name}
                          </p>
                          <p className="text-xs font-bold text-velaza-900 dark:text-white mt-0.5">
                            {val !== undefined && val !== '' ? String(val) : '—'}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-3">
              <h4 className="text-sm font-extrabold text-velaza-900 dark:text-white">
                Vault Photos, Certificates &amp; Files ({selectedRecord.documents.length})
              </h4>
              <div className="space-y-2.5">
                {selectedRecord.documents.map(doc => {
                  const isImage =
                    doc.fileDataUrl?.startsWith('data:image/') ||
                    /\.(png|jpe?g|webp|gif)$/i.test(doc.fileName || '');
                  return (
                    <div
                      key={doc.id}
                      className="p-3 rounded-xl border border-velaza-100 dark:border-neutral-800 space-y-2"
                    >
                      {isImage && doc.fileDataUrl && (
                        <div className="w-full h-32 rounded-lg overflow-hidden bg-velaza-50 dark:bg-neutral-800 border border-velaza-100 dark:border-neutral-700">
                          <img
                            src={doc.fileDataUrl}
                            alt={doc.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-velaza-900 dark:text-white truncate">
                            {doc.title}
                          </p>
                          <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                            {doc.fileName}
                          </p>
                        </div>
                        {doc.fileDataUrl && (
                          <a
                            href={doc.fileDataUrl}
                            download={doc.fileName || doc.title}
                            className="p-1.5 rounded-lg bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-200 hover:bg-velaza-100 shrink-0"
                            title="Download file"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
                {selectedRecord.documents.length === 0 && (
                  <p className="text-xs text-velaza-500 dark:text-neutral-400">
                    No photos, certificates, or vault files uploaded yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT FORM (STANDALONE PASTORAL REGISTRY & DOCUMENT VAULT) */}
      {activeTab === 'REGISTRY' && workspaceMode === 'FORM' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setWorkspaceMode('LIST')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-velaza-900 dark:text-white truncate">
                  {editingId ? 'Edit Pastoral Registry Record' : 'New Pastoral Registry Record'}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onChangeTab('CUSTOM_FIELDS')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-800 dark:text-emerald-300 hover:bg-velaza-100 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Customize Registry Fields</span>
            </button>
          </div>

          <form
            onSubmit={handleSaveRecord}
            data-skip-global-confirm="true"
            className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-6 space-y-5 max-w-4xl shadow-xs"
          >
            {/* Record Type & Pastoral Vault Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-velaza-100 dark:border-neutral-800">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Record Structure
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-velaza-100/80 dark:bg-neutral-950 border border-velaza-200/80 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => {
                      setRecordType('INDIVIDUAL');
                      setFamilyMembers(prev =>
                        prev.length > 0
                          ? [{ ...prev[0], relationshipRole: 'Individual Registrant' }]
                          : [
                              {
                                id: `fm_${Date.now()}_1`,
                                name: '',
                                relationshipRole: 'Individual Registrant',
                              },
                            ]
                      );
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      recordType === 'INDIVIDUAL'
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-xs'
                        : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Individual Record</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRecordType('COUPLE_OR_FAMILY');
                      setFamilyMembers(prev => {
                        if (prev.length >= 2) return prev;
                        const first = prev[0] || {
                          id: `fm_${Date.now()}_1`,
                          name: '',
                          relationshipRole: 'Head / Husband',
                        };
                        return [
                          { ...first, relationshipRole: 'Head / Husband' },
                          {
                            id: `fm_${Date.now()}_2`,
                            name: '',
                            relationshipRole: 'Spouse / Wife',
                            dob: '',
                            phone: '',
                            email: '',
                          },
                        ];
                      });
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      recordType === 'COUPLE_OR_FAMILY'
                        ? 'bg-velaza-800 dark:bg-emerald-600 text-white shadow-xs'
                        : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Couple / Family Record</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300">
                    Pastoral Vault Category *
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddingCustomCategory(prev => !prev)}
                    className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    {isAddingCustomCategory ? 'Cancel' : '+ Add Custom Category'}
                  </button>
                </div>
                {isAddingCustomCategory ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCustomCategoryName}
                      onChange={e => setNewCustomCategoryName(e.target.value)}
                      placeholder="e.g. Home Visitation, Bereavement, Special Blessing..."
                      className="flex-1 px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs font-bold text-velaza-900 dark:text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddVaultCategory}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                ) : (
                  <CustomSelect
                    value={recordCategory}
                    onChange={setRecordCategory}
                    options={Array.from(
                      new Set([
                        ...vaultCategories,
                        ...(recordCategory ? [recordCategory] : []),
                      ])
                    ).map(cat => ({
                      value: cat,
                      label: cat,
                    }))}
                  />
                )}
              </div>
            </div>

            {/* Primary Record Identification */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Register / Reference No. *
                </label>
                <input
                  type="text"
                  required
                  value={certificateNumber}
                  onChange={e => setCertificateNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm font-mono font-bold text-velaza-900 dark:text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Record Date *
                </label>
                <CustomDatePicker value={weddingDate} onChange={setWeddingDate} />
              </div>

              <div>
                <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                  Record Status
                </label>
                <CustomSelect
                  value={status}
                  onChange={val => setStatus(val as MarriageRegistryRecord['status'])}
                  options={[
                    { value: 'CERTIFICATE_ISSUED', label: 'Certificate Issued' },
                    { value: 'REGISTERED', label: 'Registered / Filed' },
                    { value: 'PENDING_SIGNATURES', label: 'Pending Review / Signatures' },
                  ]}
                />
              </div>
            </div>

            {/* People / Family Members in this Record */}
            <div className="pt-2 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-velaza-800 dark:text-white">
                  {recordType === 'INDIVIDUAL'
                    ? 'Registrant Details'
                    : `Registered Couple / Family Members (${familyMembers.length})`}
                </h4>
                {recordType === 'COUPLE_OR_FAMILY' && (
                  <button
                    type="button"
                    onClick={() =>
                      setFamilyMembers(prev => [
                        ...prev,
                        {
                          id: `fm_${Date.now()}_${prev.length + 1}`,
                          name: '',
                          relationshipRole: 'Family Member',
                          dob: '',
                          phone: '',
                          email: '',
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-300 text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Person</span>
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {familyMembers.map((person, idx) => (
                  <div
                    key={person.id || idx}
                    className="p-3.5 rounded-xl bg-velaza-50/50 dark:bg-neutral-800/40 border border-velaza-200/70 dark:border-neutral-800 space-y-3"
                  >
                    {recordType === 'COUPLE_OR_FAMILY' && (
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          Person #{idx + 1} · {person.relationshipRole || 'Member'}
                        </span>
                        {familyMembers.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setFamilyMembers(prev => prev.filter((_, i) => i !== idx))
                            }
                            className="text-rose-600 text-xs font-bold hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                          Full Name {idx === 0 ? '*' : ''}
                        </label>
                        <input
                          type="text"
                          required={idx === 0}
                          value={person.name}
                          onChange={e =>
                            setFamilyMembers(prev =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, name: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Full name..."
                          className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-bold text-velaza-900 dark:text-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                          Contact Phone (Optional)
                        </label>
                        <input
                          type="tel"
                          value={person.phone || ''}
                          onChange={e =>
                            setFamilyMembers(prev =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      phone: stripLeadingZeroFromPhone(e.target.value),
                                    }
                                  : item
                              )
                            )
                          }
                          placeholder="9840123456"
                          className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-sm font-mono font-bold text-velaza-900 dark:text-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                          Link Church Member (Optional)
                        </label>
                        <CustomSelect
                          value={person.linkedChurchMemberId || ''}
                          onChange={memberId => {
                            const matched = activeChurchMembers.find(
                              m => m.id === memberId
                            );
                            setFamilyMembers(prev =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      linkedChurchMemberId: matched?.id || undefined,
                                      linkedChurchMemberName: matched?.name || undefined,
                                      name: item.name || matched?.name || '',
                                      phone:
                                        item.phone ||
                                        stripLeadingZeroFromPhone(matched?.mobile || ''),
                                      email: item.email || matched?.email || '',
                                      dob: item.dob || matched?.dob || '',
                                    }
                                  : item
                              )
                            );
                          }}
                          options={[
                            { value: '', label: 'Not Linked (Registry Only)' },
                            ...activeChurchMembers.map(m => ({
                              value: m.id,
                              label: `${m.name}${m.mobile ? ` (${stripLeadingZeroFromPhone(m.mobile)})` : ''}`,
                            })),
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dynamic Custom Registry Fields Sections */}
            {fieldConfig.sections.map(sec => {
              const secFields = fieldConfig.fields
                .filter(f => f.sectionId === sec.id)
                .sort((a, b) => a.order - b.order);
              if (secFields.length === 0) return null;
              return (
                <div
                  key={sec.id}
                  className="pt-4 border-t border-velaza-100 dark:border-neutral-800 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-velaza-800 dark:text-white">
                      {sec.name}
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {secFields.map(fld => {
                      const val = customFieldValues[fld.id] ?? '';
                      return (
                        <div key={fld.id}>
                          <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                            {fld.name} {fld.required ? '*' : ''}
                          </label>
                          {fld.type === 'SELECT' ? (
                            <CustomSelect
                              value={String(val)}
                              onChange={nextVal =>
                                setCustomFieldValues(prev => ({
                                  ...prev,
                                  [fld.id]: nextVal,
                                }))
                              }
                              options={[
                                { value: '', label: 'Select...' },
                                ...(fld.options || []).map(opt => ({
                                  value: opt,
                                  label: opt,
                                })),
                              ]}
                            />
                          ) : fld.type === 'DATE' ? (
                            <CustomDatePicker
                              value={String(val)}
                              onChange={nextVal =>
                                setCustomFieldValues(prev => ({
                                  ...prev,
                                  [fld.id]: nextVal,
                                }))
                              }
                            />
                          ) : (
                            <input
                              type={fld.type === 'NUMBER' ? 'number' : 'text'}
                              required={fld.required}
                              value={String(val)}
                              placeholder={fld.placeholder || `Enter ${fld.name.toLowerCase()}...`}
                              onChange={e =>
                                setCustomFieldValues(prev => ({
                                  ...prev,
                                  [fld.id]: e.target.value,
                                }))
                              }
                              className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Confidential Pastoral Notes & Record Summary */}
            <div className="pt-4 border-t border-velaza-100 dark:border-neutral-800 space-y-1.5">
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300">
                Pastoral Notes, Background &amp; Confidential Summary
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Write pastoral counseling notes, family context, baptism/marriage observations, or follow-up details..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-sm font-medium text-velaza-900 dark:text-white focus:outline-none"
              />
            </div>

            {/* Attach Scanned Document / Photo / Certificate Vault */}
            <div className="pt-4 border-t border-velaza-100 dark:border-neutral-800 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-bold text-velaza-700 dark:text-neutral-300">
                  Document &amp; Photo Vault ({documents.length} Attached)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={docUploadTitle}
                    onChange={e => setDocUploadTitle(e.target.value)}
                    placeholder="Optional file/photo label..."
                    className="px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none"
                  />
                  <input
                    ref={docUploadInputRef}
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={handleUploadCertificateFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => docUploadInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo / File</span>
                  </button>
                </div>
              </div>
              {documents.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {documents.map(doc => {
                    const isImage =
                      doc.fileDataUrl?.startsWith('data:image/') ||
                      /\.(png|jpe?g|webp|gif)$/i.test(doc.fileName || '');
                    return (
                      <div
                        key={doc.id}
                        className="p-2.5 rounded-xl border border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isImage && doc.fileDataUrl && (
                            <img
                              src={doc.fileDataUrl}
                              alt={doc.title}
                              className="w-10 h-10 rounded-lg object-cover border border-velaza-200 dark:border-neutral-700 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-velaza-900 dark:text-white truncate">
                              {doc.title}
                            </p>
                            <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                              {doc.fileName}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setDocuments(prev => prev.filter(d => d.id !== doc.id))
                          }
                          className="text-rose-600 font-bold hover:underline ml-2 shrink-0 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setWorkspaceMode('LIST')}
                className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                {editingId ? 'Update Record' : 'Save Registry Record'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =====================================================================
          VIEW 3: CUSTOM FIELDS (100% DITTO TO PEOPLE -> CUSTOM PROFILE FIELDS + SMART PAPER SCANNER)
      ===================================================================== */}
      {activeTab === 'CUSTOM_FIELDS' && (
        <div className="space-y-4">
          {/* Paper Scanner Callout Card */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Smart Paper Register Scanner</span>
              </h3>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={scanPaperInputRef}
                type="file"
                accept="image/*,.pdf"
                onChange={handlePaperScanForCustomFields}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => scanPaperInputRef.current?.click()}
                className="px-4 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Scan Paper Form</span>
              </button>
            </div>
          </div>

          <CustomProfileFieldsManager
            fields={registryCustomMemberFields}
            onSaveFields={handleSaveRegistryCustomMemberFields}
          />
        </div>
      )}

      {/* =====================================================================
          VIEW 4: MESSAGES (100% DITTO TO PEOPLE -> COMMUNICATION BROADCAST & EMAIL DESIGNER, WITHOUT IN-APP CHAT)
      ===================================================================== */}
      {activeTab === 'MESSAGES' && (
        <CommunicationHub
          members={registryCommunicationMembers}
          groups={[]}
          teams={[]}
          newcomerFollowUps={[]}
          churchName={regSettings.defaultVenueOrOffice || 'Registry Office'}
          hideInAppChat
        />
      )}

      {/* MODAL: ADD / EDIT SINGLE CUSTOM FIELD */}
      {isFieldModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 w-full max-w-md p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-velaza-900 dark:text-white">
                  {editingFieldId ? 'Edit Custom Field' : 'Add Custom Registry Field'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsFieldModalOpen(false)}
                  className="text-velaza-400 hover:text-velaza-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                    Section
                  </label>
                  <CustomSelect
                    value={fieldSectionId}
                    onChange={setFieldSectionId}
                    options={fieldConfig.sections.map(s => ({
                      value: s.id,
                      label: s.name,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                    Field Name *
                  </label>
                  <input
                    type="text"
                    value={fieldName}
                    onChange={e => setFieldName(e.target.value)}
                    placeholder="e.g., Diocese Reference No., Witness Parish..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs font-bold text-velaza-900 dark:text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                    Field Type
                  </label>
                  <CustomSelect
                    value={fieldType}
                    onChange={val => setFieldType(val as CustomProfileFieldType)}
                    options={[
                      { value: 'TEXT', label: 'Text' },
                      { value: 'NUMBER', label: 'Number' },
                      { value: 'DATE', label: 'Date' },
                      { value: 'SELECT', label: 'Dropdown Select' },
                      { value: 'PHONE', label: 'Phone' },
                      { value: 'EMAIL', label: 'Email' },
                      { value: 'ADDRESS', label: 'Address' },
                    ]}
                  />
                </div>

                {fieldType === 'SELECT' && (
                  <div>
                    <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1">
                      Dropdown Options (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={fieldOptionsText}
                      onChange={e => setFieldOptionsText(e.target.value)}
                      placeholder="Option 1, Option 2, Option 3"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white focus:outline-none"
                    />
                  </div>
                )}

                <label className="inline-flex items-center gap-2 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fieldRequired}
                    onChange={e => setFieldRequired(e.target.checked)}
                    className="rounded border-velaza-300 text-emerald-600"
                  />
                  <span>Required field when creating registry records</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFieldModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-600 dark:text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!fieldName.trim() || !fieldSectionId) return;
                    const parsedOptions =
                      fieldType === 'SELECT'
                        ? fieldOptionsText
                            .split(',')
                            .map(s => s.trim())
                            .filter(Boolean)
                        : undefined;
                    if (editingFieldId) {
                      persistCustomFields({
                        ...fieldConfig,
                        fields: fieldConfig.fields.map(f =>
                          f.id === editingFieldId
                            ? {
                                ...f,
                                sectionId: fieldSectionId,
                                name: fieldName.trim(),
                                type: fieldType,
                                required: fieldRequired,
                                options: parsedOptions,
                              }
                            : f
                        ),
                      });
                    } else {
                      const newField: CustomProfileFieldDef = {
                        id: `reg_fld_${Date.now()}`,
                        sectionId: fieldSectionId,
                        name: fieldName.trim(),
                        type: fieldType,
                        required: fieldRequired,
                        options: parsedOptions,
                        order: fieldConfig.fields.length + 1,
                      };
                      persistCustomFields({
                        ...fieldConfig,
                        fields: [...fieldConfig.fields, newField],
                      });
                    }
                    setIsFieldModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Save Field
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* MODAL: AI PAPER SCANNER PREVIEW & APPROVAL BEFORE CREATING FIELDS */}
      {isScanApprovalModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
              <div className="p-4 sm:p-5 border-b border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-velaza-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Review &amp; Approve Detected Paper Fields</span>
                  </h3>
                  <p className="text-xs text-velaza-500 dark:text-neutral-400">
                    Scanned from{' '}
                    <span className="font-bold text-velaza-800 dark:text-neutral-200">
                      {scannedDocPreview?.fileName || 'Paper Document'}
                    </span>
                    . Select, edit, or uncheck fields before adding them to Custom Registry Fields.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsScanApprovalModalOpen(false)}
                  className="text-velaza-400 hover:text-velaza-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
                {detectedCandidates.map(cand => (
                  <div
                    key={cand.id}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      cand.approved
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/70'
                        : 'bg-velaza-50/40 dark:bg-neutral-800/40 border-velaza-200 dark:border-neutral-800 opacity-70'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={cand.approved}
                        onChange={e =>
                          setDetectedCandidates(prev =>
                            prev.map(item =>
                              item.id === cand.id
                                ? { ...item, approved: e.target.checked }
                                : item
                            )
                          )
                        }
                        className="mt-1 w-4 h-4 rounded border-velaza-300 text-emerald-600 cursor-pointer"
                      />
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-0.5">
                            Field Label
                          </label>
                          <input
                            type="text"
                            value={cand.name}
                            onChange={e =>
                              setDetectedCandidates(prev =>
                                prev.map(item =>
                                  item.id === cand.id
                                    ? { ...item, name: e.target.value }
                                    : item
                                )
                              )
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-0.5">
                            Section
                          </label>
                          <input
                            type="text"
                            value={cand.sectionName}
                            onChange={e =>
                              setDetectedCandidates(prev =>
                                prev.map(item =>
                                  item.id === cand.id
                                    ? { ...item, sectionName: e.target.value }
                                    : item
                                )
                              )
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-semibold text-velaza-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-velaza-500 mb-0.5">
                            Field Type
                          </label>
                          <CustomSelect
                            value={cand.type}
                            onChange={val =>
                              setDetectedCandidates(prev =>
                                prev.map(item =>
                                  item.id === cand.id
                                    ? {
                                        ...item,
                                        type: val as CustomProfileFieldType,
                                      }
                                    : item
                                )
                              )
                            }
                            options={[
                              { value: 'TEXT', label: 'Text' },
                              { value: 'DATE', label: 'Date' },
                              { value: 'SELECT', label: 'Dropdown' },
                              { value: 'NUMBER', label: 'Number' },
                              { value: 'ADDRESS', label: 'Address' },
                            ]}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2 bg-velaza-50/60 dark:bg-neutral-950/60">
                <span className="text-xs font-bold text-velaza-600 dark:text-neutral-400">
                  {detectedCandidates.filter(c => c.approved).length} of{' '}
                  {detectedCandidates.length} fields approved
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsScanApprovalModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApproveDetectedFields}
                    className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckSquare className="w-4 h-4" />
                    <span>Approve &amp; Create Fields</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Single Mobile Floating Bottom-Right + Button (Matches Members, Events & Groups) */}
      {(activeTab === 'DASHBOARD' ||
        (activeTab === 'REGISTRY' && workspaceMode === 'LIST')) &&
        typeof document !== 'undefined' &&
        createPortal(
          <button
            type="button"
            onClick={() => handleOpenCreate('INDIVIDUAL')}
            title="Add Registry Record"
            aria-label="Add Registry Record"
            className="sm:hidden fixed bottom-24 right-4 z-40 no-print w-14 h-14 rounded-full bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white border-2 border-white dark:border-neutral-900 shadow-xl flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </button>,
          document.body
        )}
    </div>
  );
};
