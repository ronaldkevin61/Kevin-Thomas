import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Trash2,
  Edit,
  Type,
  Hash,
  AlignLeft,
  CheckSquare,
  ListFilter,
  GitBranch,
  CheckCircle2,
  Calendar,
  Paperclip,
  LayoutList,
  GripVertical,
  BookMarked,
  FolderPlus,
  FileText,
  X,
  ChevronDown,
  ChevronUp,
  MoreHorizontal,
} from 'lucide-react';
import {
  CustomMemberFieldDefinition,
  CustomMemberFieldType,
  DynamicDropdownParentOption,
} from '../types';
import {
  ConfirmArchiveRestoreModal,
  PageTopActions,
} from './BulkActionSystem';
import {
  ClassicColorBadge,
  ClassicCoreButton,
  ClassicEndSlotBadge,
  ClassicIconButton,
  ClassicSelect,
  ClassicSwitch,
  ClassicTagPill,
  ClassicTextArea,
  ClassicToggleGroup,
  ClassicValidatedInput,
  getClassicColorToneForText,
} from './ClassicControls';
import { ClassicDateInput } from './ClassicControls';
import { ClassicDropdownMenu } from './ClassicControls';
import { formatAppDate } from '../constants';
import {
  ClassicEmptyState,
  ClassicMobileFab,
} from './ClassicControls';

export interface FieldTypeMetadata {
  type: CustomMemberFieldType;
  label: string;
  description: string;
  icon: React.ElementType;
  badgeColor: string;
}

export const AVAILABLE_FIELD_TYPES: FieldTypeMetadata[] = [
  {
    type: 'SECTION',
    label: 'Section',
    description: 'Group fields under a separate section card',
    icon: LayoutList,
    badgeColor:
      'bg-emerald-50 text-emerald-600 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  {
    type: 'TEXT',
    label: 'Text entry',
    description: 'Single-line text input',
    icon: Type,
    badgeColor:
      'bg-blue-50 text-blue-600 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  },
  {
    type: 'NUMBER',
    label: 'Numbers',
    description: 'Numeric values & counts',
    icon: Hash,
    badgeColor:
      'bg-indigo-50 text-indigo-600 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
  },
  {
    type: 'MULTILINE_TEXT',
    label: 'Multiple line text',
    description: 'Paragraph notes & details',
    icon: AlignLeft,
    badgeColor:
      'bg-teal-50 text-teal-600 border-teal-200/80 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
  },
  {
    type: 'CHECKBOX',
    label: 'Checkbox',
    description: 'Yes / No toggle',
    icon: CheckSquare,
    badgeColor:
      'bg-green-50 text-green-600 border-green-200/80 dark:bg-green-500/15 dark:text-green-300 dark:border-green-500/30',
  },
  {
    type: 'DROPDOWN',
    label: 'Drop down',
    description: 'Select one option from a list',
    icon: ListFilter,
    badgeColor:
      'bg-amber-50 text-amber-600 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  {
    type: 'DYNAMIC_DROPDOWN',
    label: 'Dynamic drop downs',
    description: 'Cascading parent and child options',
    icon: GitBranch,
    badgeColor:
      'bg-violet-50 text-violet-600 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
  },
  {
    type: 'MULTIPLE_CHOICE',
    label: 'Multiple choice',
    description: 'Select one or more choices',
    icon: CheckCircle2,
    badgeColor:
      'bg-rose-50 text-rose-600 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  },
  {
    type: 'DATE',
    label: 'Date',
    description: 'Calendar date picker',
    icon: Calendar,
    badgeColor:
      'bg-sky-50 text-sky-600 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  },
  {
    type: 'FILE',
    label: 'File',
    description: 'Upload certificate or document',
    icon: Paperclip,
    badgeColor:
      'bg-orange-50 text-orange-600 border-orange-200/80 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
  },
];

// Data field types only (excludes SECTION)
const DATA_FIELD_TYPES = AVAILABLE_FIELD_TYPES.filter(f => f.type !== 'SECTION');

export const PRESET_CUSTOM_FIELDS: CustomMemberFieldDefinition[] = [
  {
    id: 'cf_ministry_department',
    name: 'Ministry / Serving Department',
    type: 'DYNAMIC_DROPDOWN',
    dynamicOptions: [
      {
        parentLabel: 'Worship & Creative',
        childOptions: ['Choir / Vocals', 'Band / Instruments', 'Sound & Audio', 'Media & Projection'],
      },
      {
        parentLabel: 'Hospitality & Care',
        childOptions: ['Ushering & Greeters', 'Welcome Desk', 'Pastoral Visitation', 'Prayer Team'],
      },
      {
        parentLabel: 'Next Gen Ministries',
        childOptions: ['Sunday School', 'Youth Fellowship', 'Young Adults'],
      },
    ],
    order: 1,
  },
  {
    id: 'cf_spiritual_gifts',
    name: 'Spiritual Gifts & Skills',
    type: 'MULTIPLE_CHOICE',
    options: ['Teaching', 'Music', 'Hospitality', 'Administration', 'Evangelism', 'Tech / Media', 'Intercessory Prayer', 'Counselling'],
    order: 2,
  },
  {
    id: 'cf_mother_tongue',
    name: 'Mother Tongue / Preferred Language',
    type: 'DROPDOWN',
    options: ['Malayalam', 'Tamil', 'Hindi', 'English', 'Telugu', 'Kannada', 'Punjabi', 'Konkani', 'Marathi', 'Bengali', 'Other'],
    order: 3,
  },
  {
    id: 'cf_native_place_parish',
    name: 'Native Place / Home Parish',
    type: 'TEXT',
    placeholder: 'e.g., Kottayam, Kerala / St. Thomas Parish',
    order: 4,
  },
  {
    id: 'cf_water_baptism_status',
    name: 'Baptism Status',
    type: 'DROPDOWN',
    options: ['Baptized (Immersion)', 'Baptized (Infant / Christened)', 'Preparing for Baptism', 'Not Yet Baptized'],
    order: 5,
  },
  {
    id: 'cf_confirmation_date',
    name: 'Confirmation / First Communion Date',
    type: 'DATE',
    order: 6,
  },
  {
    id: 'cf_blood_group',
    name: 'Blood Group (Medical Emergency)',
    type: 'DROPDOWN',
    options: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
    order: 7,
  },
  {
    id: 'cf_care_cell_zone',
    name: 'Care Cell / Area Fellowship Zone',
    type: 'DROPDOWN',
    options: ['North Zone Fellowship', 'South Zone Fellowship', 'East Zone Fellowship', 'West Zone Fellowship', 'Central / City Zone'],
    order: 8,
  },
  {
    id: 'cf_previous_church',
    name: 'Previous Church & Transfer Letter Status',
    type: 'TEXT',
    placeholder: 'e.g., CSI Bethel Church — Transfer Certificate Submitted',
    order: 9,
  },
  {
    id: 'cf_wedding_anniversary',
    name: 'Wedding Anniversary Date',
    type: 'DATE',
    order: 10,
  },
  {
    id: 'cf_family_prayer_slot',
    name: 'Preferred Cottage / Family Prayer Day',
    type: 'DROPDOWN',
    options: ['Thursday Evening', 'Friday Evening', 'Saturday Morning', 'Saturday Evening', 'Sunday Afternoon'],
    order: 11,
  },
  {
    id: 'cf_background_check',
    name: 'Volunteer Background Check Completed',
    type: 'CHECKBOX',
    order: 12,
  },
  {
    id: 'cf_baptism_certificate',
    name: 'Baptism / Membership Certificate',
    type: 'FILE',
    order: 13,
  },
  {
    id: 'cf_emergency_contact',
    name: 'Emergency Contact Name & Phone',
    type: 'TEXT',
    placeholder: 'e.g., Mary Varghese — 9876543210',
    order: 14,
  },
  {
    id: 'cf_discipleship_track',
    name: 'Discipleship / Believers Class Status',
    type: 'DROPDOWN',
    options: ['Not Started', 'In Progress', 'Completed Step 1', 'Completed All Steps'],
    order: 15,
  },
];

export const DEFAULT_CHMEETINGS_CUSTOM_FIELDS: CustomMemberFieldDefinition[] = [
  {
    id: 'sec_ministry_discipleship',
    name: 'Ministry & Discipleship',
    type: 'SECTION',
    order: 0,
  },
  { ...PRESET_CUSTOM_FIELDS[0], sectionId: 'sec_ministry_discipleship', order: 1 },
  { ...PRESET_CUSTOM_FIELDS[1], sectionId: 'sec_ministry_discipleship', order: 2 },
];
export const DEFAULT_CUSTOM_FIELDS = DEFAULT_CHMEETINGS_CUSTOM_FIELDS;

export function formatCustomFieldValue(
  field: CustomMemberFieldDefinition,
  rawValue: any
): string {
  if (rawValue === undefined || rawValue === null || rawValue === '') return '—';
  if (field.type === 'CHECKBOX') {
    if (typeof rawValue === 'boolean') return rawValue ? 'Yes' : 'No';
    if (Array.isArray(rawValue)) return rawValue.length > 0 ? rawValue.join(', ') : '—';
    return String(rawValue);
  }
  if (field.type === 'MULTIPLE_CHOICE') {
    if (Array.isArray(rawValue)) return rawValue.length > 0 ? rawValue.join(', ') : '—';
    return String(rawValue);
  }
  if (field.type === 'DYNAMIC_DROPDOWN') {
    if (typeof rawValue === 'object' && rawValue !== null) {
      const p = rawValue.parent || '';
      const c = rawValue.child || '';
      if (p && c) return `${p} → ${c}`;
      return p || c || '—';
    }
    return String(rawValue);
  }
  if (field.type === 'DATE') {
    return formatAppDate(String(rawValue));
  }
  if (field.type === 'FILE') {
    if (typeof rawValue === 'object' && rawValue !== null && (rawValue.name || rawValue.fileName)) {
      return rawValue.name || rawValue.fileName;
    }
    return typeof rawValue === 'string' && rawValue ? 'Attached File' : '—';
  }
  return String(rawValue);
}

interface CustomProfileFieldsManagerProps {
  fields: CustomMemberFieldDefinition[];
  onSaveFields: (nextFields: CustomMemberFieldDefinition[]) => void;
}

export const CustomProfileFieldsManager: React.FC<CustomProfileFieldsManagerProps> = ({
  fields,
  onSaveFields,
}) => {
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [isFieldModalOpen, setIsFieldModalOpen] = useState(false);
  const [isPresetsOpen, setIsPresetsOpen] = useState(false);
  const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);

  const [editingField, setEditingField] = useState<CustomMemberFieldDefinition | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomMemberFieldDefinition | null>(null);
  const [pendingSaveDef, setPendingSaveDef] = useState<CustomMemberFieldDefinition | null>(null);

  // Drag-and-drop state: supports dragging existing fields/sections OR dragging a type from the right-hand palette
  const [draggedFieldId, setDraggedFieldId] = useState<string | null>(null);
  const [draggedPaletteType, setDraggedPaletteType] = useState<CustomMemberFieldType | null>(null);
  const [gripReadyFieldId, setGripReadyFieldId] = useState<string | null>(null);
  const [gripReadyPaletteType, setGripReadyPaletteType] = useState<CustomMemberFieldType | null>(null);
  const [dragOverInfo, setDragOverInfo] = useState<{
    targetId: string;
    position: 'above' | 'below';
  } | null>(null);
  const [isDraggingOverCanvas, setIsDraggingOverCanvas] = useState(false);

  // Form State
  const [fieldName, setFieldName] = useState('');
  const [fieldType, setFieldType] = useState<CustomMemberFieldType>('TEXT');
  const [fieldRequired, setFieldRequired] = useState(false);
  const [fieldPlaceholder, setFieldPlaceholder] = useState('');
  const [fieldSectionId, setFieldSectionId] = useState<string>('');

  // Interactive Option Builder State (for DROPDOWN & MULTIPLE_CHOICE)
  const [optionItems, setOptionItems] = useState<string[]>(['Teaching', 'Music', 'Hospitality']);
  const [newOptionInput, setNewOptionInput] = useState('');

  // Interactive Dynamic Dropdown Builder State
  const [dynamicOptions, setDynamicOptions] = useState<DynamicDropdownParentOption[]>([
    { parentLabel: 'Main Category', childOptions: ['Sub-option 1', 'Sub-option 2'] },
  ]);
  const [newParentLabel, setNewParentLabel] = useState('');
  const [newChildInputs, setNewChildInputs] = useState<Record<number, string>>({});

  // Inline "+ Add Section" inside the Field Modal
  const [isAddingInlineSection, setIsAddingInlineSection] = useState(false);
  const [inlineSectionName, setInlineSectionName] = useState('');

  const sortedFields = useMemo(
    () => [...fields].sort((a, b) => a.order - b.order),
    [fields]
  );
  const sections = useMemo(
    () => sortedFields.filter(f => f.type === 'SECTION'),
    [sortedFields]
  );
  const dataFields = useMemo(
    () => sortedFields.filter(f => f.type !== 'SECTION'),
    [sortedFields]
  );

  const sectionGroups = useMemo(() => {
    const groups = sections.map(sec => ({
      section: sec,
      items: dataFields.filter(f => f.sectionId === sec.id),
    }));
    const unassigned = dataFields.filter(
      f => !f.sectionId || !sections.some(s => s.id === f.sectionId)
    );
    return { groups, unassigned };
  }, [sections, dataFields]);

  // Open Dedicated Section Modal (Section Name is optional)
  const openCreateSectionModal = () => {
    setEditingField(null);
    setFieldName('');
    setFieldType('SECTION');
    setIsSectionModalOpen(true);
  };

  const openEditSectionModal = (section: CustomMemberFieldDefinition) => {
    setEditingField(section);
    setFieldName(section.name);
    setFieldType('SECTION');
    setIsSectionModalOpen(true);
  };

  // Open Data Field Modal
  const openCreateFieldModal = (
    presetType: CustomMemberFieldType = 'TEXT',
    targetSecId?: string
  ) => {
    if (presetType === 'SECTION') {
      openCreateSectionModal();
      return;
    }
    setEditingField(null);
    setFieldName('');
    setFieldType(presetType);
    setFieldRequired(false);
    setFieldPlaceholder('');
    setFieldSectionId(targetSecId !== undefined ? targetSecId : sections[0]?.id || '');
    setOptionItems(['Teaching', 'Music', 'Hospitality']);
    setNewOptionInput('');
    setDynamicOptions([
      { parentLabel: 'Worship & Creative', childOptions: ['Vocals', 'Instruments', 'Media'] },
    ]);
    setNewParentLabel('');
    setNewChildInputs({});
    setIsAddingInlineSection(false);
    setInlineSectionName('');
    setIsTypeDropdownOpen(false);
    setIsFieldModalOpen(true);
  };

  const openEditFieldModal = (field: CustomMemberFieldDefinition) => {
    if (field.type === 'SECTION') {
      openEditSectionModal(field);
      return;
    }
    setEditingField(field);
    setFieldName(field.name);
    setFieldType(field.type);
    setFieldRequired(Boolean(field.required));
    setFieldPlaceholder(field.placeholder || '');
    setFieldSectionId(field.sectionId || '');
    setOptionItems(
      field.options && field.options.length > 0
        ? [...field.options]
        : ['Option 1', 'Option 2']
    );
    setNewOptionInput('');
    setDynamicOptions(
      field.dynamicOptions && field.dynamicOptions.length > 0
        ? field.dynamicOptions.map(d => ({
            parentLabel: d.parentLabel,
            childOptions: [...d.childOptions],
          }))
        : [{ parentLabel: 'Main Category', childOptions: ['Sub-option 1', 'Sub-option 2'] }]
    );
    setNewParentLabel('');
    setNewChildInputs({});
    setIsAddingInlineSection(false);
    setInlineSectionName('');
    setIsTypeDropdownOpen(false);
    setIsFieldModalOpen(true);
  };

  const handleAddOptionItem = () => {
    const trimmed = newOptionInput.trim();
    if (!trimmed) return;
    if (!optionItems.includes(trimmed)) {
      setOptionItems(prev => [...prev, trimmed]);
    }
    setNewOptionInput('');
  };

  const handleRemoveOptionItem = (idx: number) => {
    setOptionItems(prev => prev.filter((_, i) => i !== idx));
  };

  const handleCreateInlineSection = () => {
    const newSec: CustomMemberFieldDefinition = {
      id: `sec_${Date.now().toString(36)}`,
      name: inlineSectionName.trim(), // Can be empty string (unnamed section)
      type: 'SECTION',
      order: sortedFields.length,
    };
    onSaveFields([...sortedFields, newSec]);
    setFieldSectionId(newSec.id);
    setInlineSectionName('');
    setIsAddingInlineSection(false);
  };

  const handleRequestSaveField = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = fieldName.trim();
    // Section name is optional; Data Field name is required
    if (fieldType !== 'SECTION' && !trimmed) return;

    const finalOptions =
      fieldType === 'DROPDOWN' || fieldType === 'MULTIPLE_CHOICE'
        ? optionItems.map(s => s.trim()).filter(Boolean)
        : undefined;

    const cleanedDynamic =
      fieldType === 'DYNAMIC_DROPDOWN'
        ? dynamicOptions
            .map(d => ({
              parentLabel: d.parentLabel.trim(),
              childOptions: d.childOptions.map(c => c.trim()).filter(Boolean),
            }))
            .filter(d => d.parentLabel.length > 0)
        : undefined;

    const newDef: CustomMemberFieldDefinition = {
      id: editingField
        ? editingField.id
        : fieldType === 'SECTION'
        ? `sec_${Date.now().toString(36)}`
        : `cf_${Date.now().toString(36)}`,
      name: trimmed,
      type: fieldType,
      required: fieldType === 'SECTION' ? false : fieldRequired,
      placeholder:
        fieldType === 'TEXT' || fieldType === 'NUMBER' || fieldType === 'MULTILINE_TEXT'
          ? fieldPlaceholder.trim() || undefined
          : undefined,
      sectionId:
        fieldType === 'SECTION' ? undefined : fieldSectionId || undefined,
      options:
        finalOptions && finalOptions.length > 0 ? finalOptions : undefined,
      dynamicOptions: cleanedDynamic,
      order: editingField ? editingField.order : sortedFields.length,
    };
    setPendingSaveDef(newDef);
  };

  const handleConfirmSaveField = () => {
    if (!pendingSaveDef) return;
    if (editingField) {
      onSaveFields(
        sortedFields.map(f => (f.id === editingField.id ? pendingSaveDef : f))
      );
    } else {
      onSaveFields([...sortedFields, pendingSaveDef]);
    }
    setPendingSaveDef(null);
    setIsSectionModalOpen(false);
    setIsFieldModalOpen(false);
  };

  // Move section up or down via button or drag-and-drop
  const handleMoveSectionOrder = (sectionId: string, direction: -1 | 1) => {
    const secList = [...sections];
    const idx = secList.findIndex(s => s.id === sectionId);
    if (idx < 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= secList.length) return;
    const [moved] = secList.splice(idx, 1);
    secList.splice(targetIdx, 0, moved);

    const rebuilt: CustomMemberFieldDefinition[] = [
      ...sectionGroups.unassigned,
      ...secList.flatMap(sec => [
        sec,
        ...dataFields.filter(df => df.sectionId === sec.id),
      ]),
    ].map((item, i) => ({ ...item, order: i }));
    onSaveFields(rebuilt);
  };

  const handlePaletteDrop = (
    paletteType: CustomMemberFieldType,
    targetId?: string,
    position: 'above' | 'below' = 'below',
    explicitSectionId?: string
  ) => {
    if (paletteType === 'SECTION') {
      const newSec: CustomMemberFieldDefinition = {
        id: `sec_${Date.now().toString(36)}`,
        name: '',
        type: 'SECTION',
        order: sortedFields.length,
      };
      if (targetId) {
        const targetSecIdx = sections.findIndex(s => s.id === targetId);
        if (targetSecIdx >= 0) {
          const secList = [...sections];
          const insertIdx = position === 'above' ? targetSecIdx : targetSecIdx + 1;
          secList.splice(insertIdx, 0, newSec);
          const rebuilt: CustomMemberFieldDefinition[] = [
            ...sectionGroups.unassigned,
            ...secList.flatMap(sec => [
              sec,
              ...dataFields.filter(df => df.sectionId === sec.id),
            ]),
          ].map((item, idx) => ({ ...item, order: idx }));
          onSaveFields(rebuilt);
          openEditSectionModal(newSec);
          return;
        }
      }
      onSaveFields([...sortedFields, newSec]);
      openEditSectionModal(newSec);
      return;
    }

    // Dropping a data field type from the right-hand palette onto a section or field
    const resolvedSecId =
      explicitSectionId !== undefined
        ? explicitSectionId
        : targetId && sections.some(s => s.id === targetId)
        ? targetId
        : sections[0]?.id || '';
    openCreateFieldModal(paletteType, resolvedSecId);
  };

  const handleDropOnTarget = (
    targetId: string,
    position: 'above' | 'below' = 'below',
    explicitSectionId?: string
  ) => {
    if (draggedPaletteType) {
      handlePaletteDrop(draggedPaletteType, targetId, position, explicitSectionId);
      return;
    }

    if (!draggedFieldId || draggedFieldId === targetId) return;
    const draggedItem = sortedFields.find(f => f.id === draggedFieldId);
    const targetItem = sortedFields.find(f => f.id === targetId);
    if (!draggedItem || !targetItem) return;

    // Reordering a Section card relative to another Section card (or onto a field inside another section)
    if (draggedItem.type === 'SECTION') {
      const targetSecId =
        targetItem.type === 'SECTION' ? targetItem.id : targetItem.sectionId;
      if (!targetSecId || targetSecId === draggedItem.id) return;
      const secList = [...sections];
      const fromIdx = secList.findIndex(s => s.id === draggedItem.id);
      if (fromIdx < 0) return;
      const [movedSec] = secList.splice(fromIdx, 1);
      const toIdx = secList.findIndex(s => s.id === targetSecId);
      const insertIdx = position === 'above' ? toIdx : toIdx + 1;
      secList.splice(Math.max(0, insertIdx), 0, movedSec);

      const rebuilt: CustomMemberFieldDefinition[] = [
        ...sectionGroups.unassigned,
        ...secList.flatMap(sec => [
          sec,
          ...dataFields.filter(df => df.sectionId === sec.id),
        ]),
      ].map((item, idx) => ({ ...item, order: idx }));
      onSaveFields(rebuilt);
      return;
    }

    // Dragging a Data Field onto a Section Card header / empty section dropzone
    if (targetItem.type === 'SECTION') {
      const restData = dataFields.filter(df => df.id !== draggedItem.id);
      const movedField: CustomMemberFieldDefinition = {
        ...draggedItem,
        sectionId: targetItem.id,
      };
      const nextData = [...restData, movedField];
      const rebuilt: CustomMemberFieldDefinition[] = [
        ...nextData.filter(
          df => !df.sectionId || !sections.some(s => s.id === df.sectionId)
        ),
        ...sections.flatMap(sec => [
          sec,
          ...nextData.filter(df => df.sectionId === sec.id),
        ]),
      ].map((item, idx) => ({ ...item, order: idx }));
      onSaveFields(rebuilt);
      return;
    }

    // Dragging a Data Field above or below another Data Field (same or different section)
    const destSectionId =
      explicitSectionId !== undefined ? explicitSectionId : targetItem.sectionId;
    const withoutDragged = dataFields.filter(df => df.id !== draggedItem.id);
    const movedField: CustomMemberFieldDefinition = {
      ...draggedItem,
      sectionId: destSectionId || undefined,
    };
    const targetIdx = withoutDragged.findIndex(df => df.id === targetItem.id);
    const insertAt = position === 'above' ? targetIdx : targetIdx + 1;
    withoutDragged.splice(Math.max(0, insertAt), 0, movedField);

    const rebuilt: CustomMemberFieldDefinition[] = [
      ...withoutDragged.filter(
        df => !df.sectionId || !sections.some(s => s.id === df.sectionId)
      ),
      ...sections.flatMap(sec => [
        sec,
        ...withoutDragged.filter(df => df.sectionId === sec.id),
      ]),
    ].map((item, idx) => ({ ...item, order: idx }));

    onSaveFields(rebuilt);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const next = sortedFields
      .filter(f => f.id !== deleteTarget.id)
      .map((f, idx) => ({
        ...f,
        sectionId: f.sectionId === deleteTarget.id ? undefined : f.sectionId,
        order: idx,
      }));
    onSaveFields(next);
    setDeleteTarget(null);
  };

  const handleAddPresetField = (preset: CustomMemberFieldDefinition) => {
    if (
      sortedFields.some(
        f =>
          f.id === preset.id ||
          (f.name && f.name.toLowerCase() === preset.name.toLowerCase())
      )
    ) {
      return;
    }
    const targetSectionId = sections[0]?.id;
    const nextField: CustomMemberFieldDefinition = {
      ...preset,
      id: sortedFields.some(f => f.id === preset.id)
        ? `${preset.id}_${Date.now().toString(36)}`
        : preset.id,
      sectionId: targetSectionId || undefined,
      order: sortedFields.length,
    };
    onSaveFields([...sortedFields, nextField]);
  };

  const selectedTypeMeta =
    DATA_FIELD_TYPES.find(t => t.type === fieldType) || DATA_FIELD_TYPES[0];
  const SelectedTypeIcon = selectedTypeMeta.icon;

  // Reusable Field Row with Smooth Above / Below Insertion Line
  const renderDataFieldRow = (
    field: CustomMemberFieldDefinition,
    parentSectionId?: string
  ) => {
    const meta =
      AVAILABLE_FIELD_TYPES.find(t => t.type === field.type) ||
      DATA_FIELD_TYPES[0];
    const Icon = meta.icon;
    const isDragging = draggedFieldId === field.id;
    const isOverAbove =
      dragOverInfo?.targetId === field.id &&
      dragOverInfo.position === 'above' &&
      draggedFieldId !== field.id;
    const isOverBelow =
      dragOverInfo?.targetId === field.id &&
      dragOverInfo.position === 'below' &&
      draggedFieldId !== field.id;

    const dropdownSections = [
      {
        id: 'field-primary',
        items: [
          {
            id: 'edit-field',
            label: 'Edit field',
            icon: <Edit className="w-4 h-4" />,
            onClick: () => openEditFieldModal(field),
          },
          ...(sections.length >= 2
            ? sections
                .filter(s => s.id !== field.sectionId)
                .map(s => ({
                  id: `move-${s.id}`,
                  label: `Move to "${s.name || 'Untitled section'}"`,
                  icon: <GitBranch className="w-4 h-4" />,
                  onClick: () =>
                    onSaveFields(
                      sortedFields.map(f =>
                        f.id === field.id ? { ...f, sectionId: s.id } : f
                      )
                    ),
                }))
            : []),
        ],
      },
      {
        id: 'field-danger',
        items: [
          {
            id: 'delete-field',
            label: 'Delete field',
            icon: <Trash2 className="w-4 h-4" />,
            destructive: true,
            onClick: () => setDeleteTarget(field),
          },
        ],
      },
    ];

    return (
      <div
        key={field.id}
        draggable={gripReadyFieldId === field.id}
        onDragStart={e => {
          if (gripReadyFieldId !== field.id) {
            e.preventDefault();
            return;
          }
          e.stopPropagation();
          setDraggedFieldId(field.id);
          setDraggedPaletteType(null);
        }}
        onDragOver={e => {
          e.preventDefault();
          e.stopPropagation();
          const rect = e.currentTarget.getBoundingClientRect();
          const pos =
            e.clientY < rect.top + rect.height / 2 ? 'above' : 'below';
          if (
            dragOverInfo?.targetId !== field.id ||
            dragOverInfo.position !== pos
          ) {
            setDragOverInfo({ targetId: field.id, position: pos });
          }
        }}
        onDragEnd={() => {
          setDraggedFieldId(null);
          setDraggedPaletteType(null);
          setGripReadyFieldId(null);
          setDragOverInfo(null);
        }}
        onDrop={e => {
          e.preventDefault();
          e.stopPropagation();
          const pos = dragOverInfo?.position || 'below';
          handleDropOnTarget(field.id, pos, parentSectionId);
          setDraggedFieldId(null);
          setDraggedPaletteType(null);
          setGripReadyFieldId(null);
          setDragOverInfo(null);
        }}
        className={`relative px-3.5 py-3 flex items-center justify-between gap-2.5 hover:bg-velaza-100/70 dark:hover:bg-neutral-800 transition-colors ${
          isDragging ? 'opacity-45 bg-velaza-100/70 dark:bg-neutral-800' : ''
        }`}
      >
        {/* Smooth Top Insertion Indicator Line */}
        {isOverAbove && (
          <div className="pointer-events-none absolute top-0 left-3 right-3 h-0.5 bg-[var(--app-cta)] z-20 flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--app-cta)] -ml-1 shadow-xs" />
          </div>
        )}

        {/* Smooth Bottom Insertion Indicator Line */}
        {isOverBelow && (
          <div className="pointer-events-none absolute bottom-0 left-3 right-3 h-0.5 bg-[var(--app-cta)] z-20 flex items-center">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--app-cta)] -ml-1 shadow-xs" />
          </div>
        )}

        <div className="flex items-center gap-2.5 min-w-0">
          <span
            onMouseDown={e => {
              e.stopPropagation();
              setGripReadyFieldId(field.id);
            }}
            onMouseUp={() => setGripReadyFieldId(null)}
            onTouchStart={e => {
              e.stopPropagation();
              setGripReadyFieldId(field.id);
            }}
            onTouchEnd={() => setGripReadyFieldId(null)}
            className="p-1.5 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 cursor-grab active:cursor-grabbing shrink-0 touch-manipulation"
            title="Drag 6-dot handle up or down to reorder"
          >
            <GripVertical className="w-4 h-4" />
          </span>
          <span
            className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${meta.badgeColor}`}
          >
            <Icon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-medium text-velaza-900 dark:text-white truncate">
                {field.name}
              </span>
              {field.required && (
                <span className="text-rose-500 font-semibold text-xs">*</span>
              )}
              <span className="text-xs text-velaza-500 dark:text-neutral-400">
                · {meta.label}
              </span>
            </div>
            {field.options && field.options.length > 0 && (
              <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                {field.options.join(', ')}
              </p>
            )}
            {field.dynamicOptions && field.dynamicOptions.length > 0 && (
              <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate mt-0.5">
                {field.dynamicOptions
                  .map(d => `${d.parentLabel} (${d.childOptions.length})`)
                  .join(' · ')}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0">
          <ClassicDropdownMenu
            mobileTitle={field.name || 'Field actions'}
            trigger={({ toggle }) => (
              <ClassicIconButton
                variant="ghost"
                size="sm"
                aria-label={`Actions for ${field.name}`}
                icon={<MoreHorizontal className="w-4 h-4" />}
                onClick={toggle}
              />
            )}
            sections={dropdownSections}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Classic Velaza Page Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-2xl font-bold tracking-tight text-velaza-900 dark:text-white truncate">
            Custom profile fields
          </h2>
          <ClassicEndSlotBadge value={dataFields.length} tone="neutral" shape="chip" />
        </div>

        <PageTopActions
          includeThreeDotMenu
        >
          <ClassicCoreButton
            type="button"
            variant="surface"
            size="md"
            iconLeft={<BookMarked className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />}
            onClick={() => setIsPresetsOpen(true)}
            data-mobile-label="Presets"
          >
            Presets
          </ClassicCoreButton>
          <ClassicCoreButton
            type="button"
            variant="surface"
            size="md"
            iconLeft={<FolderPlus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
            onClick={openCreateSectionModal}
            data-mobile-label="Add section"
          >
            Add section
          </ClassicCoreButton>
          <ClassicCoreButton
            type="button"
            variant="primary"
            size="md"
            iconLeft={<Plus className="w-3.5 h-3.5" />}
            onClick={() => openCreateFieldModal('TEXT')}
            className="hidden md:inline-flex"
          >
            Add field
          </ClassicCoreButton>
        </PageTopActions>
      </div>

      {/* Main Layout: Left Configured Profile Fields (7 cols) + Right Available Field Types Panel (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div
          onDragOver={e => {
            if (draggedPaletteType) {
              e.preventDefault();
              setIsDraggingOverCanvas(true);
            }
          }}
          onDragLeave={() => setIsDraggingOverCanvas(false)}
          onDrop={e => {
            if (draggedPaletteType) {
              e.preventDefault();
              setIsDraggingOverCanvas(false);
              handlePaletteDrop(draggedPaletteType);
              setDraggedPaletteType(null);
            }
          }}
          className={`lg:col-span-7 space-y-3.5 rounded-2xl transition-all ${
            isDraggingOverCanvas
              ? 'ring-2 ring-[var(--app-cta)] p-1'
              : ''
          }`}
        >
          {sections.length === 0 && sectionGroups.unassigned.length === 0 ? (
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border p-8"
            >
              <ClassicEmptyState
                icon={<FileText className="w-6 h-6" />}
                title="No custom profile fields yet"
                description="Click or drag any field type from the right panel, or add a new section or field."
                action={
                  <ClassicCoreButton
                    type="button"
                    variant="primary"
                    size="md"
                    iconLeft={<Plus className="w-3.5 h-3.5" />}
                    onClick={() => openCreateFieldModal('TEXT')}
                  >
                    Add field
                  </ClassicCoreButton>
                }
              />
            </div>
          ) : (
            <>
              {/* SEPARATE SECTION CARDS */}
              {sectionGroups.groups.map(({ section, items }, secIdx) => {
                const isSecDragging = draggedFieldId === section.id;
                const isSecOverAbove =
                  dragOverInfo?.targetId === section.id &&
                  dragOverInfo.position === 'above' &&
                  draggedFieldId !== section.id;
                const isSecOverBelow =
                  dragOverInfo?.targetId === section.id &&
                  dragOverInfo.position === 'below' &&
                  draggedFieldId !== section.id;

                return (
                  <div
                    key={section.id}
                    draggable={gripReadyFieldId === section.id}
                    onDragStart={e => {
                      if (gripReadyFieldId !== section.id) {
                        e.preventDefault();
                        return;
                      }
                      e.stopPropagation();
                      setDraggedFieldId(section.id);
                      setDraggedPaletteType(null);
                    }}
                    onDragOver={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const pos =
                        e.clientY < rect.top + rect.height / 2
                          ? 'above'
                          : 'below';
                      if (
                        dragOverInfo?.targetId !== section.id ||
                        dragOverInfo.position !== pos
                      ) {
                        setDragOverInfo({ targetId: section.id, position: pos });
                      }
                    }}
                    onDragEnd={() => {
                      setDraggedFieldId(null);
                      setDraggedPaletteType(null);
                      setGripReadyFieldId(null);
                      setDragOverInfo(null);
                    }}
                    onDrop={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleDropOnTarget(
                        section.id,
                        dragOverInfo?.position || 'below',
                        section.id
                      );
                      setDraggedFieldId(null);
                      setDraggedPaletteType(null);
                      setGripReadyFieldId(null);
                      setDragOverInfo(null);
                      setIsDraggingOverCanvas(false);
                    }}
                    
                    className={`bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 relative rounded-2xl border overflow-visible transition-all ${
                      isSecDragging ? 'opacity-45' : ''
                    }`}
                  >
                    {isSecOverAbove && (
                      <div className="pointer-events-none absolute -top-1.5 left-3 right-3 h-0.5 bg-[var(--app-cta)] z-20 flex items-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-[var(--app-cta)] -ml-1" />
                      </div>
                    )}
                    {isSecOverBelow && (
                      <div className="pointer-events-none absolute -bottom-1.5 left-3 right-3 h-0.5 bg-[var(--app-cta)] z-20 flex items-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-[var(--app-cta)] -ml-1" />
                      </div>
                    )}

                    {/* Section Card Header */}
                    <div
                      
                      className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-4 py-3 border-b rounded-t-2xl flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          onMouseDown={e => {
                            e.stopPropagation();
                            setGripReadyFieldId(section.id);
                          }}
                          onMouseUp={() => setGripReadyFieldId(null)}
                          onTouchStart={e => {
                            e.stopPropagation();
                            setGripReadyFieldId(section.id);
                          }}
                          onTouchEnd={() => setGripReadyFieldId(null)}
                          className="p-1.5 rounded-lg text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 cursor-grab active:cursor-grabbing shrink-0"
                          title="Drag 6-dot handle to reorder whole section"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <span className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
                          <LayoutList className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          {section.name ? (
                            <span className="text-base font-semibold text-velaza-900 dark:text-white truncate block">
                              {section.name}
                            </span>
                          ) : (
                            <span className="text-base font-medium italic text-velaza-500 dark:text-neutral-400 truncate block">
                              Section {secIdx + 1} (unnamed)
                            </span>
                          )}
                          <span className="text-xs text-velaza-500 dark:text-neutral-400 tabular-nums">
                            Section · {items.length} field{items.length === 1 ? '' : 's'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <ClassicCoreButton
                          type="button"
                          variant="surface"
                          size="sm"
                          iconLeft={<Plus className="w-3 h-3" />}
                          onClick={() => openCreateFieldModal('TEXT', section.id)}
                        >
                          Add field
                        </ClassicCoreButton>
                        <ClassicDropdownMenu
                          mobileTitle={section.name || `Section ${secIdx + 1}`}
                          trigger={({ toggle }) => (
                            <ClassicIconButton
                              variant="ghost"
                              size="sm"
                              aria-label="Section actions"
                              icon={<MoreHorizontal className="w-4 h-4" />}
                              onClick={toggle}
                            />
                          )}
                          sections={[
                            {
                              id: 'sec-ops',
                              items: [
                                {
                                  id: 'edit-sec',
                                  label: 'Edit section name',
                                  icon: <Edit className="w-4 h-4" />,
                                  onClick: () => openEditSectionModal(section),
                                },
                                ...(secIdx > 0
                                  ? [
                                      {
                                        id: 'move-up',
                                        label: 'Move section up',
                                        icon: <ChevronUp className="w-4 h-4" />,
                                        onClick: () =>
                                          handleMoveSectionOrder(section.id, -1),
                                      },
                                    ]
                                  : []),
                                ...(secIdx < sectionGroups.groups.length - 1
                                  ? [
                                      {
                                        id: 'move-down',
                                        label: 'Move section down',
                                        icon: <ChevronDown className="w-4 h-4" />,
                                        onClick: () =>
                                          handleMoveSectionOrder(section.id, 1),
                                      },
                                    ]
                                  : []),
                              ],
                            },
                            {
                              id: 'sec-danger',
                              items: [
                                {
                                  id: 'delete-sec',
                                  label: 'Delete section',
                                  icon: <Trash2 className="w-4 h-4" />,
                                  destructive: true,
                                  onClick: () => setDeleteTarget(section),
                                },
                              ],
                            },
                          ]}
                        />
                      </div>
                    </div>

                    {/* Section Fields List */}
                    {items.length === 0 ? (
                      <div className="p-4 text-center text-xs text-velaza-500 dark:text-neutral-400">
                        No fields in this section yet — drag any field or field type here, or click Add field.
                      </div>
                    ) : (
                      <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                        {items.map(item => renderDataFieldRow(item, section.id))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* UNASSIGNED / GENERAL FIELDS CARD (if any) */}
              {sectionGroups.unassigned.length > 0 && (
                <div
                  
                  className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 rounded-2xl border overflow-visible"
                >
                  <div
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-4 py-3 border-b rounded-t-2xl flex items-center justify-between"
                  >
                    <span className="text-base font-semibold text-velaza-900 dark:text-white tabular-nums">
                      General profile fields ({sectionGroups.unassigned.length})
                    </span>
                  </div>
                  <div className="divide-y divide-velaza-100 dark:divide-neutral-800">
                    {sectionGroups.unassigned.map(item =>
                      renderDataFieldRow(item, '')
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* DESKTOP RIGHT PANEL: Classic Velaza Available Field Types */}
        <div
          
          className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 hidden lg:block lg:col-span-5 rounded-2xl border p-4 sticky top-4"
        >
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-velaza-900 dark:text-white">
              Available field types
            </h3>
            <span className="text-xs text-velaza-500 dark:text-neutral-400">
              Drag or click +
            </span>
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
            {AVAILABLE_FIELD_TYPES.map(ft => {
              const Icon = ft.icon;
              return (
                <div
                  key={ft.type}
                  draggable={gripReadyPaletteType === ft.type}
                  onDragStart={e => {
                    if (gripReadyPaletteType !== ft.type) {
                      e.preventDefault();
                      return;
                    }
                    e.stopPropagation();
                    setDraggedPaletteType(ft.type);
                    setDraggedFieldId(null);
                  }}
                  onDragEnd={() => {
                    setDraggedPaletteType(null);
                    setGripReadyPaletteType(null);
                    setIsDraggingOverCanvas(false);
                    setDragOverInfo(null);
                  }}
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 group px-3 py-2.5 rounded-xl border hover:border-velaza-200 dark:hover:border-neutral-700 flex items-center justify-between gap-2 transition-colors select-none"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      onMouseDown={e => {
                        e.stopPropagation();
                        setGripReadyPaletteType(ft.type);
                      }}
                      onMouseUp={() => setGripReadyPaletteType(null)}
                      onTouchStart={e => {
                        e.stopPropagation();
                        setGripReadyPaletteType(ft.type);
                      }}
                      onTouchEnd={() => setGripReadyPaletteType(null)}
                      title="Drag 6-dot handle to place field"
                      className="p-1 rounded-md text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white hover:bg-velaza-100/70 dark:hover:bg-neutral-800 cursor-grab active:cursor-grabbing shrink-0 touch-manipulation"
                    >
                      <GripVertical className="w-3.5 h-3.5" />
                    </span>
                    <span
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${ft.badgeColor}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-medium text-velaza-900 dark:text-white block leading-snug break-words">
                        {ft.label}
                      </span>
                    </div>
                  </div>
                  <ClassicIconButton
                    variant="surface"
                    size="sm"
                    aria-label={`Add ${ft.label}`}
                    title={`Add ${ft.label}`}
                    icon={<Plus className="w-3.5 h-3.5" />}
                    onClick={e => {
                      e.stopPropagation();
                      if (ft.type === 'SECTION') {
                        openCreateSectionModal();
                      } else {
                        openCreateFieldModal(ft.type);
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 1. PRESETS MODAL (Portaled to document.body) */}
      {isPresetsOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[160] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setIsPresetsOpen(false)}
          >
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden animate-fade-in"
              onClick={e => e.stopPropagation()}
            >
              <div
                
                className="border-velaza-200 dark:border-neutral-800 px-5 py-4 border-b flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-violet-50 text-violet-600 border border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30 flex items-center justify-center shrink-0">
                    <BookMarked className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold tracking-tight text-velaza-900 dark:text-white truncate">
                      Pre-made field presets
                    </h3>
                    <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                      Add ready-made church profile fields with one click
                    </p>
                  </div>
                </div>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close presets"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setIsPresetsOpen(false)}
                />
              </div>

              <div className="p-4 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PRESET_CUSTOM_FIELDS.map(preset => {
                  const alreadyAdded = sortedFields.some(
                    f =>
                      f.id === preset.id ||
                      (f.name && f.name.toLowerCase() === preset.name.toLowerCase())
                  );
                  const meta =
                    AVAILABLE_FIELD_TYPES.find(t => t.type === preset.type) ||
                    DATA_FIELD_TYPES[0];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => handleAddPresetField(preset)}
                      
                      className={`bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border text-left flex items-center justify-between gap-2.5 transition-colors ${
                        alreadyAdded
                          ? 'opacity-55 cursor-not-allowed'
                          : 'hover:border-[var(--app-cta)] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${meta.badgeColor}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-velaza-900 dark:text-white truncate">
                            {preset.name}
                          </p>
                          <p className="text-[11px] text-velaza-500 dark:text-neutral-400 truncate">
                            {meta.label}
                          </p>
                        </div>
                      </div>
                      <ClassicColorBadge tone={alreadyAdded ? 'green' : 'neutral'}>
                        {alreadyAdded ? 'Added' : '+ Add'}
                      </ClassicColorBadge>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 2. DEDICATED ADD / EDIT SECTION MODAL (Section Name is Optional!) */}
      {isSectionModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[160] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setIsSectionModalOpen(false)}
          >
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border shadow-2xl w-full max-w-md overflow-hidden animate-fade-in"
              onClick={e => e.stopPropagation()}
            >
              <div
                
                className="border-velaza-200 dark:border-neutral-800 px-5 py-4 border-b flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 flex items-center justify-center shrink-0">
                    <FolderPlus className="w-4 h-4" />
                  </span>
                  <h3 className="text-base font-semibold tracking-tight text-velaza-900 dark:text-white truncate">
                    {editingField ? 'Edit profile section' : 'Add profile section'}
                  </h3>
                </div>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close section dialog"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setIsSectionModalOpen(false)}
                />
              </div>

              <form
                onSubmit={handleRequestSaveField}
                data-skip-global-confirm="true"
                className="p-5 space-y-4"
              >
                <ClassicValidatedInput
                  label="Section name (optional)"
                  value={fieldName}
                  onChange={e => setFieldName(e.target.value)}
                  onClear={() => setFieldName('')}
                  placeholder="e.g. Spiritual & ministry info (or leave blank)"
                  helperText="You can name this section or leave it blank to create an unnamed section divider."
                />

                <div
                  
                  className="border-velaza-200 dark:border-neutral-800 pt-3 border-t flex items-center justify-end gap-2.5"
                >
                  <ClassicCoreButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsSectionModalOpen(false)}
                  >
                    Cancel
                  </ClassicCoreButton>
                  <ClassicCoreButton type="submit" variant="primary" size="sm">
                    {editingField ? 'Save section' : 'Create section'}
                  </ClassicCoreButton>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* 3. ADD / EDIT DATA FIELD MODAL (Compact Field Type dropdown + Inline Add Section + Interactive Option Builder) */}
      {isFieldModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[160] bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setIsFieldModalOpen(false)}
          >
            <div
              
              className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 rounded-2xl border shadow-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden animate-fade-in"
              onClick={e => {
                e.stopPropagation();
                if (isTypeDropdownOpen) setIsTypeDropdownOpen(false);
              }}
            >
              <div
                
                className="border-velaza-200 dark:border-neutral-800 px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${selectedTypeMeta.badgeColor}`}
                  >
                    <SelectedTypeIcon className="w-4 h-4" />
                  </span>
                  <h3 className="text-base font-semibold tracking-tight text-velaza-900 dark:text-white truncate">
                    {editingField ? 'Edit custom field' : 'Add custom field'}
                  </h3>
                </div>
                <ClassicIconButton
                  variant="ghost"
                  size="sm"
                  aria-label="Close field dialog"
                  icon={<X className="w-4 h-4" />}
                  onClick={() => setIsFieldModalOpen(false)}
                />
              </div>

              <form
                onSubmit={handleRequestSaveField}
                data-skip-global-confirm="true"
                className="p-5 space-y-4 overflow-y-auto custom-scrollbar flex-1"
              >
                {/* Compact Field Type Dropdown */}
                <div className="relative" onClick={e => e.stopPropagation()}>
                  <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug mb-1.5">
                    Field type <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsTypeDropdownOpen(prev => !prev)}
                    
                    className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-700 text-velaza-900 dark:text-white w-full sm:max-w-xs h-10 px-3 rounded-xl border text-sm font-medium flex items-center justify-between gap-2 hover:border-[var(--app-cta)] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${selectedTypeMeta.badgeColor}`}
                      >
                        <SelectedTypeIcon className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{selectedTypeMeta.label}</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-velaza-500 dark:text-neutral-400 transition-transform ${
                        isTypeDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isTypeDropdownOpen && (
                    <div
                      
                      className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 absolute left-0 top-full mt-1.5 z-30 w-full sm:w-80 p-1.5 rounded-2xl border shadow-2xl max-h-64 overflow-y-auto custom-scrollbar space-y-1 animate-fade-in"
                    >
                      {DATA_FIELD_TYPES.map(ft => {
                        const Icon = ft.icon;
                        const active = ft.type === fieldType;
                        return (
                          <button
                            key={ft.type}
                            type="button"
                            onClick={() => {
                              setFieldType(ft.type);
                              setIsTypeDropdownOpen(false);
                            }}
                            style={
                              active
                                ? {
                                    backgroundColor: 'var(--app-tint-soft)',
                                    color: 'var(--app-cta)',
                                  }
                                : undefined
                            }
                            className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                              active
                                ? 'font-semibold'
                                : 'hover:bg-velaza-100/70 dark:hover:bg-neutral-800 text-velaza-900 dark:text-white font-medium'
                            }`}
                          >
                            <span
                              className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${ft.badgeColor}`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <span className="text-xs block">{ft.label}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <ClassicValidatedInput
                  label="Field name"
                  required
                  value={fieldName}
                  onChange={e => setFieldName(e.target.value)}
                  onClear={() => setFieldName('')}
                  placeholder="e.g. Spiritual gifts & skills"
                />

                {/* Section Group with inline "+ Add section" option */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
                      Section group
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsAddingInlineSection(prev => !prev)}
                      className="text-xs font-semibold text-[var(--app-cta)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add section</span>
                    </button>
                  </div>

                  <ClassicSelect
                    value={fieldSectionId}
                    onChange={val => setFieldSectionId(val)}
                    options={[
                      { value: '', label: 'General (unassigned)' },
                      ...sections.map((s, idx) => ({
                        value: s.id,
                        label: s.name || `Section ${idx + 1} (unnamed)`,
                      })),
                    ]}
                  />

                  {isAddingInlineSection && (
                    <div
                      
                      className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-2.5 rounded-xl border flex items-center gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <ClassicValidatedInput
                          value={inlineSectionName}
                          onChange={e => setInlineSectionName(e.target.value)}
                          onClear={() => setInlineSectionName('')}
                          placeholder="New section name (optional)..."
                        />
                      </div>
                      <ClassicCoreButton
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={handleCreateInlineSection}
                      >
                        Add
                      </ClassicCoreButton>
                      <ClassicIconButton
                        variant="ghost"
                        size="sm"
                        aria-label="Cancel adding section"
                        icon={<X className="w-3.5 h-3.5" />}
                        onClick={() => setIsAddingInlineSection(false)}
                      />
                    </div>
                  )}
                </div>

                {(fieldType === 'TEXT' ||
                  fieldType === 'NUMBER' ||
                  fieldType === 'MULTILINE_TEXT') && (
                  <ClassicValidatedInput
                    label="Placeholder hint (optional)"
                    value={fieldPlaceholder}
                    onChange={e => setFieldPlaceholder(e.target.value)}
                    onClear={() => setFieldPlaceholder('')}
                    placeholder="Optional hint shown inside the input"
                  />
                )}

                {/* Interactive Option Builder for MULTIPLE_CHOICE and DROPDOWN */}
                {(fieldType === 'DROPDOWN' || fieldType === 'MULTIPLE_CHOICE') && (
                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
                      Choices / options
                    </label>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <ClassicValidatedInput
                          value={newOptionInput}
                          onChange={e => setNewOptionInput(e.target.value)}
                          onClear={() => setNewOptionInput('')}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddOptionItem();
                            }
                          }}
                          placeholder="Type an option (e.g. Teaching, Music)..."
                        />
                      </div>
                      <ClassicCoreButton
                        type="button"
                        variant="primary"
                        size="md"
                        iconLeft={<Plus className="w-3.5 h-3.5" />}
                        onClick={handleAddOptionItem}
                      >
                        Add
                      </ClassicCoreButton>
                    </div>

                    {optionItems.length === 0 ? (
                      <div
                        
                        className="border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border border-dashed text-center text-xs text-velaza-500 dark:text-neutral-400"
                      >
                        No choices added yet. Type a choice above and click Add.
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-44 overflow-y-auto custom-scrollbar pr-1">
                        {optionItems.map((item, idx) => (
                          <div
                            key={`${item}_${idx}`}
                            
                            className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
                          >
                            <input
                              type="text"
                              value={item}
                              onChange={e => {
                                const val = e.target.value;
                                setOptionItems(prev =>
                                  prev.map((opt, i) => (i === idx ? val : opt))
                                );
                              }}
                              className="flex-1 bg-transparent text-sm font-medium text-velaza-900 dark:text-white focus:outline-none"
                            />
                            <ClassicIconButton
                              variant="ghost"
                              size="sm"
                              aria-label="Delete choice"
                              icon={<Trash2 className="w-3.5 h-3.5" />}
                              onClick={() => handleRemoveOptionItem(idx)}
                              className="text-rose-500 hover:text-rose-600"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Interactive Parent -> Child Builder for DYNAMIC_DROPDOWN */}
                {fieldType === 'DYNAMIC_DROPDOWN' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-velaza-700 dark:text-neutral-300 leading-snug">
                      Dynamic categories &amp; sub-options
                    </label>

                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <ClassicValidatedInput
                          value={newParentLabel}
                          onChange={e => setNewParentLabel(e.target.value)}
                          onClear={() => setNewParentLabel('')}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const trimmed = newParentLabel.trim();
                              if (!trimmed) return;
                              setDynamicOptions(prev => [
                                ...prev,
                                { parentLabel: trimmed, childOptions: [] },
                              ]);
                              setNewParentLabel('');
                            }
                          }}
                          placeholder="Add main category (e.g. Worship)..."
                        />
                      </div>
                      <ClassicCoreButton
                        type="button"
                        variant="primary"
                        size="md"
                        iconLeft={<Plus className="w-3.5 h-3.5" />}
                        onClick={() => {
                          const trimmed = newParentLabel.trim();
                          if (!trimmed) return;
                          setDynamicOptions(prev => [
                            ...prev,
                            { parentLabel: trimmed, childOptions: [] },
                          ]);
                          setNewParentLabel('');
                        }}
                      >
                        Category
                      </ClassicCoreButton>
                    </div>

                    <div className="space-y-2.5 max-h-52 overflow-y-auto custom-scrollbar pr-1">
                      {dynamicOptions.map((group, pIdx) => (
                        <div
                          key={pIdx}
                          
                          className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 p-3 rounded-xl border space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={group.parentLabel}
                              onChange={e => {
                                const val = e.target.value;
                                setDynamicOptions(prev =>
                                  prev.map((g, i) =>
                                    i === pIdx ? { ...g, parentLabel: val } : g
                                  )
                                );
                              }}
                              className="flex-1 bg-transparent text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none"
                            />
                            <ClassicIconButton
                              variant="ghost"
                              size="sm"
                              aria-label="Delete category"
                              icon={<Trash2 className="w-3.5 h-3.5" />}
                              onClick={() =>
                                setDynamicOptions(prev =>
                                  prev.filter((_, i) => i !== pIdx)
                                )
                              }
                              className="text-rose-500 hover:text-rose-600"
                            />
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {group.childOptions.map((child, cIdx) => (
                              <ClassicTagPill
                                key={`${child}_${cIdx}`}
                                label={child}
                                onRemove={() =>
                                  setDynamicOptions(prev =>
                                    prev.map((g, i) =>
                                      i === pIdx
                                        ? {
                                            ...g,
                                            childOptions: g.childOptions.filter(
                                              (_, ci) => ci !== cIdx
                                            ),
                                          }
                                        : g
                                    )
                                  )
                                }
                              />
                            ))}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <div className="flex-1 min-w-0">
                              <ClassicValidatedInput
                                value={newChildInputs[pIdx] || ''}
                                onChange={e =>
                                  setNewChildInputs(prev => ({
                                    ...prev,
                                    [pIdx]: e.target.value,
                                  }))
                                }
                                onClear={() =>
                                  setNewChildInputs(prev => ({
                                    ...prev,
                                    [pIdx]: '',
                                  }))
                                }
                                onKeyDown={e => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const sub = (newChildInputs[pIdx] || '').trim();
                                    if (!sub) return;
                                    setDynamicOptions(prev =>
                                      prev.map((g, i) =>
                                        i === pIdx
                                          ? {
                                              ...g,
                                              childOptions: [...g.childOptions, sub],
                                            }
                                          : g
                                      )
                                    );
                                    setNewChildInputs(prev => ({ ...prev, [pIdx]: '' }));
                                  }
                                }}
                                placeholder="Add sub-option..."
                              />
                            </div>
                            <ClassicIconButton
                              variant="primary"
                              size="md"
                              aria-label="Add sub-option"
                              icon={<Plus className="w-3.5 h-3.5" />}
                              onClick={() => {
                                const sub = (newChildInputs[pIdx] || '').trim();
                                if (!sub) return;
                                setDynamicOptions(prev =>
                                  prev.map((g, i) =>
                                    i === pIdx
                                      ? {
                                          ...g,
                                          childOptions: [...g.childOptions, sub],
                                        }
                                      : g
                                  )
                                );
                                setNewChildInputs(prev => ({ ...prev, [pIdx]: '' }));
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  
                  className="bg-velaza-50/70 dark:bg-neutral-950/60 border-velaza-200 dark:border-neutral-800 px-3.5 py-0.5 rounded-xl border"
                >
                  <ClassicSwitch
                    checked={fieldRequired}
                    onChange={setFieldRequired}
                    label="Make this field required on member profiles"
                  />
                </div>

                <div
                  
                  className="border-velaza-200 dark:border-neutral-800 pt-3 border-t flex items-center justify-end gap-2.5"
                >
                  <ClassicCoreButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setIsFieldModalOpen(false)}
                  >
                    Cancel
                  </ClassicCoreButton>
                  <ClassicCoreButton type="submit" variant="primary" size="sm">
                    {editingField ? 'Save changes' : 'Save field'}
                  </ClassicCoreButton>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* SAVE / EDIT CONFIRMATION MODAL */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(pendingSaveDef)}
        onCancel={() => setPendingSaveDef(null)}
        onConfirm={handleConfirmSaveField}
        mode={editingField ? 'EDIT' : 'SAVE'}
        customTitle={
          editingField
            ? 'Are you sure you want to save the edit?'
            : 'Are you sure you want to save?'
        }
        customMessage={
          pendingSaveDef
            ? `Save "${pendingSaveDef.name || 'Unnamed section'}" to your member profile configuration?`
            : undefined
        }
      />

      {/* DELETE CONFIRMATION MODAL */}
      <ConfirmArchiveRestoreModal
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        mode="DELETE"
        customTitle="Are you sure you want to delete?"
        customMessage={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name || 'Unnamed section'}"?`
            : undefined
        }
      />

      {/* Classic Velaza Mobile Floating + Button */}
      <div>
        <ClassicMobileFab
          label="Add custom field"
          onClick={() => openCreateFieldModal('TEXT')}
        />
      </div>
    </div>
  );
};

const CustomFileFieldControl: React.FC<{
  value: any;
  onChange: (next: any) => void;
}> = ({ value, onChange }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1.5">
      <input
        ref={fileInputRef}
        type="file"
        onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            onChange({
              fileName: file.name,
              fileUrl: String(reader.result || ''),
            });
          };
          reader.readAsDataURL(file);
        }}
        className="hidden"
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        
        className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-700 w-full flex items-center justify-between gap-2 h-[38px] sm:h-[34px] rounded-[10px] border px-2.5 cursor-pointer hover:border-[var(--app-cta)] transition-colors text-left"
      >
        <span className="inline-flex items-center gap-2 min-w-0 text-xs text-velaza-700 dark:text-neutral-300">
          <Paperclip className="w-3.5 h-3.5 shrink-0 text-velaza-500 dark:text-neutral-400" />
          <span className="truncate">
            {value && typeof value === 'object' && value.fileName
              ? value.fileName
              : 'Choose file...'}
          </span>
        </span>
        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.08] text-velaza-900 dark:text-white shrink-0">
          Browse
        </span>
      </button>
      {value && typeof value === 'object' && value.fileName && (
        <ClassicColorBadge
          tone="green"
          icon={<Paperclip className="w-3 h-3" />}
          onRemove={() => onChange(null)}
        >
          {value.fileName}
        </ClassicColorBadge>
      )}
    </div>
  );
};

interface CustomMemberFieldsFormSectionProps {
  fields: CustomMemberFieldDefinition[];
  values: Record<string, any>;
  onChange: (fieldId: string, value: any) => void;
}

export const CustomMemberFieldsFormSection: React.FC<
  CustomMemberFieldsFormSectionProps
> = ({ fields, values, onChange }) => {
  const sorted = useMemo(
    () => [...fields].sort((a, b) => a.order - b.order),
    [fields]
  );
  const sections = useMemo(
    () => sorted.filter(f => f.type === 'SECTION'),
    [sorted]
  );
  const dataFields = useMemo(
    () => sorted.filter(f => f.type !== 'SECTION'),
    [sorted]
  );

  if (dataFields.length === 0) return null;

  const grouped = [
    ...sections.map(sec => ({
      section: sec,
      items: dataFields.filter(f => f.sectionId === sec.id),
    })),
    {
      section: null,
      items: dataFields.filter(
        f => !f.sectionId || !sections.some(s => s.id === f.sectionId)
      ),
    },
  ].filter(g => g.items.length > 0);

  const renderFieldInput = (field: CustomMemberFieldDefinition) => {
    const val = values[field.id];
    const fieldLabel = (
      <label className="block text-xs font-semibold text-velaza-900 dark:text-white leading-snug mb-1">
        {field.name}
        {field.required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
    );

    if (field.type === 'CHECKBOX') {
      return (
        <div className="space-y-1">
          {fieldLabel}
          <ClassicToggleGroup
            size="sm"
            tone="accent"
            ariaLabel={field.name}
            value={val ? 'YES' : 'NO'}
            onChange={next => onChange(field.id, next === 'YES')}
            options={[
              { id: 'NO', label: 'No' },
              { id: 'YES', label: 'Yes' },
            ]}
          />
        </div>
      );
    }

    if (field.type === 'DROPDOWN') {
      return (
        <ClassicSelect
          label={field.name}
          required={field.required}
          value={String(val || '')}
          onChange={nextVal => onChange(field.id, nextVal)}
          placeholder={`Select ${field.name.toLowerCase()}...`}
          options={[
            { value: '', label: `Select ${field.name}...` },
            ...(field.options || []).map(opt => ({ value: opt, label: opt })),
          ]}
        />
      );
    }

    if (field.type === 'DYNAMIC_DROPDOWN') {
      const strVal = String(val || '');
      const [parentVal = '', childVal = ''] = strVal.includes(' - ')
        ? strVal.split(' - ')
        : [strVal, ''];
      const parents = field.dynamicOptions || [];
      const activeParent = parents.find(p => p.parentLabel === parentVal);

      return (
        <div>
          {fieldLabel}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ClassicSelect
              value={parentVal}
              onChange={nextParent => onChange(field.id, nextParent)}
              placeholder="Select category..."
              options={[
                { value: '', label: 'Select category...' },
                ...parents.map(p => ({
                  value: p.parentLabel,
                  label: p.parentLabel,
                })),
              ]}
            />
            <ClassicSelect
              value={childVal}
              disabled={!parentVal}
              onChange={nextChild =>
                onChange(
                  field.id,
                  nextChild ? `${parentVal} - ${nextChild}` : parentVal
                )
              }
              placeholder="Select sub-option..."
              options={[
                { value: '', label: 'Select sub-option...' },
                ...(activeParent?.childOptions || []).map(c => ({
                  value: c,
                  label: c,
                })),
              ]}
            />
          </div>
        </div>
      );
    }

    if (field.type === 'MULTIPLE_CHOICE') {
      const selectedList: string[] = Array.isArray(val)
        ? val
        : typeof val === 'string' && val.trim()
        ? val.split(',').map(s => s.trim())
        : [];
      return (
        <div>
          {fieldLabel}
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {(field.options || []).map(opt => {
              const active = selectedList.includes(opt);
              return (
                <ClassicTagPill
                  key={opt}
                  label={opt}
                  selected={active}
                  prefixPlus={!active}
                  onClick={() => {
                    const next = active
                      ? selectedList.filter(i => i !== opt)
                      : [...selectedList, opt];
                    onChange(field.id, next);
                  }}
                />
              );
            })}
          </div>
        </div>
      );
    }

    if (field.type === 'DATE') {
      return (
        <ClassicDateInput
          label={field.name}
          required={field.required}
          value={String(val || '')}
          onChange={nextDate => onChange(field.id, nextDate)}
          placeholder={`Select ${field.name.toLowerCase()}`}
          clearable
        />
      );
    }

    if (field.type === 'MULTILINE_TEXT') {
      return (
        <ClassicTextArea
          label={field.name}
          required={field.required}
          rows={3}
          autoGrow
          value={String(val || '')}
          onChange={e => onChange(field.id, e.target.value)}
          placeholder={field.placeholder || `Enter ${field.name.toLowerCase()}...`}
        />
      );
    }

    if (field.type === 'FILE') {
      return (
        <div>
          {fieldLabel}
          <CustomFileFieldControl
            value={val}
            onChange={next => onChange(field.id, next)}
          />
        </div>
      );
    }

    return (
      <ClassicValidatedInput
        label={field.name}
        required={field.required}
        type={field.type === 'NUMBER' ? 'number' : 'text'}
        value={val === undefined || val === null ? '' : String(val)}
        onChange={e =>
          onChange(
            field.id,
            field.type === 'NUMBER'
              ? e.target.value === ''
                ? ''
                : Number(e.target.value)
              : e.target.value
          )
        }
        onClear={() => onChange(field.id, '')}
        placeholder={field.placeholder || `Enter ${field.name.toLowerCase()}...`}
      />
    );
  };

  return (
    <div className="space-y-4">
      {grouped.map((group, idx) => (
        <div
          key={group.section?.id || `unassigned_${idx}`}
          
          className="border-velaza-200 dark:border-neutral-800 pt-4 border-t space-y-3"
        >
          {group.section?.name && (
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-semibold text-velaza-700 dark:text-neutral-300">
                {group.section.name}
              </h4>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {group.items.map(field => (
              <div
                key={field.id}
                className={
                  field.type === 'MULTILINE_TEXT' ||
                  field.type === 'MULTIPLE_CHOICE' ||
                  field.type === 'DYNAMIC_DROPDOWN'
                    ? 'sm:col-span-2'
                    : ''
                }
              >
                {renderFieldInput(field)}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

interface CustomMemberFieldsOverviewSectionProps {
  fields: CustomMemberFieldDefinition[];
  values?: Record<string, any>;
  onEditMember?: () => void;
}

export const CustomMemberFieldsOverviewSection: React.FC<
  CustomMemberFieldsOverviewSectionProps
> = ({ fields, values = {}, onEditMember }) => {
  const [collapsedSectionKeys, setCollapsedSectionKeys] = useState<Set<string>>(
    () => new Set()
  );

  const toggleSection = (key: string) => {
    setCollapsedSectionKeys(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const sorted = useMemo(
    () => [...fields].sort((a, b) => a.order - b.order),
    [fields]
  );
  const sections = useMemo(
    () => sorted.filter(f => f.type === 'SECTION'),
    [sorted]
  );
  const dataFields = useMemo(
    () => sorted.filter(f => f.type !== 'SECTION'),
    [sorted]
  );

  if (dataFields.length === 0) return null;

  const grouped = [
    ...sections.map(sec => ({
      section: sec,
      items: dataFields.filter(f => f.sectionId === sec.id),
    })),
    {
      section: null,
      items: dataFields.filter(
        f => !f.sectionId || !sections.some(s => s.id === f.sectionId)
      ),
    },
  ].filter(g => g.items.length > 0);

  return (
    <div className="space-y-3.5">
      {grouped.map((group, idx) => {
        const secKey = group.section?.id || `overview_sec_${idx}`;
        const isExpanded = !collapsedSectionKeys.has(secKey);
        return (
          <div
            key={secKey}
            
            className="bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 shadow-card border rounded-2xl overflow-hidden divide-y divide-velaza-100 dark:divide-neutral-800 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={e => {
                  e.stopPropagation();
                  toggleSection(secKey);
                }}
                className="flex-1 min-w-0 px-4 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.03] transition-colors group"
              >
                <h4 className="text-[12px] font-semibold text-velaza-700 dark:text-neutral-300 truncate">
                  {group.section
                    ? group.section.name || 'Profile Section'
                    : 'Extra'}
                </h4>
                <ChevronDown
                  className={`w-4 h-4 text-velaza-500 dark:text-neutral-400 group-hover:text-velaza-900 dark:hover:text-white shrink-0 transition-transform duration-150 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {onEditMember && (
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onEditMember();
                  }}
                  className="pr-4 py-2.5 text-xs font-semibold text-velaza-500 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white cursor-pointer transition-colors shrink-0"
                >
                  Edit
                </button>
              )}
            </div>
            {isExpanded &&
              group.items.map(field => {
                const rawVal = values[field.id];
                const formatted = formatCustomFieldValue(field, rawVal);
                const isFile =
                  field.type === 'FILE' &&
                  rawVal &&
                  typeof rawVal === 'object' &&
                  rawVal.fileUrl;
                const isTagList =
                  Array.isArray(rawVal) &&
                  rawVal.length > 0 &&
                  rawVal.every(v => typeof v === 'string');
                const isSingleSelectVal =
                  (field.type === 'DROPDOWN' ||
                    field.type === 'SELECT' ||
                    field.type === 'DYNAMIC_DROPDOWN' ||
                    field.type === 'MULTIPLE_CHOICE') &&
                  typeof rawVal === 'string' &&
                  rawVal.trim().length > 0;
                const isEmpty = formatted === '—' || !formatted;

                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-3 gap-2 px-4 py-2.5 items-center"
                  >
                    <span className="text-xs font-medium text-velaza-500 dark:text-neutral-400 break-words">
                      {field.name}
                    </span>
                    <span className="col-span-2 text-xs font-medium text-velaza-900 dark:text-white break-words">
                      {isFile ? (
                        <a
                          href={rawVal.fileUrl}
                          download={rawVal.fileName || 'attachment'}
                          className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                        >
                          <Paperclip className="w-3 h-3 shrink-0" />
                          <span>{rawVal.fileName || 'Download File'}</span>
                        </a>
                      ) : isTagList ? (
                        <span className="flex flex-wrap items-center gap-1">
                          {(rawVal as string[]).map(item => (
                            <ClassicColorBadge
                              key={item}
                              tone={getClassicColorToneForText(item)}
                            >
                              {item}
                            </ClassicColorBadge>
                          ))}
                        </span>
                      ) : isSingleSelectVal ? (
                        <ClassicColorBadge tone={getClassicColorToneForText(rawVal)}>
                          {rawVal}
                        </ClassicColorBadge>
                      ) : isEmpty ? (
                        <span className="text-velaza-500 dark:text-neutral-400">Not recorded</span>
                      ) : (
                        formatted
                      )}
                    </span>
                  </div>
                );
              })}
          </div>
        );
      })}
    </div>
  );
};
