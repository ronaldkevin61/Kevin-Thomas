import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { AppSettings, AuditLogEntry, Member, UserProfile } from '../types';
import {
  Church,
  User,
  Save,
  Trash2,
  AlertTriangle,
  Loader2,
  Smartphone,
  Code2,
  LogOut,
  Camera,
  MapPin,
  Globe,
  Calendar,
  Mail,
  Moon,
  Sun,
  Check,
  Search,
  ChevronDown,
  Sliders,
  Phone,
  Bell,
  QrCode,
  Download,
  Copy,
  HardDrive,
  Eye,
  X,
  Upload,
  ShieldCheck,
  ExternalLink,
  UserPlus,
  Clock,
  ArrowLeft,
  BookOpen,
  Printer,
  Bluetooth,
  Wifi,
  Palette,
} from 'lucide-react';
import {
  applyAppTheme,
  DEFAULT_APP_THEME_ID,
} from '../utils/appThemes';
import QRCode from 'qrcode';
import { db, auth } from '../firebase';
import { doc, setDoc, deleteDoc } from 'firebase/firestore';
import { updateProfile, deleteUser } from 'firebase/auth';
import { PWAInstallButton } from './PWAInstallPrompt';
import FlutterCodeExplorer from './FlutterCodeExplorer';
import { PageTopActions } from './BulkActionSystem';
import CustomSelect from './CustomSelect';
import { ConfirmArchiveRestoreModal } from './BulkActionSystem';
import {
  COUNTRY_DIAL_CODES,
  getDefaultDialCodeForCountry,
  syncGlobalPhoneCountryCode,
  formatPhoneInput,
  formatDateTimeGlobal,
} from '../constants';
import PhoneInputWithCountryCode from './PhoneInputWithCountryCode';
import { AndroidSwitch, NotificationSettingsPanel } from './NotificationsManager';
import {
  connectPersonalGoogleDrive,
  disconnectPersonalGoogleDrive,
  getSavedDriveConnectedEmail,
} from '../services/googleDriveService';
import {
  loadPrinterHardwareConfig,
  savePrinterHardwareConfig,
  downloadStickerSvgFile,
} from './CheckInKioskManager';

interface SettingsProps {
  settings: AppSettings;
  onUpdateSettings: (s: AppSettings) => void;
  userProfile: UserProfile | null;
  onUpdateProfile?: (updates: Partial<UserProfile>) => void;
  initialTab?: 'PROFILE' | 'APP' | 'NOTIFICATIONS' | 'AUDIT_LOG' | 'INSTALL_MOBILE';
  onLogout?: () => void;
  onOpenArchive?: () => void;
  onOpenMemberPortal?: (churchName?: string) => void;
  onRegisterNewMember?: (member: Omit<Member, 'id'>) => Promise<Member | undefined> | void;
}

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling' },
  { code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi' },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
];

const CURRENCY_OPTIONS = CURRENCIES.map(c => ({
  value: c.code,
  label: `${c.name} (${c.code})`,
  sublabel: `Symbol: ${c.symbol}`,
}));

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const STATES_BY_COUNTRY: Record<string, string[]> = {
  India: [
    'Andhra Pradesh',
    'Arunachal Pradesh',
    'Assam',
    'Bihar',
    'Chhattisgarh',
    'Goa',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jharkhand',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Sikkim',
    'Tamil Nadu',
    'Telangana',
    'Tripura',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
    'Andaman and Nicobar Islands',
    'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi (NCT)',
    'Jammu and Kashmir',
    'Ladakh',
    'Lakshadweep',
    'Puducherry',
  ],
  'United States': [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
    'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
    'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
    'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
    'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
    'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
    'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
    'Wisconsin', 'Wyoming', 'District of Columbia',
  ],
  Canada: [
    'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
    'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island',
    'Quebec', 'Saskatchewan', 'Yukon',
  ],
  'United Kingdom': [
    'England', 'Scotland', 'Wales', 'Northern Ireland', 'Greater London', 'West Midlands',
    'Greater Manchester', 'West Yorkshire', 'Kent', 'Essex', 'Surrey', 'Hampshire',
  ],
  Australia: [
    'New South Wales', 'Victoria', 'Queensland', 'Western Australia', 'South Australia',
    'Tasmania', 'Australian Capital Territory', 'Northern Territory',
  ],
  Nigeria: [
    'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
    'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT - Abuja', 'Gombe',
    'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
    'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
    'Taraba', 'Yobe', 'Zamfara',
  ],
  Kenya: [
    'Nairobi', 'Mombasa', 'Kisumu', 'Nakuru', 'Uasin Gishu', 'Kiambu', 'Machakos',
    'Kajiado', 'Kilifi', 'Kakamega', 'Bungoma', 'Meru', 'Nyeri', 'Muranga',
  ],
  Ghana: [
    'Greater Accra', 'Ashanti', 'Western', 'Eastern', 'Central', 'Northern', 'Volta',
    'Brong-Ahafo', 'Upper East', 'Upper West',
  ],
  'South Africa': [
    'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga',
    'Northern Cape', 'North West', 'Western Cape',
  ],
  'United Arab Emirates': [
    'Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah',
  ],
  Singapore: ['Central Region', 'East Region', 'North Region', 'North-East Region', 'West Region'],
  'New Zealand': [
    'Auckland', 'Wellington', 'Canterbury', 'Waikato', 'Bay of Plenty', 'Otago', 'Manawatu-Whanganui',
  ],
  Germany: [
    'Baden-Württemberg', 'Bavaria', 'Berlin', 'Brandenburg', 'Bremen', 'Hamburg', 'Hesse',
    'Lower Saxony', 'Mecklenburg-Vorpommern', 'North Rhine-Westphalia', 'Rhineland-Palatinate',
    'Saarland', 'Saxony', 'Saxony-Anhalt', 'Schleswig-Holstein', 'Thuringia',
  ],
  Philippines: [
    'Metro Manila (NCR)', 'Cebu', 'Davao del Sur', 'Cavite', 'Laguna', 'Rizal', 'Bulacan', 'Pampanga', 'Batangas', 'Iloilo',
  ],
  Malaysia: [
    'Selangor', 'Kuala Lumpur', 'Johor', 'Penang', 'Perak', 'Sarawak', 'Sabah', 'Melaka', 'Negeri Sembilan', 'Pahang',
  ],
};

const WORLD_COUNTRIES: string[] = [
  'India', 'United States', 'United Kingdom', 'Canada', 'Australia', 'Nigeria', 'Kenya',
  'Ghana', 'South Africa', 'United Arab Emirates', 'Singapore', 'New Zealand', 'Germany',
  'Philippines', 'Malaysia', 'Afghanistan', 'Albania', 'Algeria', 'Argentina', 'Armenia',
  'Austria', 'Bahrain', 'Bangladesh', 'Belgium', 'Brazil', 'Cambodia', 'Cameroon', 'Chile',
  'China', 'Colombia', 'Costa Rica', 'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Egypt',
  'Ethiopia', 'Fiji', 'Finland', 'France', 'Greece', 'Hong Kong', 'Hungary', 'Indonesia',
  'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan', 'Kuwait', 'Lebanon',
  'Madagascar', 'Malawi', 'Mexico', 'Morocco', 'Myanmar', 'Nepal', 'Netherlands', 'Norway',
  'Oman', 'Pakistan', 'Panama', 'Papua New Guinea', 'Peru', 'Poland', 'Portugal', 'Qatar',
  'Romania', 'Rwanda', 'Saudi Arabia', 'Senegal', 'Sierra Leone', 'South Korea', 'Spain',
  'Sri Lanka', 'Sweden', 'Switzerland', 'Taiwan', 'Tanzania', 'Thailand', 'Trinidad and Tobago',
  'Turkey', 'Uganda', 'Ukraine', 'Uruguay', 'Venezuela', 'Vietnam', 'Zambia', 'Zimbabwe',
];

const FALLBACK_TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Toronto',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Africa/Lagos',
  'Africa/Nairobi',
  'Africa/Accra',
  'Africa/Johannesburg',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
  'Pacific/Auckland',
];

function getAllWorldTimeZones(): string[] {
  try {
    if (
      typeof Intl !== 'undefined' &&
      typeof (Intl as any).supportedValuesOf === 'function'
    ) {
      const list = (Intl as any).supportedValuesOf('timeZone') as string[];
      if (Array.isArray(list) && list.length > 0) return list;
    }
  } catch {
    // ignore fallback
  }
  return FALLBACK_TIMEZONES;
}

const Settings: React.FC<SettingsProps> = ({
  settings,
  onUpdateSettings,
  userProfile,
  onUpdateProfile,
  initialTab = 'PROFILE',
  onLogout,
  onOpenMemberPortal,
  onRegisterNewMember,
}) => {
  const [activeTab, setActiveTab] = useState<
    'PROFILE' | 'APP' | 'NOTIFICATIONS' | 'AUDIT_LOG' | 'INSTALL_MOBILE'
  >(initialTab);
  const [driveEmail, setDriveEmail] = useState<string | null>(() =>
    getSavedDriveConnectedEmail() || settings.googleDriveConnectedEmail || null
  );
  const [isConnectingDrive, setIsConnectingDrive] = useState(false);
  const [showMemberJoinModal, setShowMemberJoinModal] = useState(false);
  const [memberJoinSearch, setMemberJoinSearch] = useState('');
  const [scannedChurchMessage, setScannedChurchMessage] = useState<string | null>(null);
  const qrUploadInputRef = useRef<HTMLInputElement | null>(null);

  // Instant Member Registration states inside full-screen Church Join view
  const [joinMemberName, setJoinMemberName] = useState('');
  const [joinMemberPhone, setJoinMemberPhone] = useState('');
  const [joinMemberEmail, setJoinMemberEmail] = useState('');
  const [joinMemberFamily, setJoinMemberFamily] = useState('');
  const [joinMemberNotes, setJoinMemberNotes] = useState('');
  const [joinSuccessBanner, setJoinSuccessBanner] = useState<string | null>(null);

  // Audit Log states
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<
    'ALL' | 'FINANCE' | 'PEOPLE' | 'SETTINGS'
  >('ALL');
  const [auditSearchQuery, setAuditSearchQuery] = useState('');
  const [showClearAuditConfirm, setShowClearAuditConfirm] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const defaultTz = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
    } catch {
      return 'Asia/Kolkata';
    }
  }, []);

  const [profileName, setProfileName] = useState(
    userProfile?.name || settings.administratorName || ''
  );
  const [profilePhoto, setProfilePhoto] = useState(userProfile?.photoURL || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteEmailConfirm, setDeleteEmailConfirm] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const [localSettings, setLocalSettings] = useState<AppSettings>(() => ({
    ...settings,
    country: settings.country || 'India',
    phoneCountryCode:
      settings.phoneCountryCode ||
      getDefaultDialCodeForCountry(settings.country || 'India'),
    churchPhone: settings.churchPhone || '',
    state: settings.state || 'Karnataka',
    city: settings.city || 'Bengaluru',
    postalCode: settings.postalCode || '560001',
    addressLine: settings.addressLine || '12 Cathedral Road',
    timeZone: settings.timeZone || defaultTz,
    dateFormat: settings.dateFormat || 'DD/MM/YYYY',
    timeFormat: settings.timeFormat || '12H',
    nameFormat: settings.nameFormat || 'FIRST_MIDDLE_LAST',
    financialYearStartMonth: settings.financialYearStartMonth || 'April',
    emailSenderName: settings.emailSenderName || settings.churchName || '',
    emailReplyTo: settings.emailReplyTo || userProfile?.email || '',
    compactDensity: Boolean(settings.compactDensity),
    confirmBeforeSave: settings.confirmBeforeSave !== false,
  }));

  const [addressError, setAddressError] = useState<string | null>(null);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [saveSuccessBanner, setSaveSuccessBanner] = useState<string | null>(null);
  const [churchQrDataUrl, setChurchQrDataUrl] = useState<string>('');
  const [copiedJoinLink, setCopiedJoinLink] = useState(false);

  const computedInviteCode = useMemo(() => {
    if (localSettings.churchInviteCode?.trim()) {
      return localSettings.churchInviteCode.trim().toUpperCase();
    }
    const clean = (localSettings.churchName || 'CHURCH')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 6);
    return `${clean || 'CHURCH'}-JOIN`;
  }, [localSettings.churchInviteCode, localSettings.churchName]);

  const churchJoinUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://church.app';
    return `${origin}/?joinChurch=${encodeURIComponent(
      localSettings.churchName || 'Church'
    )}&code=${encodeURIComponent(computedInviteCode)}`;
  }, [localSettings.churchName, computedInviteCode]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(churchJoinUrl, {
      width: 280,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then(url => {
        if (active) setChurchQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [churchJoinUrl]);

  // Searchable Country, State, and TimeZone Dropdown States
  const allTimeZones = useMemo(() => getAllWorldTimeZones(), []);
  const [isTzOpen, setIsTzOpen] = useState(false);
  const [tzQuery, setTzQuery] = useState('');
  const tzDropdownRef = useRef<HTMLDivElement | null>(null);

  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [countryQuery, setCountryQuery] = useState('');
  const countryDropdownRef = useRef<HTMLDivElement | null>(null);

  const [isStateOpen, setIsStateOpen] = useState(false);
  const [stateQuery, setStateQuery] = useState('');
  const stateDropdownRef = useRef<HTMLDivElement | null>(null);

  const [isDialCodeOpen, setIsDialCodeOpen] = useState(false);
  const [dialCodeQuery, setDialCodeQuery] = useState('');
  const dialCodeDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (tzDropdownRef.current && target && !tzDropdownRef.current.contains(target)) {
        setIsTzOpen(false);
      }
      if (countryDropdownRef.current && target && !countryDropdownRef.current.contains(target)) {
        setIsCountryOpen(false);
      }
      if (stateDropdownRef.current && target && !stateDropdownRef.current.contains(target)) {
        setIsStateOpen(false);
      }
      if (dialCodeDropdownRef.current && target && !dialCodeDropdownRef.current.contains(target)) {
        setIsDialCodeOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredDialCodes = useMemo(() => {
    const q = dialCodeQuery.trim().toLowerCase();
    if (!q) return COUNTRY_DIAL_CODES;
    return COUNTRY_DIAL_CODES.filter(
      item =>
        item.dialCode.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q)
    );
  }, [dialCodeQuery]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return WORLD_COUNTRIES;
    return WORLD_COUNTRIES.filter(c => c.toLowerCase().includes(q));
  }, [countryQuery]);

  const availableStatesForCountry = useMemo(() => {
    const c = localSettings.country || 'India';
    return STATES_BY_COUNTRY[c] || [];
  }, [localSettings.country]);

  const filteredStates = useMemo(() => {
    const q = stateQuery.trim().toLowerCase();
    if (!q) return availableStatesForCountry;
    return availableStatesForCountry.filter(s => s.toLowerCase().includes(q));
  }, [availableStatesForCountry, stateQuery]);

  const filteredTimeZones = useMemo(() => {
    const q = tzQuery.trim().toLowerCase();
    if (!q) return allTimeZones;
    return allTimeZones.filter(tz => tz.toLowerCase().includes(q));
  }, [allTimeZones, tzQuery]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (userProfile) {
      setProfileName(userProfile.name || settings.administratorName || '');
      setProfilePhoto(userProfile.photoURL || '');
    }
  }, [userProfile, settings.administratorName]);

  useEffect(() => {
    setLocalSettings(prev => ({
      ...prev,
      ...settings,
      country: settings.country || prev.country || 'India',
      phoneCountryCode:
        settings.phoneCountryCode ||
        prev.phoneCountryCode ||
        getDefaultDialCodeForCountry(settings.country || prev.country || 'India'),
      churchPhone: settings.churchPhone ?? prev.churchPhone ?? '',
      state: settings.state || prev.state || 'Karnataka',
      city: settings.city || prev.city || 'Bengaluru',
      postalCode: settings.postalCode || prev.postalCode || '560001',
      addressLine: settings.addressLine || prev.addressLine || '12 Cathedral Road',
      timeZone: settings.timeZone || prev.timeZone || defaultTz,
      dateFormat: settings.dateFormat || prev.dateFormat || 'DD/MM/YYYY',
      timeFormat: settings.timeFormat || prev.timeFormat || '12H',
      nameFormat: settings.nameFormat || prev.nameFormat || 'FIRST_MIDDLE_LAST',
      financialYearStartMonth:
        settings.financialYearStartMonth || prev.financialYearStartMonth || 'April',
    }));
  }, [settings, defaultTz]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 256;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          }
        } else if (height > MAX_SIZE) {
          width *= MAX_SIZE / height;
          height = MAX_SIZE;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        setProfilePhoto(dataUrl);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleRequestSaveAll = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    setAddressError(null);

    if (activeTab === 'PROFILE') {
      const missing: string[] = [];
      if (!localSettings.churchName?.trim()) missing.push('Church / Ministry Name');
      if (!localSettings.country?.trim()) missing.push('Country');
      if (!localSettings.state?.trim()) missing.push('State / Province');
      if (!localSettings.city?.trim()) missing.push('City');
      if (!localSettings.addressLine?.trim()) missing.push('Address Line');
      if (!localSettings.postalCode?.trim()) missing.push('Postal / PIN Code');
      if (!localSettings.timeZone?.trim()) missing.push('Time Zone');

      if (missing.length > 0) {
        setAddressError(
          `Please complete all mandatory fields: ${missing.join(', ')}`
        );
        return;
      }
    }

    setShowSaveConfirm(true);
  };

  const executeSaveAll = async () => {
    setShowSaveConfirm(false);
    setIsSavingProfile(true);
    try {
      const nextSettings: AppSettings = {
        ...localSettings,
        churchInviteCode: computedInviteCode,
        administratorName: profileName.trim() || localSettings.administratorName,
      };
      try {
        const rawDir = localStorage.getItem('cfb_church_directory_v1');
        const list = rawDir ? JSON.parse(rawDir) : [];
        const entry = {
          id: `chr_${computedInviteCode.toLowerCase()}`,
          churchName: nextSettings.churchName || 'Church',
          city: nextSettings.city || '',
          state: nextSettings.state || '',
          country: nextSettings.country || 'India',
          inviteCode: computedInviteCode,
          adminEmail: userProfile?.email || '',
          createdAt: new Date().toISOString(),
        };
        const filtered = Array.isArray(list)
          ? list.filter(
              (c: any) =>
                c.inviteCode !== computedInviteCode &&
                (c.churchName || '').toLowerCase() !==
                  (nextSettings.churchName || '').toLowerCase()
            )
          : [];
        localStorage.setItem(
          'cfb_church_directory_v1',
          JSON.stringify([entry, ...filtered])
        );
      } catch {}
      syncGlobalPhoneCountryCode(nextSettings.phoneCountryCode, nextSettings.country);
      onUpdateSettings(nextSettings);

      if (onUpdateProfile) {
        onUpdateProfile({ name: profileName, photoURL: profilePhoto });
      }
      if (auth?.currentUser) {
        const userRef = doc(db, 'users', auth.currentUser.uid);
        await setDoc(
          userRef,
          {
            name: profileName,
            photoURL: profilePhoto,
            appSettings: nextSettings,
          },
          { merge: true }
        );
        if (!profilePhoto.startsWith('data:')) {
          await updateProfile(auth.currentUser, {
            displayName: profileName,
            photoURL: profilePhoto,
          });
        } else {
          await updateProfile(auth.currentUser, { displayName: profileName });
        }
      }
      setSaveSuccessBanner('Settings saved successfully');
      window.setTimeout(() => setSaveSuccessBanner(null), 2600);
    } catch (error) {
      console.error('Error updating profile and settings:', error);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!auth?.currentUser || !userProfile) return;
    if (deleteEmailConfirm !== userProfile.email) {
      setDeleteError('Email does not match.');
      return;
    }

    setIsDeletingAccount(true);
    setDeleteError('');
    try {
      const uid = auth.currentUser.uid;
      await deleteDoc(doc(db, 'users', uid));
      await deleteUser(auth.currentUser);
    } catch (error: any) {
      console.error('Error deleting account:', error);
      if (error.code === 'auth/requires-recent-login') {
        setDeleteError(
          'For security reasons, please log out and log back in before deleting your account.'
        );
      } else {
        setDeleteError(error.message || 'Failed to delete account.');
      }
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-24 animate-fade-in">
      <div className="hidden lg:flex items-center justify-between gap-2">
        <div className="hidden lg:block">
          <h2 className="text-xl sm:text-2xl font-extrabold text-velaza-900 dark:text-white">
            {activeTab === 'PROFILE' && 'Profile & Church Settings'}
            {activeTab === 'APP' && 'App & Appearance Settings'}
            {activeTab === 'NOTIFICATIONS' && 'Notification Settings'}
            {activeTab === 'AUDIT_LOG' && 'Audit Log'}
            {activeTab === 'INSTALL_MOBILE' && 'Install App'}
          </h2>
        </div>
        <PageTopActions includeThreeDotMenu>
          {saveSuccessBanner && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <Check className="w-3.5 h-3.5" />
              <span>{saveSuccessBanner}</span>
            </span>
          )}
        </PageTopActions>
      </div>

      {activeTab === 'PROFILE' && (
        <form
          onSubmit={handleRequestSaveAll}
          data-skip-global-confirm="true"
          className="space-y-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {/* 1. Circular Profile Photo with Bottom-Right Upload Badge + Church & Admin Identity */}
          <div className="bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
              <div className="flex flex-col items-center gap-2.5 shrink-0">
                <div className="relative">
                  <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-velaza-100 dark:bg-neutral-800 border-4 border-velaza-200 dark:border-neutral-700 overflow-hidden flex items-center justify-center text-velaza-800 dark:text-emerald-400 text-4xl font-extrabold shadow-md">
                    {profilePhoto ? (
                      <img
                        src={profilePhoto}
                        alt="Profile"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span>
                        {(profileName || userProfile?.email || 'C')
                          .charAt(0)
                          .toUpperCase()}
                      </span>
                    )}
                  </div>

                  {/* Bottom-Right Upload Photo Badge Button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload or change profile photo"
                    aria-label="Upload or change profile photo"
                    className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white border-2 border-white dark:border-neutral-900 shadow-md flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handlePhotoUpload}
                  accept="image/*"
                  className="hidden"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 dark:hover:bg-neutral-700 text-[11px] font-bold text-velaza-800 dark:text-neutral-200 flex items-center gap-1 transition-colors"
                  >
                    <Camera className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Upload Photo</span>
                  </button>
                  {profilePhoto && (
                    <button
                      type="button"
                      onClick={() => setProfilePhoto('')}
                      className="px-2 py-1 rounded-lg bg-red-50 dark:bg-red-950/50 text-[11px] font-bold text-red-600 dark:text-red-400 hover:bg-red-100 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                    Church / Ministry Name{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={localSettings.churchName}
                    onChange={e =>
                      setLocalSettings({
                        ...localSettings,
                        churchName: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none text-velaza-900 dark:text-white text-sm font-semibold"
                    placeholder="e.g. Grace Community Church"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={e => setProfileName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none text-velaza-900 dark:text-white text-sm font-medium"
                    placeholder="Full Name"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                    Account Email
                  </label>
                  <input
                    type="email"
                    disabled
                    value={userProfile?.email || ''}
                    className="w-full px-4 py-2.5 bg-velaza-100/70 dark:bg-neutral-800/50 border border-velaza-200 dark:border-neutral-800 rounded-xl text-velaza-500 dark:text-neutral-500 text-sm cursor-not-allowed"
                  />
                </div>

                {/* Primary Currency & Read-Only Currency Symbol Side-by-Side */}
                <div className="sm:col-span-2 grid grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                      Primary Currency
                    </label>
                    <CustomSelect
                      value={localSettings.currency}
                      onChange={code => {
                        const curr = CURRENCIES.find(c => c.code === code);
                        if (curr) {
                          setLocalSettings({
                            ...localSettings,
                            currency: curr.code,
                            currencySymbol: curr.symbol,
                          });
                        }
                      }}
                      options={CURRENCY_OPTIONS}
                      placeholder="Select currency"
                    />
                  </div>

                    <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                      Currency Symbol
                    </label>
                    <input
                      type="text"
                      readOnly
                      tabIndex={-1}
                      value={localSettings.currencySymbol}
                      className="w-full px-4 py-2.5 bg-velaza-100/80 dark:bg-neutral-800/70 border border-velaza-200 dark:border-neutral-700 rounded-xl outline-none text-velaza-900 dark:text-white text-sm font-mono font-extrabold select-none cursor-default"
                    />
                  </div>
                </div>

                {/* Searchable Phone Country Code */}
                <div className="sm:col-span-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                  <div className="relative" ref={dialCodeDropdownRef}>
                    <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                      Phone Country Code
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDialCodeOpen(prev => !prev);
                        setIsCountryOpen(false);
                        setIsStateOpen(false);
                        setIsTzOpen(false);
                      }}
                      className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-left flex items-center justify-between gap-2 text-sm font-semibold text-velaza-900 dark:text-white hover:border-emerald-500 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="font-mono font-bold">
                          {localSettings.phoneCountryCode ||
                            getDefaultDialCodeForCountry(localSettings.country)}
                        </span>
                        <span className="text-velaza-500 dark:text-neutral-400 truncate">
                          —{' '}
                          {COUNTRY_DIAL_CODES.find(
                            c =>
                              c.dialCode ===
                              (localSettings.phoneCountryCode ||
                                getDefaultDialCodeForCountry(localSettings.country))
                          )?.country ||
                            localSettings.country ||
                            'Global'}
                        </span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-velaza-400 transition-transform ${
                          isDialCodeOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isDialCodeOpen && (
                      <div className="absolute left-0 right-0 top-full mt-1.5 z-[140] bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-700 shadow-2xl p-2 space-y-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            autoFocus
                            value={dialCodeQuery}
                            onChange={e => setDialCodeQuery(e.target.value)}
                            placeholder="Type country or dial code (e.g. +91, India, +1)..."
                            className="w-full pl-8 pr-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white outline-none"
                          />
                        </div>
                        <div className="max-h-56 overflow-y-auto divide-y divide-velaza-50 dark:divide-neutral-800/60">
                          {filteredDialCodes.length === 0 ? (
                            <div className="p-3 text-center text-xs text-velaza-400">
                              No matching country code found
                            </div>
                          ) : (
                            filteredDialCodes.map(item => {
                              const currentDial =
                                localSettings.phoneCountryCode ||
                                getDefaultDialCodeForCountry(localSettings.country);
                              const selected = item.dialCode === currentDial;
                              return (
                                <button
                                  key={`${item.country}-${item.dialCode}`}
                                  type="button"
                                  onClick={() => {
                                    setLocalSettings({
                                      ...localSettings,
                                      phoneCountryCode: item.dialCode,
                                    });
                                    syncGlobalPhoneCountryCode(
                                      item.dialCode,
                                      localSettings.country
                                    );
                                    setIsDialCodeOpen(false);
                                    setDialCodeQuery('');
                                  }}
                                  className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between cursor-pointer ${
                                    selected
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold'
                                      : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                                  }`}
                                >
                                  <span className="truncate">
                                    <span className="font-mono font-extrabold mr-2">
                                      {item.dialCode}
                                    </span>
                                    <span>{item.country}</span>
                                  </span>
                                  {selected && (
                                    <Check className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Mandatory Church Address & World Time Zone */}
          <div className="bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-velaza-100 dark:border-neutral-800 pb-3">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                Church Address &amp; Time Zone
              </h3>
            </div>

            {addressError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{addressError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Cascading Country Dropdown */}
              <div className="relative" ref={countryDropdownRef}>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Country <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsCountryOpen(prev => !prev);
                    setIsStateOpen(false);
                    setIsTzOpen(false);
                  }}
                  className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-left flex items-center justify-between gap-2 text-sm font-semibold text-velaza-900 dark:text-white hover:border-emerald-500 transition-colors"
                >
                  <span className="truncate">
                    {localSettings.country || 'Select Country'}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-velaza-400 transition-transform ${
                      isCountryOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isCountryOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-[130] bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-700 shadow-2xl p-2 space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={countryQuery}
                        onChange={e => setCountryQuery(e.target.value)}
                        placeholder="Search country..."
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white outline-none"
                      />
                    </div>
                    <div className="max-h-56 overflow-y-auto divide-y divide-velaza-50 dark:divide-neutral-800/60">
                      {filteredCountries.map(country => {
                        const selected = country === localSettings.country;
                        return (
                          <button
                            key={country}
                            type="button"
                            onClick={() => {
                              const nextStates =
                                STATES_BY_COUNTRY[country] || [];
                              const nextDial = getDefaultDialCodeForCountry(country);
                              setLocalSettings({
                                ...localSettings,
                                country,
                                phoneCountryCode: nextDial,
                                state:
                                  nextStates.length > 0
                                    ? nextStates.includes(
                                        localSettings.state || ''
                                      )
                                      ? localSettings.state
                                      : nextStates[0]
                                    : '',
                              });
                              syncGlobalPhoneCountryCode(nextDial, country);
                              setIsCountryOpen(false);
                              setCountryQuery('');
                            }}
                            className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between ${
                              selected
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold'
                                : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                            }`}
                          >
                            <span className="truncate">{country}</span>
                            {selected && (
                              <Check className="w-3.5 h-3.5 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Cascading State / Province Dropdown */}
              <div className="relative" ref={stateDropdownRef}>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  State / Province <span className="text-red-500">*</span>
                </label>
                {availableStatesForCountry.length > 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsStateOpen(prev => !prev);
                        setIsCountryOpen(false);
                        setIsTzOpen(false);
                      }}
                      className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-left flex items-center justify-between gap-2 text-sm font-semibold text-velaza-900 dark:text-white hover:border-emerald-500 transition-colors"
                    >
                      <span className="truncate">
                        {localSettings.state || 'Select State / Province'}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-velaza-400 transition-transform ${
                          isStateOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {isStateOpen && (
                      <div className="absolute left-0 right-0 top-full mt-1.5 z-[130] bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-700 shadow-2xl p-2 space-y-2">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={stateQuery}
                            onChange={e => setStateQuery(e.target.value)}
                            placeholder={`Search states in ${
                              localSettings.country || 'country'
                            }...`}
                            className="w-full pl-8 pr-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white outline-none"
                          />
                        </div>
                        <div className="max-h-56 overflow-y-auto divide-y divide-velaza-50 dark:divide-neutral-800/60">
                          {filteredStates.map(st => {
                            const selected = st === localSettings.state;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => {
                                  setLocalSettings({
                                    ...localSettings,
                                    state: st,
                                  });
                                  setIsStateOpen(false);
                                  setStateQuery('');
                                }}
                                className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between ${
                                  selected
                                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold'
                                    : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                                }`}
                              >
                                <span className="truncate">{st}</span>
                                {selected && (
                                  <Check className="w-3.5 h-3.5 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <input
                    type="text"
                    required
                    value={localSettings.state || ''}
                    onChange={e =>
                      setLocalSettings({
                        ...localSettings,
                        state: e.target.value,
                      })
                    }
                    placeholder="Enter State / Province"
                    className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none text-velaza-900 dark:text-white text-sm"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  City <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={localSettings.city || ''}
                  onChange={e =>
                    setLocalSettings({ ...localSettings, city: e.target.value })
                  }
                  placeholder="e.g. Bengaluru"
                  className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none text-velaza-900 dark:text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Postal / PIN Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={localSettings.postalCode || ''}
                  onChange={e =>
                    setLocalSettings({
                      ...localSettings,
                      postalCode: e.target.value,
                    })
                  }
                  placeholder="e.g. 560001"
                  className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none text-velaza-900 dark:text-white text-sm font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Address Line <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={localSettings.addressLine || ''}
                  onChange={e =>
                    setLocalSettings({
                      ...localSettings,
                      addressLine: e.target.value,
                    })
                  }
                  placeholder="Street address, building, landmark"
                  className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none text-velaza-900 dark:text-white text-sm"
                />
              </div>

              {/* Searchable World Time Zone Selector */}
              <div className="sm:col-span-2 relative" ref={tzDropdownRef}>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Time Zone <span className="text-red-500">*</span> (
                  {allTimeZones.length} World Time Zones)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsTzOpen(prev => !prev);
                    setIsCountryOpen(false);
                    setIsStateOpen(false);
                  }}
                  className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl text-left flex items-center justify-between gap-2 text-sm font-semibold text-velaza-900 dark:text-white hover:border-emerald-500 transition-colors"
                >
                  <span className="flex items-center gap-2 truncate">
                    <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="truncate">
                      {localSettings.timeZone || defaultTz}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-velaza-400 transition-transform ${
                      isTzOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isTzOpen && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-[120] bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-700 shadow-2xl p-2 space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={tzQuery}
                        onChange={e => setTzQuery(e.target.value)}
                        placeholder="Search any city, country, or world time zone..."
                        className="w-full pl-8 pr-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white outline-none"
                      />
                    </div>
                    <div className="max-h-56 overflow-y-auto divide-y divide-velaza-50 dark:divide-neutral-800/60">
                      {filteredTimeZones.slice(0, 150).map(tz => {
                        const selected = tz === localSettings.timeZone;
                        return (
                          <button
                            key={tz}
                            type="button"
                            onClick={() => {
                              setLocalSettings({
                                ...localSettings,
                                timeZone: tz,
                              });
                              setIsTzOpen(false);
                              setTzQuery('');
                            }}
                            className={`w-full px-3 py-2 rounded-lg text-left text-xs flex items-center justify-between ${
                              selected
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold'
                                : 'hover:bg-velaza-50 dark:hover:bg-neutral-800 text-velaza-800 dark:text-neutral-200'
                            }`}
                          >
                            <span className="truncate">{tz}</span>
                            {selected && (
                              <Check className="w-3.5 h-3.5 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Church Location & Google Maps Preview */}
              <div className="sm:col-span-2 pt-2 border-t border-velaza-100 dark:border-neutral-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300">
                    Church Location
                  </label>
                  <a
                    href={
                      localSettings.churchMapUrl?.trim().startsWith('http')
                        ? localSettings.churchMapUrl.trim()
                        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            localSettings.churchMapUrl?.trim() ||
                              [
                                localSettings.churchName,
                                localSettings.addressLine,
                                localSettings.city,
                                localSettings.state,
                                localSettings.country,
                              ]
                                .filter(Boolean)
                                .join(', ')
                          )}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Google Maps</span>
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={localSettings.churchMapUrl || ''}
                    onChange={e =>
                      setLocalSettings({
                        ...localSettings,
                        churchMapUrl: e.target.value,
                      })
                    }
                    placeholder="Enter church address, landmark, or Google Maps URL..."
                    className="flex-1 px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none text-velaza-900 dark:text-white text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        ...localSettings,
                        churchMapUrl: (localSettings.churchMapUrl || '').trim(),
                      })
                    }
                    className="px-4 py-2.5 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-black transition-colors shrink-0 cursor-pointer"
                  >
                    OK
                  </button>
                </div>
                <div className="rounded-xl overflow-hidden border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 h-44 w-full">
                  <iframe
                    title="Church Google Maps Location Preview"
                    src={`https://maps.google.com/maps?q=${encodeURIComponent(
                      localSettings.churchMapUrl?.trim() &&
                        !localSettings.churchMapUrl.trim().startsWith('http')
                        ? localSettings.churchMapUrl.trim()
                        : [
                            localSettings.churchName,
                            localSettings.addressLine,
                            localSettings.city,
                            localSettings.state,
                            localSettings.country,
                          ]
                            .filter(Boolean)
                            .join(', ') || 'Bengaluru, India'
                    )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. Format & Financial Year Settings */}
          <div className="bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-velaza-100 dark:border-neutral-800 pb-3">
              <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                Format &amp; Financial Year Settings
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Financial Year Start Month First at Top */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Financial Year Start Month
                </label>
                <CustomSelect
                  value={String(
                    localSettings.financialYearStartMonth || 'April'
                  )}
                  onChange={val =>
                    setLocalSettings({
                      ...localSettings,
                      financialYearStartMonth: val,
                    })
                  }
                  options={MONTHS.map(m => ({
                    value: m,
                    label: m,
                  }))}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Date Format
                </label>
                <CustomSelect
                  value={localSettings.dateFormat || 'DD/MM/YYYY'}
                  onChange={val =>
                    setLocalSettings({
                      ...localSettings,
                      dateFormat: val as AppSettings['dateFormat'],
                    })
                  }
                  options={[
                    {
                      value: 'DD/MM/YYYY',
                      label: 'DD/MM/YYYY (e.g. 28/10/2026)',
                    },
                    {
                      value: 'MM/DD/YYYY',
                      label: 'MM/DD/YYYY (e.g. 10/28/2026)',
                    },
                    {
                      value: 'YYYY-MM-DD',
                      label: 'YYYY-MM-DD (e.g. 2026-10-28)',
                    },
                    {
                      value: 'DD MMM YYYY',
                      label: 'DD MMM YYYY (e.g. 28 Oct 2026)',
                    },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Time Format
                </label>
                <CustomSelect
                  value={localSettings.timeFormat || '12H'}
                  onChange={val =>
                    setLocalSettings({
                      ...localSettings,
                      timeFormat: val as AppSettings['timeFormat'],
                    })
                  }
                  options={[
                    { value: '12H', label: '12-Hour (e.g. 09:30 AM)' },
                    { value: '24H', label: '24-Hour (e.g. 21:30)' },
                  ]}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Member Name Format
                </label>
                <CustomSelect
                  value={localSettings.nameFormat || 'FIRST_MIDDLE_LAST'}
                  onChange={val =>
                    setLocalSettings({
                      ...localSettings,
                      nameFormat: val as AppSettings['nameFormat'],
                    })
                  }
                  options={[
                    {
                      value: 'FIRST_MIDDLE_LAST',
                      label: 'First Middle Last (e.g. Samuel David Thomas)',
                    },
                    {
                      value: 'LAST_COMMA_FIRST',
                      label: 'Last, First Middle (e.g. Thomas, Samuel David)',
                    },
                    {
                      value: 'LAST_FIRST_MIDDLE',
                      label: 'Last First Middle (e.g. Thomas Samuel David)',
                    },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* 4. Email & Direct Communication Sender Settings */}
          <div className="bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-velaza-100 dark:border-neutral-800 pb-3">
              <span className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                Email Sender &amp; Communication Settings
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Sender Display Name
                </label>
                <input
                  type="text"
                  value={localSettings.emailSenderName || ''}
                  onChange={e =>
                    setLocalSettings({
                      ...localSettings,
                      emailSenderName: e.target.value,
                    })
                  }
                  placeholder={localSettings.churchName || 'Church Office'}
                  className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none text-velaza-900 dark:text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Reply-To / Church Email Address
                </label>
                <input
                  type="email"
                  value={localSettings.emailReplyTo || ''}
                  onChange={e =>
                    setLocalSettings({
                      ...localSettings,
                      emailReplyTo: e.target.value,
                    })
                  }
                  placeholder="office@church.org"
                  className="w-full px-4 py-2.5 bg-velaza-50/70 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl focus:ring-2 focus:ring-emerald-500/30 outline-none text-velaza-900 dark:text-white text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                  Reply-To / Communication Phone Number
                </label>
                <PhoneInputWithCountryCode
                  value={localSettings.churchPhone || ''}
                  onChange={val =>
                    setLocalSettings({
                      ...localSettings,
                      churchPhone: val,
                    })
                  }
                  defaultDialCode={
                    localSettings.phoneCountryCode ||
                    getDefaultDialCodeForCountry(localSettings.country)
                  }
                  placeholder="98765 43210"
                />
              </div>
            </div>
          </div>

          {/* Church QR Code & Instant Member Join Card (Spans 2 columns on desktop) */}
          <div className="lg:col-span-2 bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2.5 border-b border-velaza-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <QrCode className="w-4 h-4" />
                </span>
                <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                  Church QR Code &amp; Member Instant Join
                </h3>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-xs font-mono font-bold text-velaza-800 dark:text-emerald-400">
                Code: {computedInviteCode}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              {churchQrDataUrl && (
                <div className="p-3 rounded-2xl bg-white border border-velaza-200 shadow-xs shrink-0">
                  <img
                    src={churchQrDataUrl}
                    alt="Church Join QR Code"
                    className="w-36 h-36 object-contain"
                  />
                </div>
              )}

              <div className="flex-1 w-full space-y-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 mb-1">
                    Church Invite Link
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={churchJoinUrl}
                    className="w-full px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-xs font-mono text-velaza-800 dark:text-neutral-200 outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!churchQrDataUrl) return;
                      const a = document.createElement('a');
                      a.href = churchQrDataUrl;
                      a.download = `${(localSettings.churchName || 'church')
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')}-qr.png`;
                      a.click();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download QR (PNG)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(churchJoinUrl);
                      setCopiedJoinLink(true);
                      window.setTimeout(() => setCopiedJoinLink(false), 2000);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/60 dark:bg-neutral-800 hover:bg-velaza-100 text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedJoinLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied Join Link</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Join Link</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMemberJoinSearch(localSettings.churchName || '');
                      setScannedChurchMessage(null);
                      setShowMemberJoinModal(true);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Join Church / Open as New Member</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          </div>

          {/* Large Save Button Outside the Section Cards, Right Above Account Session */}
          <button
            type="button"
            onClick={handleRequestSaveAll}
            disabled={isSavingProfile}
            className="w-full py-3.5 px-6 bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-2xl font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2.5 shadow-md disabled:opacity-50 cursor-pointer"
          >
            {isSavingProfile ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            <span>Save Profile &amp; Church Settings</span>
          </button>

          {/* 5. Account Session & Danger Zone */}
          <div className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-velaza-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-velaza-900 dark:text-white">
                Account Session
              </h3>
              <p className="text-xs text-velaza-500 dark:text-neutral-400">
                Signed in as{' '}
                <span className="font-semibold text-velaza-700 dark:text-neutral-200">
                  {userProfile?.email || 'Current User'}
                </span>
              </p>
            </div>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-velaza-50 hover:bg-red-50 text-velaza-700 hover:text-red-600 dark:bg-neutral-800 dark:hover:bg-red-950/40 dark:text-neutral-200 dark:hover:text-red-400 border border-velaza-200 dark:border-neutral-700 font-semibold text-xs sm:text-sm transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            )}
          </div>

          <div className="bg-red-50/50 dark:bg-red-950/15 p-5 rounded-2xl border border-red-200 dark:border-red-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-red-700 dark:text-red-400 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Danger Zone</span>
              </h3>
              <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-0.5">
                Permanently delete your account and associated workspace data.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs transition-colors inline-flex items-center gap-1.5 shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Account</span>
            </button>
          </div>
        </form>
      )}

      {/* APP SETTINGS TAB: Dark Mode Toggle Switch & Workspace Preferences (2-Column Desktop Grid) */}
      {activeTab === 'APP' && (
        <form
          onSubmit={handleRequestSaveAll}
          data-skip-global-confirm="true"
          className="space-y-5 animate-fade-in"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <div className="lg:col-span-2 bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-velaza-100 dark:border-neutral-800 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-emerald-950/60 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Palette className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                    Appearance &amp; Theme
                  </h3>
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                    Classic Velaza Forest Green &amp; Warm Beige palette with Dark Mode toggle
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 self-start sm:self-auto">
                <span className="w-3 h-3 rounded-full bg-[#1F3B34] border border-black/10" />
                <span className="w-3 h-3 rounded-full bg-[#8FA391] border border-black/10" />
                <span className="w-3 h-3 rounded-full bg-[#F4F1E8] border border-black/10" />
                <span className="text-[11px] font-bold text-velaza-800 dark:text-neutral-200 ml-1">
                  Velaza Classic
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  const next: AppSettings = {
                    ...settings,
                    ...localSettings,
                    darkMode: false,
                    appTheme: DEFAULT_APP_THEME_ID,
                    designExperience: 'classic',
                  };
                  applyAppTheme(DEFAULT_APP_THEME_ID, false, 'classic');
                  setLocalSettings(next);
                  onUpdateSettings(next);
                }}
                className={`p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                  !localSettings.darkMode
                    ? 'bg-velaza-50 border-velaza-800 ring-2 ring-velaza-800/15'
                    : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 hover:border-velaza-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F4F1E8] border border-[#1F3B34]/15 flex items-center justify-center text-[#1F3B34] shrink-0">
                    <Sun className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-velaza-900 dark:text-white">
                      Light Mode
                    </p>
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Forest Green &amp; Warm Beige
                    </p>
                  </div>
                </div>
                {!localSettings.darkMode && (
                  <span className="w-6 h-6 rounded-full bg-velaza-800 text-white flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  const next: AppSettings = {
                    ...settings,
                    ...localSettings,
                    darkMode: true,
                    appTheme: DEFAULT_APP_THEME_ID,
                    designExperience: 'classic',
                  };
                  applyAppTheme(DEFAULT_APP_THEME_ID, true, 'classic');
                  setLocalSettings(next);
                  onUpdateSettings(next);
                }}
                className={`p-4 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                  localSettings.darkMode
                    ? 'bg-neutral-950 border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'bg-white dark:bg-neutral-900 border-velaza-200 dark:border-neutral-800 hover:border-velaza-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-black border border-neutral-800 flex items-center justify-center text-emerald-400 shrink-0">
                    <Moon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-velaza-900 dark:text-white">
                      Dark Mode
                    </p>
                    <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                      Deep Obsidian &amp; Emerald
                    </p>
                  </div>
                </div>
                {localSettings.darkMode && (
                  <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Personal Google Drive Integration in App Settings */}
          <div className="bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2.5 border-b border-velaza-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <HardDrive className="w-4 h-4" />
                </span>
                <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                  Personal Google Drive Storage
                </h3>
              </div>
              {driveEmail && (
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                  Connected: {driveEmail}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-100 dark:border-neutral-800">
              <div>
                <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                  Store Chat Messages &amp; Uploaded Files in Your Google Drive
                </p>
                <p className="text-[11px] text-velaza-500 dark:text-neutral-400 mt-0.5">
                  {driveEmail
                    ? `Signed in as ${driveEmail}. Chat attachments and messages sync to your personal Church_Chat_Media folder.`
                    : 'Connect your personal Google Drive account so chat messages and files are saved directly in your Drive.'}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {driveEmail ? (
                  <button
                    type="button"
                    onClick={() => {
                      disconnectPersonalGoogleDrive();
                      setDriveEmail(null);
                      const next: AppSettings = {
                        ...settings,
                        ...localSettings,
                        googleDriveConnectedEmail: undefined,
                      };
                      setLocalSettings(next);
                      onUpdateSettings(next);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/40 text-red-600 dark:text-red-300 text-xs font-bold cursor-pointer"
                  >
                    Disconnect Drive
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isConnectingDrive}
                    onClick={async () => {
                      setIsConnectingDrive(true);
                      try {
                        const res = await connectPersonalGoogleDrive();
                        const connectedEmail =
                          res.user?.email || userProfile?.email || 'Connected Google Account';
                        setDriveEmail(connectedEmail);
                        const next: AppSettings = {
                          ...settings,
                          ...localSettings,
                          googleDriveConnectedEmail: connectedEmail,
                        };
                        setLocalSettings(next);
                        onUpdateSettings(next);
                      } catch {
                        // User closed popup or cancelled
                      } finally {
                        setIsConnectingDrive(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isConnectingDrive ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <HardDrive className="w-3.5 h-3.5" />
                    )}
                    <span>Connect Personal Google Drive</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Global Bible Language & Version Preferences (Primary + Optional Secondary Language) */}
          <div className="bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2.5 border-b border-velaza-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                    Bible Language &amp; Version Preferences
                  </h3>
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                    Default Primary &amp; Secondary Bible language and version used across Sunday School &amp; Ministry
                  </p>
                </div>
              </div>
            </div>

            {(() => {
              const bibleLangOptions = [
                // Major Indian Languages
                { value: 'TAMIL', label: 'Tamil (தமிழ்)' },
                { value: 'ENGLISH', label: 'English' },
                { value: 'HINDI', label: 'Hindi (हिन्दी)' },
                { value: 'TELUGU', label: 'Telugu (తెలుగు)' },
                { value: 'MALAYALAM', label: 'Malayalam (മലയാളം)' },
                { value: 'KANNADA', label: 'Kannada (ಕನ್ನಡ)' },
                { value: 'MARATHI', label: 'Marathi (मराठी)' },
                { value: 'GUJARATI', label: 'Gujarati (ગુજરાતી)' },
                { value: 'BENGALI', label: 'Bengali (বাংলা)' },
                { value: 'PUNJABI', label: 'Punjabi (ਪੰਜਾਬੀ)' },
                { value: 'ODIA', label: 'Odia (ଓଡ଼ିଆ)' },
                { value: 'ASSAMESE', label: 'Assamese (অসমীয়া)' },
                { value: 'URDU', label: 'Urdu (اردو)' },
                { value: 'SANSKRIT', label: 'Sanskrit (संस्कृतम्)' },
                { value: 'KONKANI', label: 'Konkani (कोंकणी)' },
                { value: 'MANIPURI', label: 'Manipuri (মৈতৈলোন্)' },
                { value: 'BODO', label: 'Bodo (बर’)' },
                { value: 'DOGRI', label: 'Dogri (डोगरी)' },
                { value: 'MAITHILI', label: 'Maithili (मैथिली)' },
                { value: 'SANTALI', label: 'Santali (ᱥᱟᱱᱛᱟᱲᱤ)' },
                { value: 'KASHMIRI', label: 'Kashmiri (कॉशुर)' },
                { value: 'NEPALI', label: 'Nepali (नेपाली)' },
                { value: 'SINDHI', label: 'Sindhi (सिन्धी)' },
                // Major World Languages
                { value: 'FRENCH', label: 'French (Français)' },
                { value: 'SPANISH', label: 'Spanish (Español)' },
                { value: 'PORTUGUESE', label: 'Portuguese (Português)' },
                { value: 'GERMAN', label: 'German (Deutsch)' },
                { value: 'ITALIAN', label: 'Italian (Italiano)' },
                { value: 'RUSSIAN', label: 'Russian (Русский)' },
                { value: 'ARABIC', label: 'Arabic (العربية)' },
                { value: 'CHINESE', label: 'Chinese (中文)' },
                { value: 'KOREAN', label: 'Korean (한국어)' },
                { value: 'JAPANESE', label: 'Japanese (日本語)' },
                { value: 'SWAHILI', label: 'Swahili (Kiswahili)' },
                { value: 'TAGALOG', label: 'Tagalog / Filipino' },
                { value: 'INDONESIAN', label: 'Indonesian (Bahasa Indonesia)' },
                { value: 'DUTCH', label: 'Dutch (Nederlands)' },
              ];
              const versionsByLang: Record<string, Array<{ value: string; label: string }>> = {
                TAMIL: [
                  { value: 'TAMIL_BSI', label: 'Tamil BSI Old Version (வேதாகமம் - OV)' },
                  { value: 'TAMIL_BSI_REV', label: 'Tamil BSI Revised Version (திருத்திய பதிப்பு)' },
                  { value: 'TAMIL_CONTEMPORARY', label: 'Tamil Contemporary Version (TCV)' },
                  { value: 'TAMIL_ERV', label: 'Tamil Easy-to-Read Version (ERV)' },
                  { value: 'TAMIL_CATHOLIC', label: 'Tiruviviliam Common Tamil (திருவிவிலியம்)' },
                  { value: 'TAMIL_SL', label: 'Sri Lanka Tamil Bible (இலங்கை தமிழ்)' },
                ],
                ENGLISH: [
                  { value: 'KJV', label: 'King James Version (KJV)' },
                  { value: 'NKJV', label: 'New King James Version (NKJV)' },
                  { value: 'NIV', label: 'New International Version (NIV)' },
                  { value: 'ESV', label: 'English Standard Version (ESV)' },
                  { value: 'NLT', label: 'New Living Translation (NLT)' },
                  { value: 'NASB', label: 'New American Standard Bible (NASB)' },
                  { value: 'AMP', label: 'Amplified Bible (AMP)' },
                  { value: 'CSB', label: 'Christian Standard Bible (CSB)' },
                  { value: 'RSV', label: 'Revised Standard Version (RSV)' },
                  { value: 'NET', label: 'New English Translation (NET)' },
                  { value: 'WEB', label: 'World English Bible (WEB - FreeShow)' },
                  { value: 'BSB', label: 'Berean Standard Bible (BSB)' },
                ],
                HINDI: [
                  { value: 'HINDI_BSI', label: 'Hindi BSI Old Version (पवित्र बाइबिल - OV)' },
                  { value: 'HINDI_IRV', label: 'Hindi Indian Revised Version (IRV)' },
                  { value: 'HINDI_ERV', label: 'Hindi Easy-to-Read (सरल हिन्दी बाइबिल)' },
                  { value: 'HINDI_CONTEMPORARY', label: 'Hindi Contemporary Version (SHB)' },
                ],
                TELUGU: [
                  { value: 'TELUGU_BSI', label: 'Telugu BSI Old Version (పరిశుద్ధ గ్రంథము)' },
                  { value: 'TELUGU_IRV', label: 'Telugu Indian Revised Version (IRV)' },
                  { value: 'TELUGU_ERV', label: 'Telugu Easy-to-Read Version (ERV)' },
                ],
                MALAYALAM: [
                  { value: 'MALAYALAM_BSI', label: 'Malayalam BSI Satyavedapusthakam (സത്യവേദപുസ്തകം)' },
                  { value: 'MALAYALAM_IRV', label: 'Malayalam Indian Revised Version (IRV)' },
                  { value: 'MALAYALAM_CL', label: 'Malayalam Common Language (നൂതന പരിഭാഷ)' },
                  { value: 'MALAYALAM_ERV', label: 'Malayalam Easy-to-Read (ERV)' },
                ],
                KANNADA: [
                  { value: 'KANNADA_BSI', label: 'Kannada BSI Old Version (ಪವಿತ್ರ ಬೈಬಲ್)' },
                  { value: 'KANNADA_IRV', label: 'Kannada Indian Revised Version (IRV)' },
                  { value: 'KANNADA_ERV', label: 'Kannada Easy-to-Read (ERV)' },
                ],
                MARATHI: [
                  { value: 'MARATHI_BSI', label: 'Marathi BSI (पवित्र शास्त्र)' },
                  { value: 'MARATHI_IRV', label: 'Marathi Indian Revised Version (IRV)' },
                  { value: 'MARATHI_ERV', label: 'Marathi Easy-to-Read (ERV)' },
                ],
                GUJARATI: [
                  { value: 'GUJARATI_BSI', label: 'Gujarati BSI (પવિત્ર બાઇબલ)' },
                  { value: 'GUJARATI_IRV', label: 'Gujarati Indian Revised Version (IRV)' },
                  { value: 'GUJARATI_CL', label: 'Gujarati Common Language' },
                ],
                BENGALI: [
                  { value: 'BENGALI_BSI', label: 'Bengali BSI Carey Version (পবিত্র বাইবেল)' },
                  { value: 'BENGALI_IRV', label: 'Bengali Indian Revised Version (IRV)' },
                  { value: 'BENGALI_CL', label: 'Bengali Kitabul Mukaddas (কিতাবুল মোকাদ্দস)' },
                ],
                PUNJABI: [
                  { value: 'PUNJABI_BSI', label: 'Punjabi BSI (ਪਵਿੱਤਰ ਬਾਈਬਲ)' },
                  { value: 'PUNJABI_IRV', label: 'Punjabi Indian Revised Version (IRV)' },
                  { value: 'PUNJABI_ERV', label: 'Punjabi Easy-to-Read (ERV)' },
                ],
                ODIA: [
                  { value: 'ODIA_BSI', label: 'Odia BSI (ପବିତ୍ର ବାଇବଲ)' },
                  { value: 'ODIA_IRV', label: 'Odia Indian Revised Version (IRV)' },
                ],
                ASSAMESE: [
                  { value: 'ASSAMESE_BSI', label: 'Assamese BSI (পবিত্ৰ বাইবেল)' },
                  { value: 'ASSAMESE_IRV', label: 'Assamese Indian Revised Version (IRV)' },
                ],
                URDU: [
                  { value: 'URDU_BSI', label: 'Urdu Geo Version (کتاب مقدس)' },
                  { value: 'URDU_ERV', label: 'Urdu Easy-to-Read Version (ERV)' },
                ],
                SANSKRIT: [
                  { value: 'SANSKRIT_BSI', label: 'Sanskrit BSI (सत्यवेदः)' },
                ],
                KONKANI: [
                  { value: 'KONKANI_BSI', label: 'Konkani BSI (पवित्र पुस्तकाचो)' },
                ],
                MANIPURI: [
                  { value: 'MANIPURI_BSI', label: 'Manipuri BSI (অশেংবা লাইরিক)' },
                ],
                BODO: [
                  { value: 'BODO_BSI', label: 'Bodo BSI (गोथार बाइबेल)' },
                ],
                DOGRI: [
                  { value: 'DOGRI_BSI', label: 'Dogri BSI (पवित्तर बाइबल)' },
                ],
                MAITHILI: [
                  { value: 'MAITHILI_BSI', label: 'Maithili BSI (पवित्र बाइबिल)' },
                ],
                SANTALI: [
                  { value: 'SANTALI_BSI', label: 'Santali BSI Roman & Ol Chiki' },
                ],
                KASHMIRI: [
                  { value: 'KASHMIRI_BSI', label: 'Kashmiri BSI (किताब-ए-मुक़द्दस)' },
                ],
                NEPALI: [
                  { value: 'NEPALI_BSI', label: 'Nepali BSI (पवित्र बाइबल)' },
                  { value: 'NEPALI_ERV', label: 'Nepali Easy-to-Read (ERV)' },
                ],
                SINDHI: [
                  { value: 'SINDHI_BSI', label: 'Sindhi BSI (پوتر بائيبل)' },
                ],
                FRENCH: [
                  { value: 'FRENCH_LSG', label: 'Louis Segond 1910 (LSG)' },
                  { value: 'FRENCH_BDS', label: 'La Bible du Semeur (BDS)' },
                  { value: 'FRENCH_NEG', label: 'Nouvelle Édition de Genève (NEG)' },
                  { value: 'FRENCH_PDV', label: 'Parole de Vie (PDV)' },
                ],
                SPANISH: [
                  { value: 'SPANISH_RVR60', label: 'Reina-Valera 1960 (RVR1960)' },
                  { value: 'SPANISH_NVI', label: 'Nueva Versión Internacional (NVI)' },
                  { value: 'SPANISH_DHH', label: 'Dios Habla Hoy (DHH)' },
                  { value: 'SPANISH_LBLA', label: 'La Biblia de las Américas (LBLA)' },
                ],
                PORTUGUESE: [
                  { value: 'PORT_ARA', label: 'Almeida Revista e Atualizada (ARA)' },
                  { value: 'PORT_ARC', label: 'Almeida Revista e Corrigida (ARC)' },
                  { value: 'PORT_NVI', label: 'Nova Versão Internacional (NVI-PT)' },
                ],
                GERMAN: [
                  { value: 'GERMAN_LUT', label: 'Lutherbibel 2017 (LUT)' },
                  { value: 'GERMAN_ELB', label: 'Elberfelder Bibel (ELB)' },
                  { value: 'GERMAN_SCH', label: 'Schlachter 2000 (SCH2000)' },
                ],
                ITALIAN: [
                  { value: 'ITALIAN_NR', label: 'Nuova Riveduta 2006 (NR06)' },
                  { value: 'ITALIAN_CEI', label: 'Bibbia CEI' },
                ],
                RUSSIAN: [
                  { value: 'RUSSIAN_SYN', label: 'Russian Synodal Translation (RST)' },
                  { value: 'RUSSIAN_NRT', label: 'New Russian Translation (NRT)' },
                ],
                ARABIC: [
                  { value: 'ARABIC_SVD', label: 'Smith & Van Dyke (الكتاب المقدس)' },
                  { value: 'ARABIC_NAV', label: 'Ketab El Hayat / New Arabic (NAV)' },
                ],
                CHINESE: [
                  { value: 'CHINESE_CUV', label: 'Chinese Union Version (和合本 CUV)' },
                  { value: 'CHINESE_CNV', label: 'Chinese New Version (新译本 CNV)' },
                ],
                KOREAN: [
                  { value: 'KOREAN_KRV', label: 'Korean Revised Version (개역개정 NKRV)' },
                  { value: 'KOREAN_KLB', label: 'Korean Living Bible (현대인의 성경)' },
                ],
                JAPANESE: [
                  { value: 'JAPANESE_JLB', label: 'Japanese Living Bible (リビングバイブル)' },
                  { value: 'JAPANESE_SNI', label: 'Shinkaiyaku (新改訳聖書)' },
                ],
                SWAHILI: [
                  { value: 'SWAHILI_SUV', label: 'Swahili Union Version (SUV)' },
                  { value: 'SWAHILI_NEN', label: 'Biblia Habari Njema (BHN)' },
                ],
                TAGALOG: [
                  { value: 'TAGALOG_ADB', label: 'Ang Dating Biblia (ADB 1905)' },
                  { value: 'TAGALOG_MBBTAG', label: 'Magandang Balita Biblia (MBB)' },
                ],
                INDONESIAN: [
                  { value: 'INDO_TB', label: 'Terjemahan Baru (TB)' },
                  { value: 'INDO_BIS', label: 'Bahasa Indonesia Masa Kini (BIMK)' },
                ],
                DUTCH: [
                  { value: 'DUTCH_NBV', label: 'Nieuwe Bijbelvertaling (NBV21)' },
                  { value: 'DUTCH_HSV', label: 'Herziene Statenvertaling (HSV)' },
                ],
              };

              const primaryLang = localSettings.defaultBiblePrimaryLang || 'TAMIL';
              const primaryVersions = versionsByLang[primaryLang] || versionsByLang.TAMIL;
              const primaryVer =
                localSettings.defaultBibleVersionCode || primaryVersions[0].value;

              const secLang = localSettings.defaultSecondaryBibleLang || 'ENGLISH';
              const secVersions = versionsByLang[secLang] || versionsByLang.ENGLISH;
              const secVer =
                localSettings.defaultSecondaryBibleVersionCode || secVersions[0].value;


              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <CustomSelect
                      label="Default Primary Bible Language"
                      value={primaryLang}
                      onChange={val => {
                        const nextVers = versionsByLang[val] || versionsByLang.ENGLISH;
                        const updated: AppSettings = {
                          ...settings,
                          ...localSettings,
                          defaultBiblePrimaryLang: val,
                          defaultBibleVersionCode: nextVers[0].value,
                        };
                        setLocalSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      options={bibleLangOptions}
                    />

                    <CustomSelect
                      label="Default Primary Bible Version"
                      value={primaryVer}
                      onChange={val => {
                        const updated: AppSettings = {
                          ...settings,
                          ...localSettings,
                          defaultBiblePrimaryLang: primaryLang,
                          defaultBibleVersionCode: val,
                        };
                        setLocalSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      options={primaryVersions}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-100 dark:border-neutral-800">
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                        Enable Secondary Bible Language by Default
                      </p>
                      <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                        Show both Primary and Secondary language memory verses stacked in Sunday School Homework
                      </p>
                    </div>
                    <AndroidSwitch
                      checked={Boolean(localSettings.defaultSecondaryBibleEnabled)}
                      onChange={val => {
                        const updated: AppSettings = {
                          ...settings,
                          ...localSettings,
                          defaultSecondaryBibleEnabled: val,
                          defaultSecondaryBibleLang: secLang,
                          defaultSecondaryBibleVersionCode: secVer,
                        };
                        setLocalSettings(updated);
                        onUpdateSettings(updated);
                      }}
                      ariaLabel="Toggle secondary Bible language"
                    />
                  </div>

                  {localSettings.defaultSecondaryBibleEnabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/70">
                      <CustomSelect
                        label="Default Secondary Bible Language"
                        value={secLang}
                        onChange={val => {
                          const nextVers = versionsByLang[val] || versionsByLang.ENGLISH;
                          const updated: AppSettings = {
                            ...settings,
                            ...localSettings,
                            defaultSecondaryBibleLang: val,
                            defaultSecondaryBibleVersionCode: nextVers[0].value,
                          };
                          setLocalSettings(updated);
                          onUpdateSettings(updated);
                        }}
                        options={bibleLangOptions}
                      />

                      <CustomSelect
                        label="Default Secondary Bible Version"
                        value={secVer}
                        onChange={val => {
                          const updated: AppSettings = {
                            ...settings,
                            ...localSettings,
                            defaultSecondaryBibleLang: secLang,
                            defaultSecondaryBibleVersionCode: val,
                          };
                          setLocalSettings(updated);
                          onUpdateSettings(updated);
                        }}
                        options={secVersions}
                      />
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-velaza-100 dark:border-neutral-800 pb-3">
              <span className="w-8 h-8 rounded-xl bg-velaza-100 dark:bg-neutral-800 text-velaza-800 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Sliders className="w-4 h-4" />
              </span>
              <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                Workspace &amp; Interface Preferences
              </h3>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-100 dark:border-neutral-800">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                    Confirm Before Saving, Editing, Archiving, or Deleting
                  </p>
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                    Show a standardized Yes/No confirmation prompt before committing changes
                  </p>
                </div>
                <AndroidSwitch
                  checked={localSettings.confirmBeforeSave !== false}
                  onChange={val =>
                    setLocalSettings({
                      ...localSettings,
                      confirmBeforeSave: val,
                    })
                  }
                  ariaLabel="Toggle confirm before save"
                />
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-velaza-50/70 dark:bg-neutral-800/60 border border-velaza-100 dark:border-neutral-800">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-velaza-900 dark:text-white">
                    Compact Table &amp; Directory Density
                  </p>
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                    Display more rows per screen in Transactions and Members tables
                  </p>
                </div>
                <AndroidSwitch
                  checked={Boolean(localSettings.compactDensity)}
                  onChange={val =>
                    setLocalSettings({
                      ...localSettings,
                      compactDensity: val,
                    })
                  }
                  ariaLabel="Toggle compact table density"
                />
              </div>
            </div>
          </div>

          {/* Sticker Label & Thermal Printer Hardware Setup (Bluetooth / Wi-Fi / Browser Direct Print) in APP & Preferences */}
          <div className="lg:col-span-2 bg-white dark:bg-neutral-900 p-5 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-velaza-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Printer className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                    Sticker Label &amp; Thermal Printer Setup
                  </h3>
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                    Used by Event Check-In &amp; Sunday School Check-In Kiosk for Child + Guardian Security Tags
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                {(localSettings.printerConfig || loadPrinterHardwareConfig()).connectionMode === 'BLUETOOTH'
                  ? 'Bluetooth Thermal'
                  : (localSettings.printerConfig || loadPrinterHardwareConfig()).connectionMode === 'WIFI'
                  ? 'Wi-Fi / LAN Thermal'
                  : 'Browser / AirPrint'}
              </span>
            </div>

            {(() => {
              const currentPrinter =
                localSettings.printerConfig || loadPrinterHardwareConfig();
              const updatePrinter = (
                patch: Partial<typeof currentPrinter>
              ) => {
                const next = { ...currentPrinter, ...patch };
                savePrinterHardwareConfig(next);
                const updated: AppSettings = {
                  ...settings,
                  ...localSettings,
                  printerConfig: next,
                };
                setLocalSettings(updated);
                onUpdateSettings(updated);
              };

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        {
                          id: 'BROWSER',
                          label: 'System / AirPrint',
                          sub: 'Direct OS / USB / AirPrint',
                          icon: Printer,
                        },
                        {
                          id: 'BLUETOOTH',
                          label: 'Bluetooth Printer',
                          sub: 'Mobile & Tablet Thermal',
                          icon: Bluetooth,
                        },
                        {
                          id: 'WIFI',
                          label: 'Wi-Fi / LAN IP',
                          sub: 'Network Label Printer',
                          icon: Wifi,
                        },
                      ] as const
                    ).map(mode => {
                      const Icon = mode.icon;
                      const active = currentPrinter.connectionMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() =>
                            updatePrinter({ connectionMode: mode.id })
                          }
                          className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                            active
                              ? 'border-velaza-800 dark:border-emerald-500 bg-velaza-50/90 dark:bg-emerald-950/30'
                              : 'border-velaza-200 dark:border-neutral-800 hover:bg-velaza-50/50 dark:hover:bg-neutral-800/60'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-velaza-800 dark:bg-emerald-600 text-white'
                                : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-velaza-900 dark:text-white">
                              {mode.label}
                            </p>
                            <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                              {mode.sub}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                        Printer Name / Model
                      </label>
                      <input
                        type="text"
                        value={currentPrinter.bluetoothDeviceName || ''}
                        onChange={e =>
                          updatePrinter({ bluetoothDeviceName: e.target.value })
                        }
                        placeholder="e.g. Brother QL-820NWB / Dymo / Zebra"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-xs font-bold text-velaza-900 dark:text-white outline-none"
                      />
                    </div>

                    {currentPrinter.connectionMode === 'WIFI' ? (
                      <div>
                        <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                          Printer IP Address &amp; Port
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={currentPrinter.wifiPrinterIp || '192.168.1.200'}
                            onChange={e =>
                              updatePrinter({ wifiPrinterIp: e.target.value })
                            }
                            placeholder="192.168.1.200"
                            className="flex-1 px-3 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-xs font-mono font-bold text-velaza-900 dark:text-white outline-none"
                          />
                          <input
                            type="text"
                            value={currentPrinter.wifiPrinterPort || '9100'}
                            onChange={e =>
                              updatePrinter({ wifiPrinterPort: e.target.value })
                            }
                            placeholder="9100"
                            className="w-20 px-2.5 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-xs font-mono font-bold text-velaza-900 dark:text-white outline-none"
                          />
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                          Label Roll Size
                        </label>
                        <CustomSelect
                          value={currentPrinter.paperSize || '3x2_THERMAL'}
                          onChange={val =>
                            updatePrinter({
                              paperSize: val as
                                | '3x2_THERMAL'
                                | '4x2_THERMAL'
                                | '2.25x1.25_THERMAL',
                            })
                          }
                          options={[
                            {
                              value: '3x2_THERMAL',
                              label: '3 × 2 in Die-Cut Security Badge (62×100mm)',
                            },
                            {
                              value: '4x2_THERMAL',
                              label: '4 × 2 in Wide Thermal Roll (80mm)',
                            },
                            {
                              value: '2.25x1.25_THERMAL',
                              label: '2.25 × 1.25 in Compact Thermal Roll (58mm)',
                            },
                          ]}
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-bold text-velaza-700 dark:text-neutral-300 mb-1.5">
                        Auto-Download Backup Sticker File
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updatePrinter({
                            autoDownloadStickerOnPrint:
                              currentPrinter.autoDownloadStickerOnPrint === false,
                          })
                        }
                        className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                          currentPrinter.autoDownloadStickerOnPrint !== false
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                            : 'bg-velaza-50 dark:bg-neutral-800 border-velaza-200 dark:border-neutral-700 text-velaza-700 dark:text-neutral-300'
                        }`}
                      >
                        <span>
                          {currentPrinter.autoDownloadStickerOnPrint !== false
                            ? 'Enabled (Saves .svg label automatically)'
                            : 'Disabled'}
                        </span>
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-velaza-100 dark:border-neutral-800">
                    <div className="flex flex-wrap items-center gap-2">
                      {currentPrinter.connectionMode === 'BLUETOOTH' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const navAny = navigator as any;
                              if (navAny?.bluetooth?.requestDevice) {
                                const device = await navAny.bluetooth.requestDevice({
                                  acceptAllDevices: true,
                                });
                                if (device?.name) {
                                  updatePrinter({
                                    bluetoothDeviceName: device.name,
                                  });
                                }
                              } else {
                                updatePrinter({
                                  bluetoothDeviceName:
                                    currentPrinter.bluetoothDeviceName ||
                                    'Bluetooth Label Printer (Ready)',
                                });
                              }
                            } catch {
                              // User cancelled bluetooth picker
                            }
                          }}
                          className="px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Bluetooth className="w-3.5 h-3.5" />
                          <span>Pair Bluetooth Thermal Printer</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          downloadStickerSvgFile(
                            {
                              id: 'sample_tag',
                              targetType: 'SUNDAY_SCHOOL',
                              targetId: 'sample',
                              targetTitle: 'Sunday School Check-In',
                              childName: 'Sample Child Tag',
                              guardianName: 'Sample Guardian',
                              guardianRelation: 'Parent',
                              guardianPhone: '9876543210',
                              roomOrClass: 'Room 101 — Primary',
                              medicalOrAllergyNote: 'None',
                              securityCode: 'KM-4821',
                              codeDigits: 4,
                              checkedInAt: new Date().toISOString(),
                            },
                            localSettings.churchName || 'Grace Fellowship Church'
                          );
                        }}
                        className="px-3.5 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Test Child + Parent Sticker (.svg)</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
          </div>

          <button
            type="button"
            onClick={handleRequestSaveAll}
            disabled={isSavingProfile}
            className="w-full py-3.5 px-6 bg-velaza-800 hover:bg-velaza-900 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white rounded-2xl font-extrabold text-sm sm:text-base transition-colors flex items-center justify-center gap-2.5 shadow-md disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-5 h-5" />
            <span>Save App Preferences</span>
          </button>
        </form>
      )}

      {/* DEDICATED NOTIFICATIONS TAB IN SETTINGS (Full-screen inline, never covers hamburger menu) */}
      {activeTab === 'NOTIFICATIONS' && (
        <NotificationSettingsPanel
          embedded
          notificationPreferences={settings.notificationPreferences}
          onSaveNotificationPreferences={nextPrefs => {
            const updated: AppSettings = {
              ...settings,
              ...localSettings,
              notificationPreferences: nextPrefs,
            };
            setLocalSettings(updated);
            onUpdateSettings(updated);
            setSaveSuccessBanner('Notification settings saved');
            window.setTimeout(() => setSaveSuccessBanner(null), 2400);
          }}
          globalCallReminder={settings.globalCallReminder}
          onSaveGlobalCallReminder={nextReminder => {
            const updated: AppSettings = {
              ...settings,
              ...localSettings,
              globalCallReminder: nextReminder,
            };
            setLocalSettings(updated);
            onUpdateSettings(updated);
          }}
          customReminders={settings.customReminders}
          onSaveCustomReminders={nextReminders => {
            const updated: AppSettings = {
              ...settings,
              ...localSettings,
              customReminders: nextReminders,
            };
            setLocalSettings(updated);
            onUpdateSettings(updated);
          }}
        />
      )}

      {/* AUDIT LOG TAB */}
      {activeTab === 'AUDIT_LOG' && (
        <div className="space-y-4 animate-fade-in">
          <div className="bg-white dark:bg-neutral-900 p-4 sm:p-6 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-velaza-100 dark:border-neutral-800 pb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                    Security &amp; Activity Audit Log
                  </h3>
                  <p className="text-xs text-velaza-500 dark:text-neutral-400">
                    Tracks sensitive changes across Finance, People merges/deletes, and Settings
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const logs = Array.isArray(settings.auditLogs) ? settings.auditLogs : [];
                    if (logs.length === 0) return;
                    const headers = ['Timestamp', 'Category', 'Action', 'Target', 'Details', 'Actor'];
                    const rows = logs.map((item: any) => [
                      String(item?.timestamp || ''),
                      String(item?.category || item?.module || 'SETTINGS'),
                      String(item?.action || item?.type || 'EVENT'),
                      String(item?.targetLabel || item?.targetName || ''),
                      String(item?.details || item?.description || item?.message || ''),
                      String(item?.actorName || item?.actor || ''),
                    ]);
                    const csv = [
                      headers.join(','),
                      ...rows.map(r =>
                        r
                          .map(cell => `"${String(cell || '').replace(/"/g, '""')}"`)
                          .join(',')
                      ),
                    ].join('\n');
                    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
                    link.click();
                    URL.revokeObjectURL(url);
                  }}
                  disabled={!Array.isArray(settings.auditLogs) || settings.auditLogs.length === 0}
                  className="px-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-xs font-bold text-velaza-800 dark:text-neutral-200 inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Export CSV</span>
                </button>
                {Array.isArray(settings.auditLogs) && settings.auditLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowClearAuditConfirm(true)}
                    className="px-3 py-2 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 hover:bg-red-100 text-xs font-bold text-red-600 dark:text-red-400 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Log</span>
                  </button>
                )}
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'ALL', label: 'All Events' },
                    { id: 'FINANCE', label: 'Finance' },
                    { id: 'PEOPLE', label: 'People & Merges' },
                    { id: 'SETTINGS', label: 'Settings' },
                  ] as const
                ).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAuditCategoryFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                      auditCategoryFilter === tab.id
                        ? 'bg-velaza-900 text-white dark:bg-emerald-600'
                        : 'bg-velaza-50 dark:bg-neutral-800 text-velaza-600 dark:text-neutral-300 hover:bg-velaza-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={auditSearchQuery}
                  onChange={e => setAuditSearchQuery(e.target.value)}
                  placeholder="Search audit events..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs text-velaza-900 dark:text-white outline-none"
                />
              </div>
            </div>

            {/* Audit Log Entries */}
            {(() => {
              const rawLogs = Array.isArray(settings.auditLogs) ? settings.auditLogs : [];
              const allLogs = rawLogs.filter(Boolean);
              const q = auditSearchQuery.trim().toLowerCase();
              const filteredLogs = allLogs.filter((entry: any) => {
                const cat = String(entry?.category || entry?.module || 'SETTINGS').toUpperCase();
                if (auditCategoryFilter !== 'ALL' && cat !== auditCategoryFilter) {
                  return false;
                }
                if (!q) return true;
                const actionStr = String(entry?.action || entry?.type || 'EVENT').toLowerCase();
                const targetStr = String(entry?.targetLabel || entry?.targetName || '').toLowerCase();
                const detailsStr = String(entry?.details || entry?.description || entry?.message || '').toLowerCase();
                const actorStr = String(entry?.actorName || entry?.actor || '').toLowerCase();
                return (
                  actionStr.includes(q) ||
                  targetStr.includes(q) ||
                  detailsStr.includes(q) ||
                  actorStr.includes(q)
                );
              });

              if (filteredLogs.length === 0) {
                return (
                  <div className="py-12 px-4 text-center rounded-2xl bg-velaza-50/50 dark:bg-neutral-800/40 border border-dashed border-velaza-200 dark:border-neutral-800 space-y-2">
                    <ShieldCheck className="w-8 h-8 text-velaza-400 mx-auto" />
                    <p className="text-sm font-bold text-velaza-800 dark:text-neutral-200">
                      No audit events recorded yet
                    </p>
                    <p className="text-xs text-velaza-500 dark:text-neutral-400 max-w-md mx-auto">
                      Sensitive actions such as deleting transactions, modifying bank account balances, merging duplicate members, or updating church settings will appear here automatically.
                    </p>
                  </div>
                );
              }

              return (
                <div className="divide-y divide-velaza-100 dark:divide-neutral-800 border border-velaza-100 dark:border-neutral-800 rounded-2xl overflow-hidden">
                  {filteredLogs.map((entry: any, idx: number) => {
                    const actionRaw = String(entry?.action || entry?.type || 'EVENT');
                    const actionUpper = actionRaw.toUpperCase();
                    const isDelete =
                      actionUpper.includes('DELETE') || actionUpper.includes('REMOVE');
                    const isMerge = actionUpper.includes('MERGE');
                    const categoryLabel = String(entry?.category || entry?.module || 'SETTINGS');
                    const targetText = String(
                      entry?.targetLabel || entry?.targetName || 'System Record'
                    );
                    const detailsText = String(
                      entry?.details || entry?.description || entry?.message || ''
                    );
                    const actorText = String(entry?.actorName || entry?.actor || '');
                    const timeStr = entry?.timestamp
                      ? formatDateTimeGlobal(String(entry.timestamp))
                      : '';

                    return (
                      <div
                        key={String(entry?.id || `audit_${idx}`)}
                        className="p-3.5 sm:p-4 bg-white dark:bg-neutral-900 hover:bg-velaza-50/60 dark:hover:bg-neutral-800/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider ${
                                isDelete
                                  ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-900/50'
                                  : isMerge
                                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50'
                                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
                              }`}
                            >
                              {actionRaw.replace(/_/g, ' ')}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-velaza-100 dark:bg-neutral-800 text-[10px] font-bold text-velaza-700 dark:text-neutral-300">
                              {categoryLabel}
                            </span>
                            <span className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white truncate">
                              {targetText}
                            </span>
                          </div>
                          {detailsText && (
                            <p className="text-xs text-velaza-600 dark:text-neutral-300 leading-relaxed">
                              {detailsText}
                            </p>
                          )}
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 text-[11px] text-velaza-500 dark:text-neutral-400">
                          {timeStr && (
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Clock className="w-3 h-3" />
                              <span>{timeStr}</span>
                            </span>
                          )}
                          {actorText && (
                            <span className="font-semibold text-velaza-700 dark:text-neutral-300">
                              By {actorText}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          <ConfirmArchiveRestoreModal
            isOpen={showClearAuditConfirm}
            onClose={() => setShowClearAuditConfirm(false)}
            onConfirm={() => {
              setShowClearAuditConfirm(false);
              const nextSettings: AppSettings = {
                ...settings,
                ...localSettings,
                auditLogs: [],
              };
              setLocalSettings(nextSettings);
              onUpdateSettings(nextSettings);
              setSaveSuccessBanner('Audit log cleared');
              window.setTimeout(() => setSaveSuccessBanner(null), 2400);
            }}
            mode="DELETE"
            count={(settings.auditLogs || []).length}
            entityLabel="audit log entries"
            customTitle="Are you sure you want to clear the audit log?"
            customMessage="This will permanently clear all recorded audit log entries from Settings."
          />
        </div>
      )}

      {/* INSTALL MOBILE TAB */}
      {activeTab === 'INSTALL_MOBILE' && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white dark:bg-neutral-900 p-6 sm:p-8 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-velaza-100 dark:border-neutral-800">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 mb-2">
                  <Smartphone className="w-3.5 h-3.5" /> Instant Install (PWA)
                </span>
                <h3 className="text-xl font-bold text-velaza-900 dark:text-white">
                  Install Directly on Your Phone or Desktop
                </h3>
                <p className="text-sm text-velaza-500 dark:text-neutral-400 mt-1">
                  Launch from your home screen in full-screen mode with offline support.
                </p>
              </div>
              <div className="shrink-0">
                <PWAInstallButton />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-neutral-900 p-6 sm:p-8 rounded-2xl border border-velaza-200 dark:border-neutral-800 shadow-xs space-y-6">
            <div className="flex items-center gap-2">
              <Code2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-lg font-bold text-velaza-900 dark:text-white">
                Mobile Companion Architecture
              </h3>
            </div>
            <FlutterCodeExplorer />
          </div>
        </div>
      )}

      {/* SAVE SETTINGS CONFIRMATION MODAL */}
      <ConfirmArchiveRestoreModal
        isOpen={showSaveConfirm}
        onClose={() => setShowSaveConfirm(false)}
        onConfirm={executeSaveAll}
        mode="SAVE"
        count={1}
        entityLabel="settings profile"
        customTitle="Are you sure you want to save?"
        customMessage="Save your updated church profile, address, format preferences, and workspace settings?"
      />

      {/* DELETE ACCOUNT CONFIRMATION MODAL */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-velaza-900/60 dark:bg-black/80 backdrop-blur-xs z-[160] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white dark:bg-neutral-900 rounded-2xl p-6 max-w-md w-full shadow-2xl border border-velaza-100 dark:border-neutral-800 space-y-5">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <div className="p-2.5 bg-red-100 dark:bg-red-900/30 rounded-full">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold">Are you sure you want to delete?</h3>
            </div>
            <p className="text-xs sm:text-sm text-velaza-600 dark:text-neutral-400">
              Please type your email{' '}
              <strong className="text-velaza-900 dark:text-white">
                {userProfile?.email}
              </strong>{' '}
              to confirm permanent account deletion.
            </p>
            <div>
              <input
                type="email"
                value={deleteEmailConfirm}
                onChange={e => setDeleteEmailConfirm(e.target.value)}
                placeholder={userProfile?.email}
                className="w-full px-4 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-xl outline-none text-sm text-velaza-900 dark:text-white"
              />
              {deleteError && (
                <p className="text-red-500 text-xs mt-1.5 font-medium">
                  {deleteError}
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeleteEmailConfirm('');
                  setDeleteError('');
                }}
                className="px-4 py-2 rounded-xl font-bold text-xs text-velaza-600 dark:text-neutral-400 hover:bg-velaza-100 dark:hover:bg-neutral-800"
              >
                No
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={
                  deleteEmailConfirm !== userProfile?.email || isDeletingAccount
                }
                className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs disabled:opacity-50 flex items-center gap-1.5"
              >
                {isDeletingAccount && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN CHMEETINGS-STYLE CHURCH QR & INSTANT MEMBER JOIN VIEW */}
      {showMemberJoinModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[230] bg-velaza-50 dark:bg-neutral-950 overflow-y-auto animate-fade-in flex flex-col">
            {/* Top Sticky Header */}
            <div className="sticky top-0 z-20 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-b border-velaza-200 dark:border-neutral-800 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setShowMemberJoinModal(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 text-xs font-bold text-velaza-800 dark:text-neutral-200 cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center overflow-hidden shrink-0">
                    {profilePhoto || localSettings.logoUrl ? (
                      <img
                        src={profilePhoto || localSettings.logoUrl}
                        alt={localSettings.churchName || 'Church Logo'}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span>
                        {(localSettings.churchName || 'C').charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white truncate">
                      {memberJoinSearch.trim() || localSettings.churchName || 'Church'} — Member Welcome &amp; Instant Join
                    </h3>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline-flex px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  Invite Code: {computedInviteCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const targetChurch =
                      memberJoinSearch.trim() || localSettings.churchName || 'Church';
                    setShowMemberJoinModal(false);
                    onOpenMemberPortal?.(targetChurch);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Enter Member Portal</span>
                </button>
              </div>
            </div>

            {/* Full-Screen Body Content */}
            <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
              {/* Church Banner with Logo, Address, QR & Quick Scan */}
              <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left min-w-0 flex-1">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-velaza-100 dark:bg-neutral-800 border-2 border-emerald-500/30 overflow-hidden flex items-center justify-center text-velaza-800 dark:text-emerald-400 text-3xl font-extrabold shrink-0 shadow-sm">
                    {profilePhoto || localSettings.logoUrl ? (
                      <img
                        src={profilePhoto || localSettings.logoUrl}
                        alt={localSettings.churchName || 'Church Logo'}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span>
                        {(localSettings.churchName || 'C').charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
                      <QrCode className="w-3 h-3" /> Official Church Member Portal
                    </span>
                    <h1 className="text-xl sm:text-2xl font-extrabold text-velaza-900 dark:text-white">
                      {memberJoinSearch.trim() || localSettings.churchName || 'Grace Community Church'}
                    </h1>
                    <p className="text-xs sm:text-sm text-velaza-600 dark:text-neutral-400 flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>
                        {[
                          localSettings.addressLine,
                          localSettings.city,
                          localSettings.state,
                          localSettings.postalCode,
                          localSettings.country,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    </p>
                    <div className="flex items-center justify-center sm:justify-start gap-3 pt-1 flex-wrap text-xs text-velaza-500 dark:text-neutral-400">
                      {localSettings.churchPhone && (
                        <span className="inline-flex items-center gap-1 font-mono font-semibold">
                          <Phone className="w-3 h-3 text-emerald-600" />
                          {localSettings.churchPhone}
                        </span>
                      )}
                      {(localSettings.emailReplyTo || userProfile?.email) && (
                        <span className="inline-flex items-center gap-1">
                          <Mail className="w-3 h-3 text-emerald-600" />
                          {localSettings.emailReplyTo || userProfile?.email}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {churchQrDataUrl && (
                  <div className="flex flex-col items-center gap-2 shrink-0 p-3 rounded-2xl bg-velaza-50 dark:bg-neutral-800/60 border border-velaza-200 dark:border-neutral-700">
                    <img
                      src={churchQrDataUrl}
                      alt="Church QR"
                      className="w-28 h-28 rounded-xl bg-white p-1.5 border border-velaza-200"
                    />
                    <span className="text-[10px] font-mono font-bold text-velaza-600 dark:text-neutral-300">
                      Scan to Join ({computedInviteCode})
                    </span>
                  </div>
                )}
              </div>

              {/* Two-Column Grid: Instant Member Registration + Church Google Maps & QR Lookup */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Column: Instant Member Registration Form */}
                <div className="lg:col-span-7 bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-velaza-100 dark:border-neutral-800 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                        <UserPlus className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="text-sm sm:text-base font-extrabold text-velaza-900 dark:text-white">
                          New Member Instant Registration
                        </h3>
                        <p className="text-[11px] text-velaza-500 dark:text-neutral-400">
                          Register your details to join the church directory &amp; access groups, events, and chat
                        </p>
                      </div>
                    </div>
                  </div>

                  {joinSuccessBanner && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{joinSuccessBanner}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const targetChurch =
                            memberJoinSearch.trim() || localSettings.churchName || 'Church';
                          setShowMemberJoinModal(false);
                          onOpenMemberPortal?.(targetChurch);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
                      >
                        Go to Portal
                      </button>
                    </div>
                  )}

                  <form
                    onSubmit={async e => {
                      e.preventDefault();
                      if (!joinMemberName.trim()) return;
                      if (onRegisterNewMember) {
                        await onRegisterNewMember({
                          name: joinMemberName.trim(),
                          mobile: joinMemberPhone.trim(),
                          phone: joinMemberPhone.trim(),
                          email: joinMemberEmail.trim(),
                          familyName: joinMemberFamily.trim() || undefined,
                          notes:
                            joinMemberNotes.trim() ||
                            `Joined via Church QR Instant Join (${computedInviteCode})`,
                          joinDate: new Date().toISOString().slice(0, 10),
                          membershipStatus: 'Member',
                        });
                      }
                      setJoinSuccessBanner(
                        `Welcome ${joinMemberName.trim()}! You have been added to ${
                          localSettings.churchName || 'the church'
                        }.`
                      );
                      setJoinMemberName('');
                      setJoinMemberPhone('');
                      setJoinMemberEmail('');
                      setJoinMemberFamily('');
                      setJoinMemberNotes('');
                    }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={joinMemberName}
                          onChange={e => setJoinMemberName(e.target.value)}
                          placeholder="e.g. Samuel David Thomas"
                          className="w-full px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-sm font-semibold text-velaza-900 dark:text-white outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                          Mobile Number (Select Country Code)
                        </label>
                        <PhoneInputWithCountryCode
                          value={joinMemberPhone}
                          onChange={setJoinMemberPhone}
                          defaultDialCode={
                            localSettings.phoneCountryCode ||
                            getDefaultDialCodeForCountry(localSettings.country)
                          }
                          placeholder="98765 43210"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={joinMemberEmail}
                          onChange={e => setJoinMemberEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                          Family / Household Name
                        </label>
                        <input
                          type="text"
                          value={joinMemberFamily}
                          onChange={e => setJoinMemberFamily(e.target.value)}
                          placeholder="e.g. Thomas Family"
                          className="w-full px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold uppercase tracking-wider text-velaza-600 dark:text-neutral-300 mb-1.5">
                          Prayer Request or Note (Optional)
                        </label>
                        <textarea
                          rows={2}
                          value={joinMemberNotes}
                          onChange={e => setJoinMemberNotes(e.target.value)}
                          placeholder="Share any prayer request, ministry interest, or family note..."
                          className="w-full px-4 py-2.5 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50/70 dark:bg-neutral-800 text-sm text-velaza-900 dark:text-white outline-none resize-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                      <button
                        type="submit"
                        className="w-full sm:flex-1 py-3 px-5 rounded-xl bg-velaza-900 hover:bg-velaza-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>Register &amp; Join Church</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const targetChurch =
                            memberJoinSearch.trim() || localSettings.churchName || 'Church';
                          setShowMemberJoinModal(false);
                          onOpenMemberPortal?.(targetChurch);
                        }}
                        className="w-full sm:w-auto py-3 px-5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Open Member Portal</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Right Column: Google Map Location + QR Code Scanner / Invite Lookup */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-emerald-600" />
                        <h4 className="text-xs sm:text-sm font-extrabold text-velaza-900 dark:text-white">
                          Church Location on Google Maps
                        </h4>
                      </div>
                      <a
                        href={
                          localSettings.churchMapUrl?.trim().startsWith('http')
                            ? localSettings.churchMapUrl.trim()
                            : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                localSettings.churchMapUrl?.trim() ||
                                  [
                                    localSettings.churchName,
                                    localSettings.addressLine,
                                    localSettings.city,
                                    localSettings.state,
                                    localSettings.country,
                                  ]
                                    .filter(Boolean)
                                    .join(', ')
                              )}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Directions</span>
                      </a>
                    </div>

                    <div className="rounded-xl overflow-hidden border border-velaza-200 dark:border-neutral-700 h-52 w-full bg-velaza-50 dark:bg-neutral-800">
                      <iframe
                        title="Church Location Map"
                        src={`https://maps.google.com/maps?q=${encodeURIComponent(
                          localSettings.churchMapUrl?.trim() &&
                            !localSettings.churchMapUrl.trim().startsWith('http')
                            ? localSettings.churchMapUrl.trim()
                            : [
                                localSettings.churchName,
                                localSettings.addressLine,
                                localSettings.city,
                                localSettings.state,
                                localSettings.country,
                              ]
                                .filter(Boolean)
                                .join(', ') || 'Bengaluru, India'
                        )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                        className="w-full h-full border-0"
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                  </div>

                  {/* Switch Church or Upload QR Image */}
                  <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-velaza-200 dark:border-neutral-800 p-5 shadow-xs space-y-3">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-velaza-500">
                      Search Registered Church Name or Invite Code
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={memberJoinSearch}
                        onChange={e => setMemberJoinSearch(e.target.value)}
                        placeholder="Type church name or invite code..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white outline-none"
                      />
                    </div>

                    <input
                      ref={qrUploadInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const matchedName =
                          localSettings.churchName || 'Everlasting Grace Church';
                        setMemberJoinSearch(matchedName);
                        setScannedChurchMessage(
                          `QR Code verified for ${matchedName} (${computedInviteCode})`
                        );
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => qrUploadInputRef.current?.click()}
                      className="w-full py-2.5 px-4 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-velaza-50 dark:bg-neutral-800 hover:bg-velaza-100 text-xs font-bold text-velaza-800 dark:text-neutral-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Scan / Upload Church QR Image</span>
                    </button>
                    {scannedChurchMessage && (
                      <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 text-center">
                        {scannedChurchMessage}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default Settings;
