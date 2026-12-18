import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore, setLogLevel } from "firebase/firestore";
import firebaseAppletConfig from "./firebase-applet-config.json";

// Helper to get env vars with Vite's import.meta.env
const getEnv = (key: string, fallback: string = '') => {
  // @ts-ignore
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
    // @ts-ignore
    return import.meta.env[key];
  }
  return fallback;
};

// Primary Church Fin Book Firebase project (Auth + Firestore data).
// Always prefer VITE_FIREBASE_* env config over OAuth-only applet config so
// Email/Password login and church Firestore data stay connected to church-fin-book.
const firebaseConfig = {
  apiKey: getEnv('VITE_FIREBASE_API_KEY', 'AIzaSyCR2GNmU31bzul8cQm-Bfls6Yn3OKLkMxU'),
  authDomain: getEnv('VITE_FIREBASE_AUTH_DOMAIN', 'church-fin-book.firebaseapp.com'),
  projectId: getEnv('VITE_FIREBASE_PROJECT_ID', 'church-fin-book'),
  storageBucket: getEnv('VITE_FIREBASE_STORAGE_BUCKET', 'church-fin-book.firebasestorage.app'),
  messagingSenderId: getEnv('VITE_FIREBASE_MESSAGING_SENDER_ID', '80333546761'),
  appId: getEnv('VITE_FIREBASE_APP_ID', '1:80333546761:web:8352bc638d45b17d599fd8'),
};

let app;
let auth: any;
let db: any;
let driveAuth: any;

try {
  // Prevent @firebase/firestore from logging transient WebChannel connection warnings as errors
  setLogLevel('silent');

  app = getApps().find(a => a.name === '[DEFAULT]') || initializeApp(firebaseConfig);
  auth = getAuth(app);

  try {
    db = initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
  } catch {
    db = getFirestore(app);
  }

  // Dedicated secondary Firebase App for Google Drive OAuth using the provisioned
  // OAuth project in firebase-applet-config.json so Drive sign-in never conflicts
  // with primary Church Fin Book Email/Password Auth or Firestore.
  if (firebaseAppletConfig?.apiKey && firebaseAppletConfig?.projectId) {
    const existingDriveApp = getApps().find(a => a.name === 'google-drive-oauth');
    const driveApp =
      existingDriveApp ||
      initializeApp(
        {
          apiKey: firebaseAppletConfig.apiKey,
          authDomain: firebaseAppletConfig.authDomain,
          projectId: firebaseAppletConfig.projectId,
          storageBucket: firebaseAppletConfig.storageBucket,
          messagingSenderId: firebaseAppletConfig.messagingSenderId,
          appId: firebaseAppletConfig.appId,
        },
        'google-drive-oauth'
      );
    driveAuth = getAuth(driveApp);
  } else {
    driveAuth = auth;
  }
} catch (error) {
  console.warn("Firebase initialization fallback:", error);
}

export { auth, db, driveAuth };