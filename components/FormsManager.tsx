import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  Edit2,
  Trash2,
  Eye,
  Copy,
  Check,
  ArrowLeft,
  SlidersHorizontal,
  UserCheck,
  Share2,
  GripVertical,
  Lock,
  Unlock,
  QrCode,
  Download,
  Tag,
  Sparkles,
  X,
  Clock,
} from 'lucide-react';
import {
  ChurchFormItem,
  ChurchFormField,
  ChurchFormFieldType,
  ChurchFormProfileFieldKey,
  ChurchFormSubmission,
  CustomMemberFieldDefinition,
  Member,
} from '../types';
import ActionMenu from './ActionMenu';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import {
  formatGlobalDate,
  formatPhoneInput,
  formatPhoneWithDialCode,
} from '../constants';
import { PageTopActions } from './BulkActionSystem';

interface FormsManagerProps {
  forms?: ChurchFormItem[];
  onSaveForms: (forms: ChurchFormItem[]) => void;
  members: Member[];
  onAddMember?: (member: any) => Promise<any> | void;
  onUpdateMember?: (member: Member) => Promise<any> | void;
  customMemberFields?: CustomMemberFieldDefinition[];
  customFormCategories?: string[];
  deletedDefaultFormCategories?: string[];
  onSaveFormCategories?: (
    nextCustom: string[],
    nextDeletedDefaults: string[]
  ) => void;
  initialFormId?: string | null;
  initialFillMemberId?: string | null;
  onClearInitialFormId?: () => void;
  returnToMemberName?: string | null;
  onReturnToMemberProfile?: () => void;
}

const DEFAULT_FORM_CATEGORIES = [
  'Registration',
  'Baptism',
  'Ministry Sign-Up',
  'Pastoral Care',
  'Event RSVP',
  'Survey & Feedback',
  'General',
];

const PROFILE_FIELD_DEFINITIONS: {
  key: ChurchFormProfileFieldKey;
  label: string;
  defaultType: ChurchFormFieldType;
  options?: string[];
}[] = [
  { key: 'FULL_NAME', label: 'Full Name', defaultType: 'SHORT_TEXT' },
  { key: 'FIRST_NAME', label: 'First Name', defaultType: 'SHORT_TEXT' },
  { key: 'LAST_NAME', label: 'Last Name', defaultType: 'SHORT_TEXT' },
  { key: 'MOBILE_PHONE', label: 'Mobile Phone', defaultType: 'PHONE' },
  { key: 'EMAIL', label: 'Email Address', defaultType: 'EMAIL' },
  {
    key: 'GENDER',
    label: 'Gender',
    defaultType: 'SINGLE_CHOICE',
    options: ['Male', 'Female'],
  },
  { key: 'DATE_OF_BIRTH', label: 'Date of Birth', defaultType: 'DATE' },
  {
    key: 'MARITAL_STATUS',
    label: 'Marital Status',
    defaultType: 'SINGLE_CHOICE',
    options: ['Single', 'Married', 'Widowed'],
  },
  { key: 'ANNIVERSARY_DATE', label: 'Anniversary Date', defaultType: 'DATE' },
  {
    key: 'FAMILY_NAME',
    label: 'Family / Household Name',
    defaultType: 'SHORT_TEXT',
  },
  {
    key: 'FAMILY_ROLE',
    label: 'Family Role',
    defaultType: 'DROPDOWN',
    options: ['Head', 'Spouse', 'Child', 'Parent', 'Other'],
  },
  { key: 'ADDRESS', label: 'Street Address', defaultType: 'PARAGRAPH' },
  { key: 'CITY', label: 'City / Area', defaultType: 'SHORT_TEXT' },
  {
    key: 'OCCUPATION',
    label: 'Occupation / Profession',
    defaultType: 'SHORT_TEXT',
  },
  {
    key: 'CHURCH_TITLE',
    label: 'Ministry Title',
    defaultType: 'SHORT_TEXT',
  },
  {
    key: 'BAPTIZED',
    label: 'Baptized Status',
    defaultType: 'YES_NO',
    options: ['Yes', 'No'],
  },
];

const CUSTOM_FIELD_TYPE_LABELS: {
  type: ChurchFormFieldType;
  label: string;
}[] = [
  { type: 'SHORT_TEXT', label: 'Short Text' },
  { type: 'PARAGRAPH', label: 'Long Answer / Paragraph' },
  { type: 'SINGLE_CHOICE', label: 'Single Choice (Radio)' },
  { type: 'MULTIPLE_CHOICE', label: 'Multiple Choice' },
  { type: 'CHECKBOX', label: 'Checkboxes' },
  { type: 'DROPDOWN', label: 'Dropdown Select' },
  { type: 'YES_NO', label: 'Yes / No' },
  { type: 'DATE', label: 'Date Picker' },
  { type: 'PHONE', label: 'Phone Number' },
  { type: 'EMAIL', label: 'Email' },
  { type: 'NUMBER', label: 'Number' },
];

export const DEFAULT_CHURCH_FORMS: ChurchFormItem[] = [
  {
    id: 'form_newcomer_connect',
    title: 'Newcomer & Visitor Connection Form',
    category: 'Registration',
    status: 'ACTIVE',
    allowAnonymous: true,
    autoUpdateMemberProfile: true,
    createdAt: '2025-05-01',
    fields: [
      {
        id: 'fld_name',
        label: 'Full Name',
        kind: 'PROFILE',
        profileFieldKey: 'FULL_NAME',
        fieldType: 'SHORT_TEXT',
        required: true,
        placeholder: 'Enter your full name',
      },
      {
        id: 'fld_phone',
        label: 'Mobile Phone',
        kind: 'PROFILE',
        profileFieldKey: 'MOBILE_PHONE',
        fieldType: 'PHONE',
        required: true,
        placeholder: '98765 43210',
      },
      {
        id: 'fld_email',
        label: 'Email Address',
        kind: 'PROFILE',
        profileFieldKey: 'EMAIL',
        fieldType: 'EMAIL',
        required: false,
        placeholder: 'name@example.com',
      },
      {
        id: 'fld_marital',
        label: 'Marital Status',
        kind: 'PROFILE',
        profileFieldKey: 'MARITAL_STATUS',
        fieldType: 'SINGLE_CHOICE',
        required: false,
        options: ['Single', 'Married', 'Widowed'],
      },
      {
        id: 'fld_visit_type',
        label: 'Is this your first time visiting our church?',
        kind: 'CUSTOM',
        fieldType: 'YES_NO',
        required: true,
        options: ['Yes', 'No'],
      },
    ],
    submissions: [],
  },
  {
    id: 'form_baptism_reg',
    title: 'Water Baptism Registration',
    category: 'Baptism',
    status: 'ACTIVE',
    allowAnonymous: false,
    autoUpdateMemberProfile: true,
    createdAt: '2025-05-03',
    fields: [
      {
        id: 'fld_bap_name',
        label: 'Full Name',
        kind: 'PROFILE',
        profileFieldKey: 'FULL_NAME',
        fieldType: 'SHORT_TEXT',
        required: true,
      },
      {
        id: 'fld_bap_phone',
        label: 'Mobile Phone',
        kind: 'PROFILE',
        profileFieldKey: 'MOBILE_PHONE',
        fieldType: 'PHONE',
        required: true,
      },
      {
        id: 'fld_bap_dob',
        label: 'Date of Birth',
        kind: 'PROFILE',
        profileFieldKey: 'DATE_OF_BIRTH',
        fieldType: 'DATE',
        required: true,
      },
      {
        id: 'fld_bap_testimony',
        label: 'Briefly share your salvation testimony',
        kind: 'CUSTOM',
        fieldType: 'PARAGRAPH',
        required: true,
      },
    ],
    submissions: [],
  },
];

type FormWorkspaceView =
  | 'LIST'
  | 'BUILDER'
  | 'FILL'
  | 'FORM_OVERVIEW'
  | 'SUBMISSION_OVERVIEW';

export const FormsManager: React.FC<FormsManagerProps> = ({
  forms: propForms,
  onSaveForms,
  members,
  onAddMember,
  onUpdateMember,
  customMemberFields = [],
  customFormCategories = [],
  deletedDefaultFormCategories = [],
  onSaveFormCategories,
  initialFormId,
  initialFillMemberId,
  onClearInitialFormId,
  returnToMemberName,
  onReturnToMemberProfile,
}) => {
  const forms = useMemo(
    () =>
      propForms && propForms.length > 0 ? propForms : DEFAULT_CHURCH_FORMS,
    [propForms]
  );

  const activeMembers = useMemo(
    () => members.filter(m => !m.isArchived),
    [members]
  );

  // Merge default + custom categories
  const availableCategories = useMemo(() => {
    const defaults = DEFAULT_FORM_CATEGORIES.filter(
      c => !deletedDefaultFormCategories.includes(c)
    );
    const merged = Array.from(new Set([...defaults, ...customFormCategories]));
    return merged.length > 0 ? merged : ['General'];
  }, [customFormCategories, deletedDefaultFormCategories]);

  // Workspace Mode
  const [workspaceView, setWorkspaceView] = useState<FormWorkspaceView>('LIST');
  const [activeFormId, setActiveFormId] = useState<string | null>(null);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(
    null
  );

  // Top Header Search & Filter Icon Popover (#25, #26)
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'ACTIVE' | 'DRAFT' | 'CLOSED'
  >('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [showFilterPopover, setShowFilterPopover] = useState(false);
  const filterPopoverRef = useRef<HTMLDivElement>(null);

  // Copy Link & QR Code Modal State (#27, #29, #30)
  const [copiedFormId, setCopiedFormId] = useState<string | null>(null);
  const [qrModalForm, setQrModalForm] = useState<ChurchFormItem | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Delete Confirmation Modals
  const [confirmDeleteForm, setConfirmDeleteForm] =
    useState<ChurchFormItem | null>(null);
  const [confirmDeleteSubmission, setConfirmDeleteSubmission] = useState<{
    formId: string;
    submission: ChurchFormSubmission;
  } | null>(null);
  const [confirmDeleteFieldId, setConfirmDeleteFieldId] = useState<
    string | null
  >(null);
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState<
    string | null
  >(null);

  // Form Builder State
  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  const [builderTitle, setBuilderTitle] = useState('');
  const [builderCategory, setBuilderCategory] = useState('Registration');
  const [builderAllowAnonymous, setBuilderAllowAnonymous] = useState(true);
  const [builderFields, setBuilderFields] = useState<ChurchFormField[]>([]);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [draggedFieldIndex, setDraggedFieldIndex] = useState<number | null>(
    null
  );

  // Compact Category Manager Popover in Builder (#35)
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [editingCategoryName, setEditingCategoryName] = useState<string | null>(
    null
  );
  const [editingCategoryValue, setEditingCategoryValue] = useState('');
  const categoryManagerRef = useRef<HTMLDivElement>(null);

  // Add Field Selectors in Builder (#34, #36)
  const [selectedProfileOption, setSelectedProfileOption] =
    useState<string>('FULL_NAME');
  const [selectedCustomType, setSelectedCustomType] =
    useState<ChurchFormFieldType>('SHORT_TEXT');

  // Fill Form State (#31, #32)
  const [editingSubmissionId, setEditingSubmissionId] = useState<string | null>(
    null
  );
  const [fillMemberId, setFillMemberId] = useState<string>('');
  const [fillMemberSearch, setFillMemberSearch] = useState('');
  const [showMemberSuggestions, setShowMemberSuggestions] = useState(false);
  const [fillAnswers, setFillAnswers] = useState<
    Record<string, string | string[]>
  >({});
  const [fillSuccessMessage, setFillSuccessMessage] = useState<string | null>(
    null
  );
  const memberLookupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialFormId) {
      const targetForm = forms.find(f => f.id === initialFormId) || forms[0];
      if (targetForm) {
        setActiveFormId(targetForm.id);
        setWorkspaceView('FILL');
        if (initialFillMemberId) {
          const targetMem = members.find(m => m.id === initialFillMemberId);
          if (targetMem) {
            setFillMemberId(targetMem.id);
            setFillMemberSearch(targetMem.name);
            const prefilled: Record<string, string | string[]> = {};
            targetForm.fields.forEach(f => {
              if (f.kind === 'PROFILE' && f.profileFieldKey === 'FULL_NAME') {
                prefilled[f.id] = targetMem.name || '';
              } else if (
                f.kind === 'PROFILE' &&
                f.profileFieldKey === 'MOBILE_PHONE'
              ) {
                prefilled[f.id] = targetMem.mobile || '';
              } else if (
                f.kind === 'PROFILE' &&
                f.profileFieldKey === 'EMAIL'
              ) {
                prefilled[f.id] = targetMem.email || '';
              }
            });
            setFillAnswers(prefilled);
          }
        }
      }
      onClearInitialFormId?.();
    }
  }, [initialFormId, initialFillMemberId]);

  // Close popovers on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        filterPopoverRef.current &&
        !filterPopoverRef.current.contains(target)
      ) {
        setShowFilterPopover(false);
      }
      if (
        categoryManagerRef.current &&
        !categoryManagerRef.current.contains(target)
      ) {
        setShowCategoryManager(false);
      }
      if (
        memberLookupRef.current &&
        !memberLookupRef.current.contains(target)
      ) {
        setShowMemberSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Generate QR Code Data URL when qrModalForm opens
  useEffect(() => {
    if (!qrModalForm) {
      setQrDataUrl('');
      return;
    }
    const shareUrl = `${window.location.origin}/?form=${qrModalForm.id}`;
    QRCode.toDataURL(shareUrl, {
      width: 280,
      margin: 2,
      color: {
        dark: '#14281D',
        light: '#FFFFFF',
      },
    })
      .then(url => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [qrModalForm]);

  const activeForm = useMemo(
    () => forms.find(f => f.id === activeFormId) || null,
    [forms, activeFormId]
  );

  const activeSubmission = useMemo(() => {
    if (!activeForm || !activeSubmissionId) return null;
    return (
      activeForm.submissions.find(s => s.id === activeSubmissionId) || null
    );
  }, [activeForm, activeSubmissionId]);

  const filteredForms = useMemo(() => {
    return forms.filter(form => {
      if (statusFilter !== 'ALL' && form.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && form.category !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          form.title.toLowerCase().includes(q) ||
          form.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [forms, statusFilter, categoryFilter, searchQuery]);

  const handleCopyShareLink = (form: ChurchFormItem) => {
    const shareUrl = `${window.location.origin}/?form=${form.id}`;
    navigator.clipboard?.writeText(shareUrl);
    setCopiedFormId(form.id);
    setTimeout(() => setCopiedFormId(null), 2000);
  };

  const handleDownloadQrCode = () => {
    if (!qrDataUrl || !qrModalForm) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `${qrModalForm.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}-qr.png`;
    a.click();
  };

  // Category Management Handlers
  const handleAddCategory = () => {
    const trimmed = newCategoryInput.trim();
    if (!trimmed) return;
    if (!availableCategories.includes(trimmed)) {
      const nextCustom = [...customFormCategories, trimmed];
      onSaveFormCategories?.(nextCustom, deletedDefaultFormCategories);
    }
    setBuilderCategory(trimmed);
    setNewCategoryInput('');
  };

  const handleRenameCategory = (oldName: string) => {
    const trimmed = editingCategoryValue.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingCategoryName(null);
      return;
    }
    const isDefault = DEFAULT_FORM_CATEGORIES.includes(oldName);
    const nextDeleted = isDefault
      ? Array.from(new Set([...deletedDefaultFormCategories, oldName]))
      : deletedDefaultFormCategories;
    const nextCustom = isDefault
      ? Array.from(new Set([...customFormCategories, trimmed]))
      : customFormCategories.map(c => (c === oldName ? trimmed : c));

    onSaveFormCategories?.(nextCustom, nextDeleted);
    if (builderCategory === oldName) setBuilderCategory(trimmed);
    const updatedForms = forms.map(f =>
      f.category === oldName ? { ...f, category: trimmed } : f
    );
    onSaveForms(updatedForms);
    setEditingCategoryName(null);
  };

  const handleConfirmDeleteCategoryAction = () => {
    if (!confirmDeleteCategory) return;
    const cat = confirmDeleteCategory;
    const isDefault = DEFAULT_FORM_CATEGORIES.includes(cat);
    const nextDeleted = isDefault
      ? Array.from(new Set([...deletedDefaultFormCategories, cat]))
      : deletedDefaultFormCategories;
    const nextCustom = customFormCategories.filter(c => c !== cat);

    onSaveFormCategories?.(nextCustom, nextDeleted);
    if (builderCategory === cat) {
      setBuilderCategory('General');
    }
    setConfirmDeleteCategory(null);
  };

  // Builder Helpers
  const openCreateFormBuilder = () => {
    setEditingFormId(null);
    setBuilderTitle('');
    setBuilderCategory(availableCategories[0] || 'Registration');
    setBuilderAllowAnonymous(true);
    setBuilderFields([
      {
        id: `fld_${Date.now()}_1`,
        label: 'Full Name',
        kind: 'PROFILE',
        profileFieldKey: 'FULL_NAME',
        fieldType: 'SHORT_TEXT',
        required: true,
        placeholder: 'Enter your full name',
      },
      {
        id: `fld_${Date.now()}_2`,
        label: 'Mobile Phone',
        kind: 'PROFILE',
        profileFieldKey: 'MOBILE_PHONE',
        fieldType: 'PHONE',
        required: true,
        placeholder: '98765 43210',
      },
    ]);
    setEditingFieldId(null);
    setWorkspaceView('BUILDER');
  };

  const openEditFormBuilder = (form: ChurchFormItem) => {
    setEditingFormId(form.id);
    setBuilderTitle(form.title);
    setBuilderCategory(form.category);
    setBuilderAllowAnonymous(Boolean(form.allowAnonymous));
    setBuilderFields(form.fields.map(f => ({ ...f })));
    setEditingFieldId(null);
    setWorkspaceView('BUILDER');
  };

  const handleAddProfileFieldToBuilder = () => {
    if (selectedProfileOption.startsWith('CUSTOM_MEMBER:')) {
      const customId = selectedProfileOption.replace('CUSTOM_MEMBER:', '');
      const customDef = customMemberFields.find(c => c.id === customId);
      if (!customDef) return;
      const mappedType: ChurchFormFieldType =
        customDef.type === 'DATE'
          ? 'DATE'
          : customDef.type === 'NUMBER'
          ? 'NUMBER'
          : customDef.type === 'DROPDOWN'
          ? 'DROPDOWN'
          : customDef.type === 'CHECKBOX'
          ? 'YES_NO'
          : 'SHORT_TEXT';
      const newField: ChurchFormField = {
        id: `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        label: customDef.name,
        kind: 'PROFILE',
        customMemberFieldId: customDef.id,
        fieldType: mappedType,
        required: false,
        options:
          customDef.type === 'DROPDOWN'
            ? customDef.options || ['Option 1', 'Option 2']
            : customDef.type === 'CHECKBOX'
            ? ['Yes', 'No']
            : undefined,
      };
      setBuilderFields(prev => [...prev, newField]);
      return;
    }

    const def = PROFILE_FIELD_DEFINITIONS.find(
      d => d.key === (selectedProfileOption as ChurchFormProfileFieldKey)
    );
    if (!def) return;
    const newField: ChurchFormField = {
      id: `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: def.label,
      kind: 'PROFILE',
      profileFieldKey: def.key,
      fieldType: def.defaultType,
      required: def.key === 'FULL_NAME' || def.key === 'MOBILE_PHONE',
      options: def.options ? [...def.options] : undefined,
    };
    setBuilderFields(prev => [...prev, newField]);
  };

  // 1-Click Add All Member Directory Fields
  const handleAddAllDirectoryFields = () => {
    const nextFields = [...builderFields];
    PROFILE_FIELD_DEFINITIONS.forEach(def => {
      if (def.key === 'FIRST_NAME' || def.key === 'LAST_NAME') return;
      const alreadyExists = nextFields.some(
        f => f.kind === 'PROFILE' && f.profileFieldKey === def.key
      );
      if (!alreadyExists) {
        nextFields.push({
          id: `fld_${Date.now()}_${def.key}_${Math.random().toString(36).slice(2, 5)}`,
          label: def.label,
          kind: 'PROFILE',
          profileFieldKey: def.key,
          fieldType: def.defaultType,
          required: def.key === 'FULL_NAME' || def.key === 'MOBILE_PHONE',
          options: def.options ? [...def.options] : undefined,
        });
      }
    });

    customMemberFields.forEach(customDef => {
      const alreadyExists = nextFields.some(
        f => f.kind === 'PROFILE' && f.customMemberFieldId === customDef.id
      );
      if (!alreadyExists) {
        const mappedType: ChurchFormFieldType =
          customDef.type === 'DATE'
            ? 'DATE'
            : customDef.type === 'NUMBER'
            ? 'NUMBER'
            : customDef.type === 'DROPDOWN'
            ? 'DROPDOWN'
            : customDef.type === 'CHECKBOX'
            ? 'YES_NO'
            : 'SHORT_TEXT';
        nextFields.push({
          id: `fld_${Date.now()}_${customDef.id}`,
          label: customDef.name,
          kind: 'PROFILE',
          customMemberFieldId: customDef.id,
          fieldType: mappedType,
          required: false,
          options:
            customDef.type === 'DROPDOWN'
              ? customDef.options || ['Option 1', 'Option 2']
              : customDef.type === 'CHECKBOX'
              ? ['Yes', 'No']
              : undefined,
        });
      }
    });

    setBuilderFields(nextFields);
  };

  const handleAddCustomFieldToBuilder = () => {
    const meta = CUSTOM_FIELD_TYPE_LABELS.find(
      t => t.type === selectedCustomType
    );
    const needsOptions =
      selectedCustomType === 'SINGLE_CHOICE' ||
      selectedCustomType === 'MULTIPLE_CHOICE' ||
      selectedCustomType === 'CHECKBOX' ||
      selectedCustomType === 'DROPDOWN';

    const newField: ChurchFormField = {
      id: `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: meta ? `${meta.label} Question` : 'Custom Question',
      kind: 'CUSTOM',
      fieldType: selectedCustomType,
      required: false,
      options: needsOptions
        ? ['Option 1', 'Option 2']
        : selectedCustomType === 'YES_NO'
        ? ['Yes', 'No']
        : undefined,
    };
    setBuilderFields(prev => [...prev, newField]);
    setEditingFieldId(newField.id);
  };

  const handleSaveBuilderForm = () => {
    if (!builderTitle.trim() || builderFields.length === 0) return;
    if (editingFormId) {
      const updated = forms.map(f =>
        f.id === editingFormId
          ? {
              ...f,
              title: builderTitle.trim(),
              category: builderCategory,
              allowAnonymous: builderAllowAnonymous,
              fields: builderFields,
            }
          : f
      );
      onSaveForms(updated);
    } else {
      const newForm: ChurchFormItem = {
        id: `form_${Date.now()}`,
        title: builderTitle.trim(),
        category: builderCategory,
        status: 'ACTIVE',
        allowAnonymous: builderAllowAnonymous,
        autoUpdateMemberProfile: true,
        fields: builderFields,
        submissions: [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      onSaveForms([newForm, ...forms]);
    }
    setWorkspaceView('LIST');
  };

  // Fill Form Helpers
  const openFillFormWorkspace = (
    form: ChurchFormItem,
    existingSubmission?: ChurchFormSubmission
  ) => {
    setActiveFormId(form.id);
    setShowMemberSuggestions(false);
    if (existingSubmission) {
      setEditingSubmissionId(existingSubmission.id);
      setFillMemberId(existingSubmission.linkedMemberId || '');
      setFillMemberSearch(existingSubmission.respondentName || '');
      setFillAnswers({ ...existingSubmission.answers });
    } else {
      setEditingSubmissionId(null);
      setFillMemberId('');
      setFillMemberSearch('');
      const initial: Record<string, string | string[]> = {};
      form.fields.forEach(f => {
        initial[f.id] =
          f.fieldType === 'MULTIPLE_CHOICE' || f.fieldType === 'CHECKBOX'
            ? []
            : '';
      });
      setFillAnswers(initial);
    }
    setFillSuccessMessage(null);
    setWorkspaceView('FILL');
  };

  const handleSelectMemberForFill = (member: Member | null) => {
    if (!activeForm) return;
    if (!member) {
      setFillMemberId('');
      setShowMemberSuggestions(false);
      return;
    }
    setFillMemberId(member.id);
    setFillMemberSearch(member.name);
    setShowMemberSuggestions(false);

    const nextAnswers: Record<string, string | string[]> = { ...fillAnswers };
    activeForm.fields.forEach(f => {
      if (f.kind === 'PROFILE') {
        if (f.customMemberFieldId && member.customFields) {
          const val = member.customFields[f.customMemberFieldId];
          if (val !== undefined) nextAnswers[f.id] = String(val);
        } else if (f.profileFieldKey) {
          switch (f.profileFieldKey) {
            case 'FULL_NAME':
              nextAnswers[f.id] = member.name || '';
              break;
            case 'FIRST_NAME':
              nextAnswers[f.id] = (member.name || '').split(' ')[0] || '';
              break;
            case 'LAST_NAME':
              nextAnswers[f.id] =
                (member.name || '').split(' ').slice(1).join(' ') || '';
              break;
            case 'MOBILE_PHONE':
              nextAnswers[f.id] = formatPhoneInput(member.mobile || '');
              break;
            case 'EMAIL':
              nextAnswers[f.id] = member.email || '';
              break;
            case 'GENDER':
              nextAnswers[f.id] =
                member.gender === 'MALE'
                  ? 'Male'
                  : member.gender === 'FEMALE'
                  ? 'Female'
                  : '';
              break;
            case 'DATE_OF_BIRTH':
              nextAnswers[f.id] = member.dateOfBirth || '';
              break;
            case 'MARITAL_STATUS':
              nextAnswers[f.id] =
                member.maritalStatus === 'MARRIED'
                  ? 'Married'
                  : member.maritalStatus === 'SINGLE'
                  ? 'Single'
                  : member.maritalStatus === 'WIDOWED'
                  ? 'Widowed'
                  : '';
              break;
            case 'ANNIVERSARY_DATE':
              nextAnswers[f.id] = member.anniversaryDate || '';
              break;
            case 'FAMILY_NAME':
              nextAnswers[f.id] = member.familyName || '';
              break;
            case 'FAMILY_ROLE':
              nextAnswers[f.id] = member.familyRole
                ? member.familyRole.charAt(0) +
                  member.familyRole.slice(1).toLowerCase()
                : '';
              break;
            case 'ADDRESS':
              nextAnswers[f.id] = member.address || '';
              break;
            case 'CITY':
              nextAnswers[f.id] = member.city || '';
              break;
            case 'OCCUPATION':
              nextAnswers[f.id] = member.occupation || '';
              break;
            case 'CHURCH_TITLE':
              nextAnswers[f.id] =
                member.churchTitle || member.churchTitles?.[0] || '';
              break;
            case 'BAPTIZED':
              nextAnswers[f.id] =
                member.isBaptized === true
                  ? 'Yes'
                  : member.isBaptized === false
                  ? 'No'
                  : '';
              break;
          }
        }
      }
    });
    setFillAnswers(nextAnswers);
  };

  // Apply approved submission fields to Member Directory
  const applySubmissionToDirectory = async (
    form: ChurchFormItem,
    submission: ChurchFormSubmission
  ) => {
    const answers = submission.answers;
    let resolvedName = submission.respondentName;
    let resolvedPhone = submission.respondentPhone || '';
    let resolvedEmail = submission.respondentEmail || '';
    let firstName = '';
    let lastName = '';

    const existingMember = submission.linkedMemberId
      ? members.find(m => m.id === submission.linkedMemberId)
      : undefined;

    const patch: Partial<Member> = {};
    const customPatch: Record<string, any> = {
      ...(existingMember?.customFields || {}),
    };

    form.fields.forEach(field => {
      const rawVal = answers[field.id];
      const strVal = Array.isArray(rawVal)
        ? rawVal.join(', ')
        : (rawVal || '').trim();
      if (!strVal) return;

      if (field.kind === 'PROFILE') {
        if (field.customMemberFieldId) {
          customPatch[field.customMemberFieldId] = strVal;
        } else if (field.profileFieldKey) {
          switch (field.profileFieldKey) {
            case 'FULL_NAME':
              resolvedName = strVal;
              patch.name = strVal;
              break;
            case 'FIRST_NAME':
              firstName = strVal;
              break;
            case 'LAST_NAME':
              lastName = strVal;
              break;
            case 'MOBILE_PHONE':
              resolvedPhone = formatPhoneInput(strVal);
              patch.mobile = resolvedPhone;
              break;
            case 'EMAIL':
              resolvedEmail = strVal;
              patch.email = strVal;
              break;
            case 'GENDER':
              if (strVal.toLowerCase() === 'male') patch.gender = 'MALE';
              else if (strVal.toLowerCase() === 'female') {
                patch.gender = 'FEMALE';
              }
              break;
            case 'DATE_OF_BIRTH':
              patch.dateOfBirth = strVal;
              break;
            case 'MARITAL_STATUS':
              if (strVal.toLowerCase() === 'married') {
                patch.maritalStatus = 'MARRIED';
              } else if (strVal.toLowerCase() === 'single') {
                patch.maritalStatus = 'SINGLE';
              } else if (strVal.toLowerCase() === 'widowed') {
                patch.maritalStatus = 'WIDOWED';
              }
              break;
            case 'ANNIVERSARY_DATE':
              patch.anniversaryDate = strVal;
              break;
            case 'FAMILY_NAME':
              patch.familyName = strVal;
              break;
            case 'FAMILY_ROLE': {
              const u = strVal.toUpperCase();
              if (['HEAD', 'SPOUSE', 'CHILD', 'PARENT', 'OTHER'].includes(u)) {
                patch.familyRole = u as Member['familyRole'];
              }
              break;
            }
            case 'ADDRESS':
              patch.address = strVal;
              break;
            case 'CITY':
              patch.city = strVal;
              break;
            case 'OCCUPATION':
              patch.occupation = strVal;
              break;
            case 'CHURCH_TITLE':
              patch.churchTitle = strVal;
              patch.churchTitles = Array.from(
                new Set([
                  ...(existingMember?.churchTitles || []),
                  strVal,
                ].filter(Boolean))
              );
              break;
            case 'BAPTIZED':
              patch.isBaptized = strVal.toLowerCase() === 'yes';
              break;
          }
        }
      }
    });

    if (!patch.name && (firstName || lastName)) {
      resolvedName = `${firstName} ${lastName}`.trim();
      patch.name = resolvedName;
    }

    const normalizedPhone = resolvedPhone.replace(/\D/g, '').slice(-10);
    const matchedDirectoryMember =
      existingMember ||
      activeMembers.find(m => {
        const mPhone = (m.mobile || '').replace(/\D/g, '').slice(-10);
        if (normalizedPhone && mPhone && normalizedPhone === mPhone) {
          return true;
        }
        return (
          resolvedName &&
          resolvedName !== 'Anonymous' &&
          m.name.trim().toLowerCase() === resolvedName.trim().toLowerCase()
        );
      });

    let finalMemberId = matchedDirectoryMember?.id || submission.linkedMemberId;
    if (matchedDirectoryMember && onUpdateMember) {
      await onUpdateMember({
        ...matchedDirectoryMember,
        ...patch,
        name: patch.name || matchedDirectoryMember.name,
        customFields: {
          ...(matchedDirectoryMember.customFields || {}),
          ...customPatch,
        },
      });
    } else if (onAddMember && resolvedName && resolvedName !== 'Anonymous') {
      finalMemberId = `mem_${Date.now()}`;
      const newMember: Member = {
        id: finalMemberId,
        name: resolvedName,
        mobile: resolvedPhone,
        email: resolvedEmail,
        joinDate: new Date().toISOString().slice(0, 10),
        ...patch,
        customFields: customPatch,
      };
      await onAddMember(newMember);
    }

    const updatedForms = forms.map(f =>
      f.id === form.id
        ? {
            ...f,
            submissions: f.submissions.map(s =>
              s.id === submission.id
                ? {
                    ...s,
                    linkedMemberId: finalMemberId,
                    syncedToProfile: true,
                    approvalStatus: 'APPROVED' as const,
                  }
                : s
            ),
          }
        : f
    );
    onSaveForms(updatedForms);
  };

  const handleSubmitFilledForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeForm) return;

    for (const field of activeForm.fields) {
      if (field.required) {
        const val = fillAnswers[field.id];
        const isEmpty = Array.isArray(val) ? val.length === 0 : !val?.trim();
        if (isEmpty) return;
      }
    }

    const selectedMember = activeMembers.find(m => m.id === fillMemberId);
    let respondentName =
      selectedMember?.name || fillMemberSearch.trim() || 'Anonymous';
    let respondentPhone = selectedMember?.mobile || '';
    let respondentEmail = selectedMember?.email || '';

    activeForm.fields.forEach(field => {
      const rawVal = fillAnswers[field.id];
      const strVal = Array.isArray(rawVal)
        ? rawVal.join(', ')
        : (rawVal || '').trim();
      if (!strVal) return;
      if (field.profileFieldKey === 'FULL_NAME') respondentName = strVal;
      if (field.profileFieldKey === 'MOBILE_PHONE') {
        respondentPhone = formatPhoneInput(strVal);
      }
      if (field.profileFieldKey === 'EMAIL') respondentEmail = strVal;
    });

    const hasProfileFields = activeForm.fields.some(f => f.kind === 'PROFILE');

    if (editingSubmissionId) {
      const updatedForms = forms.map(f =>
        f.id === activeForm.id
          ? {
              ...f,
              submissions: f.submissions.map(s =>
                s.id === editingSubmissionId
                  ? {
                      ...s,
                      respondentName,
                      respondentPhone: respondentPhone || undefined,
                      respondentEmail: respondentEmail || undefined,
                      linkedMemberId: fillMemberId || undefined,
                      answers: { ...fillAnswers },
                    }
                  : s
              ),
            }
          : f
      );
      onSaveForms(updatedForms);
      setActiveSubmissionId(editingSubmissionId);
      setEditingSubmissionId(null);
      setWorkspaceView('SUBMISSION_OVERVIEW');
      return;
    }

    const newSubmission: ChurchFormSubmission = {
      id: `sub_${Date.now()}`,
      formId: activeForm.id,
      submittedAt: new Date().toISOString().slice(0, 10),
      respondentName,
      respondentPhone: respondentPhone || undefined,
      respondentEmail: respondentEmail || undefined,
      linkedMemberId: fillMemberId || undefined,
      syncedToProfile: false,
      approvalStatus: hasProfileFields ? 'PENDING' : 'APPROVED',
      answers: { ...fillAnswers },
    };

    const updatedForms = forms.map(f =>
      f.id === activeForm.id
        ? { ...f, submissions: [newSubmission, ...f.submissions] }
        : f
    );
    onSaveForms(updatedForms);
    setFillSuccessMessage(
      hasProfileFields
        ? 'Response submitted for admin review before updating the Member Directory.'
        : 'Response recorded.'
    );
  };

  const handleToggleFormStatus = (
    form: ChurchFormItem,
    nextStatus: 'ACTIVE' | 'DRAFT' | 'CLOSED'
  ) => {
    const updated = forms.map(f =>
      f.id === form.id ? { ...f, status: nextStatus } : f
    );
    onSaveForms(updated);
  };

  const handleConfirmedDeleteForm = () => {
    if (!confirmDeleteForm) return;
    const next = forms.filter(f => f.id !== confirmDeleteForm.id);
    onSaveForms(next);
    setConfirmDeleteForm(null);
    if (activeFormId === confirmDeleteForm.id) {
      setWorkspaceView('LIST');
      setActiveFormId(null);
    }
  };

  const handleConfirmedDeleteSubmission = () => {
    if (!confirmDeleteSubmission) return;
    const { formId, submission } = confirmDeleteSubmission;
    const updated = forms.map(f =>
      f.id === formId
        ? {
            ...f,
            submissions: f.submissions.filter(s => s.id !== submission.id),
          }
        : f
    );
    onSaveForms(updated);
    setConfirmDeleteSubmission(null);
    if (activeSubmissionId === submission.id) {
      setActiveSubmissionId(null);
      setWorkspaceView('FORM_OVERVIEW');
    }
  };

  const handleConfirmedDeleteField = () => {
    if (!confirmDeleteFieldId) return;
    setBuilderFields(prev => prev.filter(f => f.id !== confirmDeleteFieldId));
    if (editingFieldId === confirmDeleteFieldId) {
      setEditingFieldId(null);
    }
    setConfirmDeleteFieldId(null);
  };

  // 6-Dot Drag-and-Drop Reorder Handlers
  const handleDragStartField = (index: number) => {
    setDraggedFieldIndex(index);
  };

  const handleDragOverField = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedFieldIndex === null || draggedFieldIndex === targetIndex) return;
    const updated = [...builderFields];
    const [moved] = updated.splice(draggedFieldIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setBuilderFields(updated);
    setDraggedFieldIndex(targetIndex);
  };

  const handleDragEndField = () => {
    setDraggedFieldIndex(null);
  };

  const renderStatusBadge = (status: 'ACTIVE' | 'DRAFT' | 'CLOSED') => {
    if (status === 'ACTIVE') {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0">
          Active
        </span>
      );
    }
    if (status === 'CLOSED') {
      return (
        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 shrink-0">
          Closed
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 shrink-0">
        Draft
      </span>
    );
  };

  // Options for CustomSelect in Builder (#34, #36)
  const profileFieldSelectOptions = useMemo(() => {
    const standardOpts = PROFILE_FIELD_DEFINITIONS.map(def => ({
      value: def.key,
      label: def.label,
    }));
    const customOpts = customMemberFields.map(cf => ({
      value: `CUSTOM_MEMBER:${cf.id}`,
      label: `${cf.name} (Custom)`,
    }));
    return [...standardOpts, ...customOpts];
  }, [customMemberFields]);

  const customFieldTypeSelectOptions = useMemo(
    () =>
      CUSTOM_FIELD_TYPE_LABELS.map(item => ({
        value: item.type,
        label: item.label,
      })),
    []
  );

  // =========================================================================
  //SHARED PORTAL MODALS (Full-Screen Blackout per #30)
  // =========================================================================
  const renderSharedModals = () => {
    if (typeof document === 'undefined') return null;
    return createPortal(
      <>
        {/* QR CODE SHARE MODAL (#27, #29, #30) */}
        {qrModalForm && (
          <div className="fixed inset-0 z-[230] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 max-w-sm w-full p-5 shadow-2xl space-y-4 text-center">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-velaza-900 dark:text-white truncate">
                  {qrModalForm.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setQrModalForm(null)}
                  className="p-1.5 rounded-xl text-velaza-500 hover:bg-velaza-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex justify-center py-2">
                {qrDataUrl ? (
                  <div className="p-3 rounded-2xl bg-white border border-velaza-200 shadow-xs">
                    <img
                      src={qrDataUrl}
                      alt={qrModalForm.title}
                      className="w-52 h-52 object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-52 h-52 rounded-2xl bg-velaza-50 dark:bg-neutral-800 flex items-center justify-center text-xs text-velaza-400">
                    Generating QR...
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyShareLink(qrModalForm)}
                  className="py-2.5 px-3 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800/60 text-xs font-bold text-velaza-800 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 hover:bg-velaza-100 cursor-pointer"
                >
                  {copiedFormId === qrModalForm.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadQrCode}
                  className="py-2.5 px-3 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download QR</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETE FORM CONFIRMATION MODAL */}
        {confirmDeleteForm && (
          <div className="fixed inset-0 z-[230] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 max-w-sm w-full p-5 shadow-2xl space-y-4">
              <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                Are you sure you want to delete "{confirmDeleteForm.title}"?
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteForm(null)}
                  className="py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmedDeleteForm}
                  className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETE SUBMISSION CONFIRMATION MODAL */}
        {confirmDeleteSubmission && (
          <div className="fixed inset-0 z-[230] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 max-w-sm w-full p-5 shadow-2xl space-y-4">
              <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                Are you sure you want to delete this response from{' '}
                {confirmDeleteSubmission.submission.respondentName}?
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteSubmission(null)}
                  className="py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmedDeleteSubmission}
                  className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETE FIELD CONFIRMATION MODAL */}
        {confirmDeleteFieldId && (
          <div className="fixed inset-0 z-[230] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 max-w-sm w-full p-5 shadow-2xl space-y-4">
              <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                Are you sure you want to delete this form field?
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteFieldId(null)}
                  className="py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmedDeleteField}
                  className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DELETE CATEGORY CONFIRMATION MODAL */}
        {confirmDeleteCategory && (
          <div className="fixed inset-0 z-[230] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 max-w-sm w-full p-5 shadow-2xl space-y-4">
              <h3 className="text-base font-bold text-velaza-900 dark:text-white">
                Are you sure you want to delete category "{confirmDeleteCategory}"?
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteCategory(null)}
                  className="py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteCategoryAction}
                  className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </>,
      document.body
    );
  };

  // =========================================================================
  // WORKSPACE 1: FORM BUILDER (Compact Category + CustomSelect + 6-Dot Drag)
  // =========================================================================
  if (workspaceView === 'BUILDER') {
    return (
      <div className="space-y-4 pb-24">
        {renderSharedModals()}

        {/* Standalone Back Button */}
        <div>
          <button
            type="button"
            onClick={() => setWorkspaceView('LIST')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Forms</span>
          </button>
        </div>

        {/* Two-Column Form Builder Workspace: Left = Settings & Field Adders, Right = Form Fields */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-4">
        {/* Separated Card 1: Form Identity & Compact Category Selector (#35) */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                FORM DETAILS
              </p>
              <h2 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white leading-tight">
                {editingFormId ? 'Edit Form' : 'New Form'}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-6">
              <label className="block text-xs font-bold text-velaza-700 dark:text-slate-300 mb-1">
                Form Title *
              </label>
              <input
                type="text"
                value={builderTitle}
                onChange={e => setBuilderTitle(e.target.value)}
                placeholder="e.g., Youth Camp Registration"
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800/60 text-sm text-velaza-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Compact Category Dropdown + Small Manage Popover (#35) */}
            <div className="sm:col-span-4 relative" ref={categoryManagerRef}>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-velaza-700 dark:text-slate-300">
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => setShowCategoryManager(prev => !prev)}
                  className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                >
                  <Tag className="w-3 h-3" />
                  <span>Manage</span>
                </button>
              </div>
              <CustomSelect
                value={builderCategory}
                onChange={setBuilderCategory}
                options={availableCategories.map(c => ({
                  value: c,
                  label: c,
                }))}
              />

              {showCategoryManager && (
                <div className="absolute left-0 top-full mt-1.5 z-40 w-64 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-2xl p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newCategoryInput}
                      onChange={e => setNewCategoryInput(e.target.value)}
                      placeholder="New category..."
                      className="flex-1 px-2.5 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800/60 text-xs text-velaza-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="w-8 h-8 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {availableCategories.map(cat => (
                      <div
                        key={cat}
                        className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60"
                      >
                        {editingCategoryName === cat ? (
                          <div className="flex items-center gap-1 flex-1">
                            <input
                              type="text"
                              value={editingCategoryValue}
                              onChange={e =>
                                setEditingCategoryValue(e.target.value)
                              }
                              className="flex-1 px-2 py-1 rounded-lg border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleRenameCategory(cat)}
                              className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="text-xs font-bold text-velaza-800 dark:text-slate-200 truncate">
                              {cat}
                            </span>
                            <ActionMenu
                              items={[
                                {
                                  label: 'Edit',
                                  icon: Edit2,
                                  onClick: () => {
                                    setEditingCategoryName(cat);
                                    setEditingCategoryValue(cat);
                                  },
                                  skipConfirm: true,
                                },
                                {
                                  label: 'Delete',
                                  icon: Trash2,
                                  variant: 'danger',
                                  onClick: () => setConfirmDeleteCategory(cat),
                                  skipConfirm: true,
                                },
                              ]}
                            />
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={() => setBuilderAllowAnonymous(prev => !prev)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-900 dark:text-white"
              >
                <span className="truncate">Anonymous</span>
                {builderAllowAnonymous ? (
                  <Unlock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-velaza-400 shrink-0" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Separated Card 2: App-Native Add Profile Field & Add Form Field Controls (#34, #36) */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              ADD FORM FIELDS
            </h3>
            <button
              type="button"
              onClick={handleAddAllDirectoryFields}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>+ Add All Directory Fields</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {/* Add Profile Field (CustomSelect + Small Plus Button per #36) */}
            <div className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-velaza-900 dark:text-white">
                <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Add Profile Field</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <CustomSelect
                    value={selectedProfileOption}
                    onChange={setSelectedProfileOption}
                    options={profileFieldSelectOptions}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddProfileFieldToBuilder}
                  title="Add Profile Field"
                  className="w-9 h-9 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Add Custom Question Field (CustomSelect + Small Plus Button per #34) */}
            <div className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-velaza-900 dark:text-white">
                <SlidersHorizontal className="w-4 h-4 text-velaza-700 dark:text-slate-300" />
                <span>Add Custom Question</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <CustomSelect
                    value={selectedCustomType}
                    onChange={val =>
                      setSelectedCustomType(val as ChurchFormFieldType)
                    }
                    options={customFieldTypeSelectOptions}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddCustomFieldToBuilder}
                  title="Add Custom Field"
                  className="w-9 h-9 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
          </div>

        {/* Right Column: Form Fields List (6-Dot Drag Handle + 3-Dot ActionMenu) */}
        <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
              FORM FIELDS ({builderFields.length})
            </h3>
          </div>

          <div className="space-y-2.5">
            {builderFields.map((field, idx) => {
              const isEditingThis = editingFieldId === field.id;
              const supportsOptions =
                field.fieldType === 'SINGLE_CHOICE' ||
                field.fieldType === 'MULTIPLE_CHOICE' ||
                field.fieldType === 'CHECKBOX' ||
                field.fieldType === 'DROPDOWN';

              return (
                <div
                  key={field.id}
                  draggable
                  onDragStart={() => handleDragStartField(idx)}
                  onDragOver={e => handleDragOverField(e, idx)}
                  onDragEnd={handleDragEndField}
                  className={`p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border transition-all space-y-3 ${
                    draggedFieldIndex === idx
                      ? 'border-emerald-500 opacity-75'
                      : 'border-velaza-200/80 dark:border-neutral-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className="cursor-grab active:cursor-grabbing p-1 rounded-lg text-velaza-400 hover:text-velaza-700 dark:hover:text-white shrink-0"
                        title="Drag to reorder"
                      >
                        <GripVertical className="w-4 h-4" />
                      </div>

                      <span className="w-6 h-6 rounded-lg bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-[11px] font-bold text-velaza-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                            {field.label}
                          </span>
                          {field.required && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400">
                              Required
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              field.kind === 'PROFILE'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'bg-velaza-200/70 dark:bg-neutral-700 text-velaza-700 dark:text-slate-300'
                            }`}
                          >
                            {field.kind === 'PROFILE'
                              ? 'Profile Field'
                              : field.fieldType.replace('_', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ActionMenu
                      items={[
                        {
                          label: isEditingThis ? 'Close Edit' : 'Edit Field',
                          icon: Edit2,
                          onClick: () =>
                            setEditingFieldId(isEditingThis ? null : field.id),
                          skipConfirm: true,
                        },
                        {
                          label: 'Delete Field',
                          icon: Trash2,
                          variant: 'danger',
                          onClick: () => setConfirmDeleteFieldId(field.id),
                          skipConfirm: true,
                        },
                      ]}
                    />
                  </div>

                  {isEditingThis && (
                    <div className="pt-3 border-t border-velaza-200/70 dark:border-neutral-700 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-velaza-600 dark:text-slate-400 mb-1">
                          Field Label
                        </label>
                        <input
                          type="text"
                          value={field.label}
                          onChange={e =>
                            setBuilderFields(prev =>
                              prev.map(f =>
                                f.id === field.id
                                  ? { ...f, label: e.target.value }
                                  : f
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white"
                        />
                      </div>

                      <div className="flex items-end">
                        <button
                          type="button"
                          onClick={() =>
                            setBuilderFields(prev =>
                              prev.map(f =>
                                f.id === field.id
                                  ? { ...f, required: !f.required }
                                  : f
                              )
                            )
                          }
                          className={`w-full px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                            field.required
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-velaza-600 dark:text-slate-400'
                          }`}
                        >
                          {field.required ? 'Required Field ✓' : 'Optional Field'}
                        </button>
                      </div>

                      {supportsOptions && (
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-velaza-600 dark:text-slate-400 mb-1">
                            Choices (comma separated)
                          </label>
                          <input
                            type="text"
                            value={(field.options || []).join(', ')}
                            onChange={e => {
                              const parsed = e.target.value
                                .split(',')
                                .map(s => s.trim())
                                .filter(Boolean);
                              setBuilderFields(prev =>
                                prev.map(f =>
                                  f.id === field.id
                                    ? { ...f, options: parsed }
                                    : f
                                )
                              );
                            }}
                            placeholder="Option 1, Option 2, Option 3"
                            className="w-full px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs text-velaza-900 dark:text-white"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={handleSaveBuilderForm}
              className="w-full py-3 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors shadow-xs cursor-pointer"
            >
              {editingFormId ? 'Save Form Changes' : 'Save Form'}
            </button>
          </div>
        </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // WORKSPACE 2: FILL FORM (Type-Triggered Member Autocomplete per #31, #32)
  // =========================================================================
  if (workspaceView === 'FILL' && activeForm) {
    const matchingMembers = activeMembers
      .filter(m => {
        if (!fillMemberSearch.trim()) return false;
        const q = fillMemberSearch.toLowerCase();
        return (
          m.name.toLowerCase().includes(q) ||
          (m.mobile || '').toLowerCase().includes(q)
        );
      })
      .slice(0, 8);

    return (
      <div className="space-y-4 pb-24">
        {renderSharedModals()}

        {/* Standalone Back Button(s) */}
        <div className="flex flex-wrap items-center gap-2">
          {returnToMemberName && onReturnToMemberProfile && (
            <button
              type="button"
              onClick={onReturnToMemberProfile}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-2xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to {returnToMemberName}&apos;s Profile</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              setWorkspaceView(
                editingSubmissionId ? 'SUBMISSION_OVERVIEW' : 'LIST'
              )
            }
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              {editingSubmissionId ? 'Back to Submission' : 'Back to Forms'}
            </span>
          </button>
        </div>

        {/* Separated Card 1: Form Header */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white truncate">
                {activeForm.title}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-semibold text-velaza-600 dark:text-slate-400">
                  {activeForm.category}
                </span>
                {renderStatusBadge(activeForm.status)}
              </div>
            </div>
          </div>

          <ActionMenu
            items={[
              {
                label: 'Share QR Code',
                icon: QrCode,
                onClick: () => setQrModalForm(activeForm),
                skipConfirm: true,
              },
              {
                label: 'Copy Form Link',
                icon: Share2,
                onClick: () => handleCopyShareLink(activeForm),
                skipConfirm: true,
              },
            ]}
          />
        </div>

        {/* Separated Card 2: Type-Triggered Member Autocomplete (Does NOT auto-open on focus per #31, #32) */}
        <div
          ref={memberLookupRef}
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-2.5"
        >
          <label className="block text-xs font-bold text-velaza-700 dark:text-slate-300">
            Respondent / Member
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={fillMemberSearch}
              onChange={e => {
                const val = e.target.value;
                setFillMemberSearch(val);
                setFillMemberId('');
                setShowMemberSuggestions(val.trim().length > 0);
              }}
              placeholder="Start typing member name or phone to auto-fill..."
              className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800/60 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            {(fillMemberSearch || showMemberSuggestions) && (
              <button
                type="button"
                onClick={() => {
                  setFillMemberSearch('');
                  setFillMemberId('');
                  setShowMemberSuggestions(false);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-velaza-400 hover:text-velaza-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {showMemberSuggestions && fillMemberSearch.trim().length > 0 && (
              <div className="absolute z-20 left-0 right-0 mt-1.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-xl max-h-56 overflow-y-auto p-1.5 space-y-1">
                <div className="flex items-center justify-between px-2.5 py-1 border-b border-velaza-100 dark:border-neutral-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400">
                    Matching Members
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowMemberSuggestions(false)}
                    className="p-0.5 rounded text-velaza-400 hover:text-velaza-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectMemberForFill(null)}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:bg-velaza-50 dark:hover:bg-neutral-800"
                >
                  Use "{fillMemberSearch.trim()}" as New Visitor
                </button>
                {matchingMembers.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleSelectMemberForFill(m)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left"
                  >
                    <span className="text-xs font-bold text-velaza-900 dark:text-white">
                      {m.name}
                    </span>
                    {m.mobile && (
                      <span className="text-[11px] font-mono text-velaza-500 dark:text-slate-400">
                        {formatPhoneWithDialCode(m.mobile)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Separated Card 3: Form Questions */}
        <form
          onSubmit={handleSubmitFilledForm}
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-4"
        >
          {fillSuccessMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{fillSuccessMessage}</span>
              </div>
              <div className="flex items-center gap-2">
                {returnToMemberName && onReturnToMemberProfile && (
                  <button
                    type="button"
                    onClick={onReturnToMemberProfile}
                    className="px-3 py-1 rounded-lg bg-velaza-800 dark:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Back to {returnToMemberName}&apos;s Profile
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceView('FORM_OVERVIEW');
                  }}
                  className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  View Submissions
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {activeForm.fields.map(field => {
              const currentVal = fillAnswers[field.id] ?? '';
              const isFullSpan = field.fieldType === 'PARAGRAPH';
              return (
                <div
                  key={field.id}
                  className={`p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-800 space-y-2 ${
                    isFullSpan ? 'md:col-span-2' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                      {field.label}
                      {field.required && (
                        <span className="text-rose-500 ml-1">*</span>
                      )}
                    </label>
                    {field.kind === 'PROFILE' && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        Profile Field
                      </span>
                    )}
                  </div>

                  {field.fieldType === 'PARAGRAPH' ? (
                    <textarea
                      rows={3}
                      required={field.required}
                      value={typeof currentVal === 'string' ? currentVal : ''}
                      onChange={e =>
                        setFillAnswers(prev => ({
                          ...prev,
                          [field.id]: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white"
                    />
                  ) : field.fieldType === 'SINGLE_CHOICE' ||
                    field.fieldType === 'YES_NO' ? (
                    <div className="flex flex-wrap gap-2">
                      {(field.options || ['Yes', 'No']).map(opt => {
                        const selected = currentVal === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setFillAnswers(prev => ({
                                ...prev,
                                [field.id]: prev[field.id] === opt ? '' : opt,
                              }))
                            }
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                                : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-slate-300 border-velaza-200 dark:border-neutral-700 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : field.fieldType === 'MULTIPLE_CHOICE' ||
                    field.fieldType === 'CHECKBOX' ? (
                    <div className="flex flex-wrap gap-2">
                      {(field.options || []).map(opt => {
                        const arr = Array.isArray(currentVal) ? currentVal : [];
                        const selected = arr.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              const next = selected
                                ? arr.filter(x => x !== opt)
                                : [...arr, opt];
                              setFillAnswers(prev => ({
                                ...prev,
                                [field.id]: next,
                              }));
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                                : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-slate-300 border-velaza-200 dark:border-neutral-700 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : field.fieldType === 'DROPDOWN' ? (
                    <CustomSelect
                      value={typeof currentVal === 'string' ? currentVal : ''}
                      onChange={val =>
                        setFillAnswers(prev => ({
                          ...prev,
                          [field.id]: val,
                        }))
                      }
                      options={[
                        { value: '', label: 'Select...' },
                        ...(field.options || []).map(opt => ({
                          value: opt,
                          label: opt,
                        })),
                      ]}
                    />
                  ) : field.fieldType === 'DATE' ? (
                    <CustomDatePicker
                      value={typeof currentVal === 'string' ? currentVal : ''}
                      onChange={val =>
                        setFillAnswers(prev => ({
                          ...prev,
                          [field.id]: val,
                        }))
                      }
                      placeholder="DD/MM/YYYY"
                    />
                  ) : field.fieldType === 'PHONE' ? (
                    <input
                      type="tel"
                      required={field.required}
                      value={typeof currentVal === 'string' ? currentVal : ''}
                      onChange={e =>
                        setFillAnswers(prev => ({
                          ...prev,
                          [field.id]: formatPhoneInput(e.target.value),
                        }))
                      }
                      placeholder="98765 43210"
                      className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white font-mono"
                    />
                  ) : (
                    <input
                      type={
                        field.fieldType === 'EMAIL'
                          ? 'email'
                          : field.fieldType === 'NUMBER'
                          ? 'number'
                          : 'text'
                      }
                      required={field.required}
                      value={typeof currentVal === 'string' ? currentVal : ''}
                      onChange={e =>
                        setFillAnswers(prev => ({
                          ...prev,
                          [field.id]: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors shadow-xs cursor-pointer"
            >
              {editingSubmissionId ? 'Save Response Changes' : 'Submit Form'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // =========================================================================
  // WORKSPACE 3: SUBMISSION OVERVIEW (SEPARATED CARDS + ADMIN APPROVAL)
  // =========================================================================
  if (
    workspaceView === 'SUBMISSION_OVERVIEW' &&
    activeForm &&
    activeSubmission
  ) {
    const isPendingApproval = activeSubmission.approvalStatus === 'PENDING';

    return (
      <div className="space-y-4 pb-24">
        {renderSharedModals()}

        {/* Standalone Back Button */}
        <div>
          <button
            type="button"
            onClick={() => setWorkspaceView('FORM_OVERVIEW')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {activeForm.title}</span>
          </button>
        </div>

        {/* Separated Card 1: Respondent Header & Approval Bar */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
                  {activeSubmission.respondentName}
                </h2>
                {isPendingApproval ? (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Pending Admin Approval</span>
                  </span>
                ) : activeSubmission.syncedToProfile ? (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1">
                    <UserCheck className="w-3 h-3" />
                    <span>Approved &amp; Synced to Directory</span>
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-velaza-500 dark:text-slate-400">
                <span>
                  Submitted {formatGlobalDate(activeSubmission.submittedAt)}
                </span>
                {activeSubmission.respondentPhone && (
                  <span className="font-mono">
                    {formatPhoneWithDialCode(activeSubmission.respondentPhone)}
                  </span>
                )}
                {activeSubmission.respondentEmail && (
                  <span>{activeSubmission.respondentEmail}</span>
                )}
              </div>
            </div>

            <ActionMenu
              items={[
                {
                  label: 'Verify & Add to Members',
                  icon: UserCheck,
                  onClick: () =>
                    applySubmissionToDirectory(activeForm, activeSubmission),
                  skipConfirm: true,
                },
                {
                  label: 'Edit Response',
                  icon: Edit2,
                  onClick: () =>
                    openFillFormWorkspace(activeForm, activeSubmission),
                  skipConfirm: true,
                },
                {
                  label: 'Delete Response',
                  icon: Trash2,
                  variant: 'danger',
                  onClick: () =>
                    setConfirmDeleteSubmission({
                      formId: activeForm.id,
                      submission: activeSubmission,
                    }),
                  skipConfirm: true,
                },
              ]}
            />
          </div>

          <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-velaza-600 dark:text-slate-300">
              {activeSubmission.syncedToProfile
                ? 'Verified and linked to the People / Member Directory.'
                : 'Review respondent answers below to verify and add or update them in the Member Directory.'}
            </span>
            <button
              type="button"
              onClick={() =>
                applySubmissionToDirectory(activeForm, activeSubmission)
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                activeSubmission.syncedToProfile
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-2xs'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>
                {activeSubmission.syncedToProfile
                  ? 'Re-Sync to Members'
                  : 'Verify & Add to Members'}
              </span>
            </button>
          </div>
        </div>

        {/* Separated Card 2: Submitted Field Answers */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
            Submitted Answers
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {activeForm.fields.map(field => {
              const raw = activeSubmission.answers[field.id];
              const display = Array.isArray(raw)
                ? raw.join(', ')
                : raw || '—';
              return (
                <div
                  key={field.id}
                  className="p-3 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-800"
                >
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <p className="text-[11px] font-bold text-velaza-500 dark:text-slate-400">
                      {field.label}
                    </p>
                    {field.kind === 'PROFILE' && (
                      <span className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                        Profile
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white break-words">
                    {field.fieldType === 'PHONE' && display !== '—'
                      ? formatPhoneWithDialCode(display)
                      : display}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // WORKSPACE 4: FORM OVERVIEW (Single-Line Header + Share QR in 3-Dot Menu #27, #28)
  // =========================================================================
  if (workspaceView === 'FORM_OVERVIEW' && activeForm) {
    const pendingCount = activeForm.submissions.filter(
      s => s.approvalStatus === 'PENDING'
    ).length;

    return (
      <div className="space-y-4 pb-24">
        {renderSharedModals()}

        {/* Standalone Back Button */}
        <div>
          <button
            type="button"
            onClick={() => setWorkspaceView('LIST')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Forms</span>
          </button>
        </div>

        {/* Separated Card 1: Form Identity & Single-Line Action Bar (#27, #28) */}
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white truncate">
                    {activeForm.title}
                  </h2>
                  {renderStatusBadge(activeForm.status)}
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-velaza-500 dark:text-slate-400 truncate">
                  <span>{activeForm.category}</span>
                  <span>·</span>
                  <span>
                    {activeForm.submissions.length}{' '}
                    {activeForm.submissions.length === 1
                      ? 'submission'
                      : 'submissions'}
                  </span>
                  {pendingCount > 0 && (
                    <>
                      <span>·</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {pendingCount} pending review
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Single-Line Actions: Fill Form + 3-Dot Menu with Share QR Code (#27, #28) */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openFillFormWorkspace(activeForm)}
                className="px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Fill Form</span>
              </button>

              <ActionMenu
                items={[
                  {
                    label: 'Share QR Code',
                    icon: QrCode,
                    onClick: () => setQrModalForm(activeForm),
                    skipConfirm: true,
                  },
                  {
                    label: 'Copy Form Link',
                    icon: Share2,
                    onClick: () => handleCopyShareLink(activeForm),
                    skipConfirm: true,
                  },
                  {
                    label: 'Edit Form',
                    icon: Edit2,
                    onClick: () => openEditFormBuilder(activeForm),
                    skipConfirm: true,
                  },
                  {
                    label:
                      activeForm.status === 'ACTIVE'
                        ? 'Close Form'
                        : 'Set Active',
                    icon: activeForm.status === 'ACTIVE' ? Lock : Unlock,
                    onClick: () =>
                      handleToggleFormStatus(
                        activeForm,
                        activeForm.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE'
                      ),
                    skipConfirm: true,
                  },
                  {
                    label: 'Delete Form',
                    icon: Trash2,
                    variant: 'danger',
                    onClick: () => setConfirmDeleteForm(activeForm),
                    skipConfirm: true,
                  },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Two-Column Form Details: Left = Submissions Queue, Right = Form Fields */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Form Submissions & Admin Approval Queue */}
          <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3 order-2 lg:order-1">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                SUBMISSIONS ({activeForm.submissions.length})
              </h3>
            </div>

            {activeForm.submissions.length === 0 ? (
            <div className="p-8 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 text-center space-y-2">
              <p className="text-xs font-bold text-velaza-500 dark:text-slate-400">
                No submissions received yet.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {activeForm.submissions.map(sub => {
                const isPending = sub.approvalStatus === 'PENDING';
                return (
                  <div
                    key={sub.id}
                    onClick={() => {
                      setActiveSubmissionId(sub.id);
                      setWorkspaceView('SUBMISSION_OVERVIEW');
                    }}
                    className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-800 hover:border-velaza-400 dark:hover:border-neutral-600 transition-all cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white truncate">
                          {sub.respondentName}
                        </span>
                        {isPending ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                            Pending Review
                          </span>
                        ) : sub.syncedToProfile ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            Approved
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-velaza-500 dark:text-slate-400">
                        <span>{formatGlobalDate(sub.submittedAt)}</span>
                        {sub.respondentPhone && (
                          <span className="font-mono">
                            {formatPhoneWithDialCode(sub.respondentPhone)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-2"
                      onClick={e => e.stopPropagation()}
                    >
                      {!sub.syncedToProfile && (
                        <button
                          type="button"
                          onClick={() =>
                            applySubmissionToDirectory(activeForm, sub)
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <UserCheck className="w-3 h-3" />
                          <span>Verify &amp; Add to Members</span>
                        </button>
                      )}
                      <ActionMenu
                        items={[
                          {
                            label: 'View Submission',
                            icon: Eye,
                            onClick: () => {
                              setActiveSubmissionId(sub.id);
                              setWorkspaceView('SUBMISSION_OVERVIEW');
                            },
                            skipConfirm: true,
                          },
                          {
                            label: sub.syncedToProfile
                              ? 'Re-Sync to Members'
                              : 'Verify & Add to Members',
                            icon: UserCheck,
                            onClick: () =>
                              applySubmissionToDirectory(activeForm, sub),
                            skipConfirm: true,
                          },
                          {
                            label: 'Edit Response',
                            icon: Edit2,
                            onClick: () =>
                              openFillFormWorkspace(activeForm, sub),
                            skipConfirm: true,
                          },
                          {
                            label: 'Delete Response',
                            icon: Trash2,
                            variant: 'danger',
                            onClick: () =>
                              setConfirmDeleteSubmission({
                                formId: activeForm.id,
                                submission: sub,
                              }),
                            skipConfirm: true,
                          },
                        ]}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>

          {/* Right Column: Form Fields Summary */}
          <div className="lg:col-span-5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 sm:p-5 shadow-xs space-y-3 order-1 lg:order-2">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                FORM FIELDS ({activeForm.fields.length})
              </h3>
              <button
                type="button"
                onClick={() => openEditFormBuilder(activeForm)}
                className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Edit Fields
              </button>
            </div>
            <div className="space-y-2">
              {activeForm.fields.map((f, i) => (
                <div
                  key={f.id}
                  className="p-2.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-800 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-bold text-velaza-800 dark:text-slate-200 truncate">
                    {i + 1}. {f.label}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                      f.kind === 'PROFILE'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-velaza-200/70 dark:bg-neutral-700 text-velaza-600 dark:text-slate-400'
                    }`}
                  >
                    {f.kind === 'PROFILE' ? 'Profile' : f.fieldType}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // WORKSPACE 5: MAIN FORMS LIST (Unboxed Top Header + Search & Filter Icons #25, #26, #29)
  // =========================================================================
  return (
    <div className="space-y-4 pb-24">
      {renderSharedModals()}

      {/* Clean Unboxed Top Bar matching other pages (#25, #26) */}
      <div className="space-y-2.5">
        <div className="hidden xl:flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {returnToMemberName && onReturnToMemberProfile && (
              <button
                type="button"
                onClick={onReturnToMemberProfile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to {returnToMemberName}</span>
              </button>
            )}
            <h1 className="text-lg sm:text-2xl font-extrabold text-velaza-900 dark:text-white truncate">
              Forms
            </h1>
            <span className="text-xs font-mono font-bold text-velaza-500 dark:text-slate-400">
              ({filteredForms.length})
            </span>
          </div>

          {/* Top-Right Controls: Search Icon Button + Filter Icon Button + Desktop New Form Button (#26) */}
          <PageTopActions includeThreeDotMenu>
            <button
              type="button"
              onClick={() => {
                setIsSearchExpanded(prev => {
                  if (prev) setSearchQuery('');
                  return !prev;
                });
              }}
              title="Search forms"
              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                isSearchExpanded || searchQuery
                  ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                  : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            <div
              className="relative"
              ref={filterPopoverRef}
            >
              <button
                type="button"
                onClick={() => setShowFilterPopover(prev => !prev)}
                title="Filter Forms"
                aria-label="Filter Forms"
                data-mobile-label="Filter Forms"
                className={`h-9 px-3 rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter !== 'ALL' || categoryFilter !== 'ALL'
                    ? 'bg-velaza-800 dark:bg-emerald-600 text-white border-velaza-800 dark:border-emerald-600'
                    : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                <span>Filter</span>
              </button>

              {showFilterPopover && (
                <div className="mt-2 w-full sm:absolute sm:right-0 sm:mt-2 sm:w-64 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 shadow-lg sm:shadow-xl p-3.5 z-30 space-y-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1.5">
                      Status
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['ALL', 'ACTIVE', 'DRAFT', 'CLOSED'] as const).map(
                        st => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                              statusFilter === st
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-700 dark:text-slate-300'
                            }`}
                          >
                            {st === 'ALL' ? 'All' : st}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-slate-400 mb-1.5">
                      Category
                    </p>
                    <CustomSelect
                      value={categoryFilter}
                      onChange={setCategoryFilter}
                      options={[
                        { value: 'ALL', label: 'All Categories' },
                        ...availableCategories.map(c => ({
                          value: c,
                          label: c,
                        })),
                      ]}
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={openCreateFormBuilder}
              title="New Form"
              aria-label="New Form"
              data-mobile-label="New Form"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-colors shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Form</span>
            </button>
          </PageTopActions>
        </div>

        {/* Collapsible Search Bar */}
        {isSearchExpanded && (
          <div className="relative animate-fade-in">
            <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search forms by title or category..."
              className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
      </div>

      {/* Forms Grid (Share QR Code in 3-Dot ActionMenu only per #29) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredForms.map(form => {
          const pendingCount = form.submissions.filter(
            s => s.approvalStatus === 'PENDING'
          ).length;
          return (
            <div
              key={form.id}
              onClick={() => {
                setActiveFormId(form.id);
                setWorkspaceView('FORM_OVERVIEW');
              }}
              className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-4 shadow-xs hover:border-velaza-400 dark:hover:border-neutral-700 transition-all cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-velaza-600 dark:text-slate-400">
                      {form.category}
                    </span>
                    <span className="text-velaza-300 dark:text-neutral-700">
                      ·
                    </span>
                    {renderStatusBadge(form.status)}
                    {pendingCount > 0 && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        {pendingCount} Pending
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-velaza-900 dark:text-white truncate">
                    {form.title}
                  </h3>
                </div>

                <div onClick={e => e.stopPropagation()}>
                  <ActionMenu
                    items={[
                      {
                        label: 'Fill Form',
                        icon: Plus,
                        onClick: () => openFillFormWorkspace(form),
                        skipConfirm: true,
                      },
                      {
                        label: 'Share QR Code',
                        icon: QrCode,
                        onClick: () => setQrModalForm(form),
                        skipConfirm: true,
                      },
                      {
                        label: 'Copy Form Link',
                        icon: Share2,
                        onClick: () => handleCopyShareLink(form),
                        skipConfirm: true,
                      },
                      {
                        label: 'Edit Form',
                        icon: Edit2,
                        onClick: () => openEditFormBuilder(form),
                        skipConfirm: true,
                      },
                      {
                        label:
                          form.status === 'ACTIVE'
                            ? 'Close Form'
                            : 'Set Active',
                        icon: form.status === 'ACTIVE' ? Lock : Unlock,
                        onClick: () =>
                          handleToggleFormStatus(
                            form,
                            form.status === 'ACTIVE' ? 'CLOSED' : 'ACTIVE'
                          ),
                        skipConfirm: true,
                      },
                      {
                        label: 'Delete Form',
                        icon: Trash2,
                        variant: 'danger',
                        onClick: () => setConfirmDeleteForm(form),
                        skipConfirm: true,
                      },
                    ]}
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-xs text-velaza-600 dark:text-slate-400">
                  <span className="font-semibold">
                    {form.fields.length} Fields
                  </span>
                  <span>·</span>
                  <span className="font-bold text-velaza-900 dark:text-white">
                    {form.submissions.length} Submissions
                  </span>
                </div>

                <div
                  className="flex items-center gap-1.5"
                  onClick={e => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => openFillFormWorkspace(form)}
                    className="px-3 py-1.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Fill Form
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile Floating Circular '+' Button */}
      <button
        type="button"
        onClick={openCreateFormBuilder}
        className="sm:hidden fixed bottom-20 right-4 z-30 w-12 h-12 rounded-full bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 text-white shadow-lg flex items-center justify-center transition-transform active:scale-95"
        aria-label="New Form"
      >
        <Plus className="w-6 h-6" />
      </button>
    </div>
  );
};

export default FormsManager;
