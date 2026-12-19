import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore, setLogLevel } from "firebase/firestore";

interface FirebaseAppletConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

// Helper to get env vars with Vite's import.meta.env
const getEnv = (key: string, fallback: string = '') => {
  // @ts-ignore
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
    // @ts-ignore
    return import.meta.env[key];
  }
  return fallback;
};

// Optional local-only config file (gitignored so credentials are not synced to GitHub).
// Falls back cleanly to VITE_DRIVE_FIREBASE_* environment variables when absent.
const localAppletConfigModules = import.meta.glob<{ default?: FirebaseAppletConfig }>(
  './firebase-applet-config.json',
  { eager: true }
);
const localAppletConfig: FirebaseAppletConfig =
  Object.values(localAppletConfigModules)[0]?.default || {};

// Primary Church Fin Book Firebase project (Auth + Firestore data).
// Read API key exclusively from environment variables — never hardcode keys in source.
const firebaseConfig = {
  apiKey: getEnv('VITE_FIREBASE_API_KEY'),
  authDomain: getEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  projectId: getEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: getEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: getEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: getEnv('VITE_FIREBASE_APP_ID'),
};

const driveFirebaseConfig: FirebaseAppletConfig = {
  apiKey: getEnv('VITE_DRIVE_FIREBASE_API_KEY') || localAppletConfig.apiKey,
  authDomain: getEnv('VITE_DRIVE_FIREBASE_AUTH_DOMAIN') || localAppletConfig.authDomain,
  projectId: getEnv('VITE_DRIVE_FIREBASE_PROJECT_ID') || localAppletConfig.projectId,
  storageBucket: getEnv('VITE_DRIVE_FIREBASE_STORAGE_BUCKET') || localAppletConfig.storageBucket,
  messagingSenderId:
    getEnv('VITE_DRIVE_FIREBASE_MESSAGING_SENDER_ID') || localAppletConfig.messagingSenderId,
  appId: getEnv('VITE_DRIVE_FIREBASE_APP_ID') || localAppletConfig.appId,
};

let app;
let auth: any;
let db: any;
let driveAuth: any;

try {
  // Prevent @firebase/firestore from logging transient WebChannel connection warnings as errors
  setLogLevel('silent');

  if (firebaseConfig.apiKey && firebaseConfig.projectId) {
    app = getApps().find(a => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);
    auth = getAuth(app);

    try {
      db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
    } catch {
      db = getFirestore(app);
    }

    // Dedicated secondary Firebase App for Google Drive OAuth so Drive sign-in
    // never conflicts with primary Church Fin Book Email/Password Auth or Firestore.
    if (driveFirebaseConfig.apiKey && driveFirebaseConfig.projectId) {
      const existingDriveApp = getApps().find(a => a.name === 'google-drive-oauth');
      const driveApp =
        existingDriveApp ||
        initializeApp(
          {
            apiKey: driveFirebaseConfig.apiKey,
            authDomain: driveFirebaseConfig.authDomain,
            projectId: driveFirebaseConfig.projectId,
            storageBucket: driveFirebaseConfig.storageBucket,
            messagingSenderId: driveFirebaseConfig.messagingSenderId,
            appId: driveFirebaseConfig.appId,
          },
          'google-drive-oauth'
        );
      driveAuth = getAuth(driveApp);
    } else {
      driveAuth = auth;
    }
  } else {
    console.warn("Firebase environment variables are not configured. Set VITE_FIREBASE_* in .env.");
  }
} catch (error) {
  console.warn("Firebase initialization fallback:", error);
}

export { auth, db, driveAuth };