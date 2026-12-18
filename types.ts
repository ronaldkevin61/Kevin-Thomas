export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
}

export enum PaymentMethod {
  CASH = 'Cash',
  UPI = 'UPI',
  BANK_TRANSFER = 'Bank Transfer',
  CHECK = 'Check',
}

export type PaymentMethodIconType =
  | 'CASH'
  | 'COINS'
  | 'UPI'
  | 'QR'
  | 'BANK'
  | 'CHECK'
  | 'CARD'
  | 'WALLET'
  | 'NETBANKING'
  | 'ENVELOPE'
  | 'WIRE'
  | 'OTHER';

export type PaymentMethodAllowedFor = 'BOTH' | 'INCOME' | 'EXPENSE';

export interface PaymentMethodConfig {
  id: string;
  name: string;
  iconType: PaymentMethodIconType;
  accountDetails?: string;
  allowedFor?: PaymentMethodAllowedFor;
  isActive?: boolean;
  isDefaultIncome?: boolean;
  isDefaultExpense?: boolean;
  isBuiltIn?: boolean;
  bankAccountId?: string;
}

export enum IncomeCategory {
  TITHE = 'Tithe',
  OFFERING = 'Offering',
  LOOSE_OFFERING = 'Loose Offering',
  CHARITY = 'Charity',
  DONATION = 'Donation',
  FUNDRAISING = 'Fundraising',
  OTHER = 'Other',
}

export enum ExpenseCategory {
  SALARY = 'Salary',
  UTILITIES = 'Utilities',
  MAINTENANCE = 'Maintenance',
  CHARITY = 'Charity/Mission',
  EVENTS = 'Events',
  ADMIN = 'Administration',
  OTHER = 'Other',
}

export interface CustomCategory {
  id: string;
  name: string;
  type: TransactionType;
  description?: string;
  color?: string;
  defaultAnonymous?: boolean;
  fundId?: string;
}

export type MemberStatus =
  | 'ACTIVE'
  | 'REGULAR_ATTENDER'
  | 'VISITOR'
  | 'YOUTH_CHILD'
  | 'INACTIVE'
  | 'Active'
  | 'Visitor'
  | 'Inactive'
  | 'Member'
  | string;

export type FamilyRole =
  | 'HEAD'
  | 'SPOUSE'
  | 'FATHER'
  | 'MOTHER'
  | 'SON'
  | 'DAUGHTER'
  | 'CHILD'
  | 'GRANDPARENT'
  | 'GRANDCHILD'
  | 'SIBLING'
  | 'GUARDIAN'
  | 'RELATIVE'
  | 'ADULT'
  | 'PRIMARY'
  | string;

export type CustomMemberFieldType =
  | 'SECTION'
  | 'TEXT'
  | 'EMAIL'
  | 'PHONE'
  | 'NUMBER'
  | 'MULTILINE_TEXT'
  | 'CHECKBOX'
  | 'DROPDOWN'
  | 'DYNAMIC_DROPDOWN'
  | 'MULTIPLE_CHOICE'
  | 'DATE'
  | 'FILE'
  | 'SELECT'
  | 'YES_NO';

export type CustomFieldType = CustomMemberFieldType;

export interface DynamicDropdownParentOption {
  parentLabel: string;
  childOptions: string[];
}

export interface CustomMemberFieldDefinition {
  id: string;
  name: string;
  label?: string;
  type: CustomMemberFieldType;
  sectionId?: string;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  dynamicOptions?: DynamicDropdownParentOption[];
  order: number;
}

export type CustomMemberField = CustomMemberFieldDefinition;

export interface MemberPastoralNote {
  id: string;
  content: string;
  category: 'PASTORAL' | 'FOLLOW_UP' | 'PRAYER' | 'FAMILY' | 'GENERAL';
  isPrivate?: boolean;
  authorName?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Member {
  id: string;
  name: string;
  photoUrl?: string;
  memberCode?: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  mobile: string;
  phone?: string;
  email?: string;
  familyId?: string;
  householdId?: string;
  familyName?: string;
  familyRole?: FamilyRole;
  membershipStatus?: MemberStatus;
  memberStatus?: MemberStatus;
  status?: MemberStatus;
  role?: string;
  churchTitle?: string;
  churchTitles?: string[];
  ageGroup?: string;
  envelopeNumber?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | 'Male' | 'Female' | 'Other' | '';
  maritalStatus?: 'SINGLE' | 'MARRIED' | 'WIDOWED' | 'DIVORCED' | '';
  dateOfBirth?: string;
  dob?: string;
  anniversaryDate?: string;
  isBaptized?: boolean;
  baptized?: boolean;
  baptismDate?: string;
  joinDate?: string;
  qualification?: string;
  occupation?: string;
  ministryGroup?: string;
  groups?: string[];
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  notes?: string;
  pastoralNotes?: MemberPastoralNote[];
  customFields?: Record<string, any>;
  customFieldValues?: Record<string, any>;
  hasSignedInApp?: boolean;
  hasSignedIn?: boolean;
  lastMessagedAt?: string;
  isMinor?: boolean;
  parentMemberId?: string;
  parentRelation?: 'Father' | 'Mother' | 'Grandfather' | 'Grandmother' | 'Guardian' | string;
  primaryContactMemberId?: string;
  primaryContactRelationship?: string;
  fatherName?: string;
  fatherPhone?: string;
  fatherEmail?: string;
  motherName?: string;
  motherPhone?: string;
  motherEmail?: string;
  sundaySchoolClassId?: string;
  hasSundaySchoolHistory?: boolean;
  sundaySchoolAwards?: SundaySchoolStudentBadge[];
  sundaySchoolHistory?: MemberSundaySchoolYearEntry[];
  talentTags?: string[];
  blockoutDates?: string[];
  createdAt?: string;
  createdBy?: string;
  updatedAt?: string;
  updatedBy?: string;
  isArchived?: boolean;
  archivedAt?: string;
}

export interface ResolvedMemberContact {
  phone: string;
  email: string;
  isUnder18: boolean;
  viaParent: boolean;
  viaParentPhone: boolean;
  viaParentEmail: boolean;
  parentName?: string;
  parentRelationLabel?: string;
  parentMemberId?: string;
}

export function isMemberUnder18(member: Member): boolean {
  if (member.isMinor) return true;
  if (member.membershipStatus === 'YOUTH_CHILD') return true;
  if (
    member.familyRole === 'CHILD' ||
    member.familyRole === 'SON' ||
    member.familyRole === 'DAUGHTER' ||
    member.familyRole === 'GRANDCHILD'
  ) {
    return true;
  }
  const rawDob = member.dateOfBirth || member.dob;
  if (rawDob && !rawDob.trim().startsWith('--')) {
    const dob = new Date(rawDob);
    if (!isNaN(dob.getTime())) {
      const diffMs = Date.now() - dob.getTime();
      const ageYears = diffMs / (1000 * 60 * 60 * 24 * 365.25);
      if (ageYears >= 0 && ageYears < 18) return true;
    }
  }
  return false;
}

export function getHouseholdGuardiansForMember(
  member: Member,
  allMembers: Member[] = []
): Array<{ member: Member; relation: string; isPrimary: boolean }> {
  const results: Array<{ member: Member; relation: string; isPrimary: boolean }> = [];
  const seenIds = new Set<string>();
  const primaryId = member.primaryContactMemberId || member.parentMemberId;

  const inferRelation = (m: Member): string => {
    if (m.id === primaryId && (member.primaryContactRelationship || member.parentRelation)) {
      return String(member.primaryContactRelationship || member.parentRelation);
    }
    const role = (m.familyRole || '').toUpperCase();
    if (role === 'FATHER' || (role === 'HEAD' && (m.gender || '').toUpperCase() === 'MALE')) {
      return 'Father';
    }
    if (role === 'MOTHER' || (role === 'SPOUSE' && (m.gender || '').toUpperCase() === 'FEMALE')) {
      return 'Mother';
    }
    if (role === 'GRANDPARENT') {
      return (m.gender || '').toUpperCase() === 'FEMALE' ? 'Grandmother' : 'Grandfather';
    }
    if (role === 'GUARDIAN') return 'Guardian';
    if ((m.gender || '').toUpperCase() === 'MALE') return 'Father / Guardian';
    if ((m.gender || '').toUpperCase() === 'FEMALE') return 'Mother / Guardian';
    return 'Guardian';
  };

  if (primaryId) {
    const p = allMembers.find(m => m.id === primaryId && !m.isArchived);
    if (p) {
      seenIds.add(p.id);
      results.push({
        member: p,
        relation: inferRelation(p),
        isPrimary: true,
      });
    }
  }

  const famKey = (member.familyId || member.householdId || member.familyName || '').trim().toLowerCase();
  if (famKey) {
    allMembers.forEach(m => {
      if (m.id === member.id || m.isArchived || seenIds.has(m.id)) return;
      const mKey = (m.familyId || m.householdId || m.familyName || '').trim().toLowerCase();
      if (mKey === famKey && !isMemberUnder18(m)) {
        seenIds.add(m.id);
        results.push({
          member: m,
          relation: inferRelation(m),
          isPrimary: results.length === 0,
        });
      }
    });
  }

  return results;
}

export function resolveMemberContact(
  member: Member,
  allMembers: Member[] = []
): ResolvedMemberContact {
  const ownPhone = (member.mobile || member.phone || '').trim();
  const ownEmail = (member.email || '').trim();
  const under18 = isMemberUnder18(member);
  const explicitPrimaryId = member.primaryContactMemberId || member.parentMemberId;

  // If adult without an explicit primary guardian override, use their own contact directly
  if (!under18 && !explicitPrimaryId && (ownPhone || ownEmail)) {
    return {
      phone: ownPhone,
      email: ownEmail,
      isUnder18: false,
      viaParent: false,
      viaParentPhone: false,
      viaParentEmail: false,
    };
  }

  // Try explicit linked primary contact / guardian first
  let parentMember: Member | undefined;
  let relationLabel =
    member.primaryContactRelationship || member.parentRelation || 'Parent / Guardian';

  if (explicitPrimaryId) {
    parentMember = allMembers.find(
      m => m.id === explicitPrimaryId && !m.isArchived
    );
  }

  // Fallback to household Father / Mother / Grandfather / Guardian
  if (!parentMember) {
    const guardians = getHouseholdGuardiansForMember(member, allMembers);
    const withContact =
      guardians.find(
        g => Boolean((g.member.mobile || g.member.phone || '').trim() || (g.member.email || '').trim())
      ) || guardians[0];
    if (withContact) {
      parentMember = withContact.member;
      relationLabel = withContact.relation;
    }
  }

  const directFatherPhone = (member.fatherPhone || '').trim();
  const directMotherPhone = (member.motherPhone || '').trim();
  const directFatherEmail = (member.fatherEmail || '').trim();
  const directMotherEmail = (member.motherEmail || '').trim();

  const fallbackPhone =
    (parentMember?.mobile || parentMember?.phone || '').trim() ||
    directFatherPhone ||
    directMotherPhone;
  const fallbackEmail =
    (parentMember?.email || '').trim() || directFatherEmail || directMotherEmail;

  const fallbackParentName =
    parentMember?.name ||
    (directFatherPhone || directFatherEmail
      ? member.fatherName || 'Father'
      : directMotherPhone || directMotherEmail
      ? member.motherName || 'Mother'
      : undefined);

  if (!parentMember && (directFatherPhone || directFatherEmail)) {
    relationLabel = 'Father';
  } else if (!parentMember && (directMotherPhone || directMotherEmail)) {
    relationLabel = 'Mother';
  }

  // If explicitPrimaryId is set or member is under 18, route via the primary contact/guardian when available
  const preferGuardian = Boolean(explicitPrimaryId) || under18;
  const resolvedPhone = preferGuardian
    ? fallbackPhone || ownPhone
    : ownPhone || fallbackPhone;
  const resolvedEmail = preferGuardian
    ? fallbackEmail || ownEmail
    : ownEmail || fallbackEmail;
  const viaParentPhone =
    preferGuardian && Boolean(fallbackPhone) && resolvedPhone === fallbackPhone;
  const viaParentEmail =
    preferGuardian && Boolean(fallbackEmail) && resolvedEmail === fallbackEmail;

  return {
    phone: resolvedPhone,
    email: resolvedEmail,
    isUnder18: under18,
    viaParent: viaParentPhone || viaParentEmail,
    viaParentPhone,
    viaParentEmail,
    parentName: fallbackParentName,
    parentRelationLabel:
      viaParentPhone || viaParentEmail ? relationLabel : undefined,
    parentMemberId: parentMember?.id,
  };
}

export interface Payee {
  id: string;
  name: string;
  category?: string;
  mobile?: string;
  email?: string;
  notes?: string;
  isArchived?: boolean;
  archivedAt?: string;
}

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  type: TransactionType;
  category: IncomeCategory | ExpenseCategory | string;
  description: string;
  payee?: string; // Payee / vendor name for expense transactions
  payeeId?: string; // Optional link to saved Payee record
  memberId?: string;
  donorName?: string;
  paymentMethod: PaymentMethod | string;
  attachmentUrl?: string; // For uploaded receipts
  budgetId?: string; // Link to a specific budget
  fundId?: string; // Link to a specific church fund (ChMeetings / Planning Center style)
  bankAccountId?: string; // Optional direct link to Bank/Cash account
  batchId?: string; // Optional link to a Batch (Sunday Offering, Bulk Expense, etc.)
  batchName?: string; // Cached batch name for display
  referenceNumber?: string; // Optional Cheque / UTR / Envelope reference
  grossAmount?: number; // Gross amount before processing fee deduction
  processingFee?: number; // Deductible payment gateway / bank processing fee
  feeDeductible?: boolean; // Whether processing fee was deducted from net deposit
  feePercentage?: number; // Optional percentage used to calculate processing fee
  isReconciled?: boolean; // Whether cleared on a bank statement
  reconciledAt?: string;
  isArchived?: boolean;
  archivedAt?: string;
}

export type BatchType = 'INCOME' | 'EXPENSE' | 'MIXED';
export type BatchStatus = 'OPEN' | 'CLOSED';

export interface Batch {
  id: string;
  name: string;
  batchNumber?: string;
  date: string;
  batchType?: BatchType;
  type?: BatchType;
  status: BatchStatus;
  category?: string;
  fundId?: string;
  defaultFundId?: string;
  defaultBankAccountId?: string;
  defaultPaymentMethod?: string;
  defaultCategory?: string;
  expectedAmount?: number;
  expectedTotal?: number;
  notes?: string;
  isArchived?: boolean;
  archivedAt?: string;
  createdAt?: string;
}

export interface Budget {
  id: string;
  name: string;
  amount: number; // Total budget limit or Fund Goal
  year?: number; // Optional year
  startDate?: string; // Optional From Date (YYYY-MM-DD)
  endDate?: string; // Optional To Date (YYYY-MM-DD)
  targetType?: 'TOTAL' | 'MONTHLY'; // Target calculation mode
  monthlyTarget?: number; // Monthly target amount when targetType === 'MONTHLY'
  categories: string[]; // Categories connected to this budget
  attachmentUrl?: string; // For uploaded budget documents
  isArchived?: boolean;
  archivedAt?: string;
}

export interface Fund {
  id: string;
  name: string;
  description?: string;
  color?: string;
  connectedCategories?: string[];
  bankAccountId?: string; // Designated Bank Account for this Fund's non-cash transactions
  openingBalance?: number;
  goalAmount?: number;
  isDefault?: boolean;
  isTaxDeductible?: boolean;
  isVisible?: boolean; // Public/Donor visibility toggle (Planning Center / ChMeetings style)
  isArchived?: boolean;
  archivedAt?: string;
  createdAt?: string;
}

export interface FundTransfer {
  id: string;
  fromFundId: string;
  toFundId: string;
  amount: number;
  date: string;
  description?: string;
  createdAt?: string;
}

export type BankCode =
  | 'SBI'
  | 'HDFC'
  | 'ICICI'
  | 'FEDERAL'
  | 'INDIAN'
  | 'AXIS'
  | 'CANARA'
  | 'KOTAK'
  | 'BOB'
  | 'PNB'
  | 'UNION'
  | 'SIB'
  | 'CSB'
  | 'IDFC'
  | 'YES'
  | 'CUSTOM'
  | 'CASH';

export type BankAccountType = 'SAVINGS' | 'CURRENT' | 'FCRA' | 'FD' | 'CASH';

export interface BankAccount {
  id: string;
  name: string; // e.g. "Main SBI Account" or "Cash in Hand (Church Safe)"
  accountKind: 'BANK' | 'CASH';
  bankCode: BankCode;
  bankName: string; // e.g. "State Bank of India"
  accountType: BankAccountType;
  accountNumber?: string; // e.g. "30948120941"
  ifscCode?: string; // e.g. "SBIN0004210"
  branchName?: string; // e.g. "MG Road Branch"
  upiId?: string; // e.g. "gracechurch@sbi"
  openingBalance?: number;
  connectedPaymentMethods: string[]; // 1-to-1 locked payment method names
  color?: string;
  isDefault?: boolean;
  lastReconciledDate?: string;
  lastReconciledBalance?: number;
  isArchived?: boolean;
  archivedAt?: string;
  createdAt?: string;
}

export interface AccountTransfer {
  id: string;
  fromAccountId: string; // e.g. Cash in Hand
  toAccountId: string; // e.g. HDFC Bank
  amount: number;
  date: string;
  referenceNumber?: string; // Deposit slip / UTR / Cheque number
  description?: string; // e.g. "Sunday Offering Cash Deposit"
  slipImageUrl?: string; // Attached bank deposit slip photo (data URL)
  isReconciled?: boolean;
  reconciledAt?: string;
  createdAt?: string;
}

export interface ReconciliationRecord {
  id: string;
  bankAccountId: string;
  bankAccountName: string;
  statementDate: string;
  statementEndingBalance: number;
  clearedBalance: number;
  difference: number;
  reconciledTransactionIds: string[];
  reconciledTransferIds: string[];
  notes?: string;
  createdAt: string;
}

export interface ChurchGroup {
  id: string;
  name: string;
  category: string;
  photoUrl?: string;
  leaderId?: string;
  leaderName?: string;
  schedule?: string;
  location?: string;
  description?: string;
  memberIds: string[];
  chatEnabled?: boolean;
  isArchived?: boolean;
  createdAt?: string;
}

export type CustomGroup = ChurchGroup;
export type ChurchGroupItem = ChurchGroup;

export interface TeamMemberAssignment {
  memberId: string;
  role: string;
}

export interface TeamServiceSchedule {
  id: string;
  serviceName: string;
  serviceDate: string;
  serviceTime?: string;
  assignments: { memberId: string; role: string }[];
  notes?: string;
}

export interface TeamRoleDefinition {
  id: string;
  roleName: string;
  role?: string;
  leaderId?: string;
  leaderName?: string;
  neededVolunteers: number;
  usuallyServedByMemberIds: string[];
  autoConfirmRegulars?: boolean;
  autoAssignRegulars?: boolean;
}

export interface ChurchTeam {
  id: string;
  name: string;
  category: string;
  description?: string;
  leaderId?: string;
  leaderName?: string;
  memberIds: string[];
  members?: string[];
  memberRoles?: Record<string, string>;
  roleDefinitions?: TeamRoleDefinition[];
  schedules?: TeamServiceSchedule[];
  chatEnabled?: boolean;
  isArchived?: boolean;
  archivedAt?: string;
  createdAt?: string;
}

export type CustomTeam = ChurchTeam;

export interface MessageTemplate {
  id: string;
  name: string;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP';
  subject?: string;
  body: string;
  createdAt?: string;
}

export interface FollowUpStageConfig {
  id: string;
  name: string;
  color: string;
  order: number;
  isDefault?: boolean;
}

export interface FollowUpInteractionLog {
  id: string;
  date: string;
  type: 'CALL' | 'VISIT' | 'WHATSAPP' | 'EMAIL' | 'SERVICE_ATTENDED' | 'NOTE';
  summary: string;
  loggedBy?: string;
}

export interface ComposerAttachment {
  id: string;
  name: string;
  type: 'IMAGE' | 'PDF';
  mimeType: string;
  size: number;
  dataUrl: string;
}

export interface ScheduledFollowUpMessage {
  id: string;
  followUpId: string;
  recipientName: string;
  channel: 'WHATSAPP' | 'SMS' | 'EMAIL' | 'CALL';
  subject?: string;
  body: string;
  attachments?: ComposerAttachment[];
  scheduledDate: string;
  scheduledTime: string;
  createdAt: string;
}

export interface ConnectionCardConfig {
  showBaptizedSwitch?: boolean;
  showWantsBaptismSwitch?: boolean;
  showMinistryInterests?: boolean;
  showAdminAssignment?: boolean;
  customFields?: CustomMemberFieldDefinition[];
}

export interface NewcomerFollowUp {
  id: string;
  followUpCategory?: 'NEWCOMER' | 'MEMBER';
  memberCareReason?: string;
  name: string;
  personName?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  status?: string;
  assignedTo?: string;
  assignedToName?: string;
  visitDate?: string;
  dueDate?: string;
  doNotCallOrMessage?: boolean;
  doNotEmail?: boolean;
  doNotVisit?: boolean;
  canVisit?: boolean;
  firstVisitDate: string;
  source: 'CONNECTION_CARD' | 'MANUAL' | 'SUNDAY_SERVICE' | 'OUTREACH' | 'INVITED_BY_MEMBER' | string;
  invitedByMemberName?: string;
  stageId: string;
  assignedMemberId?: string;
  assignedMemberName?: string;
  followUpDayOfWeek?: string;
  followUpFrequency?: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'ONCE' | 'EVERY_SUNDAY' | 'EVERY_MONDAY' | string;
  nextFollowUpDate?: string;
  followUpStartTime?: string;
  followUpEndTime?: string;
  enablePushNotification?: boolean;
  followUpActionType?: 'CALL' | 'WHATSAPP' | 'VISIT' | 'COFFEE' | 'INVITE_SERVICE' | string;
  includedFamilyMemberIds?: string[];
  includedFamilyMemberNames?: string[];
  linkedMemberId?: string;
  isBaptized?: boolean;
  baptismDate?: string;
  wantsBaptism?: boolean;
  familyMembersCount?: number;
  ageGroup?: string;
  prayerCategories?: string[];
  prayerRequest?: string;
  ministryInterests?: string[];
  notes?: string;
  customFields?: Record<string, any>;
  scheduledMessages?: ScheduledFollowUpMessage[];
  attendanceCount?: number;
  interactions: FollowUpInteractionLog[];
  convertedMemberId?: string;
  convertedAt?: string;
  createdAt: string;
}

export interface PrayerRequestItem {
  id: string;
  title?: string;
  requesterName: string;
  phone?: string;
  categories: string[];
  requestText?: string;
  date: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ANSWERED';
  isImportant?: boolean;
  isConfidential?: boolean;
  assignedType?: 'GROUP' | 'MEMBER' | '';
  assignedId?: string;
  assignedName?: string;
  sourceFollowUpId?: string;
  createdAt: string;
}

export interface GlobalCallReminderConfig {
  enabled: boolean;
  dayOfWeek: string;
  time: string;
  enablePushNotification?: boolean;
}

export type NotificationFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface NotificationPreferences {
  masterEnabled: boolean;
  followUpsEnabled: boolean;
  followUpCallReminderEnabled?: boolean;
  followUpPreSundayCall?: boolean;
  followUpNewVisitorAssignedEnabled?: boolean;
  followUpNewAssigned?: boolean;
  followUpScheduledDueEnabled?: boolean;
  followUpScheduledDue?: boolean;
  birthdaysEnabled: boolean;
  birthdaysFrequency: NotificationFrequency;
  birthdaysWeeklyDay?: string;
  birthdaysMonthlyRule?: string;
  birthdaysTime?: string;
  anniversariesEnabled: boolean;
  anniversariesFrequency: NotificationFrequency;
  anniversariesWeeklyDay?: string;
  anniversariesMonthlyRule?: string;
  anniversariesTime?: string;
  newcomersEnabled: boolean;
  prayerRequestsEnabled: boolean;
  groupsEnabled?: boolean;
  groupTeamUpdatesEnabled?: boolean;
  financeAlertsEnabled: boolean;
}

export interface CustomNotificationReminder {
  id: string;
  title: string;
  date: string;
  time?: string;
  repeatFrequency?: 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
  category?: string;
  targetTab?: 'INDIVIDUALS' | 'FOLLOW_UPS' | 'PRAYER_REQUESTS' | 'GROUPS' | 'TEAMS' | 'COMMUNICATION';
  createdAt: string;
}

export interface ChurchCommunicationLogItem {
  id: string;
  channel: 'EMAIL' | 'WHATSAPP' | 'SMS';
  audienceType: 'ALL_MEMBERS' | 'GROUPS' | 'TEAMS' | 'SUNDAY_SCHOOL' | 'FOLLOW_UPS' | 'CUSTOM';
  audienceLabel: string;
  subject?: string;
  body: string;
  recipientCount: number;
  recipientNames: string[];
  attachments?: ComposerAttachment[];
  status: 'SENT' | 'SCHEDULED';
  scheduledDate?: string;
  scheduledTime?: string;
  createdAt: string;
}

export interface ChurchEventAttendee {
  id: string;
  memberId?: string;
  name: string;
  phone?: string;
  email?: string;
  rsvpStatus:
    | 'CONFIRMED'
    | 'GOING'
    | 'MAYBE'
    | 'DECLINED'
    | 'REGISTERED'
    | 'WAITLIST'
    | 'CANCELLED';
  checkedIn: boolean;
  checkedInAt?: string;
  checkedOut?: boolean;
  checkedOutAt?: string;
  isGuest?: boolean;
  isChildTag?: boolean;
  parentGuardianName?: string;
  parentGuardianPhone?: string;
  securityTagCode?: string;
  childGroupTag?: string;
  paymentStatus?: 'PAID' | 'PENDING' | 'FREE';
  amountPaid?: number;
  transactionId?: string;
}

export interface ChurchEventVolunteer {
  id: string;
  memberId?: string;
  name: string;
  phone?: string;
  email?: string;
  teamId?: string;
  teamName?: string;
  role: string;
  status: 'CONFIRMED' | 'PENDING' | 'DECLINED' | 'OPEN';
}

export interface ChurchEventNoteItem {
  id: string;
  text: string;
  createdAt: string;
  authorName?: string;
  author?: string;
}

export interface ChurchEvent {
  id: string;
  title: string;
  category:
    | 'Sunday Service'
    | 'Sunday School'
    | 'Youth Ministry'
    | 'Prayer & Worship'
    | 'Outreach'
    | 'Conference'
    | 'Small Group'
    | 'Special Event'
    | string;
  date: string; // YYYY-MM-DD
  time?: string;
  startTime: string; // HH:mm
  endTime?: string; // HH:mm
  location?: string;
  allocatedRoomId?: string;
  allocatedRoomName?: string;
  allocatedResourceIds?: string[];
  allocatedResourceNames?: string[];
  shiftedEquipmentAllocations?: Array<{
    resourceId?: string;
    resourceName?: string;
    equipmentId?: string;
    equipmentName?: string;
    fromRoomId?: string;
    fromRoomName: string;
    toRoomName: string;
    quantity: number;
  }>;
  mapUrl?: string;
  description?: string;
  posterUrl?: string;
  capacity?: number;
  isPaid?: boolean;
  registrationFee?: number;
  incomeCategory?: string;
  fundId?: string;
  batchId?: string;
  notes?: ChurchEventNoteItem[];
  recurrence:
    | 'ONCE'
    | 'DAILY'
    | 'WEEKLY'
    | 'BIWEEKLY'
    | 'EVERY_4_WEEKS'
    | 'MONTHLY'
    | 'EVERY_3_MONTHS'
    | 'EVERY_6_MONTHS'
    | 'YEARLY'
    | 'NONE'
    | string;
  recurringDay?: string;
  recurrenceDayOfWeek?: string;
  recurrenceMonthlyRule?: string;
  recurrenceEndDate?: string;
  repeatEndDate?: string;
  endDate?: string;
  isAllDay?: boolean;
  isMultiDay?: boolean;
  multiDaySchedule?: Array<{ date: string; startTime: string; endTime: string }>;
  multiDayTimings?: Array<{ date: string; startTime: string; endTime: string }>;
  categoryColor?: string;
  enableSelfCheckIn?: boolean;
  mandatoryCheckIn?: boolean;
  enableCheckOut?: boolean;
  enableFamilyCheckIn?: boolean;
  publishDate?: string;
  publishTime?: string;
  printSecurityTags?: boolean;
  enableChildParentTags?: boolean;
  securityTagDigits?: 3 | 4 | 6;
  securityCodeDigits?: 3 | 4 | 6;
  includeChildNameOnTag?: boolean;
  printGroupTagOnTag?: boolean;
  eventManagerId?: string;
  eventManagerMemberId?: string;
  eventManagerName?: string;
  enableRegistration?: boolean;
  allowGuestRegistration?: boolean;
  registrationFormId?: string;
  isPaidEvent?: boolean;
  allowPayLaterOrFree?: boolean;
  ticketPrice?: number;
  ticketCapacityUnlimited?: boolean;
  ticketCapacityMode?: 'UNLIMITED' | 'LIMITED';
  maxTickets?: number;
  enableFamilyTickets?: boolean;
  enableDonations?: boolean;
  donationTitle?: string;
  donationFundId?: string;
  donationCategory?: string;
  donationSuggestedAmounts?: number[];
  suggestedDonationAmounts?: number[];
  notifyMemberId?: string;
  notifyMemberName?: string;
  notifyOnCancellation?: boolean;
  notifyOnNewRegistration?: boolean;
  notifyMemberIdOnCancel?: string;
  notifyMemberIdOnRegister?: string;
  notifyChannels?: Array<'IN_APP' | 'EMAIL' | 'WHATSAPP' | 'PUSH'>;
  createServicePlan?: boolean;
  linkedServicePlanId?: string;
  attendeeIds?: string[];
  attendees: ChurchEventAttendee[];
  volunteers: ChurchEventVolunteer[];
  attendanceRecords?: any[];
  guestCount?: number;
  registrations?: any[];
  isArchived?: boolean;
  createdAt: string;
}

export type AppThemeId = 'forest_sage';

export type AppDesignExperience = 'classic';

export interface AppSettings {
  churchName: string;
  currency: string;
  currencySymbol: string;
  darkMode: boolean;
  designExperience?: AppDesignExperience;
  appTheme?: AppThemeId;
  administratorName: string;
  email: string;
  logoUrl?: string;
  phoneCountryCode?: string;
  churchPhone?: string;
  customCategories?: CustomCategory[];
  deletedDefaultCategories?: string[];
  customPaymentMethods?: PaymentMethodConfig[];
  deletedDefaultPaymentMethods?: string[];
  customMemberFields?: CustomMemberFieldDefinition[];
  customGroups?: ChurchGroup[];
  customGroupCategories?: string[];
  deletedDefaultGroupCategories?: string[];
  customTeams?: ChurchTeam[];
  customTeamCategories?: string[];
  deletedDefaultTeamCategories?: string[];
  messageTemplates?: MessageTemplate[];
  followUpStages?: FollowUpStageConfig[];
  memberFollowUpStages?: FollowUpStageConfig[];
  newcomerFollowUps?: NewcomerFollowUp[];
  connectionCardConfig?: ConnectionCardConfig;
  prayerRequests?: PrayerRequestItem[];
  globalCallReminder?: GlobalCallReminderConfig;
  notificationPreferences?: NotificationPreferences;
  customReminders?: CustomNotificationReminder[];
  communicationLogs?: ChurchCommunicationLogItem[];
  churchEvents?: ChurchEvent[];
  ministryPlans?: MinistryPlanItem[];
  churchTasks?: ChurchTaskItem[];
  churchProjects?: ChurchProjectItem[];
  churchAppointments?: ChurchAppointmentItem[];
  churchAppointmentTypes?: ChurchAppointmentTypeConfig[];
  churchForms?: ChurchFormItem[];
  customFormCategories?: string[];
  deletedDefaultFormCategories?: string[];
  chatConversations?: ChatConversation[];
  churchInviteCode?: string;
  joinedChurchId?: string;
  joinedChurchName?: string;
  churchRole?: 'ADMIN' | 'LEADER' | 'MEMBER';
  tableColumns?: Record<string, string[]>;
  country?: string;
  state?: string;
  city?: string;
  postalCode?: string;
  addressLine?: string;
  timeZone?: string;
  dateFormat?: 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD' | 'DD MMM YYYY';
  timeFormat?: '12H' | '24H';
  nameFormat?: 'FIRST_MIDDLE_LAST' | 'LAST_FIRST' | 'LAST_COMMA_FIRST' | 'LAST_FIRST_MIDDLE';
  financialYearStartMonth?: string | number;
  emailSenderName?: string;
  emailReplyTo?: string;
  compactDensity?: boolean;
  confirmBeforeSave?: boolean;
  googleDriveConnectedEmail?: string;
  memberPortalPreview?: boolean;
  churchMapUrl?: string;
  churchAddress?: string;
  auditLogs?: AuditLogEntry[];
  sundaySchoolClasses?: SundaySchoolClass[];
  sundaySchoolHomework?: SundaySchoolHomeworkItem[];
  sundaySchoolAttendance?: SundaySchoolAttendanceSession[];
  sundaySchoolBadges?: SundaySchoolStudentBadge[];
  sundaySchoolAcademicConfig?: SundaySchoolAcademicConfig;
  sundaySchoolCustomBadgeTypes?: SundaySchoolCustomBadgeTypeConfig[];
  sundaySchoolExamRecords?: SundaySchoolExamRecord[];
  sundaySchoolArchivedYears?: SundaySchoolArchivedAcademicYear[];
  sundaySchoolLessonPreps?: SundaySchoolLessonPrepItem[];
  sundaySchoolPrepCategories?: any[];
  customEventCategories?: any[];
  childSafetyRecords?: ChildSafetyRecord[];
  churchInventoryItems?: ChurchInventoryItem[];
  servicePlans?: ServicePlanItem[];
  worshipSongs?: WorshipSongItem[];
  blackoutDates?: BlackoutDateEntry[];
  defaultBiblePrimaryLang?: string;
  defaultBibleVersionCode?: string;
  bibleLanguage?: string;
  bibleVersion?: string;
  defaultSecondaryBibleEnabled?: boolean;
  defaultSecondaryBibleLang?: string;
  defaultSecondaryBibleVersionCode?: string;
  secondaryBibleLanguage?: string;
  secondaryBibleVersion?: string;
  churchRoomsResources?: ChurchRoomResourceItem[];
  printerConfig?: PrinterHardwareConfig;
  marriageRegistryRecords?: MarriageRegistryRecord[];
  marriageRegistryCommLogs?: MarriageRegistryCommLog[];
  marriageRegistrySettings?: MarriageRegistrySettings;
  customRegistryFields?: CustomProfileFieldConfig | any;
  certificateTemplates?: ChurchCertificateTemplate[];
  issuedCertificates?: IssuedCertificateRecord[];
  certificateBranding?: CertificateBrandingConfig;
  language?: AppLanguageCode;
  settingsUpdatedAt?: number;
}

export type AppLanguageCode = 'en' | 'ta' | 'hi' | 'ml' | 'te' | 'kn' | 'es';

export type SundaySchoolGradeKey =
  | 'BEGINNER'
  | 'PRIMARY'
  | 'JUNIOR'
  | 'INTERMEDIATE'
  | 'SENIOR'
  | 'TEEN'
  | 'YOUTH'
  | 'CUSTOM';

export type SundaySchoolGradeLevel = SundaySchoolGradeKey;

export interface SundaySchoolClass {
  id: string;
  name: string;
  gradeKey?: SundaySchoolGradeKey;
  gradeLevel?: SundaySchoolGradeLevel;
  ageRange: string;
  room?: string;
  roomName?: string;
  scheduleTime?: string;
  currentCurriculum?: string;
  leadTeacherId?: string;
  leadTeacherName: string;
  mentorIds?: string[];
  mentorNames: string[];
  studentMemberIds?: string[];
  studentIds?: string[];
  isArchived?: boolean;
  archivedAt?: string;
  createdAt?: string;
}

export interface SundaySchoolHomeworkItem {
  id: string;
  classId: string;
  sundayDate?: string;
  date?: string;
  weekOfDate?: string;
  lessonTitle: string;
  memoryVerseRef: string;
  memoryVerseText: string;
  secondaryBibleLanguage?: string;
  secondaryBibleVersion?: string;
  secondaryMemoryVerseText?: string;
  memoryVerseEntries?: Array<{ ref: string; text: string; secondaryText?: string }>;
  homeworkTask?: string;
  homeworkAssignment?: string;
  completedStudentIds: string[];
  memorizedVerseStudentIds?: string[];
  attachments?: ComposerAttachment[];
  bibleLanguage?: string;
  bibleVersion?: string;
  bibleBook?: string;
  bibleChapter?: number;
  bibleVerseRange?: string;
  termId?: string;
  academicTermId?: string;
  isDraft?: boolean;
  status?: 'PUBLISHED' | 'DRAFT';
  createdAt?: string;
}

export interface SundaySchoolAttendanceSession {
  id: string;
  classId: string;
  date: string;
  presentStudentIds: string[];
  absentStudentIds?: string[];
  absentReasons?: Record<string, string>; // studentId -> reason string
  checkedOutStudentIds?: string[];
  checkInCodes: Record<string, string>; // studentId -> 4-digit parent security code
  isLocked?: boolean;
  lessonTaught?: string;
  notes?: string;
  createdAt?: string;
}

export interface SundaySchoolLessonPrepItem {
  id: string;
  classId: string;
  sundayDate: string;
  termWeekLabel?: string;
  title?: string;
  lessonTitle?: string;
  prepType: 'LESSON_PLAN' | 'TEACHING_AID' | 'MODEL_HOMEWORK' | string;
  customCategoryLabel?: string;
  assignedMemberId?: string;
  assignedMemberName?: string;
  assignedToName?: string;
  assignedRole: 'Teacher' | 'Volunteer' | 'Mentor' | 'TEACHER' | 'VOLUNTEER' | 'MENTOR' | string;
  memoryVerseRef?: string;
  memoryVerseEntries?: Array<{
    ref: string;
    text?: string;
    secondaryText?: string;
    book?: string;
    chapter?: number;
    verses?: string;
  }>;
  notes?: string;
  description?: string;
  attachments?: ComposerAttachment[];
  isDraft?: boolean;
  approvalStatus?: 'DRAFT' | 'PENDING' | 'APPROVED' | 'REVISION_NEEDED';
  status?:
    | 'DRAFT'
    | 'PENDING_APPROVAL'
    | 'APPROVED'
    | 'REVISION_REQUESTED'
    | 'PENDING'
    | 'REVISION_NEEDED';
  approvedBy?: string;
  approvedAt?: string;
  principalNotes?: string;
  convertedHomeworkId?: string;
  createdAt: string;
}

export interface SundaySchoolAcademicTerm {
  id: string;
  name: string; // e.g. "Term 1 • Mid-Term", "Term 2 • Half-Yearly", "Term 3 • Annual Final"
  months?: string[]; // e.g. ["Jan", "Feb", "Mar"]
  startMonth?: string;
  startYear?: string | number;
  endMonth?: string;
  endYear?: string | number;
  activeSundaysOfMonth?: number[]; // e.g. [2, 3, 4, 5] if 1st Sunday has no Sunday School
  noClassDates?: string[];
  examTitle?: string;
  examName?: string;
  examDate?: string;
  examTime?: string;
  classId?: string; // 'ALL' or specific classId
  revisionNotes?: string;
  syncedEventId?: string;
  syncedCalendarEventId?: string;
}

export interface SundaySchoolAcademicConfig {
  enabled: boolean;
  academicYear?: string; // e.g. "2026"
  yearLabel?: string;
  startMonth?: string;
  startYear?: string | number;
  endMonth?: string;
  endYear?: string | number;
  activeSundaysOfMonth?: number[]; // [1, 2, 3, 4, 5] — which Sundays of the month have Sunday School
  excludedDates?: string[]; // Specific Sunday dates where there is no Sunday School
  terms: SundaySchoolAcademicTerm[];
}

export interface SundaySchoolCustomBadgeTypeConfig {
  id?: string;
  type?: string;
  label: string;
  colorClass?: string;
}

export interface SundaySchoolStudentBadge {
  id: string;
  studentMemberId?: string;
  studentId?: string;
  classId?: string;
  badgeType:
    | 'MEMORY_VERSE_STAR'
    | 'HOMEWORK_CHAMPION'
    | 'HOMEWORK_HERO'
    | 'FAITHFUL_ATTENDANCE'
    | 'HELPING_HAND'
    | 'KINDNESS_HELPER'
    | 'BIBLE_SCHOLAR'
    | 'EXAM_WINNER'
    | 'CUSTOM_AWARD'
    | string;
  customCategoryLabel?: string;
  customBadgeCategory?: string;
  title: string;
  academicYear?: string;
  termName?: string;
  rankMark?: '1ST_MARK' | '2ND_MARK' | '3RD_MARK' | 'NONE';
  scoreObtained?: number;
  maxScore?: number;
  gradeLabel?: string;
  prizeCategory?: 'TERM_PRIZE' | 'OVERALL_ANNUAL_PRIZE' | 'ATTENDANCE_PRIZE' | 'GENERAL_BADGE';
  note?: string;
  isPermanent?: boolean;
  isPermanentRecord?: boolean;
  awardedDate: string;
  awardedBy?: string;
}

export interface SundaySchoolExamStudentScore {
  studentId: string;
  studentName?: string;
  marks?: number;
  marksObtained?: number;
  maxMarks: number;
  grade?: string;
  gradeLabel?: string;
  rank?: '1ST_MARK' | '2ND_MARK' | '3RD_MARK' | 'NONE' | 1 | 2 | 3 | number;
  remarks?: string;
  prizeAwarded?: string;
}

export interface SundaySchoolExamRecord {
  id: string;
  academicYear: string;
  termId: string;
  termName: string;
  examName?: string;
  classId: string;
  className?: string;
  examDate: string;
  maxMarks: number;
  scores: SundaySchoolExamStudentScore[];
  createdAt?: string;
  updatedAt?: string;
}

export interface SundaySchoolArchivedAcademicYear {
  id: string;
  academicYear?: string;
  yearLabel?: string;
  startMonth?: string;
  endMonth?: string;
  archivedAt: string;
  terms?: SundaySchoolAcademicTerm[];
  classes?: SundaySchoolClass[];
  classesSnapshot?: SundaySchoolClass[];
  examRecords: SundaySchoolExamRecord[];
  badges: SundaySchoolStudentBadge[];
  attendanceSessions?: SundaySchoolAttendanceSession[];
  attendanceCount?: number;
  homeworkCount?: number;
}

export type CommunicationAttachment = ComposerAttachment;
export type ChurchEventItem = ChurchEvent;

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  category?: 'FINANCE' | 'PEOPLE' | 'SETTINGS' | string;
  module?: 'FINANCE' | 'PEOPLE' | 'SETTINGS' | 'EVENTS' | 'CARE' | string;
  action: string;
  actor?: string;
  actorName?: string;
  targetId?: string;
  targetName?: string;
  targetLabel?: string;
  details: string;
}

export interface ChurchDirectoryEntry {
  id: string;
  name?: string;
  churchName: string;
  city?: string;
  state?: string;
  country?: string;
  address?: string;
  placeName?: string;
  mapUrl?: string;
  lat?: number;
  lng?: number;
  pastorName?: string;
  adminEmail?: string;
  inviteCode: string;
  createdAt: string;
}

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size?: number;
  url?: string;
  driveFileId?: string;
  webViewLink?: string;
  thumbnailUrl?: string;
  thumbnailLink?: string;
  source?: string;
  uploadedBy?: string;
}

export interface ChatEmbeddedCard {
  kind: 'TASK' | 'APPOINTMENT' | 'FORM' | 'GROUP_TEAM' | 'GROUP' | 'TEAM' | 'PRAYER_REQUEST' | 'MEMBER';
  referenceId: string;
  title: string;
  statusBadge?: string;
  metaPrimary?: string;
  metaSecondary?: string;
}

export interface ChatMessage {
  id: string;
  conversationId?: string;
  senderId: string;
  senderName: string;
  senderRole?: 'ADMIN' | 'LEADER' | 'MEMBER';
  text: string;
  createdAt: string;
  replyToMessageId?: string;
  replyToSenderName?: string;
  replyToSnippet?: string;
  replyToPreview?: string;
  isPinned?: boolean;
  pinnedUntil?: string;
  attachments?: ChatAttachment[];
  embeddedCard?: ChatEmbeddedCard;
  readBy?: string[];
  reactions?: { emoji: string; count: number; userIds: string[] }[];
  deliveryStatus?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
}

export interface ChatConversation {
  id: string;
  type: 'DIRECT' | 'GROUP' | 'TEAM';
  title: string;
  linkedEntityId?: string;
  participantIds: string[];
  participantNames: string[];
  leaderIds?: string[];
  leadersOnlyMessaging?: boolean;
  isPinned?: boolean;
  pinnedUntil?: string;
  pinnedMessageId?: string;
  lastMessageText?: string;
  lastMessageAt?: string;
  unreadCount?: number;
  messages: ChatMessage[];
}

export interface ChurchTaskChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface ChurchTaskNoteItem {
  id: string;
  text: string;
  createdAt: string;
  authorName?: string;
}

export interface ChurchTaskAssignee {
  id: string;
  name: string;
  type: 'MEMBER' | 'TEAM';
}

export interface ChurchTaskItem {
  id: string;
  name: string;
  title?: string;
  description?: string;
  projectId?: string;
  dueDate?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';
  assignedToId?: string;
  assignedToName?: string;
  assigneeName?: string;
  assignees?: ChurchTaskAssignee[];
  checklist: ChurchTaskChecklistItem[];
  notes: ChurchTaskNoteItem[];
  isArchived?: boolean;
  createdAt: string;
}

export interface ChurchProjectItem {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

export type PastoralVisitCategory =
  | 'HOME_VISIT'
  | 'HOSPITAL_VISIT'
  | 'COUNSELING'
  | 'PRAYER'
  | 'BEREAVEMENT'
  | 'GENERAL';

export interface ChurchAppointmentTypeConfig {
  id: string;
  name: string;
  visitType?: PastoralVisitCategory;
  visitCategory?: PastoralVisitCategory;
  durationMinutes: number;
  locationMode: 'IN_PERSON' | 'PHONE' | 'ONLINE';
  defaultLocation?: string;
  color: string;
  availableDays: string[];
  startTime: string;
  endTime: string;
  isActive?: boolean;
}

export interface ChurchAppointmentItem {
  id: string;
  title: string;
  visitType?: PastoralVisitCategory;
  appointmentTypeId: string;
  appointmentTypeName: string;
  memberId?: string;
  memberName: string;
  memberPhone?: string;
  memberEmail?: string;
  hostId?: string;
  hostName: string;
  assistingLeaderId?: string;
  assistingLeaderName?: string;
  date: string;
  startTime: string;
  endTime: string;
  location?: string;
  locationDetail?: string;
  locationMode: 'IN_PERSON' | 'PHONE' | 'ONLINE';
  meetingMode?: 'IN_PERSON' | 'PHONE' | 'ONLINE';
  status: 'BOOKED' | 'COMPLETED' | 'CANCELLED';
  notes?: string;
  isConfidentialNotes?: boolean;
  followUpReminder?: boolean;
  followUpDate?: string;
  isArchived?: boolean;
  createdAt: string;
}

export type ChurchFormProfileFieldKey =
  | 'FULL_NAME'
  | 'FIRST_NAME'
  | 'LAST_NAME'
  | 'MOBILE_PHONE'
  | 'EMAIL'
  | 'GENDER'
  | 'DATE_OF_BIRTH'
  | 'MARITAL_STATUS'
  | 'ANNIVERSARY_DATE'
  | 'FAMILY_NAME'
  | 'FAMILY_ROLE'
  | 'ADDRESS'
  | 'CITY'
  | 'OCCUPATION'
  | 'CHURCH_TITLE'
  | 'BAPTIZED';

export type ChurchFormFieldType =
  | 'SHORT_TEXT'
  | 'LONG_TEXT'
  | 'PARAGRAPH'
  | 'SINGLE_CHOICE'
  | 'MULTIPLE_CHOICE'
  | 'CHECKBOX'
  | 'DROPDOWN'
  | 'DATE'
  | 'NUMBER'
  | 'YES_NO'
  | 'EMAIL'
  | 'PHONE';

export interface ChurchFormField {
  id: string;
  label: string;
  placeholder?: string;
  kind: 'PROFILE' | 'CUSTOM';
  profileFieldKey?: ChurchFormProfileFieldKey;
  customMemberFieldId?: string;
  fieldType: ChurchFormFieldType;
  required: boolean;
  options?: string[];
}

export interface ChurchFormSubmission {
  id: string;
  formId: string;
  submittedAt: string;
  respondentName: string;
  respondentPhone?: string;
  respondentEmail?: string;
  linkedMemberId?: string;
  syncedToProfile?: boolean;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
  answers: Record<string, string | string[]>;
}

export interface ChurchFormItem {
  id: string;
  title: string;
  category: string;
  status: 'ACTIVE' | 'DRAFT' | 'CLOSED';
  allowAnonymous?: boolean;
  autoUpdateMemberProfile?: boolean;
  fields: ChurchFormField[];
  submissions: ChurchFormSubmission[];
  isArchived?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type ChurchForm = ChurchFormItem;

export interface CommunicationDraftPayload {
  recipientId?: string;
  recipientIds?: string[];
  recipientName?: string;
  channel?: 'EMAIL' | 'WHATSAPP' | 'SMS' | 'CHAT';
  subject?: string;
  body?: string;
  attachments?: ComposerAttachment[];
  returnToView?: string;
  sourceLabel?: string;
}

export interface MinistryServiceOrderItem {
  id: string;
  timeSlot: string;
  title: string;
  segmentType: 'WORSHIP' | 'SERMON' | 'PRAYER' | 'ANNOUNCEMENT' | 'OFFERING' | 'TRANSITION';
  songKey?: string;
  durationMinutes: number;
  leadName: string;
}

export interface MinistryActionItem {
  id: string;
  title: string;
  category: string;
  assigneeId?: string;
  assigneeName: string;
  dueDate: string;
  stage: 'PLANNED' | 'IN_PREPARATION' | 'READY' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface MinistryVolunteerCue {
  id: string;
  roleTitle: string;
  teamName: string;
  volunteerId?: string;
  volunteerName: string;
  callTime: string;
  cueTiming: string;
  status: 'CONFIRMED' | 'PENDING';
}

export interface MinistryReadinessItem {
  id: string;
  area: 'SANCTUARY' | 'AUDIO_VISUAL' | 'HOSPITALITY' | 'KIDS_ROOMS' | 'FACILITIES';
  itemTitle: string;
  assignedTo: string;
  isReady: boolean;
}

export interface MinistryPlanItem {
  id: string;
  title: string;
  serviceDate: string;
  serviceTime: string;
  serviceOrder: MinistryServiceOrderItem[];
  actionItems: MinistryActionItem[];
  volunteerCues: MinistryVolunteerCue[];
  readinessChecklist: MinistryReadinessItem[];
  items?: any[];
  volunteers?: any[];
  createdAt: string;
}

export interface WorshipSongSection {
  id: string;
  label: string; // e.g. "Verse 1", "Chorus", "Bridge"
  lyrics: string;
  lyricsAndChords?: string;
}

export interface WorshipSongItem {
  id: string;
  title: string;
  artist?: string;
  defaultKey: string;
  duration?: string; // e.g. "04:30"
  description?: string;
  url?: string;
  bpm?: number;
  timeSignature?: string; // e.g. "4/4", "6/8", "3/4"
  ccliNumber?: string;
  language?: string;
  tags?: string[];
  sections: WorshipSongSection[];
  chordProText?: string;
  attachments?: ComposerAttachment[];
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServicePlanSlotItem {
  id: string;
  sectionTitle?: string; // e.g. "Welcome", "Announcements", "Praise & Worship", "Sermon"
  timeSlot?: string;
  timeLabel?: string;
  title: string;
  type:
    | 'SECTION_HEADER'
    | 'WORSHIP_SONG'
    | 'PRAYER'
    | 'ANNOUNCEMENT'
    | 'OFFERING'
    | 'SERMON'
    | 'SCRIPTURE'
    | 'COMMUNION'
    | 'ALTAR_CALL'
    | 'CLOSING'
    | 'OTHER';
  slotType?: string;
  durationMinutes: number;
  songId?: string;
  songKey?: string;
  bpm?: number;
  songBpm?: number;
  leadName?: string;
  leaderMemberId?: string;
  leaderName?: string;
  scriptureRef?: string;
  notes?: string;
}

export interface ServicePlanVolunteerSlot {
  id: string;
  role: string; // e.g. "Worship Leader", "Keys", "Acoustic Guitar", "Drums", "Sound / Projection"
  teamCategory?: 'BAND' | 'VOCALS' | 'TECH' | 'HOSPITALITY' | 'SPEAKER';
  teamId?: string;
  teamName?: string;
  memberId?: string;
  memberName: string;
  status: 'CONFIRMED' | 'PENDING' | 'DECLINED' | 'OPEN';
}

export interface ServicePlanNeededPosition {
  id: string;
  teamId?: string;
  teamName: string;
  role: string;
  countNeeded: number;
}

export interface ServicePlanItem {
  id: string;
  linkedEventId?: string;
  isRecurring?: boolean;
  templateName?: string;
  title: string;
  serviceCategory: 'Sunday Service' | 'Youth Service' | 'Midweek Service' | 'Special Service' | string;
  date: string;
  startTime: string;
  endTime?: string;
  seriesTheme?: string;
  themeOrSermonTitle?: string;
  slots: ServicePlanSlotItem[];
  volunteers: ServicePlanVolunteerSlot[];
  neededPositions?: ServicePlanNeededPosition[];
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  username: string;
  isAuthenticated: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  photoURL?: string;
  createdAt?: string;
  joinedChurchId?: string;
  joinedChurchName?: string;
  churchRole?: 'ADMIN' | 'LEADER' | 'MEMBER';
}

export interface ChildSafetyRecord {
  id: string;
  memberId: string;
  memberName: string;
  role: string;
  ministryArea?: string;
  roleTitle?: string;
  policeVerificationStatus: 'VERIFIED' | 'PENDING' | 'EXPIRED' | 'NOT_SUBMITTED';
  policeVerificationNumber?: string;
  childProtectionTrainingStatus: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';
  trainingStatus?: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';
  trainingCompletionDate?: string;
  trainingCompletedDate?: string;
  issueDate: string;
  issuedDate?: string;
  renewalDate: string;
  clearanceBadge:
    | 'CLEARED'
    | 'RENEWAL_DUE'
    | 'PENDING'
    | 'PROVISIONAL'
    | 'ACTION_REQUIRED';
  clearanceStatus?: 'CLEARED' | 'RENEWAL_DUE' | 'PENDING' | 'RESTRICTED';
  documentName?: string;
  documentUrl?: string;
  documentDataUrl?: string;
  notes?: string;
  updatedAt: string;
}

export interface ChurchInventoryRepairLog {
  id: string;
  date: string;
  issue: string;
  actionTaken?: string;
  cost?: number;
  repairedBy?: string;
  technicianOrVendor?: string;
  status: 'RESOLVED' | 'IN_PROGRESS' | 'IN_REPAIR';
  billDocumentName?: string;
  billDocumentUrl?: string;
}

export interface ChurchInventoryItem {
  id: string;
  name: string;
  category:
    | 'MICROPHONES'
    | 'SPEAKERS'
    | 'DMX_LIGHTING'
    | 'INSTRUMENTS'
    | 'PROJECTORS_SCREENS'
    | 'CAMERAS_STREAMING'
    | 'PROPERTY_FURNITURE'
    | string;
  brandModel?: string;
  serialNumber: string;
  assetTag?: string;
  quantity: number;
  location: string;
  assignedTeam?: string;
  assignedCustodianName?: string;
  purchaseDate: string;
  purchaseCost?: number;
  purchasePrice?: number;
  warrantyExpiry?: string;
  warrantyExpiryDate?: string;
  vendorName?: string;
  billDocumentName?: string;
  billDocumentUrl?: string;
  condition:
    | 'GOOD'
    | 'FAIR'
    | 'NEEDS_REPAIR'
    | 'UNDER_MAINTENANCE'
    | 'RETIRED';
  conditionStatus?: 'ACTIVE' | 'IN_REPAIR' | 'BACKUP' | 'RETIRED';
  isEventResource?: boolean;
  linkedResourceId?: string;
  repairLogs: ChurchInventoryRepairLog[];
  notes?: string;
  isArchived?: boolean;
  archivedAt?: string;
  updatedAt: string;
}

export interface BlackoutDateEntry {
  id: string;
  memberId: string;
  memberName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason?: string;
  teamIds?: string[]; // empty or ['ALL'] means all teams
  recurringPattern?: 'NONE' | 'WEEKLY' | 'MONTHLY';
  status?: 'ACTIVE' | 'ARCHIVED';
  isArchived?: boolean;
  createdAt: string;
}

export interface ChurchRoomEquipmentAllocation {
  resourceId?: string;
  name?: string;
  equipmentId?: string;
  equipmentName?: string;
  quantity: number;
}

export interface ChurchRoomResourceItem {
  id: string;
  name: string;
  category: 'ROOM' | 'CLASSROOM' | 'HALL' | 'RESOURCE' | 'SUNDAY_SCHOOL';
  capacity?: number;
  quantity?: number;
  floorOrWing?: string;
  locationFloor?: string;
  isOffSite?: boolean;
  addressLocation?: string;
  mapUrl?: string;
  assignedSundaySchoolClassId?: string;
  linkedInventoryItemId?: string;
  assignedRoomId?: string;
  assignedRoomName?: string;
  assignedEquipment?: ChurchRoomEquipmentAllocation[];
  conditionStatus?: 'GOOD' | 'FAIR' | 'NEEDS_REPAIR' | 'UNDER_MAINTENANCE' | 'RETIRED';
  notes?: string;
  isArchived?: boolean;
  createdAt: string;
}

export interface CertificateBrandingConfig {
  churchName: string;
  churchSubtitle?: string;
  churchAddress: string;
  churchPhone: string;
  churchEmail?: string;
  logoDataUrl?: string;
  primarySignatoryName?: string;
  primarySignatoryTitle?: string;
  pastorName?: string;
  pastorTitle?: string;
  signatureDataUrl?: string;
  secondarySignatoryName?: string;
  secondarySignatoryTitle?: string;
  sealText?: string;
  customSignatoryRoles?: string[];
}

export type CertificateCategoryType =
  | 'BAPTISM'
  | 'MARRIAGE'
  | 'DEDICATION'
  | 'CHILD_DEDICATION'
  | 'SUNDAY_SCHOOL'
  | 'CUSTOM_CANVA'
  | 'CUSTOM';

export interface ChurchCertificateTemplate {
  id: string;
  name: string;
  category: CertificateCategoryType;
  orientation?: 'LANDSCAPE' | 'PORTRAIT';
  accentColor: string;
  borderStyle?: 'CLASSIC_ORNATE' | 'MINIMAL_DOUBLE' | 'MODERN_CLEAN' | 'CANVA_BACKGROUND';
  backgroundDataUrl?: string;
  canvaBackgroundDataUrl?: string;
  backgroundFileName?: string;
  headerTitle?: string;
  headerSubtitle?: string;
  subtitleText?: string;
  bodyTemplate: string;
  scriptureQuote?: string;
  scriptureVerse?: string;
  scriptureReference?: string;
  showLogo?: boolean;
  showChurchLogo?: boolean;
  showChurchAddress: boolean;
  showSignature: boolean;
  showOfficialSeal?: boolean;
  isBuiltIn?: boolean;
  customFieldLabels?: string[];
  createdAt?: string;
}

export interface IssuedCertificateRecord {
  id: string;
  certificateNumber: string;
  templateId: string;
  templateName?: string;
  category: CertificateCategoryType;
  memberId?: string;
  recipientName: string;
  recipientDob?: string;
  dateOfBirth?: string;
  eventOrSacramentDate?: string;
  eventDate?: string;
  issueDate?: string;
  issuedAt?: string;
  parentsNames?: string;
  fatherOrParentsName?: string;
  motherOrSpouseName?: string;
  sundaySchoolClassOrRank?: string;
  customCitation?: string;
  officiatedBy?: string;
  officiatingPastor?: string;
  placeOrVenue?: string;
  customFieldValues?: Record<string, string>;
  notes?: string;
  createdAt?: string;
}

export interface PrinterHardwareConfig {
  connectionMode: 'BROWSER' | 'BLUETOOTH' | 'WIFI';
  bluetoothDeviceName?: string;
  wifiPrinterIp?: string;
  wifiPrinterPort?: string;
  paperSize: '3x2_THERMAL' | '4x2_THERMAL' | '2.25x1.25_THERMAL';
  autoDownloadStickerOnPrint?: boolean;
  defaultCodeDigits?: 4 | 6;
}

export interface MemberSundaySchoolYearEntry {
  id: string;
  academicYear: string;
  classId?: string;
  className: string;
  ageGroup?: string;
  teacherName?: string;
  promotedDate?: string;
  attendanceRate?: number;
  finalExamScore?: string;
  status?: 'CURRENT' | 'COMPLETED' | 'PROMOTED' | 'ENROLLED';
  notes?: string;
}

export type CustomProfileFieldType =
  | 'TEXT'
  | 'EMAIL'
  | 'PHONE'
  | 'NUMBER'
  | 'MULTILINE_TEXT'
  | 'ADDRESS'
  | 'CHECKBOX'
  | 'DROPDOWN'
  | 'DYNAMIC_DROPDOWN'
  | 'MULTIPLE_CHOICE'
  | 'DATE'
  | 'FILE'
  | 'SECTION'
  | 'SELECT'
  | 'YES_NO';

export interface CustomProfileFieldSection {
  id: string;
  name: string;
  order: number;
}

export interface CustomProfileFieldDef {
  id: string;
  name: string;
  type: CustomProfileFieldType;
  sectionId: string;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  dynamicParentOptions?: Array<{
    parentLabel: string;
    childOptions: string[];
  }>;
  order: number;
}

export interface CustomProfileFieldConfig {
  sections: CustomProfileFieldSection[];
  fields: CustomProfileFieldDef[];
}

export type MarriageRegistryTabType =
  | 'DASHBOARD'
  | 'REGISTRY'
  | 'CUSTOM_FIELDS'
  | 'MESSAGES'
  | 'CALENDAR'
  | 'COMMUNICATION'
  | 'SETTINGS';

export interface RegistryFamilyPerson {
  id: string;
  name: string;
  role?: string;
  relationshipRole?: string;
  phone?: string;
  email?: string;
  dob?: string;
  idNumber?: string;
  linkedMemberId?: string;
  linkedMemberName?: string;
  linkedChurchMemberId?: string;
  linkedChurchMemberName?: string;
}

export type RegistryFamilyMemberEntry = RegistryFamilyPerson;

export interface MarriageRegistryDocument {
  id: string;
  title: string;
  party: 'GROOM' | 'BRIDE' | 'JOINT_CERTIFICATE' | 'GOVT_FORM';
  fileName: string;
  fileDataUrl?: string;
  uploadedAt: string;
}

export interface MarriageRegistryRecord {
  id: string;
  recordType?: 'INDIVIDUAL' | 'COUPLE' | 'FAMILY' | 'COUPLE_OR_FAMILY';
  recordCategory?: string; // e.g. 'Marriage Certificate', 'Baptism Registry', 'Child Dedication', 'Custom Record'
  primaryTitle?: string;
  certificateNumber: string;
  weddingDate: string; // YYYY-MM-DD (or primary record date)
  weddingTime?: string;
  venueOrChurch: string;
  cityOrDistrict?: string;
  officiatingRegistrarName: string;
  registrarLicenseNumber?: string;
  // Groom / Primary Person 1 Details
  groomName: string;
  groomDob?: string;
  groomPhone: string;
  groomEmail?: string;
  groomIdNumber?: string; // Aadhaar / Passport / Voter ID
  groomOccupation?: string;
  groomFatherName?: string;
  groomMotherName?: string;
  groomAddress?: string;
  // Bride / Primary Person 2 Details
  brideName: string;
  brideDob?: string;
  bridePhone: string;
  brideEmail?: string;
  brideIdNumber?: string;
  brideOccupation?: string;
  brideFatherName?: string;
  brideMotherName?: string;
  brideAddress?: string;
  // Additional Family / Household People (2, 4, or more members)
  familyMembers?: RegistryFamilyPerson[];
  // Custom Registry Fields (defined in Custom Fields page)
  customFields?: Record<string, any>;
  // Witnesses
  witness1Name?: string;
  witness1Phone?: string;
  witness2Name?: string;
  witness2Phone?: string;
  // Certificates & Scanned Documents
  documents: MarriageRegistryDocument[];
  // Optional connection to Church Member (only if the person/couple is also in this church)
  linkedGroomMemberId?: string;
  linkedGroomMemberName?: string;
  linkedBrideMemberId?: string;
  linkedBrideMemberName?: string;
  memberPortalAccessApproved?: boolean;
  // Annual Anniversary / Reminder Automation
  autoAnniversaryBlessing?: boolean;
  preferredChannel?: 'WHATSAPP' | 'EMAIL' | 'BOTH';
  lastAnniversarySentYear?: number;
  status: 'REGISTERED' | 'CERTIFICATE_ISSUED' | 'PENDING_SIGNATURES';
  notes?: string;
  isArchived?: boolean;
  createdAt: string;
}

export interface MarriageRegistryCommLog {
  id: string;
  recordId: string;
  coupleLabel: string;
  channel: 'WHATSAPP' | 'EMAIL';
  recipientPhoneOrEmail: string;
  subject?: string;
  messageBody: string;
  messageKind: 'ANNIVERSARY_WISH' | 'CERTIFICATE_DELIVERY' | 'CUSTOM' | 'GENERAL';
  sentAt: string;
}

export interface MarriageRegistrySettings {
  registrarFullName: string;
  registrarTitle: string;
  governmentLicenseNumber: string;
  jurisdictionOrAct: string; // e.g., Indian Christian Marriage Act, 1872
  defaultVenueOrOffice: string;
  registrarPhone?: string;
  registrarEmail?: string;
  autoSendAnnualAnniversary: boolean;
  defaultAnniversaryChannel: 'WHATSAPP' | 'EMAIL' | 'BOTH';
  anniversaryTemplateSubject: string;
  anniversaryTemplateBody: string;
}

export function stripLeadingZeroFromPhone(rawPhone?: string): string {
  if (!rawPhone) return '';
  const trimmed = rawPhone.trim();
  // Remove leading '0' on 10-11 digit Indian mobile numbers or after +91
  const withoutPlus91Zero = trimmed.replace(/^(\+91[\s-]*)0+/, '$1');
  if (/^0+\d{10}$/.test(withoutPlus91Zero.replace(/[\s-]/g, ''))) {
    return withoutPlus91Zero.replace(/^0+/, '');
  }
  return withoutPlus91Zero.replace(/^0+(?=\d{10})/, '');
}

export type PortalStudioTabType =
  | 'WEBSITE'
  | 'MOBILE_APP'
  | 'SERMONS'
  | 'MEDIA'
  | 'BLOGS'
  | 'ARTICLES'
  | 'BIBLE'
  | 'EVENTS'
  | 'PRAYER'
  | 'GIVING'
  | 'DOMAIN';

export interface PortalSermon {
  id: string;
  title: string;
  speaker: string;
  series: string;
  date: string;
  scripture: string;
  mediaKind?: 'LIVESTREAM' | 'VIDEO' | 'INSTAGRAM' | 'AUDIO' | 'PHOTO';
  videoUrl?: string;
  youtubeLiveUrl?: string;
  instagramUrl?: string;
  photoUrl?: string;
  isLiveStream?: boolean;
  audioUrl?: string;
  driveFileUrl?: string;
  thumbnailUrl?: string;
  notes?: string;
  duration?: string;
  featured?: boolean;
  priority?: boolean;
}

export interface PortalMediaItem {
  id: string;
  title: string;
  category: 'VIDEO' | 'AUDIO' | 'PHOTO_GALLERY' | 'LIVESTREAM' | 'DOCUMENT';
  sourceType: 'GOOGLE_DRIVE' | 'DIRECT_URL' | 'LOCAL_UPLOAD';
  url: string;
  driveFolderId?: string;
  thumbnailUrl?: string;
  dateAdded: string;
  description?: string;
}

export interface PortalDriveFolder {
  id: string;
  name: string;
  folderId: string;
  folderUrl: string;
  addedAt: string;
}

export interface PortalBlogPost {
  id: string;
  title: string;
  author: string;
  category: string;
  publishedAt: string;
  excerpt: string;
  content: string;
  coverImageUrl?: string;
  tags?: string[];
  readTimeMinutes?: number;
  featured?: boolean;
  published: boolean;
}

export interface PortalArticle {
  id: string;
  title: string;
  author: string;
  category: string;
  publishedAt: string;
  summary: string;
  body: string;
  coverImageUrl?: string;
  featured?: boolean;
  published: boolean;
}

export type PortalBlockType =
  | 'HERO'
  | 'COLUMNS'
  | 'TEXT_IMAGE'
  | 'PEOPLE'
  | 'APPOINTMENTS'
  | 'CONTAINER'
  | 'LINK'
  | 'VIDEO'
  | 'AUDIO'
  | 'PHOTO'
  | 'MEDIA'
  | 'FORM'
  | 'EVENTS'
  | 'CALENDAR'
  | 'ARTICLES'
  | 'BLOGS'
  | 'GIVING'
  | 'GOOGLE_MAPS'
  | 'SOCIAL_LINKS'
  | 'LIVE_STREAMING'
  | 'VERSE_OF_DAY'
  | 'RSS_FEED'
  | 'TEXT_HTML'
  | 'SERVICE_TIMES'
  | 'SERMONS'
  | 'PRAYER'
  | 'MINISTRIES'
  | 'ABOUT'
  | 'CONTACT'
  | 'MARQUEE'
  | 'CAROUSEL'
  | 'STATS_BENTO';

export type PortalInnerBlockType =
  | 'TEXT'
  | 'BUTTON'
  | 'SEPARATOR'
  | 'IMAGE'
  | 'VIDEO'
  | 'ACCORDION'
  | 'ALERT'
  | 'ICON_LIST'
  | 'CARD'
  | 'SHARE'
  | 'SOCIAL_MEDIA'
  | 'BLOCKQUOTE'
  | 'PROGRESS_BAR'
  | 'COUNTER'
  | 'FORM'
  | 'COUNTDOWN'
  | 'MAP'
  | 'APPOINTMENT_BTN'
  | 'DONATION_INLINE'
  | 'EMBED_CODE';

export interface PortalInnerBlock {
  id: string;
  type: PortalInnerBlockType;
  title?: string;
  text?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  buttonType?: 'PRIMARY' | 'SECONDARY' | 'OUTLINE';
  buttonSize?: 'SM' | 'MD' | 'LG';
  buttonShape?: 'DEFAULT' | 'PILL' | 'SQUARE';
  imageUrl?: string;
  videoUrl?: string;
  embedHtml?: string;
  items?: Array<{ id: string; title: string; detail: string }>;
  progressLabel?: string;
  progressCurrent?: number;
  progressGoal?: number;
  counterValue?: string;
  counterLabel?: string;
  countdownTitle?: string;
  countdownDate?: string;
  mapAddress?: string;
  formId?: string;
  alertTone?: 'INFO' | 'SUCCESS' | 'WARM';
  // Spatial sizing (4-side), side-by-side column snapping, layering & responsive overrides
  widthPct?: number;
  heightPx?: number;
  rowGroup?: string;
  align?: 'LEFT' | 'CENTER' | 'RIGHT';
  zIndex?: number;
  snapToGrid?: boolean;
  offsetX?: number;
  offsetY?: number;
  mobileOffsetX?: number;
  mobileOffsetY?: number;
  mobileWidthPct?: number;
  buttonBgColor?: string;
  buttonTextColor?: string;
  imageFit?: 'COVER' | 'CONTAIN' | 'ORIGINAL';
  transparentBg?: boolean;
  // Odoo-style Scroll & Appearance Animation + Visibility
  animation?: 'NONE' | 'FADE_UP' | 'ZOOM_SOFT' | 'SLIDE_LEFT';
  animTrigger?: 'NONE' | 'ON_APPEAR' | 'ON_SCROLL';
  animDirection?: 'IN' | 'OUT';
  animEffect?: 'FADE' | 'SLIDE' | 'ZOOM' | 'ZOOM_OUT' | 'BOUNCE';
  animFrom?: 'IN_PLACE' | 'FROM_TOP' | 'FROM_BOTTOM' | 'FROM_LEFT' | 'FROM_RIGHT';
  animIntensityPct?: number;
  animScrollStartPct?: number;
  animScrollEndPct?: number;
  hideDesktop?: boolean;
  hideMobile?: boolean;
  // Per-block social customization
  socialLayout?: 'PLAIN' | 'DISK' | 'SQUARE' | 'OUTLINE' | 'PILL' | 'TEXT_ONLY';
  socialSizePx?: number;
  socialUseBrandColor?: boolean;
  socialBgColor?: string;
  socialTitlePosition?: 'TOP' | 'LEFT' | 'NONE';
  socialLinks?: Array<{ platform: string; url: string; hidden?: boolean }>;
  // Inner-element 3D / Animated Shape & Visual overrides
  shapePresetId?: string;
  shapeColor?: string;
  shapeSecondaryColor?: string;
  shapeOpacity?: number;
  shapeScale?: number;
  shapeMotionSpeed?: 'OFF' | 'CALM' | 'MEDIUM' | 'FAST';
  shapePaused?: boolean;
  shapeAllowOverflow?: boolean;
  stylePresetId?: string;
  animReplayKey?: number;
  backgroundColor?: string;
  textColor?: string;
}

export type PortalShapeCategory =
  | 'CONNECTIONS'
  | 'CONTAINERS'
  | 'ANIMATED_CONTAINERS'
  | 'BOLD'
  | 'ANGULAR'
  | 'BLOBS'
  | 'GEOMETRIC'
  | 'AERIAL'
  | 'GRIDS'
  | 'LINES';

export interface PortalTextStyleOverride {
  fontFamily?: string;
  fontSizePx?: number;
  fontWeight?: string;
  italic?: boolean;
  underline?: boolean;
  color?: string;
  highlightColor?: string;
  align?: 'LEFT' | 'CENTER' | 'RIGHT';
}

export interface PortalWebsiteSection {
  id: string;
  type: PortalBlockType;
  title: string;
  subtitle?: string;
  enabled: boolean;
  order: number;
  config?: {
    presetVariantId?: string;
    audience?: 'ALL' | 'GUEST' | 'MEMBER';
    publishDate?: string;
    expiryDate?: string;
    bodyText?: string;
    htmlContent?: string;
    url?: string;
    buttonLabel?: string;
    secondaryButtonLabel?: string;
    secondaryButtonUrl?: string;
    imageUrl?: string;
    galleryUrls?: string[];
    videoUrl?: string;
    audioUrl?: string;
    linkedFormId?: string;
    linkedEventId?: string;
    mapAddress?: string;
    rssUrl?: string;
    rssItems?: Array<{ title: string; link: string; date?: string }>;
    socialLinks?: Array<{
      platform: string;
      url: string;
      hidden?: boolean;
    }>;
    backgroundTint?: string;
    layoutStyle?: 'CARD' | 'FULL' | 'SPLIT' | 'GRID';
    // Extended Studio Layout & Style controls
    layoutMode?: 'COLUMNS' | 'GRID' | 'SPLIT';
    heroLayout?:
      | 'CENTER_OVERLAY'
      | 'SPLIT_LEFT'
      | 'SPLIT_RIGHT'
      | 'EDITORIAL_FRAME'
      | 'MOSAIC_GRID'
      | 'MINIMAL_TYPE'
      | 'FULL_CINEMA'
      | 'CAROUSEL_HERO'
      | 'PARALLAX_COVER'
      | 'GLASS_CARD'
      | 'PHOTO_STREAM_SPLIT'
      | 'GALLERY_WALL'
      | 'ARCH_DRIFT'
      | 'ROUTE_MAP'
      | 'CORNER_CUTOUT'
      | 'CARD_STACK'
      | 'INLINE_PHOTOS'
      | 'STORY_LOGOS'
      | 'SOFT_FADE'
      | 'PORTRAIT_DIAL'
      | 'ACCORDION_SPLIT'
      | 'PARTICLE_WAVES'
      | 'DIGIT_FLAME'
      | 'SUNLIT_SHADOW'
      | 'MASKED_HEADING';
    photoLayout?: 'SINGLE' | 'CIRCULAR_ARC';
    circularGallery?: {
      bend?: number;
      borderRadius?: number;
      fadeEdges?: number;
      autoScroll?: number;
      grayscale?: boolean;
      showTitles?: boolean;
      openOnClick?: boolean;
      items?: Array<{ image: string; text?: string; description?: string }>;
    };
    maskedHeading?: {
      text?: string;
      mediaType?: 'image' | 'video';
      src?: string;
      reveal?: 'rise' | 'scale' | 'blur' | 'wipe' | 'fade' | 'none';
      trigger?: 'view' | 'mount' | 'hover';
      spotlight?: boolean;
      spotlightRadius?: number;
      outline?: boolean;
      tint?: string;
      grayscale?: boolean;
    };
    proHeroImages?: string[];
    proHeroItems?: Array<{
      id: string;
      title: string;
      subtitle?: string;
      description?: string;
      imageUrl?: string;
      badge?: string;
    }>;
    prayerLayout?: 'CARD_CLEAN' | 'SPLIT_PHOTO' | 'FLOATING_GLASS' | 'MINIMAL_WALL' | 'DARK_SANCTUARY';
    eventsLayout?: 'OVERLAY_CARDS' | 'CLEAN_GRID' | 'FEATURED_BANNER' | 'COMPACT_STRIP' | 'SPLIT_HIGHLIGHT' | 'CAROUSEL';
    peopleLayout?: 'CIRCLE_GRID' | 'ARCH_PORTRAIT' | 'SPLIT_BIOS' | 'EDITORIAL_CARDS' | 'TESTIMONIAL_CAROUSEL';
    sermonsLayout?: 'CINEMA_FEATURE' | 'THREE_UP_GRID' | 'SPLIT_PLAYER' | 'SERIES_LIST';
    columnCount?: 1 | 2 | 3 | 4;
    verticalAlign?: 'TOP' | 'CENTER' | 'BOTTOM' | 'STRETCH';
    backgroundColor?: string;
    backgroundImageUrl?: string;
    backgroundVideoUrl?: string;
    presetId?: string;
    mosaicImages?: string[];
    streamImages?: string[];
    streamSpeed?: 'CALM' | 'MEDIUM' | 'FAST';
    streamPaused?: boolean;
    streamSide?: 'RIGHT' | 'LEFT';
    splitPhotoUrl?: string;
    textColor?: string;
    accentColor?: string;
    shapeType?: 'NONE' | 'WAVE' | 'BLOB' | 'ARCH' | 'DIAGONAL';
    shapeCategory?: PortalShapeCategory;
    shapePresetId?: string;
    shapeColor?: string;
    shapeSecondaryColor?: string;
    shapeOpacity?: number;
    shapeScale?: number;
    shapePosition?: 'TOP' | 'BOTTOM' | 'BACKGROUND';
    shapeMotionSpeed?: 'OFF' | 'CALM' | 'MEDIUM' | 'FAST';
    shapePaused?: boolean;
    shapeFlipX?: boolean;
    shapeFlipY?: boolean;
    shapeAllowOverflow?: boolean;
    entranceAnimation?: 'NONE' | 'FADE_UP' | 'FADE_IN' | 'SLIDE_LEFT' | 'ZOOM_SOFT' | 'BLUR_IN';
    // Odoo-style Scroll & Appearance Animation controls
    animTrigger?: 'NONE' | 'ON_APPEAR' | 'ON_SCROLL';
    animDirection?: 'IN' | 'OUT';
    animEffect?: 'FADE' | 'SLIDE' | 'ZOOM' | 'ZOOM_OUT' | 'BOUNCE';
    animFrom?: 'IN_PLACE' | 'FROM_TOP' | 'FROM_BOTTOM' | 'FROM_LEFT' | 'FROM_RIGHT';
    animIntensityPct?: number;
    animScrollStartPct?: number;
    animScrollEndPct?: number;
    animReplayKey?: number;
    heightMode?: 'AUTO' | '50' | '75' | '100';
    scrollDownButton?: boolean;
    scrollDownAlign?: 'LEFT' | 'CENTER' | 'RIGHT';
    scrollDownStyle?: 'CHEVRON' | 'CHEVRON_CIRCLE' | 'MOUSE' | 'CIRCLE_ARROW' | 'MINIMAL_LINE' | 'MINIMAL_ARROW' | 'PILL_EXPLORE' | 'GLASS_PILL';
    scrollDownLabel?: string;
    scrollDownColor?: string;
    scrollDownOffsetX?: number;
    scrollDownOffsetY?: number;
    contentWidth?: 'NARROW' | 'REGULAR' | 'FULL';
    hideDesktop?: boolean;
    hideTablet?: boolean;
    hideMobile?: boolean;
    anchorId?: string;
    // Spatial sizing, snap/unsnap, layering & responsive overrides
    snapToGrid?: boolean;
    zIndex?: number;
    widthPct?: number;
    heightPx?: number;
    offsetX?: number;
    offsetY?: number;
    mobileOrder?: number;
    tabletOrder?: number;
    // Per-field text styling (Double-Click Toolbar + Left Style Panel)
    titleStyle?: PortalTextStyleOverride;
    subtitleStyle?: PortalTextStyleOverride;
    bodyStyle?: PortalTextStyleOverride;
    // Column & Card Styling
    columnBg?: string;
    columnPaddingY?: number;
    columnPaddingX?: number;
    columnBorderPx?: number;
    columnRadiusPx?: number;
    columnShadow?: 'NONE' | 'SMALL' | 'NORMAL' | 'LARGE';
    columnAnimation?: 'NONE' | 'FADE' | 'SLIDE_UP' | 'ZOOM';
    cardWidthPct?: number;
    cardAlign?: 'LEFT' | 'CENTER' | 'RIGHT';
    cardCoverUrl?: string;
    // Image Styling
    imageSizePct?: number;
    imageFit?: 'COVER' | 'CONTAIN' | 'ORIGINAL';
    imageFilter?: 'NONE' | 'WARM' | 'BW' | 'CRISP' | 'SOFT';
    imageShape?: 'RECT' | 'ROUNDED' | 'CIRCLE' | 'OVAL' | 'FRAMED';
    imageShapePresetId?: string;
    imageAlt?: string;
    imageTooltip?: string;
    imageLightbox?: boolean;
    imageAlign?: 'LEFT' | 'CENTER' | 'RIGHT';
    imagePaddingPx?: number;
    imageHoverPop?: boolean;
    transparentBg?: boolean;
    // Button Styling
    buttonType?: 'PRIMARY' | 'SECONDARY' | 'OUTLINE' | 'LIQUID_GLASS' | 'M3_ELEVATED' | 'SOFT_TONAL';
    buttonSize?: 'SM' | 'MD' | 'LG';
    buttonShape?: 'DEFAULT' | 'PILL' | 'SQUARE';
    buttonAnimation?: 'NONE' | 'LIFT' | 'PULSE';
    buttonBgColor?: string;
    buttonTextColor?: string;
    secondaryButtonBgColor?: string;
    secondaryButtonTextColor?: string;
    surfaceStyle?: 'DEFAULT' | 'LIQUID_GLASS' | 'TONAL_M3';
    // Church-Centered Donate & Prayer Box options
    donatePresets?: number[];
    allowRecurringGift?: boolean;
    prayerShowConfidentialCheckbox?: boolean;
    prayerShowAnonymousCheckbox?: boolean;
    prayerShowFollowUpCheckbox?: boolean;
    // Social Styling
    socialAlign?: 'LEFT' | 'CENTER' | 'RIGHT';
    socialTitlePosition?: 'TOP' | 'LEFT' | 'NONE';
    socialLayout?: 'PLAIN' | 'DISK' | 'SQUARE' | 'OUTLINE' | 'PILL' | 'TEXT_ONLY';
    socialSizePx?: number;
    socialBrandColors?: boolean;
    socialUseBrandColor?: boolean;
    socialBgColor?: string;
    socialAnimTrigger?: 'NONE' | 'ON_SCROLL' | 'ON_APPEAR';
    socialAnimDirection?: 'IN' | 'OUT';
    socialAnimEffect?: 'FADE' | 'SLIDE' | 'SLIDE_UP' | 'ZOOM' | 'BOUNCE';
    // Map & Visit Directions
    mapHeightPx?: number;
    transportDirections?: Array<{ id: string; mode: string; title?: string; detail: string }>;
    // Editable People, FAQ & Custom Events items
    peopleItems?: Array<{
      id: string;
      name: string;
      role: string;
      bio?: string;
      photoUrl?: string;
      email?: string;
    }>;
    faqItems?: Array<{
      id: string;
      question: string;
      answer: string;
    }>;
    eventOverrides?: Array<{
      id: string;
      title: string;
      date: string;
      time?: string;
      location?: string;
      description?: string;
      imageUrl?: string;
      ctaLabel?: string;
    }>;
    // Modern Church Sections: Marquee, Carousel, Bento Stats
    marqueeWords?: string[];
    marqueeSpeedSec?: number;
    marqueeDirection?: 'LEFT' | 'RIGHT';
    marqueePauseOnHover?: boolean;
    marqueeStyle?: 'BOLD_BAR' | 'OUTLINE' | 'GLASS_STRIP' | 'SERIF_EDITORIAL' | 'KINETIC_CURVE';
    textLoop?: {
      shape?: 'wave' | 'circle' | 'infinity' | 'arch' | 'line';
      curviness?: number;
      tilt?: number;
      speed?: number;
      separator?: string;
      ribbon?: boolean;
      ribbonColor?: string;
      ribbonWidth?: number;
      cross?: boolean;
      crossAngle?: number;
      outline?: boolean;
      edgeFade?: number;
      draggable?: boolean;
    };
    carouselSlides?: Array<{
      id: string;
      title: string;
      subtitle?: string;
      caption?: string;
      tag?: string;
      imageUrl?: string;
      ctaLabel?: string;
      ctaUrl?: string;
    }>;
    statsItems?: Array<{
      id: string;
      value: string;
      label: string;
      description?: string;
      tone?: 'LIGHT' | 'DARK' | 'ACCENT';
      span?: 1 | 2;
      spanFull?: boolean;
    }>;
    // Multi-column cards & inner elements
    columnsData?: Array<{
      id: string;
      title: string;
      body: string;
      imageUrl?: string;
      buttonLabel?: string;
      buttonUrl?: string;
    }>;
    innerBlocks?: PortalInnerBlock[];
  };
}

export type PortalWebsiteTemplateId =
  | 'sanctuary'
  | 'modern'
  | 'warm'
  | 'contemporary'
  | 'classic'
  | 'minimal'
  | 'grace_truth'
  | 'citylight'
  | 'olive_branch'
  | 'harbor_hope'
  | 'harvest_family'
  | 'revival_night'
  | 'cinematic_worship'
  | 'glass_house'
  | 'city_pulse'
  | 'grace_collective'
  | 'harbor_light'
  | 'cornerstone'
  | 'nextgen_creative'
  | 'still_waters'
  | 'global_outreach';

export interface PortalHeaderConfig {
  template:
    | 'STANDARD'
    | 'CENTERED'
    | 'FLOATING'
    | 'SPLIT'
    | 'BORDERED_GRID'
    | 'STACKED_CENTER'
    | 'UTILITY_BAR'
    | 'MINIMAL'
    | 'MINIMAL_DRAWER'
    | 'TWO_ROW_BOLD';
  background: string;
  contentWidth: 'NARROW' | 'REGULAR' | 'FULL';
  position?: 'REGULAR' | 'OVER_CONTENT' | 'FROSTED_GLASS' | 'HIDDEN';
  scrollEffect: 'STANDARD' | 'STICKY' | 'FLOATING' | 'FIXED' | 'DISAPPEAR' | 'FADE_OUT';
  showDisclaimer?: boolean;
  disclaimerText?: string;
  disclaimerPosition?: 'TOP_OF_HEADER' | 'BOTTOM_OF_HEADER' | 'BOTTOM_OVERLAY';
  disclaimerBg?: string;
  disclaimerTextColor?: string;
  customLogoUrl?: string;
  customTitle?: string;
  headerFont?: string;
  headerFontSizePx?: number;
  borderPx: number;
  radiusPx: number;
  shadow: 'NONE' | 'SMALL' | 'NORMAL' | 'LARGE';
  desktopMenuAlign: 'LEFT' | 'CENTER' | 'RIGHT';
  mobileDrawerSide: 'LEFT' | 'RIGHT' | 'TOP';
  linkStyle: 'DEFAULT' | 'UNDERLINE' | 'PILL';
  showLogo: boolean;
  showTitle: boolean;
  showSocial: boolean;
  showPhone?: boolean;
  phoneNumber?: string;
  showSearch: boolean;
  showSignIn: boolean;
  showCta: boolean;
  ctaLabel: string;
  ctaUrl: string;
  ctaBgColor?: string;
  ctaTextColor?: string;
  customLinks?: Array<{ id: string; label: string; target: string }>;
  menuItems?: PortalHeaderMenuItem[];
}

export type PortalMegaMenuTemplateId =
  | 'MINISTRIES_GRID'
  | 'VISIT_CAMPUS'
  | 'MEDIA_PLAY'
  | 'QUICK_LINKS_CARD';

export interface PortalHeaderMenuItem {
  id: string;
  label: string;
  target: string;
  email?: string;
  isMegaMenu?: boolean;
  megaMenuTemplate?: PortalMegaMenuTemplateId;
  megaMenuSubtitle?: string;
  hidden?: boolean;
}

export interface PortalFooterConfig {
  template:
    | 'MINIMAL'
    | 'MULTI_COLUMN'
    | 'CENTERED'
    | 'CONTACT_MAP'
    | 'DIAGONAL_SPLIT'
    | 'BENTO_CARDS'
    | 'ROUNDED_CARD'
    | 'ROUNDED_CONTAINER'
    | 'EDITORIAL_GRID'
    | 'EDITORIAL_CARDS';
  background: string;
  contentWidth: 'NARROW' | 'REGULAR' | 'FULL';
  showLogo?: boolean;
  customLogoUrl?: string;
  showScrollTop: boolean;
  showCopyright: boolean;
  copyrightText?: string;
  hiddenOnPages?: string[];
  borderPx: number;
  radiusPx: number;
  shadow: 'NONE' | 'SMALL' | 'NORMAL' | 'LARGE';
  aboutHeading?: string;
  aboutTitle?: string;
  aboutText?: string;
  contactHeading?: string;
  contactTitle?: string;
  contactEmail?: string;
  contactPhone?: string;
  contactAddress?: string;
  columns?: Array<{
    id: string;
    heading?: string;
    title?: string;
    links: Array<{ id?: string; label: string; target?: string; url?: string }>;
  }>;
  socialHeading?: string;
  socialTitle?: string;
  socialLayout?: 'PLAIN' | 'DISK' | 'SQUARE' | 'OUTLINE' | 'PILL' | 'TEXT_ONLY';
  socialSizePx?: number;
  socialBrandColors?: boolean;
  socialUseBrandColor?: boolean;
  socialBgColor?: string;
  socialAnimTrigger?: 'NONE' | 'ON_SCROLL' | 'ON_APPEAR';
  socialAnimDirection?: 'IN' | 'OUT';
  socialAnimEffect?: 'FADE' | 'SLIDE' | 'SLIDE_UP' | 'ZOOM' | 'BOUNCE';
  socialLinks?: Array<{
    platform: string;
    url: string;
    hidden?: boolean;
  }>;
}

export interface PortalSubPageStyleConfig {
  heroTitle?: string;
  heroSubtitle?: string;
  backgroundColor?: string;
  accentColor?: string;
  textColor?: string;
  cardRadiusPx?: number;
  cardBorderPx?: number;
  layoutMode?: 'GRID' | 'LIST' | 'FEATURED';
  columns?: 2 | 3;
  showHeroBanner?: boolean;
  extraBlocks?: PortalWebsiteSection[];
}

export interface PortalThemeTokens {
  palette: [string, string, string, string, string];
  pageLayout: 'FULL' | 'BOXED' | 'FRAMED';
  headingFont: string;
  headingSizePx: number;
  headingWeight: string;
  headingLineHeight: number;
  headingMarginBottomPx: number;
  bodyFont: string;
  bodySizePx: number;
  bodyWeight: string;
  bodyLineHeight: number;
  bodyMarginBottomPx: number;
  buttonPrimaryStyle: 'FILL' | 'OUTLINE' | 'SOFT';
  buttonSecondaryStyle: 'FILL' | 'OUTLINE' | 'SOFT';
  buttonFont: string;
  buttonPaddingY: number;
  buttonPaddingX: number;
  buttonFontSizePx: number;
  buttonRadiusPx: number;
  buttonHoverEffect: 'NONE' | 'LIFT' | 'GLOW';
  linkStyle: 'HOVER_UNDERLINE' | 'ALWAYS_UNDERLINE' | 'CLEAN';
  inputPaddingY: number;
  inputPaddingX: number;
  inputFontSizePx: number;
  inputBorderPx: number;
  inputRadiusPx: number;
  inputBg: string;
  shadowSmall: number;
  shadowNormal: number;
  shadowLarge: number;
  showHeader: boolean;
  iconStyle: 'OUTLINED' | 'ROUNDED' | 'SHARP';
  headCode?: string;
  bodyCode?: string;
}

export interface PortalPageToggles {
  home: boolean;
  profile?: boolean;
  sermons: boolean;
  bible: boolean;
  giving: boolean;
  events: boolean;
  prayer: boolean;
  blogs: boolean;
  articles: boolean;
  media: boolean;
  notifications?: boolean;
  contact?: boolean;
  settings?: boolean;
}

export interface PortalMemberProfileEditRequest {
  id: string;
  memberId?: string;
  memberName: string;
  email?: string;
  mobile?: string;
  address?: string;
  bio?: string;
  submittedAt: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface PortalPushNotificationItem {
  id: string;
  title: string;
  message: string;
  sentAt: string;
  deliveryMode?: 'NOW' | 'SCHEDULED' | 'RECURRING';
  scheduledFor?: string;
  recurrence?: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  audience?: 'ALL' | 'MEMBERS' | 'GUESTS' | 'GROUPS';
  status?: 'SENT' | 'SCHEDULED' | 'ACTIVE_RECURRING';
}

export interface PortalSiteConfig {
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaText: string;
  heroBannerUrl?: string;
  primaryColor: string;
  accentColor: string;
  fontStyle: 'SANS' | 'SERIF' | 'EDITORIAL';
  websiteTemplate?: PortalWebsiteTemplateId;
  headerConfig?: PortalHeaderConfig;
  footerConfig?: PortalFooterConfig;
  themeTokens?: PortalThemeTokens;
  savedCustomBlocks?: PortalWebsiteSection[];
  livestreamUrl?: string;
  isLiveNow?: boolean;
  serviceTimes: string;
  locationAddress: string;
  customDomain: string;
  subdomain: string;
  sslEnabled: boolean;
  published: boolean;
  googleDriveFolderUrl?: string;
  linkedDriveFolders?: PortalDriveFolder[];
  featuredEventIds?: string[];
  rsvpEnabledOverrides?: Record<string, boolean>;
  memberDirectoryVisible?: boolean;
  pushNotificationsLog?: PortalPushNotificationItem[];
  enabledAppTabs: PortalPageToggles;
  enabledWebsitePages?: PortalPageToggles;
  subPageStyles?: Record<string, PortalSubPageStyleConfig>;
  appTabsOrder?: string[];
  appTabVisibility?: Record<string, 'ALL' | 'GUEST' | 'MEMBER'>;
  appDockStyle?: 'FLOATING_GLASS' | 'CLASSIC_BAR' | 'MINIMAL_DOCK';
  appDockSize?: 'COMPACT' | 'REGULAR' | 'LARGE';
  appDockShape?: 'PILL' | 'ROUNDED' | 'CIRCLE' | 'BOX';
  appDockAlign?: 'CENTER' | 'FULL';
  appGlassMode?: 'NONE' | 'FROSTED' | 'LIQUID_GLASS';
  appSurfaceStyle?: 'LIQUID_GLASS' | 'TONAL_M3' | 'CRISP_FLAT';
  appHeroButtonStyle?: 'SOLID' | 'LIQUID_GLASS' | 'M3_TONAL' | 'OUTLINE_PILL';
  appEventsStyle?: 'MODERN_CARDS' | 'TIMELINE_LIST' | 'POSTER_CAROUSEL' | 'MINIMAL_ROWS';
  appBibleStyle?: 'YOUVERSION_CLEAN' | 'EDITORIAL_SERIF' | 'NIGHT_STUDY';
  appStylePack?:
    | 'LIQUID_GLASS'
    | 'WARM_EDITORIAL'
    | 'DARK_SANCTUARY'
    | 'M3_EXPRESSIVE'
    | 'CRISP_MINIMAL';
  memberProfileEditRequests?: PortalMemberProfileEditRequest[];
  appCustomPages?: PortalCustomAppPage[];
  appTabLabels?: Record<string, string>;
  sections: PortalWebsiteSection[];
  appSections?: PortalWebsiteSection[];
}

export interface PortalCustomAppPage {
  id: string;
  title: string;
  bannerUrl?: string;
  visibility: 'GUEST' | 'MEMBER' | 'BOTH';
  backgroundColor?: string;
  marginPx?: number;
  enabled: boolean;
  sections: PortalWebsiteSection[];
}



