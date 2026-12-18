import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ShieldCheck,
  Search,
  Plus,
  CheckCircle2,
  FileText,
  Edit2,
  Trash2,
  X,
  Eye,
  Upload,
  ArrowLeft,
  Check,
  Filter,
  ChevronDown,
  Archive,
} from 'lucide-react';
import { ChildSafetyRecord, Member } from '../types';
import {
  getMemberInitials,
  getMemberAvatarColor,
  formatAppDate,
} from '../constants';
import { CustomSelect } from './CustomSelect';
import { CustomDatePicker } from './CustomDatePicker';
import { ActionMenu } from './ActionMenu';
import { PageTopActions } from './BulkActionSystem';

interface ChildSafetyManagerProps {
  records: ChildSafetyRecord[];
  members: Member[];
  onSaveRecords: (records: ChildSafetyRecord[]) => void;
  userRole?: string;
}

const DEFAULT_MINISTRY_ROLES: string[] = [
  'Sunday School Senior Teacher',
  'Sunday School Teacher',
  'Junior Choir & Kids Mentor',
  'Youth & Worship Volunteer',
  'Nursery & Toddler Care',
  'Child Check-In & Security Desk',
  'Vacation Bible School (VBS) Leader',
  'Kids Media & Classroom Helper',
];

const CUSTOM_ROLES_STORAGE_KEY = 'cfb_child_safety_roles_v1';

export const DEFAULT_CHILD_SAFETY_RECORDS: ChildSafetyRecord[] = [
  {
    id: 'cs-1',
    memberId: 'mem-grace',
    memberName: 'Grace Johnson',
    role: 'Sunday School Senior Teacher',
    policeVerificationStatus: 'VERIFIED',
    policeVerificationNumber: 'PV-TN-2025-88412',
    childProtectionTrainingStatus: 'COMPLETED',
    trainingCompletionDate: '2025-06-15',
    issueDate: '2025-07-01',
    renewalDate: '2027-07-01',
    clearanceBadge: 'CLEARED',
    documentName: 'Grace_Johnson_Police_Clearance_2025.pdf',
    notes: 'Annual safeguarding workshop completed with distinction.',
    updatedAt: '2025-07-01',
  },
  {
    id: 'cs-2',
    memberId: 'mem-kevin',
    memberName: 'Kevin Thomas',
    role: 'Youth & Worship Volunteer',
    policeVerificationStatus: 'VERIFIED',
    policeVerificationNumber: 'PV-TN-2025-90214',
    childProtectionTrainingStatus: 'COMPLETED',
    trainingCompletionDate: '2025-08-10',
    issueDate: '2025-08-20',
    renewalDate: '2027-08-20',
    clearanceBadge: 'CLEARED',
    documentName: 'Kevin_Thomas_Safeguarding_Cert.pdf',
    notes: 'Cleared for Sunday School & Youth Ministry supervision.',
    updatedAt: '2025-08-20',
  },
  {
    id: 'cs-3',
    memberId: 'mem-lois',
    memberName: 'Lois Pavithra',
    role: 'Junior Choir & Kids Mentor',
    policeVerificationStatus: 'PENDING',
    policeVerificationNumber: 'APP-2026-1120',
    childProtectionTrainingStatus: 'COMPLETED',
    trainingCompletionDate: '2026-01-12',
    issueDate: '2026-01-15',
    renewalDate: '2027-01-15',
    clearanceBadge: 'PROVISIONAL',
    documentName: 'Lois_Training_Certificate.pdf',
    notes: 'Police verification application submitted; provisional supervised clearance active.',
    updatedAt: '2026-01-15',
  },
];

export const ChildSafetyManager: React.FC<ChildSafetyManagerProps> = ({
  records,
  members,
  onSaveRecords,
}) => {
  const allRecords = useMemo(() => {
    return records && records.length > 0 ? records : DEFAULT_CHILD_SAFETY_RECORDS;
  }, [records]);

  const [showArchivedClearances, setShowArchivedClearances] = useState(false);

  const archivedCount = useMemo(
    () => allRecords.filter(r => Boolean((r as any).isArchived)).length,
    [allRecords]
  );

  const activeRecords = useMemo(
    () =>
      allRecords.filter(r =>
        showArchivedClearances ? Boolean((r as any).isArchived) : !(r as any).isArchived
      ),
    [allRecords, showArchivedClearances]
  );

  const [viewMode, setViewMode] = useState<'LIST' | 'FORM'>('LIST');
  const [displayMode, setDisplayMode] = useState<'LIST' | 'CARDS'>('LIST');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'CLEARED' | 'PROVISIONAL' | 'ACTION_REQUIRED'
  >('ALL');
  const [editingRecord, setEditingRecord] = useState<ChildSafetyRecord | null>(null);
  const [previewRecord, setPreviewRecord] = useState<ChildSafetyRecord | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Saved + custom ministry roles
  const [customRoles, setCustomRoles] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_ROLES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_MINISTRY_ROLES;
  });

  // Form states
  const [memberSearch, setMemberSearch] = useState('');
  const [showMemberDropdown, setShowMemberDropdown] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [memberName, setMemberName] = useState('');

  const [role, setRole] = useState('Sunday School Teacher');
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);

  const [policeVerificationStatus, setPoliceVerificationStatus] =
    useState<ChildSafetyRecord['policeVerificationStatus']>('VERIFIED');
  const [policeVerificationNumber, setPoliceVerificationNumber] = useState('');
  const [childProtectionTrainingStatus, setChildProtectionTrainingStatus] =
    useState<ChildSafetyRecord['childProtectionTrainingStatus']>('COMPLETED');
  const [trainingCompletionDate, setTrainingCompletionDate] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [renewalDate, setRenewalDate] = useState('');
  const [clearanceBadge, setClearanceBadge] =
    useState<ChildSafetyRecord['clearanceBadge']>('CLEARED');
  const [documentName, setDocumentName] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [notes, setNotes] = useState('');

  const memberPickerRef = useRef<HTMLDivElement>(null);
  const rolePickerRef = useRef<HTMLDivElement>(null);

  // Outside-click handler for both Volunteer dropdown and Ministry Role dropdown
  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (
        memberPickerRef.current &&
        !memberPickerRef.current.contains(target)
      ) {
        setShowMemberDropdown(false);
      }
      if (rolePickerRef.current && !rolePickerRef.current.contains(target)) {
        setShowRoleDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside, { passive: true });
    document.addEventListener('touchstart', handleOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const filteredRecords = useMemo(() => {
    return activeRecords.filter(r => {
      const matchesSearch =
        !searchQuery.trim() ||
        r.memberName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.policeVerificationNumber || '')
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === 'ALL' || r.clearanceBadge === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [activeRecords, searchQuery, statusFilter]);

  const handleOpenWorkspace = (record?: ChildSafetyRecord) => {
    if (record) {
      setEditingRecord(record);
      setSelectedMemberId(record.memberId);
      setMemberName(record.memberName);
      setMemberSearch(record.memberName);
      setRole(record.role);
      setPoliceVerificationStatus(record.policeVerificationStatus);
      setPoliceVerificationNumber(record.policeVerificationNumber || '');
      setChildProtectionTrainingStatus(record.childProtectionTrainingStatus);
      setTrainingCompletionDate(record.trainingCompletionDate || '');
      setIssueDate(record.issueDate);
      setRenewalDate(record.renewalDate);
      setClearanceBadge(record.clearanceBadge);
      setDocumentName(record.documentName || '');
      setDocumentUrl(record.documentUrl || '');
      setNotes(record.notes || '');
    } else {
      setEditingRecord(null);
      setSelectedMemberId('');
      setMemberName('');
      setMemberSearch('');
      setRole('Sunday School Teacher');
      setPoliceVerificationStatus('VERIFIED');
      setPoliceVerificationNumber('');
      setChildProtectionTrainingStatus('COMPLETED');
      const today = new Date().toISOString().split('T')[0];
      const nextTwoYears = new Date(
        new Date().setFullYear(new Date().getFullYear() + 2)
      )
        .toISOString()
        .split('T')[0];
      setTrainingCompletionDate(today);
      setIssueDate(today);
      setRenewalDate(nextTwoYears);
      setClearanceBadge('CLEARED');
      setDocumentName('');
      setDocumentUrl('');
      setNotes('');
    }
    setShowMemberDropdown(false);
    setShowRoleDropdown(false);
    setViewMode('FORM');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocumentName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDocumentUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = memberName.trim() || memberSearch.trim();
    if (!finalName) return;

    const cleanRole = role.trim() || 'Sunday School Volunteer';
    if (!customRoles.includes(cleanRole)) {
      const nextRoles = [cleanRole, ...customRoles];
      setCustomRoles(nextRoles);
      try {
        localStorage.setItem(
          CUSTOM_ROLES_STORAGE_KEY,
          JSON.stringify(nextRoles)
        );
      } catch {
        // ignore
      }
    }

    const recordData: ChildSafetyRecord = {
      id: editingRecord ? editingRecord.id : `cs-${Date.now()}`,
      memberId: selectedMemberId || `mem-${Date.now()}`,
      memberName: finalName,
      role: cleanRole,
      policeVerificationStatus,
      policeVerificationNumber: policeVerificationNumber.trim() || undefined,
      childProtectionTrainingStatus,
      trainingCompletionDate: trainingCompletionDate || undefined,
      issueDate,
      renewalDate,
      clearanceBadge,
      documentName: documentName || undefined,
      documentUrl: documentUrl || undefined,
      notes: notes.trim() || undefined,
      updatedAt: new Date().toISOString().split('T')[0],
    };

    const nextList = editingRecord
      ? allRecords.map(r => (r.id === editingRecord.id ? recordData : r))
      : [recordData, ...allRecords];

    onSaveRecords(nextList);
    setViewMode('LIST');
    showToast(
      editingRecord ? 'Clearance record updated' : 'Volunteer clearance added'
    );
  };

  const handleDelete = (id: string) => {
    const nextList = allRecords.filter(r => r.id !== id);
    onSaveRecords(nextList);
    showToast('Clearance record deleted');
  };

  const matchingMembers = useMemo(() => {
    const activeMembers = (members || []).filter(m => !m.isArchived);
    const q = memberSearch.trim().toLowerCase();
    if (!q) return activeMembers.slice(0, 20);
    return activeMembers
      .filter(
        m =>
          m.name.toLowerCase().includes(q) ||
          (m.mobile || m.phone || '').toLowerCase().includes(q) ||
          (m.memberCode || '').toLowerCase().includes(q) ||
          (m.role || '').toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [members, memberSearch]);

  const matchingRoles = useMemo(() => {
    const q = role.trim().toLowerCase();
    if (!q) return customRoles;
    const filtered = customRoles.filter(r => r.toLowerCase().includes(q));
    return filtered.length > 0 ? filtered : customRoles;
  }, [customRoles, role]);

  // ============================================================================
  // FULL-SCREEN INLINE WORKSPACE: ADD / EDIT CLEARANCE
  // ============================================================================
  if (viewMode === 'FORM') {
    return (
      <div className="space-y-5 pb-24 animate-fade-in">
        {/* Clean Outside Header with Standard Back Button (No box, no subtitle, no top Cancel/Save) */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setViewMode('LIST')}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 text-xs font-bold text-velaza-700 dark:text-neutral-200 hover:bg-velaza-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Child Safety</span>
          </button>
          <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate">
            {editingRecord
              ? 'Edit Child Safety Clearance'
              : 'New Child Safety Clearance'}
          </h2>
        </div>

        <form
          onSubmit={handleSave}
          data-skip-global-confirm="true"
          className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 p-5 sm:p-6 space-y-5 shadow-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Searchable Volunteer Member Picker with Outside Click Close */}
            <div ref={memberPickerRef} className="relative">
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Volunteer / Member Name *
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  required
                  value={memberSearch}
                  onFocus={() => setShowMemberDropdown(true)}
                  onChange={e => {
                    setMemberSearch(e.target.value);
                    setMemberName(e.target.value);
                    setShowMemberDropdown(true);
                  }}
                  placeholder="Search or select church member..."
                  className="w-full pl-9 pr-8 py-2.5 text-xs sm:text-sm font-bold rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white focus:bg-white dark:focus:bg-neutral-900 focus:border-emerald-500 outline-none"
                />
                {memberSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setMemberSearch('');
                      setMemberName('');
                      setSelectedMemberId('');
                      setShowMemberDropdown(true);
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-velaza-400 hover:text-velaza-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {showMemberDropdown && (
                <div className="absolute z-40 left-0 right-0 mt-1.5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-700 shadow-2xl max-h-60 overflow-y-auto p-1.5 space-y-0.5">
                  {matchingMembers.length > 0 ? (
                    matchingMembers.map(m => {
                      const isPicked =
                        selectedMemberId === m.id || memberName === m.name;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSelectedMemberId(m.id);
                            setMemberName(m.name);
                            setMemberSearch(m.name);
                            setShowMemberDropdown(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isPicked
                              ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                              : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                isPicked
                                  ? 'bg-white/20 text-white'
                                  : getMemberAvatarColor(m.name)
                              }`}
                            >
                              {getMemberInitials(m.name)}
                            </span>
                            <div className="min-w-0">
                              <span className="font-bold block truncate">
                                {m.name}
                              </span>
                              <span
                                className={`text-[10px] block truncate ${
                                  isPicked
                                    ? 'text-velaza-200 dark:text-emerald-100'
                                    : 'text-velaza-400 dark:text-slate-400'
                                }`}
                              >
                                {m.role ||
                                  m.ministryGroup ||
                                  m.mobile ||
                                  m.phone ||
                                  'Church Member'}
                              </span>
                            </div>
                          </div>
                          {isPicked && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-3 py-2.5 text-xs text-velaza-500 dark:text-slate-400">
                      Using custom name:{' '}
                      <span className="font-bold">"{memberSearch}"</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Searchable & Creatable Ministry Role Dropdown */}
            <div ref={rolePickerRef} className="relative">
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Ministry Role *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={role}
                  onFocus={() => setShowRoleDropdown(true)}
                  onChange={e => {
                    setRole(e.target.value);
                    setShowRoleDropdown(true);
                  }}
                  placeholder="Select or type a ministry role..."
                  className="w-full pl-3.5 pr-9 py-2.5 text-xs sm:text-sm font-bold rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white focus:bg-white dark:focus:bg-neutral-900 focus:border-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowRoleDropdown(prev => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-velaza-500 hover:text-velaza-800 cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              {showRoleDropdown && (
                <div className="absolute z-40 left-0 right-0 mt-1.5 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-700 shadow-2xl max-h-60 overflow-y-auto p-1.5 space-y-0.5">
                  {matchingRoles.map(rOption => {
                    const isSelected = role === rOption;
                    return (
                      <button
                        key={rOption}
                        type="button"
                        onClick={() => {
                          setRole(rOption);
                          setShowRoleDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                            : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-slate-100'
                        }`}
                      >
                        <span className="truncate">{rOption}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                  {role.trim() && !customRoles.includes(role.trim()) && (
                    <button
                      type="button"
                      onClick={() => {
                        const clean = role.trim();
                        const next = [clean, ...customRoles];
                        setCustomRoles(next);
                        try {
                          localStorage.setItem(
                            CUSTOM_ROLES_STORAGE_KEY,
                            JSON.stringify(next)
                          );
                        } catch {
                          // ignore
                        }
                        setShowRoleDropdown(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50/70 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add "{role.trim()}" to Ministry Roles</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CustomSelect
              label="Clearance Badge Status"
              value={clearanceBadge}
              onChange={val =>
                setClearanceBadge(val as ChildSafetyRecord['clearanceBadge'])
              }
              options={[
                { value: 'CLEARED', label: 'Cleared (Approved)' },
                { value: 'PROVISIONAL', label: 'Provisional (Supervised)' },
                { value: 'ACTION_REQUIRED', label: 'Action Required / Expired' },
              ]}
            />

            <CustomSelect
              label="Police Verification Status"
              value={policeVerificationStatus}
              onChange={val =>
                setPoliceVerificationStatus(
                  val as ChildSafetyRecord['policeVerificationStatus']
                )
              }
              options={[
                { value: 'VERIFIED', label: 'Verified' },
                { value: 'PENDING', label: 'Pending Application' },
                { value: 'EXPIRED', label: 'Expired' },
                { value: 'NOT_SUBMITTED', label: 'Not Submitted' },
              ]}
            />

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Verification Reference #
              </label>
              <input
                type="text"
                value={policeVerificationNumber}
                onChange={e => setPoliceVerificationNumber(e.target.value)}
                placeholder="e.g. PV-TN-2026-001"
                className="w-full px-3.5 py-2.5 text-xs font-mono font-semibold rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <CustomSelect
              label="Safeguarding Training"
              value={childProtectionTrainingStatus}
              onChange={val =>
                setChildProtectionTrainingStatus(
                  val as ChildSafetyRecord['childProtectionTrainingStatus']
                )
              }
              options={[
                { value: 'COMPLETED', label: 'Completed' },
                { value: 'IN_PROGRESS', label: 'In Progress' },
                { value: 'NOT_STARTED', label: 'Not Started' },
              ]}
            />

            <CustomDatePicker
              label="Training Completion"
              value={trainingCompletionDate}
              onChange={setTrainingCompletionDate}
              allowClear
            />

            <CustomDatePicker
              label="Issue Date *"
              value={issueDate}
              onChange={setIssueDate}
            />

            <CustomDatePicker
              label="Renewal Date *"
              value={renewalDate}
              onChange={setRenewalDate}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Verification Document / Certificate
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-bold text-velaza-800 dark:text-slate-200 cursor-pointer hover:bg-velaza-100">
                  <Upload className="w-3.5 h-3.5 text-velaza-700 dark:text-emerald-400" />
                  <span>Upload Certificate / PDF</span>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                {documentName && (
                  <span className="text-xs text-emerald-700 dark:text-emerald-400 font-bold truncate max-w-[220px]">
                    {documentName}
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                Notes &amp; Safeguarding Remarks
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Optional remarks or supervision notes..."
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-velaza-900 dark:text-white outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-velaza-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setViewMode('LIST')}
              className="px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-velaza-700 dark:text-slate-300 hover:bg-velaza-50 dark:hover:bg-neutral-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              Save Clearance
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ============================================================================
  // MAIN CHILD SAFETY LIST WORKSPACE
  // ============================================================================
  return (
    <div className="space-y-4 sm:space-y-5 pb-24 animate-fade-in">
      {/* Standardized Outside Page Header (hidden on mobile/tablet where App.tsx renders top header) */}
      <div className="hidden lg:flex items-center justify-between gap-2">
        <h2 className="hidden xl:block text-2xl font-extrabold tracking-tight text-velaza-900 dark:text-white truncate">
          Child Safety
        </h2>

        <PageTopActions
          viewMode={displayMode}
          onViewModeChange={m => setDisplayMode(m as 'LIST' | 'CARDS')}
        >
          {/* Search Icon-Only Toggle Button */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(prev => !prev)}
            title="Search Child Safety"
            aria-label="Search Child Safety"
            className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isSearchOpen || searchQuery
                ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600'
                : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-200 border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50'
            }`}
          >
            <Search className="w-4 h-4 shrink-0" />
          </button>

          {/* Mobile Status Filter Icon Button */}
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(prev => !prev)}
            title="Filter Status"
            aria-label="Filter Status"
            className={`sm:hidden w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isMobileFilterOpen || statusFilter !== 'ALL'
                ? 'bg-velaza-800 text-white border-velaza-800 dark:bg-emerald-600 dark:border-emerald-600'
                : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-200 border-velaza-200 dark:border-neutral-800'
            }`}
          >
            <Filter className="w-4 h-4" />
          </button>

          {/* Desktop Status Filter Dropdown */}
          <div className="hidden sm:block w-44">
            <CustomSelect
              value={statusFilter}
              onChange={val => setStatusFilter(val as any)}
              options={[
                { value: 'ALL', label: 'All Statuses' },
                { value: 'CLEARED', label: 'Cleared' },
                { value: 'PROVISIONAL', label: 'Provisional' },
                { value: 'ACTION_REQUIRED', label: 'Action Required' },
              ]}
            />
          </div>

          {/* Archive Toggle (Top Actions & Page Options) */}
          <button
            type="button"
            onClick={() => setShowArchivedClearances(prev => !prev)}
            data-mobile-label={
              showArchivedClearances
                ? 'Active Clearances'
                : `Archived (${archivedCount})`
            }
            className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
              showArchivedClearances
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white dark:bg-neutral-900 text-velaza-700 dark:text-neutral-200 border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50'
            }`}
          >
            <Archive className="w-4 h-4 shrink-0" />
            <span>
              {showArchivedClearances
                ? 'Active'
                : archivedCount > 0
                  ? `Archived (${archivedCount})`
                  : 'Archived'}
            </span>
          </button>

          {/* Desktop Add Clearance Button */}
          <button
            type="button"
            onClick={() => handleOpenWorkspace()}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-velaza-800 dark:bg-emerald-600 hover:bg-velaza-900 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Clearance</span>
          </button>
        </PageTopActions>
      </div>

      {/* Collapsible Search Box */}
      {isSearchOpen && (
        <div className="bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs animate-fade-in">
          <Search className="w-4 h-4 text-velaza-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search volunteer, role, or verification ID..."
            className="w-full bg-transparent text-sm font-semibold text-velaza-900 dark:text-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="p-1 text-velaza-400 hover:text-velaza-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Collapsible Mobile Status Filter */}
      {isMobileFilterOpen && (
        <div className="sm:hidden bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-800 rounded-2xl p-3 shadow-2xs animate-fade-in">
          <CustomSelect
            value={statusFilter}
            onChange={val => {
              setStatusFilter(val as any);
              setIsMobileFilterOpen(false);
            }}
            options={[
              { value: 'ALL', label: 'All Statuses' },
              { value: 'CLEARED', label: 'Cleared' },
              { value: 'PROVISIONAL', label: 'Provisional' },
              { value: 'ACTION_REQUIRED', label: 'Action Required' },
            ]}
          />
        </div>
      )}

      {/* Inline Certificate Preview Card */}
      {previewRecord && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 space-y-4 shadow-md animate-fade-in">
          <div className="flex items-start justify-between gap-2 border-b border-velaza-100 dark:border-neutral-800 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-5 h-5 text-velaza-800 dark:text-emerald-400 shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white break-words">
                Verification Certificate — {previewRecord.memberName}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPreviewRecord(null)}
              title="Close Preview"
              aria-label="Close Preview"
              className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-velaza-700 dark:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-velaza-50/70 dark:bg-neutral-800/60 rounded-xl p-4 border border-velaza-100 dark:border-neutral-800 text-xs">
            <div>
              <span className="text-velaza-400 block">Role</span>
              <span className="font-bold text-velaza-900 dark:text-white">
                {previewRecord.role}
              </span>
            </div>
            <div>
              <span className="text-velaza-400 block">Verification Ref</span>
              <span className="font-mono font-bold text-velaza-900 dark:text-white">
                {previewRecord.policeVerificationNumber || 'Verified on File'}
              </span>
            </div>
            <div>
              <span className="text-velaza-400 block">Document File</span>
              <span className="font-bold text-emerald-700 dark:text-emerald-400">
                {previewRecord.documentName}
              </span>
            </div>
            <div>
              <span className="text-velaza-400 block">Valid Through</span>
              <span className="font-bold text-velaza-900 dark:text-white">
                {formatAppDate(previewRecord.renewalDate)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Records List View (Default) or Cards View */}
      {displayMode === 'LIST' ? (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 shadow-2xs overflow-hidden">
          {filteredRecords.length === 0 ? (
            <div className="p-8 text-center">
              <ShieldCheck className="w-8 h-8 text-velaza-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-velaza-700 dark:text-slate-300">
                No matching child safety records
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-velaza-50/90 dark:bg-neutral-950/70 border-b border-velaza-200/80 dark:border-neutral-800 text-[11px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400">
                    <th className="py-3 px-4">Volunteer</th>
                    <th className="py-3 px-4 hidden sm:table-cell">Ministry Role</th>
                    <th className="py-3 px-4 hidden md:table-cell">Police Check</th>
                    <th className="py-3 px-4 hidden lg:table-cell">Renewal Due</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-velaza-100 dark:divide-neutral-800 text-xs">
                  {filteredRecords.map(rec => {
                    const statusLabel =
                      rec.clearanceBadge === 'CLEARED'
                        ? 'Cleared'
                        : rec.clearanceBadge === 'PROVISIONAL'
                        ? 'Provisional'
                        : 'Action Required';
                    const badgeClass =
                      rec.clearanceBadge === 'CLEARED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                        : rec.clearanceBadge === 'PROVISIONAL'
                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                        : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800';
                    return (
                      <tr
                        key={rec.id}
                        className="hover:bg-velaza-50/60 dark:hover:bg-neutral-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-full font-bold text-[11px] flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                                rec.memberName
                              )}`}
                            >
                              {getMemberInitials(rec.memberName)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-velaza-900 dark:text-white truncate">
                                {rec.memberName}
                              </p>
                              <p className="text-[11px] text-velaza-500 sm:hidden truncate">
                                {rec.role}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 hidden sm:table-cell text-velaza-700 dark:text-neutral-300 font-medium">
                          {rec.role}
                        </td>
                        <td className="py-3 px-4 hidden md:table-cell">
                          <span className="font-semibold text-velaza-800 dark:text-neutral-200">
                            {rec.policeVerificationStatus}
                          </span>
                          {rec.policeVerificationNumber && (
                            <span className="block text-[10px] font-mono text-velaza-400">
                              {rec.policeVerificationNumber}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 hidden lg:table-cell font-mono tabular-nums text-velaza-600 dark:text-neutral-400">
                          {rec.renewalDate ? formatAppDate(rec.renewalDate) : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold ${badgeClass}`}>
                            {statusLabel}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1">
                            {rec.documentName && (
                              <button
                                type="button"
                                onClick={() => setPreviewRecord(rec)}
                                title="View Certificate"
                                className="p-1.5 rounded-lg text-velaza-500 hover:text-emerald-600 hover:bg-velaza-100 dark:hover:bg-neutral-800 cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            )}
                            <ActionMenu
                              items={[
                                {
                                  label: 'Edit Clearance',
                                  icon: Edit2,
                                  onClick: () => handleOpenWorkspace(rec),
                                },
                                ...(rec.documentName
                                  ? [
                                      {
                                        label: 'View Certificate',
                                        icon: Eye,
                                        onClick: () => setPreviewRecord(rec),
                                      },
                                    ]
                                  : []),
                                {
                                  label: 'Archive Clearance',
                                  icon: Archive,
                                  onClick: () => {
                                    onSaveRecords(
                                      allRecords.map(r =>
                                        r.id === rec.id ? ({ ...r, isArchived: true } as any) : r
                                      )
                                    );
                                    showToast('Clearance archived');
                                  },
                                },
                                {
                                  label: 'Delete Clearance',
                                  icon: Trash2,
                                  variant: 'danger' as const,
                                  onClick: () => handleDelete(rec.id),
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
        {filteredRecords.map(rec => {
          const statusLabel =
            rec.clearanceBadge === 'CLEARED'
              ? 'Cleared'
              : rec.clearanceBadge === 'PROVISIONAL'
              ? 'Provisional'
              : 'Action Required';

          const statusColor =
            rec.clearanceBadge === 'CLEARED'
              ? 'text-emerald-700 dark:text-emerald-400'
              : rec.clearanceBadge === 'PROVISIONAL'
              ? 'text-amber-700 dark:text-amber-400'
              : 'text-rose-700 dark:text-rose-400';

          return (
            <div
              key={rec.id}
              className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 p-4 flex flex-col justify-between gap-3.5 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Member Avatar using standard Members Directory color palette */}
                  <div
                    className={`w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${getMemberAvatarColor(
                      rec.memberName
                    )}`}
                  >
                    {getMemberInitials(rec.memberName)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-velaza-900 dark:text-white break-words">
                      {rec.memberName}
                    </h3>
                    <p className="text-xs text-velaza-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5">
                      <span className="break-words">{rec.role}</span>
                      <span>·</span>
                      <span className={`font-bold ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </p>
                  </div>
                </div>

                <ActionMenu
                  items={[
                    {
                      label: 'Edit Clearance',
                      icon: Edit2,
                      onClick: () => handleOpenWorkspace(rec),
                    },
                    ...(rec.documentName
                      ? [
                          {
                            label: 'View Certificate',
                            icon: Eye,
                            onClick: () => setPreviewRecord(rec),
                          },
                        ]
                      : []),
                    {
                      label: 'Archive Clearance',
                      icon: Archive,
                      onClick: () => {
                        onSaveRecords(
                          allRecords.map(r =>
                            r.id === rec.id ? ({ ...r, isArchived: true } as any) : r
                          )
                        );
                        showToast('Clearance archived');
                      },
                    },
                    {
                      label: 'Delete Clearance',
                      icon: Trash2,
                      variant: 'danger' as const,
                      onClick: () => handleDelete(rec.id),
                    },
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 bg-velaza-50/70 dark:bg-neutral-800/50 p-3 rounded-xl border border-velaza-100 dark:border-neutral-800 text-xs">
                <div>
                  <span className="text-velaza-400 dark:text-slate-500 block text-[11px]">
                    Police Verification
                  </span>
                  <span className="font-semibold text-velaza-800 dark:text-slate-200">
                    {rec.policeVerificationStatus}
                  </span>
                  {rec.policeVerificationNumber && (
                    <span className="block text-[11px] text-velaza-500 font-mono mt-0.5 truncate">
                      {rec.policeVerificationNumber}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-velaza-400 dark:text-slate-500 block text-[11px]">
                    Safeguarding Training
                  </span>
                  <span className="font-semibold text-velaza-800 dark:text-slate-200">
                    {rec.childProtectionTrainingStatus.replace('_', ' ')}
                  </span>
                  {rec.trainingCompletionDate && (
                    <span className="block text-[11px] text-velaza-500 font-mono mt-0.5">
                      {formatAppDate(rec.trainingCompletionDate)}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-velaza-400 dark:text-slate-500 block text-[11px]">
                    Issued Date
                  </span>
                  <span className="font-mono font-medium text-velaza-700 dark:text-slate-300">
                    {rec.issueDate ? formatAppDate(rec.issueDate) : '—'}
                  </span>
                </div>

                <div>
                  <span className="text-velaza-400 dark:text-slate-500 block text-[11px]">
                    Renewal Due
                  </span>
                  <span className="font-mono font-medium text-velaza-700 dark:text-slate-300">
                    {rec.renewalDate ? formatAppDate(rec.renewalDate) : '—'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-velaza-100 dark:border-neutral-800">
                <div className="flex items-center gap-2 min-w-0">
                  {rec.documentName ? (
                    <button
                      type="button"
                      onClick={() => setPreviewRecord(rec)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-velaza-800 dark:text-emerald-400 hover:underline truncate cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate max-w-[220px]">
                        {rec.documentName}
                      </span>
                    </button>
                  ) : (
                    <span className="text-xs text-velaza-400">
                      No document attached
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredRecords.length === 0 && (
          <div className="col-span-full bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200/80 dark:border-neutral-800 p-8 text-center">
            <ShieldCheck className="w-8 h-8 text-velaza-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-velaza-700 dark:text-slate-300">
              No matching child safety records
            </p>
          </div>
        )}
      </div>
      )}

      {/* Mobile Bottom-Right Floating + Button */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div className="sm:hidden fixed bottom-20 right-4 z-40 no-print">
            <button
              type="button"
              onClick={() => handleOpenWorkspace()}
              title="Add Clearance"
              aria-label="Add Clearance"
              className="w-14 h-14 rounded-full flex items-center justify-center text-white bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 border-2 border-white dark:border-neutral-900 shadow-xl transition-transform hover:scale-105 active:scale-95 touch-manipulation cursor-pointer"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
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
