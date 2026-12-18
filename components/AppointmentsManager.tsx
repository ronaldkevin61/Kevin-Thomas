import React, { useState, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Calendar,
  Clock,
  Plus,
  Search,
  Filter,
  X,
  ArrowLeft,
  Check,
  User,
  Users,
  MapPin,
  Phone,
  Video,
  Edit,
  Trash2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  LayoutList,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  FileText,
  Lock,
  Bell,
  Heart,
} from 'lucide-react';
import {
  ChurchAppointmentItem,
  ChurchAppointmentTypeConfig,
  PastoralVisitCategory,
  Member,
} from '../types';
import ActionMenu from './ActionMenu';
import { CustomDatePicker } from './CustomDatePicker';
import { CustomTimePicker } from './CustomTimePicker';
import { CustomSelect } from './CustomSelect';
import {
  formatAppDate,
  getMemberInitials,
  getMemberAvatarColor,
} from '../constants';
import PhoneInputWithCountryCode from './PhoneInputWithCountryCode';
import { PageTopActions } from './BulkActionSystem';
import { StandardToggleSwitch } from './StandardUIControls';

const PASTORAL_VISIT_CATEGORY_LABELS: Record<PastoralVisitCategory, string> = {
  HOME_VISIT: 'Home Visit',
  HOSPITAL_VISIT: 'Hospital Visit',
  COUNSELING: 'Pastoral Counseling',
  PRAYER: 'Prayer & Spiritual Care',
  BEREAVEMENT: 'Bereavement Care',
  GENERAL: 'General Pastoral Care',
};

export const DEFAULT_APPOINTMENT_TYPES: ChurchAppointmentTypeConfig[] = [
  {
    id: 'apt_type_pastoral',
    name: 'Pastoral Counseling',
    visitType: 'COUNSELING',
    durationMinutes: 45,
    locationMode: 'IN_PERSON',
    defaultLocation: 'Pastor Study Room 102',
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    startTime: '09:00',
    endTime: '17:00',
    color: 'emerald',
    isActive: true,
  },
  {
    id: 'apt_type_prayer',
    name: 'Prayer & Spiritual Guidance',
    durationMinutes: 30,
    locationMode: 'PHONE',
    defaultLocation: 'Phone Call',
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    startTime: '10:00',
    endTime: '18:00',
    color: 'sky',
    isActive: true,
  },
  {
    id: 'apt_type_baptism',
    name: 'Baptism & Membership Class Prep',
    durationMinutes: 60,
    locationMode: 'IN_PERSON',
    defaultLocation: 'Fellowship Hall',
    availableDays: ['Wed', 'Sat', 'Sun'],
    startTime: '11:00',
    endTime: '16:00',
    color: 'amber',
    isActive: true,
  },
  {
    id: 'apt_type_marriage',
    name: 'Pre-Marital & Family Session',
    durationMinutes: 60,
    locationMode: 'ONLINE',
    defaultLocation: 'Online Video Room',
    availableDays: ['Tue', 'Thu', 'Sat'],
    startTime: '13:00',
    endTime: '19:00',
    color: 'violet',
    isActive: true,
  },
  {
    id: 'apt_type_home_visit',
    name: 'Home & Family Pastoral Visit',
    visitType: 'HOME_VISIT',
    durationMinutes: 60,
    locationMode: 'IN_PERSON',
    defaultLocation: 'Member Home Residence',
    availableDays: ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    startTime: '10:00',
    endTime: '18:00',
    color: 'emerald',
    isActive: true,
  },
  {
    id: 'apt_type_hospital_visit',
    name: 'Hospital & Recovery Visit',
    visitType: 'HOSPITAL_VISIT',
    durationMinutes: 45,
    locationMode: 'IN_PERSON',
    defaultLocation: 'Hospital / Care Facility',
    availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    startTime: '09:00',
    endTime: '20:00',
    color: 'rose',
    isActive: true,
  },
];

export const DEFAULT_CHURCH_APPOINTMENTS: ChurchAppointmentItem[] = [
  {
    id: 'apt_1',
    title: 'Pastoral Counseling & Family Prayer',
    appointmentTypeId: 'apt_type_pastoral',
    appointmentTypeName: 'Pastoral Counseling',
    visitType: 'COUNSELING',
    memberName: 'Sarah Jenkins',
    memberPhone: '+1 555-0142',
    memberEmail: 'sarah.jenkins@example.com',
    hostName: 'Pastor David Miller',
    assistingLeaderName: 'Elder Hannah Ruth',
    date: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
    startTime: '10:00',
    endTime: '10:45',
    locationMode: 'IN_PERSON',
    locationDetail: 'Pastor Study Room 102',
    status: 'BOOKED',
    notes: 'Follow-up on family prayer request and ministry involvement.',
    isConfidentialNotes: true,
    followUpReminder: true,
    followUpDate: new Date(Date.now() + 86400000 * 9).toISOString().slice(0, 10),
    createdAt: new Date().toISOString(),
  },
  {
    id: 'apt_2',
    title: 'Home Pastoral Visit & Blessing',
    appointmentTypeId: 'apt_type_home_visit',
    appointmentTypeName: 'Home & Family Pastoral Visit',
    visitType: 'HOME_VISIT',
    memberName: 'Michael Chen',
    memberPhone: '+1 555-0198',
    memberEmail: 'mchen@example.com',
    hostName: 'Pastor David Miller',
    assistingLeaderName: 'Deacon Samuel',
    date: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
    startTime: '14:00',
    endTime: '15:00',
    locationMode: 'IN_PERSON',
    locationDetail: 'Chen Family Residence',
    status: 'BOOKED',
    notes: 'Home blessing and prayer with the household.',
    followUpReminder: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'apt_3',
    title: 'Hospital Recovery Prayer Visit',
    appointmentTypeId: 'apt_type_hospital_visit',
    appointmentTypeName: 'Hospital & Recovery Visit',
    visitType: 'HOSPITAL_VISIT',
    memberName: 'Daniel Brooks',
    memberPhone: '+1 555-0164',
    hostName: 'Elder Hannah Ruth',
    date: new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10),
    startTime: '11:00',
    endTime: '11:45',
    locationMode: 'IN_PERSON',
    locationDetail: 'St. Luke Medical Center — Room 408',
    status: 'COMPLETED',
    notes: 'Prayed together for recovery and family strength.',
    isConfidentialNotes: true,
    followUpReminder: true,
    followUpDate: new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10),
    createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
];

const TIME_SLOTS_PRESETS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
];

function computeEndTime(startTime: string, durationMinutes: number): string {
  const [hStr, mStr] = (startTime || '09:00').split(':');
  const totalMins =
    (parseInt(hStr || '9', 10) || 9) * 60 +
    (parseInt(mStr || '0', 10) || 0) +
    durationMinutes;
  const endH = Math.floor(totalMins / 60) % 24;
  const endM = totalMins % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

interface AppointmentsManagerProps {
  appointments?: ChurchAppointmentItem[];
  appointmentTypes?: ChurchAppointmentTypeConfig[];
  onSaveAppointments?: (next: ChurchAppointmentItem[]) => void;
  onSaveAppointmentTypes?: (next: ChurchAppointmentTypeConfig[]) => void;
  members: Member[];
  churchName?: string;
}

export const AppointmentsManager: React.FC<AppointmentsManagerProps> = ({
  appointments,
  appointmentTypes,
  onSaveAppointments,
  onSaveAppointmentTypes,
  members,
}) => {
  const effectiveTypes = useMemo(
    () =>
      appointmentTypes && appointmentTypes.length > 0
        ? appointmentTypes
        : DEFAULT_APPOINTMENT_TYPES,
    [appointmentTypes]
  );

  const effectiveAppointments = useMemo(
    () =>
      appointments && appointments.length > 0
        ? appointments
        : DEFAULT_CHURCH_APPOINTMENTS,
    [appointments]
  );

  // Main tabs: UPCOMING | PAST | TYPES
  const [activeTab, setActiveTab] = useState<'UPCOMING' | 'PAST' | 'TYPES'>(
    'UPCOMING'
  );
  const [isDesktopAddOpen, setIsDesktopAddOpen] = useState(false);

  // Search & Filter Popover
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'BOOKED' | 'COMPLETED' | 'CANCELLED'
  >('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [hostFilter, setHostFilter] = useState<string>('ALL');
  const [modeFilter, setModeFilter] = useState<
    'ALL' | 'IN_PERSON' | 'PHONE' | 'ONLINE'
  >('ALL');

  // In-page full-window modes (never covers mobile hamburger header)
  const [activeWorkspace, setActiveWorkspace] = useState<
    'NONE' | 'OVERVIEW' | 'FORM' | 'TYPE_FORM'
  >('NONE');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<
    string | null
  >(null);
  const [editingAppointment, setEditingAppointment] =
    useState<ChurchAppointmentItem | null>(null);

  // Appointment Form State
  const [formTitle, setFormTitle] = useState('');
  const [formTypeId, setFormTypeId] = useState(
    effectiveTypes[0]?.id || 'apt_type_pastoral'
  );
  const [formMemberId, setFormMemberId] = useState('');
  const [formMemberName, setFormMemberName] = useState('');
  const [formMemberPhone, setFormMemberPhone] = useState('');
  const [formMemberEmail, setFormMemberEmail] = useState('');
  const [formHostName, setFormHostName] = useState('Pastor David Miller');
  const [formDate, setFormDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [formStartTime, setFormStartTime] = useState('10:00');
  const [formEndTime, setFormEndTime] = useState('10:45');
  const [formLocationMode, setFormLocationMode] = useState<
    'IN_PERSON' | 'PHONE' | 'ONLINE'
  >('IN_PERSON');
  const [formLocationDetail, setFormLocationDetail] = useState(
    'Pastor Study Room 102'
  );
  const [formStatus, setFormStatus] = useState<
    'BOOKED' | 'COMPLETED' | 'CANCELLED'
  >('BOOKED');
  const [formNotes, setFormNotes] = useState('');
  const [formVisitType, setFormVisitType] =
    useState<PastoralVisitCategory>('COUNSELING');
  const [formAssistingLeaderName, setFormAssistingLeaderName] = useState('');
  const [formIsConfidentialNotes, setFormIsConfidentialNotes] = useState(false);
  const [formFollowUpReminder, setFormFollowUpReminder] = useState(false);
  const [formFollowUpDate, setFormFollowUpDate] = useState(() =>
    new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10)
  );

  // Appointment Type Form State
  const [editingType, setEditingType] =
    useState<ChurchAppointmentTypeConfig | null>(null);
  const [typeName, setTypeName] = useState('');
  const [typeDuration, setTypeDuration] = useState<number>(45);
  const [typeLocationMode, setTypeLocationMode] = useState<
    'IN_PERSON' | 'PHONE' | 'ONLINE'
  >('IN_PERSON');
  const [typeDefaultLocation, setTypeDefaultLocation] = useState('');
  const [typeDays, setTypeDays] = useState<string[]>([
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
  ]);
  const [typeStartTime, setTypeStartTime] = useState('09:00');
  const [typeEndTime, setTypeEndTime] = useState('17:00');

  // Confirmation Modals
  const [confirmDeleteApt, setConfirmDeleteApt] =
    useState<ChurchAppointmentItem | null>(null);
  const [confirmSaveAptEdit, setConfirmSaveAptEdit] = useState(false);
  const [confirmDeleteType, setConfirmDeleteType] =
    useState<ChurchAppointmentTypeConfig | null>(null);

  // Mobile FAB quick-choice menu
  const [isMobileFabOpen, setIsMobileFabOpen] = useState(false);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const allHosts = useMemo(() => {
    const set = new Set<string>(['Pastor David Miller', 'Elder Hannah Ruth']);
    effectiveAppointments.forEach(a => {
      if (a.hostName?.trim()) set.add(a.hostName.trim());
    });
    return Array.from(set);
  }, [effectiveAppointments]);

  const activeFilterCount = useMemo(() => {
    let c = 0;
    if (statusFilter !== 'ALL') c++;
    if (typeFilter !== 'ALL') c++;
    if (hostFilter !== 'ALL') c++;
    if (modeFilter !== 'ALL') c++;
    return c;
  }, [statusFilter, typeFilter, hostFilter, modeFilter]);

  const filteredAppointments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return effectiveAppointments
      .filter(apt => {
        if (activeTab === 'UPCOMING') {
          if (apt.date < todayIso && apt.status !== 'BOOKED') return false;
          if (apt.status === 'COMPLETED' || apt.status === 'CANCELLED') {
            if (apt.date < todayIso) return false;
          }
        } else if (activeTab === 'PAST') {
          const isPast =
            apt.date < todayIso ||
            apt.status === 'COMPLETED' ||
            apt.status === 'CANCELLED';
          if (!isPast) return false;
        }

        if (statusFilter !== 'ALL' && apt.status !== statusFilter) return false;
        if (typeFilter !== 'ALL' && apt.appointmentTypeId !== typeFilter)
          return false;
        if (hostFilter !== 'ALL' && apt.hostName !== hostFilter) return false;
        if (modeFilter !== 'ALL' && apt.locationMode !== modeFilter)
          return false;

        if (q) {
          const hay =
            `${apt.title} ${apt.memberName} ${apt.hostName} ${apt.appointmentTypeName} ${apt.locationDetail || ''} ${apt.notes || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = a.date.localeCompare(b.date);
        if (cmp !== 0) return activeTab === 'PAST' ? -cmp : cmp;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [
    effectiveAppointments,
    activeTab,
    todayIso,
    statusFilter,
    typeFilter,
    hostFilter,
    modeFilter,
    searchTerm,
  ]);

  const selectedAppointment = useMemo(
    () =>
      effectiveAppointments.find(a => a.id === selectedAppointmentId) || null,
    [effectiveAppointments, selectedAppointmentId]
  );

  const saveAppointmentsList = (next: ChurchAppointmentItem[]) => {
    onSaveAppointments?.(next);
  };

  const saveTypesList = (next: ChurchAppointmentTypeConfig[]) => {
    onSaveAppointmentTypes?.(next);
  };

  const openNewAppointmentForm = (presetDate?: string) => {
    const defaultType = effectiveTypes[0] || DEFAULT_APPOINTMENT_TYPES[0];
    setEditingAppointment(null);
    setFormTitle(defaultType.name);
    setFormTypeId(defaultType.id);
    setFormVisitType(defaultType.visitType || 'COUNSELING');
    setFormMemberId('');
    setFormMemberName('');
    setFormMemberPhone('');
    setFormMemberEmail('');
    setFormHostName(allHosts[0] || 'Pastor David Miller');
    setFormAssistingLeaderName('');
    setFormDate(presetDate || todayIso);
    setFormStartTime('10:00');
    setFormEndTime(computeEndTime('10:00', defaultType.durationMinutes));
    setFormLocationMode(defaultType.locationMode);
    setFormLocationDetail(defaultType.defaultLocation || '');
    setFormStatus('BOOKED');
    setFormNotes('');
    setFormIsConfidentialNotes(false);
    setFormFollowUpReminder(false);
    setFormFollowUpDate(
      new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10)
    );
    setActiveWorkspace('FORM');
  };

  const openEditAppointmentForm = (apt: ChurchAppointmentItem) => {
    setEditingAppointment(apt);
    setFormTitle(apt.title);
    setFormTypeId(apt.appointmentTypeId);
    setFormVisitType(apt.visitType || 'COUNSELING');
    setFormMemberId(apt.memberId || '');
    setFormMemberName(apt.memberName);
    setFormMemberPhone(apt.memberPhone || '');
    setFormMemberEmail(apt.memberEmail || '');
    setFormHostName(apt.hostName);
    setFormAssistingLeaderName(apt.assistingLeaderName || '');
    setFormDate(apt.date);
    setFormStartTime(apt.startTime);
    setFormEndTime(apt.endTime);
    setFormLocationMode(apt.locationMode);
    setFormLocationDetail(apt.locationDetail || '');
    setFormStatus(apt.status);
    setFormNotes(apt.notes || '');
    setFormIsConfidentialNotes(Boolean(apt.isConfidentialNotes));
    setFormFollowUpReminder(Boolean(apt.followUpReminder));
    setFormFollowUpDate(
      apt.followUpDate ||
        new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10)
    );
    setActiveWorkspace('FORM');
  };

  const executeSaveAppointment = () => {
    const chosenType =
      effectiveTypes.find(t => t.id === formTypeId) || effectiveTypes[0];
    const finalMemberName = formMemberName.trim() || 'Guest / Member';
    const finalTitle =
      formTitle.trim() || chosenType?.name || 'Pastoral Care Session';

    const payload: ChurchAppointmentItem = {
      id: editingAppointment?.id || `apt_${Date.now()}`,
      title: finalTitle,
      appointmentTypeId: chosenType?.id || 'apt_type_pastoral',
      appointmentTypeName: chosenType?.name || 'Pastoral Counseling',
      visitType: formVisitType,
      memberId: formMemberId || undefined,
      memberName: finalMemberName,
      memberPhone: formMemberPhone.trim() || undefined,
      memberEmail: formMemberEmail.trim() || undefined,
      hostName: formHostName.trim() || 'Pastor',
      assistingLeaderName: formAssistingLeaderName.trim() || undefined,
      date: formDate,
      startTime: formStartTime,
      endTime: formEndTime,
      locationMode: formLocationMode,
      locationDetail: formLocationDetail.trim() || undefined,
      status: formStatus,
      notes: formNotes.trim() || undefined,
      isConfidentialNotes: formIsConfidentialNotes,
      followUpReminder: formFollowUpReminder,
      followUpDate: formFollowUpReminder ? formFollowUpDate : undefined,
      createdAt: editingAppointment?.createdAt || new Date().toISOString(),
    };

    if (editingAppointment) {
      saveAppointmentsList(
        effectiveAppointments.map(a =>
          a.id === editingAppointment.id ? payload : a
        )
      );
      setSelectedAppointmentId(payload.id);
      setActiveWorkspace('OVERVIEW');
    } else {
      saveAppointmentsList([payload, ...effectiveAppointments]);
      setActiveWorkspace('NONE');
    }
    setConfirmSaveAptEdit(false);
  };

  const handleOpenTypeForm = (typeItem?: ChurchAppointmentTypeConfig) => {
    if (typeItem) {
      setEditingType(typeItem);
      setTypeName(typeItem.name);
      setTypeDuration(typeItem.durationMinutes);
      setTypeLocationMode(typeItem.locationMode);
      setTypeDefaultLocation(typeItem.defaultLocation || '');
      setTypeDays(typeItem.availableDays);
      setTypeStartTime(typeItem.startTime);
      setTypeEndTime(typeItem.endTime);
    } else {
      setEditingType(null);
      setTypeName('');
      setTypeDuration(45);
      setTypeLocationMode('IN_PERSON');
      setTypeDefaultLocation('Main Church Office');
      setTypeDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
      setTypeStartTime('09:00');
      setTypeEndTime('17:00');
    }
    setActiveWorkspace('TYPE_FORM');
  };

  const handleSaveAppointmentType = () => {
    if (!typeName.trim()) return;
    const nextItem: ChurchAppointmentTypeConfig = {
      id: editingType?.id || `apt_type_${Date.now()}`,
      name: typeName.trim(),
      durationMinutes: Number(typeDuration) || 30,
      locationMode: typeLocationMode,
      defaultLocation: typeDefaultLocation.trim() || undefined,
      availableDays:
        typeDays.length > 0 ? typeDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      startTime: typeStartTime,
      endTime: typeEndTime,
      color: editingType?.color || 'emerald',
      isActive: true,
    };

    if (editingType) {
      saveTypesList(
        effectiveTypes.map(t => (t.id === editingType.id ? nextItem : t))
      );
    } else {
      saveTypesList([...effectiveTypes, nextItem]);
    }
    setActiveWorkspace('NONE');
  };

  const renderStatusBadge = (status: ChurchAppointmentItem['status']) => {
    if (status === 'COMPLETED') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
          <CheckCircle2 className="w-3 h-3" />
          Completed
        </span>
      );
    }
    if (status === 'CANCELLED') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30">
          <XCircle className="w-3 h-3" />
          Cancelled
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30">
        <Clock className="w-3 h-3" />
        Booked
      </span>
    );
  };

  const renderModeBadge = (mode: ChurchAppointmentItem['locationMode']) => {
    if (mode === 'PHONE') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
          <Phone className="w-3 h-3 text-amber-600 dark:text-amber-400" />
          Phone Call
        </span>
      );
    }
    if (mode === 'ONLINE') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
          <Video className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
          Online Video
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
        <MapPin className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
        In-Person
      </span>
    );
  };

  // ============================================================================
  // IN-PAGE FULL-WINDOW 1: PASTORAL CARE OVERVIEW WORKSPACE (Separated Cards)
  // ============================================================================
  if (activeWorkspace === 'OVERVIEW' && selectedAppointment) {
    return (
      <div className="space-y-4 pb-24 animate-fade-in">
        {/* Standalone Back to Pastoral Care Button */}
        <div>
          <button
            type="button"
            onClick={() => setActiveWorkspace('NONE')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Pastoral Care</span>
          </button>
        </div>

        {/* Separated Card 1: Session Title, Status Badge & 3-Dot Menu */}
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  {selectedAppointment.appointmentTypeName}
                </span>
                {selectedAppointment.visitType && (
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                    {PASTORAL_VISIT_CATEGORY_LABELS[
                      selectedAppointment.visitType
                    ] || selectedAppointment.visitType}
                  </span>
                )}
                {renderModeBadge(selectedAppointment.locationMode)}
                {renderStatusBadge(selectedAppointment.status)}
                {selectedAppointment.isConfidentialNotes && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                    <Lock className="w-3 h-3" />
                    Confidential
                  </span>
                )}
                {selectedAppointment.followUpReminder && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                    <Bell className="w-3 h-3" />
                    Follow-Up{' '}
                    {selectedAppointment.followUpDate
                      ? formatAppDate(selectedAppointment.followUpDate)
                      : 'Scheduled'}
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-velaza-900 dark:text-white">
                {selectedAppointment.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ActionMenu
                items={[
                  {
                    label: 'Edit Pastoral Care',
                    icon: Edit,
                    onClick: () => openEditAppointmentForm(selectedAppointment),
                  },
                  {
                    label: 'Mark Completed',
                    icon: CheckCircle2,
                    onClick: () =>
                      saveAppointmentsList(
                        effectiveAppointments.map(a =>
                          a.id === selectedAppointment.id
                            ? { ...a, status: 'COMPLETED' }
                            : a
                        )
                      ),
                  },
                  {
                    label: 'Mark Cancelled',
                    icon: XCircle,
                    onClick: () =>
                      saveAppointmentsList(
                        effectiveAppointments.map(a =>
                          a.id === selectedAppointment.id
                            ? { ...a, status: 'CANCELLED' }
                            : a
                        )
                      ),
                  },
                  {
                    label: 'Delete Pastoral Care',
                    icon: Trash2,
                    variant: 'danger' as const,
                    skipConfirm: true,
                    onClick: () => setConfirmDeleteApt(selectedAppointment),
                  },
                ]}
              />
            </div>
          </div>

          {/* Quick Status Switcher */}
          <div className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/70 dark:border-neutral-700 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-velaza-700 dark:text-neutral-300">
              Pastoral Care Status
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { id: 'BOOKED', label: 'Booked' },
                  { id: 'COMPLETED', label: 'Completed' },
                  { id: 'CANCELLED', label: 'Cancelled' },
                ] as const
              ).map(st => {
                const isSelected = selectedAppointment.status === st.id;
                const buttonColorClasses =
                  st.id === 'COMPLETED'
                    ? isSelected
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                    : st.id === 'CANCELLED'
                    ? isSelected
                      ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70 hover:bg-rose-100 dark:hover:bg-rose-900/50'
                    : isSelected
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-sky-50/80 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/70 hover:bg-sky-100 dark:hover:bg-sky-900/50';
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() =>
                      saveAppointmentsList(
                        effectiveAppointments.map(a =>
                          a.id === selectedAppointment.id
                            ? { ...a, status: st.id }
                            : a
                        )
                      )
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${buttonColorClasses}`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Separated Card 2: Schedule & Location Details */}
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
            Schedule &amp; Location
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-700 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400">
                Scheduled Date &amp; Time Slot
              </span>
              <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{formatAppDate(selectedAppointment.date)}</span>
              </p>
              <p className="text-xs font-mono font-semibold text-velaza-600 dark:text-neutral-300 pl-6">
                {selectedAppointment.startTime} – {selectedAppointment.endTime}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-700 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400">
                Location / Meeting Channel
              </span>
              <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {selectedAppointment.locationDetail ||
                    selectedAppointment.locationMode}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Separated Card 3: Attendee & Host */}
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
            Participants
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-700 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400">
                Care Recipient / Member
              </span>
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-full border font-bold text-xs flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                    selectedAppointment.memberName
                  )}`}
                >
                  {getMemberInitials(selectedAppointment.memberName)}
                </div>
                <span className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                  {selectedAppointment.memberName}
                </span>
              </div>
              {(selectedAppointment.memberPhone ||
                selectedAppointment.memberEmail) && (
                <p className="text-xs text-velaza-500 dark:text-neutral-400 pl-10">
                  {[
                    selectedAppointment.memberPhone,
                    selectedAppointment.memberEmail,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-velaza-50/60 dark:bg-neutral-800/60 border border-velaza-200/80 dark:border-neutral-700 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-velaza-400">
                Assigned Pastor &amp; Care Team
              </span>
              <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{selectedAppointment.hostName}</span>
              </p>
              {selectedAppointment.assistingLeaderName && (
                <p className="text-xs text-velaza-600 dark:text-neutral-300 pl-6">
                  Assisting Elder / Care Team:{' '}
                  <strong className="text-velaza-900 dark:text-white">
                    {selectedAppointment.assistingLeaderName}
                  </strong>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Separated Card 4: Pastoral Care Notes */}
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-sm font-bold text-velaza-900 dark:text-white">
              Pastoral Care Notes
            </label>
            {selectedAppointment.isConfidentialNotes && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400">
                <Lock className="w-3.5 h-3.5" />
                Confidential Pastoral Record
              </span>
            )}
          </div>
          <textarea
            rows={4}
            value={selectedAppointment.notes || ''}
            placeholder="Add pastoral or session notes here..."
            onChange={e => {
              const nextNotes = e.target.value;
              saveAppointmentsList(
                effectiveAppointments.map(a =>
                  a.id === selectedAppointment.id
                    ? { ...a, notes: nextNotes }
                    : a
                )
              );
              e.currentTarget.style.height = 'auto';
              e.currentTarget.style.height = `${Math.max(96, e.currentTarget.scrollHeight)}px`;
            }}
            className="w-full min-h-[96px] px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800/60 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500 resize-y"
          />
        </div>
      </div>
    );
  }

  // ============================================================================
  // IN-PAGE FULL-WINDOW 2: ADD / EDIT APPOINTMENT FORM (Two-Column Desktop Layout)
  // ============================================================================
  if (activeWorkspace === 'FORM') {
    const selectedTypeObj =
      effectiveTypes.find(t => t.id === formTypeId) || effectiveTypes[0];

    return (
      <div className="space-y-4 pb-24 animate-fade-in">
        {/* Standalone Back Button */}
        <div>
          <button
            type="button"
            onClick={() =>
              setActiveWorkspace(editingAppointment ? 'OVERVIEW' : 'NONE')
            }
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              {editingAppointment ? 'Back to Overview' : 'Back to Pastoral Care'}
            </span>
          </button>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-velaza-100 dark:border-neutral-800 pb-3.5">
            <h2 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
              {editingAppointment
                ? 'Edit Pastoral Care Session'
                : 'Schedule Pastoral Care'}
            </h2>
          </div>

          {/* Two-Column Desktop Layout: Left = Session & Participants, Right = Schedule, Mode & Pastoral Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {/* LEFT COLUMN: Care Type, Title, Member & Lead Pastor */}
            <div className="space-y-4 p-4 rounded-2xl bg-velaza-50/40 dark:bg-neutral-950/50 border border-velaza-200/70 dark:border-neutral-800">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                SESSION &amp; PARTICIPANTS
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                    Care &amp; Session Type *
                  </label>
                  <CustomSelect
                    value={formTypeId}
                    onChange={nextId => {
                      setFormTypeId(nextId);
                      const found = effectiveTypes.find(t => t.id === nextId);
                      if (found) {
                        if (!editingAppointment) {
                          setFormTitle(found.name);
                        }
                        if (found.visitType) {
                          setFormVisitType(found.visitType);
                        }
                        setFormLocationMode(found.locationMode);
                        if (found.defaultLocation) {
                          setFormLocationDetail(found.defaultLocation);
                        }
                        setFormEndTime(
                          computeEndTime(formStartTime, found.durationMinutes)
                        );
                      }
                    }}
                    options={effectiveTypes.map(t => ({
                      value: t.id,
                      label: `${t.name} (${t.durationMinutes}m)`,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                    Pastoral Visit Category
                  </label>
                  <CustomSelect
                    value={formVisitType}
                    onChange={val =>
                      setFormVisitType(val as PastoralVisitCategory)
                    }
                    options={[
                      { value: 'HOME_VISIT', label: 'Home Visit' },
                      { value: 'HOSPITAL_VISIT', label: 'Hospital Visit' },
                      { value: 'COUNSELING', label: 'Pastoral Counseling' },
                      { value: 'PRAYER', label: 'Prayer & Spiritual Care' },
                      { value: 'BEREAVEMENT', label: 'Bereavement Care' },
                      { value: 'GENERAL', label: 'General Pastoral Care' },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                  Pastoral Care Title *
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  placeholder="e.g., Home Visit & Family Prayer"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Church Member Selector with Phone Number */}
              <div className="space-y-2 pt-1 border-t border-velaza-200/60 dark:border-neutral-800">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Select Church Member (Name &amp; Phone)
                </label>
                <CustomSelect
                  value={formMemberId}
                  onChange={mId => {
                    setFormMemberId(mId);
                    const found = members.find(m => m.id === mId);
                    if (found) {
                      setFormMemberName(found.name);
                      setFormMemberPhone(found.mobile || '');
                      setFormMemberEmail(found.email || '');
                    }
                  }}
                  options={[
                    { value: '', label: 'Custom / Walk-In Attendee' },
                    ...members.map(m => ({
                      value: m.id,
                      label: m.mobile ? `${m.name} (${m.mobile})` : m.name,
                    })),
                  ]}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={formMemberName}
                    onChange={e => setFormMemberName(e.target.value)}
                    placeholder="Attendee Name *"
                    className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <PhoneInputWithCountryCode
                    value={formMemberPhone}
                    onChange={setFormMemberPhone}
                    placeholder="Attendee Phone (Optional)"
                    compact
                  />
                </div>
              </div>

              {/* Lead Pastor / Care Host Selector with Phone Number */}
              <div className="space-y-2 pt-1 border-t border-velaza-200/60 dark:border-neutral-800">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Lead Pastor / Care Host *
                </label>
                <CustomSelect
                  value={allHosts.includes(formHostName) ? formHostName : ''}
                  onChange={val => {
                    if (val) setFormHostName(val);
                  }}
                  options={[
                    ...allHosts.map(h => {
                      const matchedMem = members.find(
                        m => m.name.trim().toLowerCase() === h.trim().toLowerCase()
                      );
                      return {
                        value: h,
                        label: matchedMem?.mobile
                          ? `${h} (${matchedMem.mobile})`
                          : h,
                      };
                    }),
                    ...members
                      .filter(m => !allHosts.includes(m.name))
                      .slice(0, 20)
                      .map(m => ({
                        value: m.name,
                        label: m.mobile ? `${m.name} (${m.mobile})` : m.name,
                      })),
                  ]}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={formHostName}
                    onChange={e => setFormHostName(e.target.value)}
                    placeholder="Lead pastor / host name..."
                    className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    value={formAssistingLeaderName}
                    onChange={e => setFormAssistingLeaderName(e.target.value)}
                    placeholder="Assisting Elder / Care Team (Optional)"
                    className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Date, Time Slots, Meeting Mode, Status & Pastoral Notes */}
            <div className="space-y-4 p-4 rounded-2xl bg-velaza-50/40 dark:bg-neutral-950/50 border border-velaza-200/70 dark:border-neutral-800">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <CustomDatePicker
                    label="Appointment Date"
                    value={formDate}
                    onChange={setFormDate}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                    Meeting Mode
                  </label>
                  <CustomSelect
                    value={formLocationMode}
                    onChange={val =>
                      setFormLocationMode(
                        val as 'IN_PERSON' | 'PHONE' | 'ONLINE'
                      )
                    }
                    options={[
                      { value: 'IN_PERSON', label: 'In-Person' },
                      { value: 'PHONE', label: 'Phone Call' },
                      { value: 'ONLINE', label: 'Online Video' },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                    Status
                  </label>
                  <CustomSelect
                    value={formStatus}
                    onChange={val =>
                      setFormStatus(val as 'BOOKED' | 'COMPLETED' | 'CANCELLED')
                    }
                    options={[
                      { value: 'BOOKED', label: 'Booked' },
                      { value: 'COMPLETED', label: 'Completed' },
                      { value: 'CANCELLED', label: 'Cancelled' },
                    ]}
                  />
                </div>
              </div>

              {/* Quick Time Slots & Start/End Time Pickers */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                  Available Time Slots ({selectedTypeObj?.durationMinutes || 45}{' '}
                  mins)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {TIME_SLOTS_PRESETS.map(slot => {
                    const isSelected = formStartTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setFormStartTime(slot);
                          setFormEndTime(
                            computeEndTime(
                              slot,
                              selectedTypeObj?.durationMinutes || 45
                            )
                          );
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600'
                            : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700 hover:border-emerald-500/50'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <CustomTimePicker
                    label="Start Time"
                    value={formStartTime}
                    onChange={val => {
                      setFormStartTime(val);
                      setFormEndTime(
                        computeEndTime(
                          val,
                          selectedTypeObj?.durationMinutes || 45
                        )
                      );
                    }}
                  />
                  <CustomTimePicker
                    label="End Time"
                    value={formEndTime}
                    onChange={setFormEndTime}
                  />
                </div>
              </div>

              {/* Location Detail */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                  Room / Phone / Meeting Link
                </label>
                <input
                  type="text"
                  value={formLocationDetail}
                  onChange={e => setFormLocationDetail(e.target.value)}
                  placeholder="e.g., Pastor Study Room 102 or Zoom Link"
                  className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {/* Pastoral Care Notes + Confidential & Follow-Up Toggles */}
              <div className="space-y-3 pt-2 border-t border-velaza-200/60 dark:border-neutral-800">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-velaza-500 dark:text-neutral-400">
                  PASTORAL CARE NOTES &amp; REMINDERS
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-velaza-800 dark:text-neutral-200">
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Confidential Notes</span>
                    </span>
                    <StandardToggleSwitch
                      checked={formIsConfidentialNotes}
                      onChange={setFormIsConfidentialNotes}
                      ariaLabel="Confidential Notes"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-velaza-800 dark:text-neutral-200">
                      <Bell className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Follow-Up Reminder</span>
                    </span>
                    <StandardToggleSwitch
                      checked={formFollowUpReminder}
                      onChange={setFormFollowUpReminder}
                      ariaLabel="Follow-Up Reminder"
                    />
                  </div>
                </div>

                {formFollowUpReminder && (
                  <div className="w-56">
                    <CustomDatePicker
                      label="Follow-Up Reminder Date"
                      value={formFollowUpDate}
                      onChange={setFormFollowUpDate}
                    />
                  </div>
                )}

                <textarea
                  rows={3}
                  value={formNotes}
                  onChange={e => {
                    setFormNotes(e.target.value);
                    e.currentTarget.style.height = 'auto';
                    e.currentTarget.style.height = `${Math.max(80, e.currentTarget.scrollHeight)}px`;
                  }}
                  placeholder="Add pastoral care notes, prayer needs, or visit details..."
                  className="w-full min-h-[80px] px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500 resize-y"
                />
              </div>
            </div>
          </div>

          {/* Bottom Save Button */}
          <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                setActiveWorkspace(editingAppointment ? 'OVERVIEW' : 'NONE')
              }
              className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (editingAppointment) {
                  setConfirmSaveAptEdit(true);
                } else {
                  executeSaveAppointment();
                }
              }}
              className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                {editingAppointment ? 'Save Changes' : 'Save Pastoral Care'}
              </span>
            </button>
          </div>
        </div>

        {/* Confirm Save Edit Modal */}
        {confirmSaveAptEdit && (
          <div
            onClick={() => setConfirmSaveAptEdit(false)}
            className="fixed inset-0 z-[190] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={e => e.stopPropagation()}
              className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-5 space-y-4 animate-fade-in"
            >
              <h4 className="text-sm font-black text-velaza-900 dark:text-white">
                Save Appointment Changes?
              </h4>
              <p className="text-xs text-velaza-600 dark:text-neutral-400">
                Are you sure you want to save the updated schedule details for
                this appointment?
              </p>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setConfirmSaveAptEdit(false)}
                  className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeSaveAppointment}
                  className="px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold"
                >
                  Confirm Save
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // IN-PAGE FULL-WINDOW 3: APPOINTMENT TYPE & AVAILABILITY FORM
  // ============================================================================
  if (activeWorkspace === 'TYPE_FORM') {
    const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return (
      <div className="space-y-4 pb-24 animate-fade-in">
        {/* Standalone Back Button */}
        <div>
          <button
            type="button"
            onClick={() => setActiveWorkspace('NONE')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Pastoral Care</span>
          </button>
        </div>

        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-velaza-100 dark:border-neutral-800 pb-3.5">
            <h2 className="text-base sm:text-lg font-bold text-velaza-900 dark:text-white">
              {editingType
                ? 'Edit Pastoral Care Type'
                : 'New Pastoral Care Type'}
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                Pastoral Care Type Name *
              </label>
              <input
                type="text"
                value={typeName}
                onChange={e => setTypeName(e.target.value)}
                placeholder="e.g., Pastoral Counseling"
                className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800/60 text-xs sm:text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                  Slot Duration
                </label>
                <CustomSelect
                  value={String(typeDuration)}
                  onChange={v => setTypeDuration(Number(v) || 30)}
                  options={[
                    { value: '15', label: '15 Minutes' },
                    { value: '30', label: '30 Minutes' },
                    { value: '45', label: '45 Minutes' },
                    { value: '60', label: '60 Minutes' },
                    { value: '90', label: '90 Minutes' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                  Default Meeting Mode
                </label>
                <CustomSelect
                  value={typeLocationMode}
                  onChange={v =>
                    setTypeLocationMode(v as 'IN_PERSON' | 'PHONE' | 'ONLINE')
                  }
                  options={[
                    { value: 'IN_PERSON', label: 'In-Person' },
                    { value: 'PHONE', label: 'Phone Call' },
                    { value: 'ONLINE', label: 'Online Video' },
                  ]}
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                Default Room / Location
              </label>
              <input
                type="text"
                value={typeDefaultLocation}
                onChange={e => setTypeDefaultLocation(e.target.value)}
                placeholder="e.g., Pastor Study Room 102"
                className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800/60 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1.5">
                Available Days of Week
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_DAYS.map(day => {
                  const active = typeDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setTypeDays(prev =>
                          prev.includes(day)
                            ? prev.filter(d => d !== day)
                            : [...prev, day]
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600'
                          : 'bg-velaza-50 dark:bg-neutral-800/60 text-velaza-700 dark:text-neutral-300 border-velaza-200 dark:border-neutral-700'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <CustomTimePicker
                label="Availability Start"
                value={typeStartTime}
                onChange={setTypeStartTime}
              />
              <CustomTimePicker
                label="Availability End"
                value={typeEndTime}
                onChange={setTypeEndTime}
              />
            </div>

            <div className="pt-3 border-t border-velaza-100 dark:border-neutral-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveWorkspace('NONE')}
                className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAppointmentType}
                className="px-5 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save Appointment Type</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // MAIN PASTORAL CARE PAGE VIEW
  // ============================================================================
  return (
    <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
      {/* Top Bar: Clean Title (Desktop) + Search + Filter Popover + Desktop Add Button */}
      <div className="hidden xl:flex items-center justify-between gap-2">
        <div className="hidden xl:flex items-center gap-2 min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate">
            Pastoral Care
          </h1>
          <span className="px-2 py-0.5 bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-slate-400 text-xs font-semibold rounded-full border border-velaza-200 dark:border-neutral-700 font-mono shrink-0">
            {activeTab === 'TYPES'
              ? effectiveTypes.length
              : filteredAppointments.length}
          </span>
        </div>

        <PageTopActions includeThreeDotMenu>
          {/* Expandable Search Button */}
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen(prev => {
                const next = !prev;
                if (next) {
                  setTimeout(() => searchInputRef.current?.focus(), 40);
                } else {
                  setSearchTerm('');
                }
                return next;
              });
            }}
            title="Search appointments"
            className={`relative w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
              isSearchOpen || Boolean(searchTerm)
                ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-600 shadow-sm'
                : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          {/* Filter Popover Button */}
          {activeTab !== 'TYPES' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsFilterOpen(prev => !prev)}
                title="Filter appointments"
                className={`relative h-9 px-2.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
                  isFilterOpen || activeFilterCount > 0
                    ? 'bg-velaza-800 border-velaza-800 text-white dark:bg-emerald-600 dark:border-emerald-500 shadow-sm'
                    : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800'
                }`}
              >
                <Filter
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isFilterOpen || activeFilterCount > 0
                      ? 'text-white'
                      : 'text-emerald-600'
                  }`}
                />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-white text-[10px] font-mono">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {isFilterOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsFilterOpen(false)}
                  />
                  <div className="fixed sm:absolute z-50 top-16 sm:top-auto left-3 right-3 sm:left-auto sm:right-0 sm:mt-2 sm:w-80 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-2xl p-4 space-y-3 animate-fade-in">
                    <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-velaza-800 dark:text-white">
                        Filter Appointments
                      </span>
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setStatusFilter('ALL');
                            setTypeFilter('ALL');
                            setHostFilter('ALL');
                            setModeFilter('ALL');
                          }}
                          className="text-[11px] font-semibold text-rose-600 inline-flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" /> Reset
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 mb-1">
                        Status
                      </label>
                      <CustomSelect
                        value={statusFilter}
                        onChange={v =>
                          setStatusFilter(
                            v as 'ALL' | 'BOOKED' | 'COMPLETED' | 'CANCELLED'
                          )
                        }
                        options={[
                          { value: 'ALL', label: 'All Statuses' },
                          { value: 'BOOKED', label: 'Booked' },
                          { value: 'COMPLETED', label: 'Completed' },
                          { value: 'CANCELLED', label: 'Cancelled' },
                        ]}
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 mb-1">
                        Appointment Type
                      </label>
                      <CustomSelect
                        value={typeFilter}
                        onChange={setTypeFilter}
                        options={[
                          { value: 'ALL', label: 'All Types' },
                          ...effectiveTypes.map(t => ({
                            value: t.id,
                            label: t.name,
                          })),
                        ]}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 mb-1">
                          Host
                        </label>
                        <CustomSelect
                          value={hostFilter}
                          onChange={setHostFilter}
                          options={[
                            { value: 'ALL', label: 'All Hosts' },
                            ...allHosts.map(h => ({ value: h, label: h })),
                          ]}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-400 mb-1">
                          Mode
                        </label>
                        <CustomSelect
                          value={modeFilter}
                          onChange={v =>
                            setModeFilter(
                              v as 'ALL' | 'IN_PERSON' | 'PHONE' | 'ONLINE'
                            )
                          }
                          options={[
                            { value: 'ALL', label: 'All Modes' },
                            { value: 'IN_PERSON', label: 'In-Person' },
                            { value: 'PHONE', label: 'Phone Call' },
                            { value: 'ONLINE', label: 'Online' },
                          ]}
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-velaza-100 dark:border-neutral-800 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setIsFilterOpen(false)}
                        className="px-4 py-1.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Direct Action Buttons for Page Options 2x2 Grid */}
          <button
            type="button"
            onClick={() => openNewAppointmentForm()}
            data-mobile-label="New Pastoral Care"
            className="hidden items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 shrink-0" />
            <span>New Pastoral Care</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenTypeForm()}
            data-mobile-label="New Care Type"
            className="hidden items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-velaza-700 dark:text-slate-300 text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>New Care Type</span>
          </button>

          {/* Desktop Top '+' Action Button (No screen blackout) */}
          <div
            data-mobile-skip-overflow="true"
            className="hidden sm:block relative"
          >
            <button
              type="button"
              onClick={() => setIsDesktopAddOpen(prev => !prev)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <Plus
                className={`w-4 h-4 transition-transform duration-200 ${
                  isDesktopAddOpen ? 'rotate-45' : ''
                }`}
              />
              <span>
                {activeTab === 'TYPES'
                  ? 'New Care Type'
                  : 'New Pastoral Care'}
              </span>
            </button>

            {isDesktopAddOpen && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-transparent"
                  onClick={() => setIsDesktopAddOpen(false)}
                />
                <div className="absolute right-0 top-full mt-2 z-50 w-56 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 shadow-xl p-1.5 space-y-1 animate-fade-in">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDesktopAddOpen(false);
                      openNewAppointmentForm();
                    }}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 text-xs font-bold text-velaza-900 dark:text-white transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Heart className="w-4 h-4" />
                    </div>
                    <span>New Pastoral Care</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsDesktopAddOpen(false);
                      handleOpenTypeForm();
                    }}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-velaza-50 dark:hover:bg-neutral-800 text-left flex items-center gap-2.5 text-xs font-bold text-velaza-900 dark:text-white transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <span>New Care &amp; Visit Type</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </PageTopActions>
      </div>

      {/* Expandable Search Input */}
      {(isSearchOpen || Boolean(searchTerm)) && (
        <div className="relative animate-fade-in">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-velaza-400" />
          <input
            ref={searchInputRef}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search pastoral care visits, members, pastors, or locations..."
            className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-xs sm:text-sm text-velaza-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setIsSearchOpen(false);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-velaza-400 hover:text-velaza-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Segmented Tabs: Upcoming | Past | Care & Visit Types */}
      <div className="grid grid-cols-3 p-1 bg-velaza-100 dark:bg-neutral-800 rounded-xl gap-1">
        {(
          [
            { id: 'UPCOMING', label: 'Upcoming Visits & Care' },
            { id: 'PAST', label: 'Past Care History' },
            { id: 'TYPES', label: 'Care & Visit Types' },
          ] as const
        ).map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`py-2 px-2 rounded-lg text-xs sm:text-sm font-bold transition-all truncate cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white dark:bg-neutral-900 text-velaza-900 dark:text-white shadow-xs'
                : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 3: APPOINTMENT TYPES & AVAILABILITY RULES */}
      {activeTab === 'TYPES' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {effectiveTypes.map(t => (
            <div
              key={t.id}
              onClick={() => handleOpenTypeForm(t)}
              className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-4 shadow-2xs hover:border-emerald-500/40 transition-all cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-black text-velaza-900 dark:text-white truncate">
                      {t.name}
                    </h3>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                      {t.durationMinutes} min
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap pt-0.5">
                    {renderModeBadge(t.locationMode)}
                    {t.defaultLocation && (
                      <span className="text-xs text-velaza-500 dark:text-neutral-400 truncate">
                        • {t.defaultLocation}
                      </span>
                    )}
                  </div>
                </div>

                <div onClick={e => e.stopPropagation()}>
                  <ActionMenu
                    items={[
                      {
                        label: 'Schedule with Type',
                        icon: Calendar,
                        onClick: () => {
                          openNewAppointmentForm();
                          setFormTypeId(t.id);
                          setFormTitle(t.name);
                          setFormLocationMode(t.locationMode);
                          setFormLocationDetail(t.defaultLocation || '');
                        },
                      },
                      {
                        label: 'Edit Type',
                        icon: Edit,
                        onClick: () => handleOpenTypeForm(t),
                      },
                      {
                        label: 'Delete Type',
                        icon: Trash2,
                        variant: 'danger' as const,
                        skipConfirm: true,
                        onClick: () => setConfirmDeleteType(t),
                      },
                    ]}
                  />
                </div>
              </div>

              <div className="pt-2.5 border-t border-velaza-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-velaza-600 dark:text-neutral-400">
                <div className="flex items-center gap-1 flex-wrap">
                  {t.availableDays.map(d => (
                    <span
                      key={d}
                      className="px-1.5 py-0.5 rounded bg-velaza-100 dark:bg-neutral-800 text-[10px] font-bold text-velaza-700 dark:text-neutral-300"
                    >
                      {d}
                    </span>
                  ))}
                </div>
                <span className="font-mono font-semibold">
                  {t.startTime} – {t.endTime}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* CLEAN LIST VIEW FOR UPCOMING / PAST APPOINTMENTS */
        <div className="space-y-2.5">
          {filteredAppointments.length === 0 ? (
            <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-10 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-velaza-100 dark:bg-neutral-800 text-emerald-600 flex items-center justify-center mx-auto">
                <Heart className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
                No Pastoral Care Sessions Found
              </h3>
              <button
                type="button"
                onClick={() => openNewAppointmentForm()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Schedule Pastoral Care</span>
              </button>
            </div>
          ) : (
            filteredAppointments.map(apt => (
              <div
                key={apt.id}
                onClick={() => {
                  setSelectedAppointmentId(apt.id);
                  setActiveWorkspace('OVERVIEW');
                }}
                className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 hover:border-emerald-500/40 rounded-2xl p-3.5 sm:p-4 shadow-2xs transition-all cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  {/* Member Circular 2-Letter Avatar */}
                  <div
                    className={`w-11 h-11 rounded-full border font-bold text-xs flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                      apt.memberName
                    )}`}
                  >
                    {getMemberInitials(apt.memberName)}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xs sm:text-sm font-black text-velaza-900 dark:text-white truncate">
                        {apt.title}
                      </h3>
                      {apt.visitType && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                          {PASTORAL_VISIT_CATEGORY_LABELS[apt.visitType] ||
                            apt.visitType}
                        </span>
                      )}
                      {renderStatusBadge(apt.status)}
                      {renderModeBadge(apt.locationMode)}
                      {apt.isConfidentialNotes && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          <Lock className="w-3 h-3" />
                          Confidential
                        </span>
                      )}
                      {apt.followUpReminder && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                          <Bell className="w-3 h-3" />
                          Follow-Up
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-velaza-600 dark:text-neutral-400">
                      <span className="font-mono font-semibold text-velaza-800 dark:text-neutral-200">
                        {formatAppDate(apt.date)} • {apt.startTime} –{' '}
                        {apt.endTime}
                      </span>
                      <span>• Member: {apt.memberName}</span>
                      <span>• Lead: {apt.hostName}</span>
                      {apt.assistingLeaderName && (
                        <span>• Assisting: {apt.assistingLeaderName}</span>
                      )}
                      {apt.locationDetail && (
                        <span className="truncate">• {apt.locationDetail}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3-Dot ActionMenu */}
                <div
                  className="shrink-0"
                  onClick={e => e.stopPropagation()}
                >
                  <ActionMenu
                    items={[
                      {
                        label: 'Edit Pastoral Care',
                        icon: Edit,
                        onClick: () => openEditAppointmentForm(apt),
                      },
                      {
                        label: 'Mark Completed',
                        icon: CheckCircle2,
                        onClick: () =>
                          saveAppointmentsList(
                            effectiveAppointments.map(a =>
                              a.id === apt.id
                                ? { ...a, status: 'COMPLETED' }
                                : a
                            )
                          ),
                      },
                      {
                        label: 'Mark Cancelled',
                        icon: XCircle,
                        onClick: () =>
                          saveAppointmentsList(
                            effectiveAppointments.map(a =>
                              a.id === apt.id
                                ? { ...a, status: 'CANCELLED' }
                                : a
                            )
                          ),
                      },
                      {
                        label: 'Delete Appointment',
                        icon: Trash2,
                        variant: 'danger' as const,
                        skipConfirm: true,
                        onClick: () => setConfirmDeleteApt(apt),
                      },
                    ]}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* MOBILE BOTTOM-RIGHT FLOATING '+' ACTION BUTTON (Portaled to document.body so it never scrolls with page content) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <>
            {isMobileFabOpen && (
              <div
                className="sm:hidden fixed inset-0 z-40 bg-transparent"
                onClick={() => setIsMobileFabOpen(false)}
              />
            )}
            <div className="sm:hidden fixed bottom-20 right-4 z-40 flex flex-col items-end gap-3 no-print">
              {isMobileFabOpen && (
                <div className="flex flex-col items-end gap-2.5 mb-1 animate-fade-in">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileFabOpen(false);
                      openNewAppointmentForm();
                    }}
                    className="group flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 border-2 border-emerald-500/40 dark:border-emerald-500/50 shadow-2xl text-right active:scale-95 transition-transform"
                  >
                    <div>
                      <span className="block text-sm font-extrabold text-emerald-700 dark:text-emerald-300 leading-tight whitespace-nowrap">
                        New Pastoral Care
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white flex items-center justify-center shadow-md shrink-0">
                      <Heart className="w-5 h-5 stroke-[2.5]" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileFabOpen(false);
                      handleOpenTypeForm();
                    }}
                    className="group flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-2xl bg-white dark:bg-neutral-900 border-2 border-velaza-300 dark:border-neutral-700 shadow-2xl text-right active:scale-95 transition-transform"
                  >
                    <div>
                      <span className="block text-sm font-extrabold text-velaza-900 dark:text-white leading-tight whitespace-nowrap">
                        New Care &amp; Visit Type
                      </span>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-velaza-800 dark:bg-neutral-800 text-white flex items-center justify-center shadow-md shrink-0">
                      <FileText className="w-5 h-5 stroke-[2.5]" />
                    </div>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsMobileFabOpen(prev => !prev)}
                title="Add Appointment or Type"
                aria-label="Add Appointment or Type"
                aria-expanded={isMobileFabOpen}
                className={`w-14 h-14 rounded-full flex items-center justify-center text-white border-2 border-white dark:border-neutral-900 shadow-xl transition-all cursor-pointer ${
                  isMobileFabOpen
                    ? 'bg-neutral-900 dark:bg-neutral-700'
                    : 'bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500'
                }`}
              >
                <Plus
                  className={`w-6 h-6 stroke-[2.5] transition-transform duration-300 ${
                    isMobileFabOpen ? 'rotate-45' : 'rotate-0'
                  }`}
                />
              </button>
            </div>
          </>,
          document.body
        )}

      {/* Delete Appointment Confirmation Modal */}
      {confirmDeleteApt && (
        <div
          onClick={() => setConfirmDeleteApt(null)}
          className="fixed inset-0 z-[190] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-5 space-y-4 animate-fade-in"
          >
            <h4 className="text-sm font-black text-velaza-900 dark:text-white">
              Delete Appointment?
            </h4>
            <p className="text-xs text-velaza-600 dark:text-neutral-400">
              Are you sure you want to delete &ldquo;{confirmDeleteApt.title}
              &rdquo; with {confirmDeleteApt.memberName}?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setConfirmDeleteApt(null)}
                className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  saveAppointmentsList(
                    effectiveAppointments.filter(
                      a => a.id !== confirmDeleteApt.id
                    )
                  );
                  if (selectedAppointmentId === confirmDeleteApt.id) {
                    setSelectedAppointmentId(null);
                    setActiveWorkspace('NONE');
                  }
                  setConfirmDeleteApt(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Appointment Type Confirmation Modal */}
      {confirmDeleteType && (
        <div
          onClick={() => setConfirmDeleteType(null)}
          className="fixed inset-0 z-[190] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl shadow-2xl p-5 space-y-4 animate-fade-in"
          >
            <h4 className="text-sm font-black text-velaza-900 dark:text-white">
              Delete Appointment Type?
            </h4>
            <p className="text-xs text-velaza-600 dark:text-neutral-400">
              Are you sure you want to delete the &ldquo;{confirmDeleteType.name}
              &rdquo; appointment type?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setConfirmDeleteType(null)}
                className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  saveTypesList(
                    effectiveTypes.filter(t => t.id !== confirmDeleteType.id)
                  );
                  setConfirmDeleteType(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AppointmentsManager;
