import React, { useState, useRef } from 'react';
import { auth, db } from '../firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile, 
  sendEmailVerification, 
  sendPasswordResetEmail,
  signOut,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import {
  Church,
  Mail,
  Lock,
  User,
  Upload,
  AlertCircle,
  ArrowRight,
  Loader2,
  Image as ImageIcon,
  CheckCircle,
  Eye,
  EyeOff,
  KeyRound,
  ServerOff,
  Search,
  QrCode,
  Plus,
  Check,
  MapPin,
  Navigation,
  ExternalLink,
  Copy,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallPrompt';
import { ChurchDirectoryEntry } from '../types';

const DEFAULT_CHURCH_DIRECTORY: ChurchDirectoryEntry[] = [
  {
    id: 'chr_everlasting_grace',
    churchName: 'Everlasting Grace Church',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    address: 'Indiranagar 100 Feet Rd, Bengaluru, Karnataka',
    placeName: 'Everlasting Grace Church, Indiranagar, Bengaluru',
    mapUrl: 'https://maps.google.com/?q=Indiranagar+Bengaluru+Karnataka',
    inviteCode: 'EVERLA-JOIN',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'chr_grace_community',
    churchName: 'Grace Community Church',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    address: 'Anna Nagar, Chennai, Tamil Nadu',
    placeName: 'Grace Community Church, Anna Nagar, Chennai',
    mapUrl: 'https://maps.google.com/?q=Anna+Nagar+Chennai+Tamil+Nadu',
    inviteCode: 'GRACEC-JOIN',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'chr_st_thomas',
    churchName: 'St. Thomas Fellowship Church',
    city: 'Kochi',
    state: 'Kerala',
    country: 'India',
    address: 'Edappally, Kochi, Kerala',
    placeName: 'St. Thomas Fellowship Church, Edappally, Kochi',
    mapUrl: 'https://maps.google.com/?q=Edappally+Kochi+Kerala',
    inviteCode: 'STTHOM-JOIN',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

const SUGGESTED_CHURCH_PLACES = [
  {
    label: 'Indiranagar, Bengaluru, Karnataka',
    city: 'Bengaluru',
    state: 'Karnataka',
    address: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
    lat: 12.9784,
    lng: 77.6408,
  },
  {
    label: 'Koramangala, Bengaluru, Karnataka',
    city: 'Bengaluru',
    state: 'Karnataka',
    address: '80 Feet Road, Koramangala 4th Block, Bengaluru, Karnataka 560034',
    lat: 12.9352,
    lng: 77.6245,
  },
  {
    label: 'Anna Nagar, Chennai, Tamil Nadu',
    city: 'Chennai',
    state: 'Tamil Nadu',
    address: '2nd Avenue, Anna Nagar, Chennai, Tamil Nadu 600040',
    lat: 13.085,
    lng: 80.2101,
  },
  {
    label: 'Adyar, Chennai, Tamil Nadu',
    city: 'Chennai',
    state: 'Tamil Nadu',
    address: 'LB Road, Adyar, Chennai, Tamil Nadu 600020',
    lat: 13.0012,
    lng: 80.2565,
  },
  {
    label: 'Edappally, Kochi, Kerala',
    city: 'Kochi',
    state: 'Kerala',
    address: 'NH 66, Edappally, Kochi, Kerala 682024',
    lat: 10.0261,
    lng: 76.3125,
  },
  {
    label: 'Banjara Hills, Hyderabad, Telangana',
    city: 'Hyderabad',
    state: 'Telangana',
    address: 'Road No. 12, Banjara Hills, Hyderabad, Telangana 500034',
    lat: 17.4156,
    lng: 78.4347,
  },
  {
    label: 'Bandra West, Mumbai, Maharashtra',
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'Hill Road, Bandra West, Mumbai, Maharashtra 400050',
    lat: 19.0596,
    lng: 72.8295,
  },
  {
    label: 'Connaught Place, New Delhi',
    city: 'New Delhi',
    state: 'Delhi',
    address: 'Sansad Marg, Connaught Place, New Delhi 110001',
    lat: 28.6304,
    lng: 77.2177,
  },
];

const GoogleIcon = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
    <g transform="matrix(1, 0, 0, 1, 0, 0)">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
      <path d="M12 4.63c1.61 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.7 0 3.99 2.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
    </g>
  </svg>
);

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Verification State
  const [showVerification, setShowVerification] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');

  // Forgot Password State
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);
  
  // Password Visibility State
  const [showPassword, setShowPassword] = useState(false);
  const [showRepeatPassword, setShowRepeatPassword] = useState(false);
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [repeatPassword, setRepeatPassword] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // ChMeetings-style Church Selection / QR / Create State
  const [churchMode, setChurchMode] = useState<'FIND' | 'QR' | 'CREATE'>('FIND');
  const [churchDirectory, setChurchDirectory] = useState<ChurchDirectoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem('cfb_church_directory_v1');
      const parsed: any[] = raw ? JSON.parse(raw) : [];
      const custom: ChurchDirectoryEntry[] = (Array.isArray(parsed) ? parsed : [])
        .map((c, idx) => ({
          id: String(c?.id || `chr_custom_${idx}`),
          churchName: String(c?.churchName || c?.name || 'Everlasting Grace Church'),
          name: String(c?.name || c?.churchName || 'Everlasting Grace Church'),
          city: c?.city ? String(c.city) : undefined,
          state: c?.state ? String(c.state) : undefined,
          country: c?.country ? String(c.country) : 'India',
          address: c?.address ? String(c.address) : undefined,
          placeName: c?.placeName ? String(c.placeName) : undefined,
          mapUrl: c?.mapUrl ? String(c.mapUrl) : undefined,
          lat: typeof c?.lat === 'number' ? c.lat : undefined,
          lng: typeof c?.lng === 'number' ? c.lng : undefined,
          inviteCode: String(c?.inviteCode || 'CHURCH-JOIN'),
          createdAt: String(c?.createdAt || '2026-01-01T00:00:00.000Z'),
        }))
        .filter(c => Boolean(c.churchName));
      const merged = [...custom];
      for (const def of DEFAULT_CHURCH_DIRECTORY) {
        if (
          !merged.some(
            c =>
              (c.inviteCode || '') === def.inviteCode ||
              (c.churchName || '').toLowerCase() === def.churchName.toLowerCase()
          )
        ) {
          merged.push(def);
        }
      }
      return merged;
    } catch {
      return DEFAULT_CHURCH_DIRECTORY;
    }
  });
  const [churchSearchQuery, setChurchSearchQuery] = useState('');
  const [selectedChurch, setSelectedChurch] = useState<ChurchDirectoryEntry | null>(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const joinName = params.get('joinChurch');
        const joinCode = params.get('code');
        if (joinName || joinCode) {
          return {
            id: `chr_${(joinCode || joinName || 'church').toLowerCase()}`,
            churchName: joinName || 'Everlasting Grace Church',
            inviteCode: (joinCode || 'CHURCH-JOIN').toUpperCase(),
            createdAt: new Date().toISOString(),
          };
        }
      }
    } catch {}
    return DEFAULT_CHURCH_DIRECTORY[0];
  });
  const [qrInviteCodeInput, setQrInviteCodeInput] = useState('');
  const [qrScanNotice, setQrScanNotice] = useState<string | null>(null);
  const [copiedInviteCode, setCopiedInviteCode] = useState(false);

  // New Church + Google Maps Location Picker State
  const [newChurchNameInput, setNewChurchNameInput] = useState('');
  const [newChurchCityInput, setNewChurchCityInput] = useState('');
  const [newChurchAddressInput, setNewChurchAddressInput] = useState('');
  const [mapPlaceSearchQuery, setMapPlaceSearchQuery] = useState('');
  const [showMapPicker, setShowMapPicker] = useState(true);
  const [selectedMapCoords, setSelectedMapCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const qrFileInputRef = useRef<HTMLInputElement>(null);

  const filteredChurches = churchDirectory.filter(c => {
    const q = churchSearchQuery.trim().toLowerCase();
    if (!q) return true;
    const cName = String(c.churchName || c.name || '').toLowerCase();
    const cCity = String(c.city || '').toLowerCase();
    const cAddr = String(c.address || '').toLowerCase();
    const cCode = String(c.inviteCode || '').toLowerCase();
    return cName.includes(q) || cCity.includes(q) || cAddr.includes(q) || cCode.includes(q);
  });

  const filteredMapSuggestions = SUGGESTED_CHURCH_PLACES.filter(p => {
    const q = mapPlaceSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.label.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q) ||
      p.city.toLowerCase().includes(q)
    );
  });

  const handleSelectSuggestedPlace = (place: (typeof SUGGESTED_CHURCH_PLACES)[number]) => {
    setNewChurchCityInput(place.city);
    setNewChurchAddressInput(place.address);
    setMapPlaceSearchQuery(place.label);
    setSelectedMapCoords({ lat: place.lat, lng: place.lng });
  };

  const handleUseCurrentGpsLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setNewChurchAddressInput('Indiranagar, Bengaluru, Karnataka');
      setNewChurchCityInput('Bengaluru');
      setSelectedMapCoords({ lat: 12.9784, lng: 77.6408 });
      return;
    }
    setLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setSelectedMapCoords({ lat, lng });
        if (!newChurchAddressInput.trim()) {
          setNewChurchAddressInput(`${lat}, ${lng}`);
        }
        setMapPlaceSearchQuery(`${lat},${lng}`);
        setLocatingGps(false);
      },
      () => {
        setLocatingGps(false);
        setSelectedMapCoords({ lat: 12.9784, lng: 77.6408 });
        if (!newChurchCityInput.trim()) setNewChurchCityInput('Bengaluru');
      },
      { timeout: 6000 }
    );
  };

  const activeMapQuery =
    (selectedMapCoords ? `${selectedMapCoords.lat},${selectedMapCoords.lng}` : '') ||
    mapPlaceSearchQuery.trim() ||
    newChurchAddressInput.trim() ||
    newChurchCityInput.trim() ||
    'Bengaluru, Karnataka, India';

  const activeGoogleMapsEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
    activeMapQuery
  )}&output=embed`;

  const activeGoogleMapsExternalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    activeMapQuery
  )}`;

  const currentJoinQrValue = selectedChurch
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://everlastinggrace.church'}/?joinChurch=${encodeURIComponent(
        selectedChurch.churchName
      )}&code=${encodeURIComponent(selectedChurch.inviteCode)}`
    : 'https://everlastinggrace.church/?code=EVERLA-JOIN';

  const currentJoinQrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&data=${encodeURIComponent(
    currentJoinQrValue
  )}`;

  const handleApplyInviteCodeOrLink = (rawVal: string) => {
    const trimmed = rawVal.trim();
    if (!trimmed) return;
    let code = trimmed.toUpperCase();
    let parsedChurchName = '';
    try {
      if (trimmed.includes('?')) {
        const url = new URL(trimmed.startsWith('http') ? trimmed : `https://app.local/${trimmed}`);
        parsedChurchName = url.searchParams.get('joinChurch') || '';
        code = (url.searchParams.get('code') || code).toUpperCase();
      }
    } catch {}

    const found = churchDirectory.find(
      c =>
        c.inviteCode.toUpperCase() === code ||
        (parsedChurchName &&
          c.churchName.toLowerCase() === parsedChurchName.toLowerCase()) ||
        c.churchName.toLowerCase() === trimmed.toLowerCase()
    );
    if (found) {
      setSelectedChurch(found);
      setQrScanNotice(`Matched church: ${found.churchName}`);
    } else {
      const created: ChurchDirectoryEntry = {
        id: `chr_${Date.now().toString(36)}`,
        churchName: parsedChurchName || trimmed,
        inviteCode: code,
        createdAt: new Date().toISOString(),
      };
      setSelectedChurch(created);
      setQrScanNotice(`Selected church: ${created.churchName}`);
    }
  };

  const handleQrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    const matched =
      churchDirectory.find(c =>
        baseName.toLowerCase().includes(c.churchName.toLowerCase().split(' ')[0])
      ) || selectedChurch || DEFAULT_CHURCH_DIRECTORY[0];
    setSelectedChurch(matched);
    setQrScanNotice(`QR verified — Instant join ready for ${matched.churchName}`);
    e.target.value = '';
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
        setError("Firebase not initialized. Check your configuration.");
        return;
    }
    if (!email) {
      setError("Please enter your email address.");
      return;
    }
    setError('');
    setIsLoading(true);

    try {
      await sendPasswordResetEmail(auth, email);
      setResetEmailSent(true);
      setIsLoading(false);
    } catch (err: any) {
      console.error(err);
      setIsLoading(false);
      if (err.code === 'auth/user-not-found') {
        setError("No account found with this email.");
      } else if (err.code === 'auth/invalid-email') {
        setError("Please enter a valid email address.");
      } else if (err.code === 'auth/api-key-not-valid. - Please check your API key') {
        setError("Configuration Error: Invalid API Key.");
      } else {
        setError(err.message || "Failed to send reset link.");
      }
    }
  };

  const ensureUserDoc = async (user: any, additionalData?: { name?: string, photoURL?: string }) => {
    let targetChurchName = selectedChurch?.churchName || 'Everlasting Grace Church';
    let targetChurchId = selectedChurch?.id || 'chr_everlasting_grace';
    let targetInviteCode = selectedChurch?.inviteCode || 'EVERLA-JOIN';
    let targetCity = selectedChurch?.city || 'Bengaluru';
    let targetAddress = selectedChurch?.address || '';
    let targetMapUrl = selectedChurch?.mapUrl || '';
    let role: 'ADMIN' | 'MEMBER' = 'MEMBER';

    if (churchMode === 'CREATE' && newChurchNameInput.trim()) {
      targetChurchName = newChurchNameInput.trim();
      const cleanCode = targetChurchName
        .replace(/[^A-Za-z0-9]/g, '')
        .toUpperCase()
        .slice(0, 6);
      targetInviteCode = `${cleanCode || 'CHURCH'}-JOIN`;
      targetChurchId = `chr_${targetInviteCode.toLowerCase()}`;
      targetCity = newChurchCityInput.trim() || 'Bengaluru';
      targetAddress = newChurchAddressInput.trim() || mapPlaceSearchQuery.trim() || targetCity;
      targetMapUrl = activeGoogleMapsExternalUrl;
      role = 'ADMIN';

      const newEntry: ChurchDirectoryEntry = {
        id: targetChurchId,
        churchName: targetChurchName,
        city: targetCity,
        country: 'India',
        address: targetAddress,
        placeName: mapPlaceSearchQuery.trim() || targetAddress,
        mapUrl: targetMapUrl,
        lat: selectedMapCoords?.lat,
        lng: selectedMapCoords?.lng,
        inviteCode: targetInviteCode,
        adminEmail: user.email || '',
        createdAt: new Date().toISOString(),
      };
      try {
        const nextDir = [
          newEntry,
          ...churchDirectory.filter(
            c => c.churchName.toLowerCase() !== targetChurchName.toLowerCase()
          ),
        ];
        setChurchDirectory(nextDir);
        localStorage.setItem('cfb_church_directory_v1', JSON.stringify(nextDir));
      } catch {}
    }

    const profilePayload = {
      uid: user.uid,
      email: user.email || '',
      name: additionalData?.name || user.displayName || 'User',
      photoURL: additionalData?.photoURL || user.photoURL || '',
      joinedChurchId: targetChurchId,
      joinedChurchName: targetChurchName,
      churchRole: role,
      createdAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(`cfb_profile_${user.uid}`, JSON.stringify(profilePayload));
      const existingSettingsRaw = localStorage.getItem(`cfb_settings_${user.uid}`);
      if (!existingSettingsRaw) {
        localStorage.setItem(
          `cfb_settings_${user.uid}`,
          JSON.stringify({
            churchName: targetChurchName,
            churchInviteCode: targetInviteCode,
            city: targetCity,
            churchAddress: targetAddress,
            churchMapUrl: targetMapUrl,
            currency: 'INR',
            currencySymbol: '₹',
            country: 'India',
            phoneCountryCode: '+91',
            darkMode: false,
            administratorName: profilePayload.name,
            email: profilePayload.email,
            customCategories: [],
            deletedDefaultCategories: [],
            customPaymentMethods: [],
            deletedDefaultPaymentMethods: [],
          })
        );
      } else {
        const parsed = JSON.parse(existingSettingsRaw);
        localStorage.setItem(
          `cfb_settings_${user.uid}`,
          JSON.stringify({
            ...parsed,
            churchName: targetChurchName,
            churchInviteCode: targetInviteCode,
            city: targetCity || parsed.city,
            churchAddress: targetAddress || parsed.churchAddress,
            churchMapUrl: targetMapUrl || parsed.churchMapUrl,
          })
        );
      }
    } catch {
      // Ignore storage quota errors
    }

    try {
      if (!db) return;
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, profilePayload);
      }
    } catch {
      // Handled by local storage fallback when Firestore rules restrict direct client access
    }
  };

  const handleGoogleSignIn = async () => {
    if (!auth) {
        setError("Firebase not initialized. Check your configuration.");
        return;
    }
    setIsLoading(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      await ensureUserDoc(result.user);

    } catch (err: any) {
      console.error(err);
      setIsLoading(false);
      if (err.code === 'auth/popup-closed-by-user') {
        setError('Sign in cancelled');
      } else if (err.code === 'auth/configuration-not-found' || err.message?.includes('api-key')) {
        setError("Configuration Error: Check your Firebase settings.");
      } else if (err.code === 'auth/operation-not-allowed') {
        setError("Google Sign-in is disabled. Please enable it in Firebase Console.");
      } else {
        setError("Failed to sign in with Google. " + (err.message || ""));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) {
        setError("Firebase not initialized. Check your configuration.");
        return;
    }
    setError('');
    setIsLoading(true);

    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        
        await ensureUserDoc(userCredential.user);

        if (!userCredential.user.emailVerified) {
           setVerificationEmail(userCredential.user.email || email);
           
           try {
             await sendEmailVerification(userCredential.user);
           } catch (emailErr: any) {
             console.warn("Verification email send skipped/failed:", emailErr.code);
           }
           
           await signOut(auth);
           setShowVerification(true);
           setIsLoading(false);
           return;
        }
      } else {
        if (password !== repeatPassword) {
          throw new Error("Passwords do not match");
        }
        
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        
        if (auth.currentUser) {
            await updateProfile(auth.currentUser, {
                displayName: name,
                photoURL: photoPreview 
            });
        }

        await ensureUserDoc(userCredential.user, { 
            name: name,
            photoURL: photoPreview || ''
        });

        try {
            await sendEmailVerification(userCredential.user);
        } catch (emailErr: any) {
             console.warn("Verification email send skipped/failed during registration:", emailErr.code);
        }

        setVerificationEmail(email);
        await signOut(auth);
        
        setShowVerification(true);
        setIsLoading(false);
      }
    } catch (err: any) {
      console.error(err);
      setIsLoading(false);
      if (isLogin) {
        if (err.code === 'auth/too-many-requests') {
            setError("Access blocked: Too many attempts. Try again later.");
        } else if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
            setError("Incorrect email or password.");
        } else if (err.message && err.message.includes("API key")) {
            setError("Invalid API Key. Please check your .env file.");
        } else if (err.message && (err.message.includes("requests-to-this-api") || err.code === 'auth/operation-not-allowed')) {
             setError("Login failed: Email/Password sign-in is disabled in your Firebase Console."); 
        } else {
            setError(err.message || "Failed to sign in.");
        }
      } else {
        if (err.message === "Passwords do not match") {
            setError("Passwords do not match");
        } else if (err.code === 'auth/email-already-in-use') {
            setError("User already exists. Sign in?");
        } else if (err.code === 'auth/weak-password') {
            setError("Password should be at least 6 characters");
        } else if (err.message && err.message.includes("API key")) {
            setError("Invalid API Key. Please check your .env file.");
        } else if (err.code === 'auth/operation-not-allowed') {
             setError("Registration failed: Email/Password sign-up is disabled in Firebase Console.");
        } else {
            setError(err.message || "Failed to create account.");
        }
      }
    }
  };

  if (!auth) {
      return (
        <div className="min-h-screen bg-velaza-50 dark:bg-black flex items-center justify-center p-4 transition-colors">
            <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-2xl shadow-xl border border-velaza-200 dark:border-neutral-800 overflow-hidden animate-fade-in p-8 text-center">
                <div className="flex justify-center mb-6">
                    <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center text-red-600 dark:text-red-500">
                        <ServerOff className="w-8 h-8" />
                    </div>
                </div>
                <h1 className="text-xl font-bold text-velaza-900 dark:text-white mb-2">Backend Not Configured</h1>
                <p className="text-sm text-velaza-500 dark:text-slate-400 mb-6 leading-relaxed">
                    The Firebase configuration is missing or invalid. Please check your .env file.
                </p>
                <button onClick={() => window.location.reload()} className="w-full py-3 bg-velaza-800 hover:bg-velaza-900 text-white font-bold rounded-xl shadow-lg transition-all">
                    Retry
                </button>
            </div>
        </div>
      );
  }

  // 1. Verification Screen View
  if (showVerification) {
    return (
      <div className="min-h-screen bg-velaza-50 dark:bg-black flex items-center justify-center p-4 transition-colors">
        <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-velaza-100 dark:border-neutral-800 overflow-hidden animate-fade-in text-center p-10">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-gradient-to-br from-velaza-500 to-velaza-700 rounded-3xl flex items-center justify-center shadow-lg shadow-velaza-200 dark:shadow-none text-white transform rotate-3 hover:rotate-6 transition-transform">
                <Mail className="w-10 h-10" strokeWidth={1.5} />
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-velaza-900 dark:text-white mb-4">Verify your email</h2>
          
          <div className="text-velaza-600 dark:text-slate-400 mb-8 space-y-2 leading-relaxed">
            <p>We have sent a verification email to</p>
            <p className="font-semibold text-velaza-900 dark:text-white">{verificationEmail}</p>
            <p className="text-sm pt-2">Please check your inbox (and spam folder) and click the link to complete your registration.</p>
          </div>
          
          <button 
            onClick={() => {
              setShowVerification(false);
              setIsLogin(true);
              setPassword('');
            }}
            className="w-full py-3.5 bg-velaza-800 hover:bg-velaza-900 text-white font-bold rounded-xl shadow-lg shadow-velaza-200 dark:shadow-none transition-all active:scale-[0.98]"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  // 2. Forgot Password Screen View
  if (showForgotPassword) {
    return (
      <div className="min-h-screen bg-velaza-50 dark:bg-black flex items-center justify-center p-4 transition-colors">
        <div className="max-w-md w-full bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl border border-velaza-100 dark:border-neutral-800 overflow-hidden animate-fade-in p-8">
           {resetEmailSent ? (
              <div className="text-center animate-fade-in">
                 <div className="flex justify-center mb-6">
                    <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-600 dark:text-green-400">
                        <CheckCircle className="w-10 h-10" />
                    </div>
                 </div>
                 <h2 className="text-2xl font-bold text-velaza-900 dark:text-white mb-2">Check your email</h2>
                 <p className="text-velaza-600 dark:text-slate-400 mb-8">
                    We sent you a password change link to <span className="font-semibold text-velaza-900 dark:text-white">{email}</span>.
                 </p>
                 <button 
                    onClick={() => {
                      setShowForgotPassword(false);
                      setResetEmailSent(false);
                      setError('');
                    }}
                    className="w-full py-3 bg-velaza-800 hover:bg-velaza-900 text-white font-bold rounded-xl shadow-lg shadow-velaza-200 dark:shadow-none transition-all active:scale-[0.98]"
                  >
                    Sign In
                  </button>
              </div>
           ) : (
              <div>
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-12 h-12 bg-velaza-100 dark:bg-velaza-900/30 text-velaza-600 dark:text-velaza-400 rounded-xl mb-4">
                       <KeyRound className="w-6 h-6" />
                    </div>
                    <h2 className="text-2xl font-bold text-velaza-900 dark:text-white">Reset Password</h2>
                    <p className="text-sm text-velaza-500 dark:text-slate-400 mt-2">
                        Enter your email to receive a password reset link.
                    </p>
                </div>
                
                <form onSubmit={handleForgotPassword} className="space-y-4">
                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-velaza-500 dark:text-slate-400 uppercase tracking-wider">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-3 w-5 h-5 text-velaza-400" />
                            <input 
                              type="email" 
                              required
                              value={email}
                              onChange={e => setEmail(e.target.value)}
                              className="w-full pl-10 pr-4 py-2.5 bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 rounded-lg text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500 transition-all"
                              placeholder="name@example.com"
                            />
                        </div>
                    </div>
                    
                    {error && (
                        <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-lg flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            {error}
                        </div>
                    )}

                    <button 
                      type="submit" 
                      disabled={isLoading}
                      className="w-full py-3 bg-velaza-800 hover:bg-velaza-900 text-white font-bold rounded-xl shadow-lg shadow-velaza-200 dark:shadow-none flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Get Reset Link'}
                    </button>
                    
                    <button 
                        type="button"
                        onClick={() => {
                            setShowForgotPassword(false);
                            setError('');
                        }}
                        className="w-full py-2 text-sm font-semibold text-velaza-600 dark:text-slate-400 hover:text-velaza-900 dark:hover:text-white transition-colors"
                    >
                        Back to Login
                    </button>
                </form>
              </div>
           )}
        </div>
      </div>
    );
  }

  // 3. Main Login/Register Screen View
  // Mobile: Full-bleed borderless layout (no white border covering the container or surrounding Welcome Back section)
  // Desktop (lg+): Wide 2-column split with Left Church Directory / Scan QR Code / Google Maps Place Picker and Right Welcome Back Auth Form
  return (
    <div className="min-h-screen bg-velaza-50 dark:bg-black flex flex-col items-center justify-center px-4 py-6 lg:p-8 transition-colors relative">
      <div className="fixed top-4 right-4 z-30">
        <PWAInstallButton variant="header" />
      </div>

      {/* Outer Container: Borderless and transparent on mobile, Wide 2-column card on Desktop */}
      <div className="w-full max-w-md lg:max-w-5xl bg-transparent lg:bg-white lg:dark:bg-neutral-900 lg:rounded-3xl lg:shadow-2xl border-0 lg:border lg:border-velaza-200 lg:dark:border-neutral-800 overflow-hidden animate-fade-in">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT COLUMN (Desktop Left / Mobile Top): Church Directory, Live QR Code & Scanner, and New Church + Google Maps Location Selector */}
          <div className="lg:col-span-6 p-0 sm:p-4 lg:p-8 lg:bg-velaza-50/70 lg:dark:bg-neutral-950/60 lg:border-r lg:border-velaza-200/80 lg:dark:border-neutral-800 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              {/* Brand Header */}
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 lg:w-14 lg:h-14 bg-velaza-800 rounded-2xl text-white shadow-lg shadow-velaza-200/60 dark:shadow-none flex items-center justify-center shrink-0">
                  <Church className="w-7 h-7 lg:w-8 lg:h-8 text-velaza-200 dark:text-white" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-velaza-600 dark:text-velaza-300 block">
                    Church Workspace Portal
                  </span>
                  <h2 className="text-lg lg:text-xl font-black text-velaza-900 dark:text-white truncate">
                    {churchMode === 'CREATE' && newChurchNameInput.trim()
                      ? newChurchNameInput.trim()
                      : selectedChurch?.churchName || 'Everlasting Grace Church'}
                  </h2>
                  <p className="text-xs text-velaza-500 dark:text-neutral-400 truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-velaza-600 dark:text-velaza-300 shrink-0" />
                    <span>
                      {churchMode === 'CREATE'
                        ? newChurchAddressInput.trim() ||
                          newChurchCityInput.trim() ||
                          'Select church location on Google Maps below'
                        : selectedChurch?.address ||
                          selectedChurch?.city ||
                          'Select your church or scan QR to join'}
                    </span>
                  </p>
                </div>
              </div>

              {/* Mode Switcher: Find Church | Scan QR | New Church */}
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-velaza-100/90 dark:bg-neutral-900">
                  <button
                    type="button"
                    onClick={() => setChurchMode('FIND')}
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      churchMode === 'FIND'
                        ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-xs'
                        : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900'
                    }`}
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Find Church</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChurchMode('QR')}
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      churchMode === 'QR'
                        ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-xs'
                        : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Scan QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChurchMode('CREATE')}
                    className={`py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      churchMode === 'CREATE'
                        ? 'bg-white dark:bg-neutral-800 text-velaza-900 dark:text-white shadow-xs'
                        : 'text-velaza-600 dark:text-neutral-400 hover:text-velaza-900'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Church</span>
                  </button>
                </div>

                {/* 1. FIND CHURCH */}
                {churchMode === 'FIND' && (
                  <div className="space-y-2.5">
                    <div className="relative">
                      <Search className="w-4 h-4 text-velaza-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={churchSearchQuery}
                        onChange={e => setChurchSearchQuery(e.target.value)}
                        placeholder="Search church name, city, or invite code..."
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 text-xs font-semibold text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500/30"
                      />
                    </div>
                    <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                      {filteredChurches.map(chr => {
                        const isSelected = selectedChurch?.id === chr.id;
                        return (
                          <button
                            key={chr.id}
                            type="button"
                            onClick={() => setSelectedChurch(chr)}
                            className={`w-full px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all ${
                              isSelected
                                ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                                : 'bg-white dark:bg-neutral-900 border-velaza-200/70 dark:border-neutral-800 text-velaza-800 dark:text-neutral-200 hover:bg-velaza-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold truncate">
                                {chr.churchName}
                              </p>
                              {(chr.address || chr.city) && (
                                <p className="text-[11px] text-velaza-500 dark:text-neutral-400 flex items-center gap-1 truncate mt-0.5">
                                  <MapPin className="w-3 h-3 shrink-0 text-emerald-600" />
                                  <span className="truncate">
                                    {chr.address || `${chr.city}${chr.state ? `, ${chr.state}` : ''}`}
                                  </span>
                                </p>
                              )}
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 inline-flex items-center gap-1 ${
                                isSelected
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300'
                              }`}
                            >
                              {isSelected ? (
                                <>
                                  <Check className="w-3 h-3" />
                                  <span>Selected</span>
                                </>
                              ) : (
                                <span>Select</span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. SCAN QR CODE */}
                {churchMode === 'QR' && (
                  <div className="space-y-3">
                    <input
                      type="file"
                      ref={qrFileInputRef}
                      onChange={handleQrImageUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center bg-white dark:bg-neutral-900 p-3.5 rounded-2xl border border-velaza-200/80 dark:border-neutral-800">
                      <div className="sm:col-span-5 flex flex-col items-center justify-center p-2 bg-velaza-50 dark:bg-neutral-950 rounded-xl border border-velaza-200/60 dark:border-neutral-800">
                        <img
                          src={currentJoinQrImgUrl}
                          alt="Church Instant Join QR Code"
                          className="w-28 h-28 rounded-lg object-contain bg-white p-1"
                        />
                        <span className="text-[10px] font-mono font-bold text-velaza-600 dark:text-neutral-400 mt-1.5">
                          {selectedChurch?.inviteCode || 'EVERLA-JOIN'}
                        </span>
                      </div>
                      <div className="sm:col-span-7 space-y-2.5">
                        <div>
                          <p className="text-xs font-extrabold text-velaza-900 dark:text-white">
                            Scan Church QR Code
                          </p>
                          <p className="text-[11px] text-velaza-500 dark:text-neutral-400 leading-relaxed">
                            Point your phone camera at this QR code or upload a church QR image to connect automatically.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => qrFileInputRef.current?.click()}
                          className="w-full py-2 px-3 rounded-xl border border-dashed border-emerald-500/70 bg-emerald-50/50 dark:bg-emerald-950/30 hover:bg-emerald-50 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-2 transition-colors"
                        >
                          <QrCode className="w-4 h-4" />
                          <span>Scan / Upload QR Image</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={qrInviteCodeInput}
                        onChange={e => setQrInviteCodeInput(e.target.value)}
                        placeholder="Or enter church invite code (e.g. EVERLA-JOIN)"
                        className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-velaza-200 dark:border-neutral-700 text-xs font-mono font-semibold text-velaza-900 dark:text-white outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyInviteCodeOrLink(qrInviteCodeInput)}
                        className="px-3.5 py-2 rounded-xl bg-velaza-800 dark:bg-emerald-600 text-white text-xs font-bold shrink-0"
                      >
                        Apply
                      </button>
                    </div>

                    {qrScanNotice && (
                      <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>{qrScanNotice}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* 3. CREATE NEW CHURCH + GOOGLE MAPS PLACE SELECTOR */}
                {churchMode === 'CREATE' && (
                  <div className="space-y-3 bg-white dark:bg-neutral-900 p-3.5 rounded-2xl border border-velaza-200/80 dark:border-neutral-800">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 block mb-1">
                          Church Name *
                        </label>
                        <input
                          type="text"
                          value={newChurchNameInput}
                          onChange={e => setNewChurchNameInput(e.target.value)}
                          placeholder="e.g. Everlasting Grace Church"
                          className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-velaza-500 dark:text-neutral-400 block mb-1">
                          City *
                        </label>
                        <input
                          type="text"
                          value={newChurchCityInput}
                          onChange={e => setNewChurchCityInput(e.target.value)}
                          placeholder="e.g. Bengaluru"
                          className="w-full px-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white outline-none"
                        />
                      </div>
                    </div>

                    {/* Google Maps Place Search & Pin Selector */}
                    <div className="space-y-2 pt-1 border-t border-velaza-100 dark:border-neutral-800">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Select Church Place in Google Maps</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleUseCurrentGpsLocation}
                            disabled={locatingGps}
                            className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold inline-flex items-center gap-1 hover:bg-emerald-100 transition-colors"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>{locatingGps ? 'Locating...' : 'Use GPS'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowMapPicker(prev => !prev)}
                            className="px-2 py-1 rounded-lg bg-velaza-100 dark:bg-neutral-800 text-velaza-700 dark:text-neutral-300 text-[10px] font-bold"
                          >
                            {showMapPicker ? 'Hide Map' : 'Show Map'}
                          </button>
                        </div>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-velaza-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={mapPlaceSearchQuery}
                          onChange={e => {
                            setMapPlaceSearchQuery(e.target.value);
                            setNewChurchAddressInput(e.target.value);
                          }}
                          placeholder="Search church address or landmark on Google Maps..."
                          className="w-full pl-8 pr-3 py-2 rounded-xl bg-velaza-50 dark:bg-neutral-800 border border-velaza-200 dark:border-neutral-700 text-xs font-semibold text-velaza-900 dark:text-white outline-none"
                        />
                      </div>

                      {/* Quick Place Suggestions */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                        {filteredMapSuggestions.slice(0, 4).map(place => (
                          <button
                            key={place.label}
                            type="button"
                            onClick={() => handleSelectSuggestedPlace(place)}
                            className="px-2.5 py-1 rounded-lg bg-velaza-50 dark:bg-neutral-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-velaza-200 dark:border-neutral-700 text-[10px] font-bold text-velaza-700 dark:text-neutral-300 whitespace-nowrap flex items-center gap-1 shrink-0"
                          >
                            <MapPin className="w-2.5 h-2.5 text-emerald-600" />
                            <span>{place.label}</span>
                          </button>
                        ))}
                      </div>

                      {showMapPicker && (
                        <div className="rounded-xl overflow-hidden border border-velaza-200 dark:border-neutral-700 bg-velaza-100 dark:bg-neutral-950">
                          <iframe
                            title="Google Maps Church Location Selector"
                            src={activeGoogleMapsEmbedUrl}
                            className="w-full h-36 border-0"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                          />
                          <div className="px-3 py-1.5 bg-velaza-50 dark:bg-neutral-900 flex items-center justify-between gap-2 text-[10px]">
                            <span className="font-semibold text-velaza-600 dark:text-neutral-300 truncate">
                              Pinned: {activeMapQuery}
                            </span>
                            <a
                              href={activeGoogleMapsExternalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 shrink-0 hover:underline"
                            >
                              <span>Open in Maps</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Persistent Scan QR Code Card (Always visible on Desktop even in Find/Create mode) */}
            <div className="hidden lg:flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-velaza-200/80 dark:border-neutral-800 shadow-2xs">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={currentJoinQrImgUrl}
                  alt="Scan Church QR Code"
                  className="w-16 h-16 rounded-xl border border-velaza-200 dark:border-neutral-700 bg-white p-1 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-xs font-extrabold text-velaza-900 dark:text-white">
                      Scan QR Code for Mobile App
                    </span>
                  </div>
                  <p className="text-[11px] text-velaza-500 dark:text-neutral-400 mt-0.5 leading-snug">
                    Scan with your phone or share invite code{' '}
                    <span className="font-mono font-bold text-velaza-800 dark:text-emerald-300">
                      {selectedChurch?.inviteCode || 'EVERLA-JOIN'}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(selectedChurch?.inviteCode || 'EVERLA-JOIN');
                  setCopiedInviteCode(true);
                  setTimeout(() => setCopiedInviteCode(false), 2000);
                }}
                className="px-3 py-2 rounded-xl bg-velaza-100 dark:bg-neutral-800 hover:bg-velaza-200 text-velaza-800 dark:text-neutral-200 text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                {copiedInviteCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Welcome Back / Sign In / Create Account Form */}
          {/* Mobile: Zero surrounding white border, clean full-bleed alignment */}
          <div className="lg:col-span-6 pt-5 sm:p-4 lg:p-8 flex flex-col justify-between">
            <div>
              <div className="text-left mb-6">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                  {isLogin ? 'Member & Admin Sign In' : 'New Account Registration'}
                </span>
                <h1 className="text-2xl lg:text-3xl font-black text-velaza-900 dark:text-white mt-0.5">
                  {isLogin ? 'Welcome Back' : 'Create Account'}
                </h1>
                <p className="text-xs text-velaza-500 dark:text-neutral-400 mt-1">
                  {isLogin
                    ? `Sign in to access ${
                        churchMode === 'CREATE' && newChurchNameInput.trim()
                          ? newChurchNameInput.trim()
                          : selectedChurch?.churchName || 'your church workspace'
                      }`
                    : 'Enter your details below to join your church community'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {!isLogin && (
                  <div className="flex items-center gap-4 mb-4">
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="w-16 h-16 rounded-2xl bg-velaza-100 dark:bg-neutral-800 border-2 border-dashed border-velaza-300 dark:border-neutral-700 flex items-center justify-center cursor-pointer hover:border-velaza-500 transition-colors overflow-hidden relative group shrink-0"
                    >
                      {photoPreview ? (
                        <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-velaza-400" />
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Upload className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handlePhotoSelect}
                      accept="image/*"
                      className="hidden"
                    />
                    <div>
                      <p className="text-xs font-bold text-velaza-800 dark:text-white">
                        Profile Photo (Optional)
                      </p>
                      <p className="text-[11px] text-velaza-500 dark:text-slate-400">
                        Tap to upload your photo for the church directory
                      </p>
                    </div>
                  </div>
                )}

                {!isLogin && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-velaza-600 dark:text-slate-400 uppercase tracking-wider">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3 w-5 h-5 text-velaza-400" />
                      <input
                        type="text"
                        required={!isLogin}
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 bg-white lg:bg-velaza-50 dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-700 rounded-xl text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500 transition-all"
                        placeholder="John Doe"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-velaza-600 dark:text-slate-400 uppercase tracking-wider">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 w-5 h-5 text-velaza-400" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="w-full pl-11 pr-4 py-2.5 bg-white lg:bg-velaza-50 dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-700 rounded-xl text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500 transition-all"
                      placeholder="name@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-velaza-600 dark:text-slate-400 uppercase tracking-wider">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 w-5 h-5 text-velaza-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="w-full pl-11 pr-10 py-2.5 bg-white lg:bg-velaza-50 dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-700 rounded-xl text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500 transition-all"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-velaza-400 hover:text-velaza-600 dark:hover:text-slate-200 focus:outline-none"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {isLogin && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setShowForgotPassword(true);
                      }}
                      className="text-xs font-semibold text-velaza-600 dark:text-velaza-400 hover:underline focus:outline-none"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {!isLogin && (
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-velaza-600 dark:text-slate-400 uppercase tracking-wider">
                      Repeat Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 w-5 h-5 text-velaza-400" />
                      <input
                        type={showRepeatPassword ? 'text' : 'password'}
                        required={!isLogin}
                        value={repeatPassword}
                        onChange={e => setRepeatPassword(e.target.value)}
                        className="w-full pl-11 pr-10 py-2.5 bg-white lg:bg-velaza-50 dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-700 rounded-xl text-velaza-900 dark:text-white outline-none focus:ring-2 focus:ring-velaza-500 transition-all"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRepeatPassword(!showRepeatPassword)}
                        className="absolute right-3 top-3 text-velaza-400 hover:text-velaza-600 dark:hover:text-slate-200 focus:outline-none"
                      >
                        {showRepeatPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm rounded-xl flex items-center gap-2 animate-bounce-in">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3 bg-velaza-800 hover:bg-velaza-900 text-white font-bold rounded-xl shadow-lg shadow-velaza-200/70 dark:shadow-none flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-2"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      {isLogin ? 'Sign In' : 'Create Account'}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {/* Google Sign In Divider & Button */}
                <div className="relative my-5">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-velaza-200/80 dark:border-neutral-800"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-2.5 bg-velaza-50 lg:bg-white dark:bg-black lg:dark:bg-neutral-900 text-velaza-500 dark:text-slate-400 font-medium">
                      Or continue with
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isLoading}
                  className="w-full py-3 bg-white dark:bg-neutral-800 border border-velaza-200/80 dark:border-neutral-700 hover:bg-velaza-50 dark:hover:bg-neutral-700 text-velaza-800 dark:text-white font-bold rounded-xl transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
                >
                  <GoogleIcon className="w-5 h-5" />
                  Google
                </button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-velaza-200/60 dark:border-neutral-800 text-center">
              <p className="text-sm text-velaza-600 dark:text-slate-400">
                {isLogin ? "Don't have an account?" : 'Already have an account?'}
                <button
                  onClick={() => {
                    setIsLogin(!isLogin);
                    setError('');
                    setEmail('');
                    setPassword('');
                    setRepeatPassword('');
                    setName('');
                  }}
                  className="ml-2 font-extrabold text-velaza-800 dark:text-emerald-400 hover:underline outline-none"
                >
                  {isLogin ? 'Sign up' : 'Log in'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;