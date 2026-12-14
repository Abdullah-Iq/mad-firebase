import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import { Platform } from 'react-native';

// Firebase Web App configuration loaded from .env (EXPO_PUBLIC_* variables
// are statically inlined by Expo/Metro at bundle time).
// Firestore Security Rules must protect database access.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim(),
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim(),
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim(),
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim(),
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim(),
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

export const firebaseApp: FirebaseApp | null = isFirebaseConfigured
  ? getApps().length
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

function createFirestoreInstance(app: FirebaseApp): Firestore {
  if (Platform.OS !== 'web') {
    // React Native / Expo Go does not reliably support WebChannel streaming;
    // forcing long-polling prevents "RPC 'Listen' stream transport errored"
    // and 10-second backend timeout errors.
    try {
      return initializeFirestore(app, {
        experimentalForceLongPolling: true,
      });
    } catch {
      // Fast Refresh / HMR may re-evaluate this module after Firestore has started.
      return getFirestore(app);
    }
  }
  return getFirestore(app);
}

// Firestore works in the Expo native app and on web.
export const db: Firestore | null = firebaseApp
  ? createFirestoreInstance(firebaseApp)
  : null;

// Firebase Analytics is a browser-only SDK. Skip it on native and during Node SSR.
export let analytics: import('firebase/analytics').Analytics | null = null;

if (firebaseApp && Platform.OS === 'web' && typeof window !== 'undefined') {
  import('firebase/analytics')
    .then(({ isSupported }) => isSupported())
    .then((supported) => {
      if (supported && firebaseApp) {
        return import('firebase/analytics').then(({ getAnalytics }) => {
          analytics = getAnalytics(firebaseApp);
        });
      }
      return undefined;
    })
    .catch((error) => {
      console.warn('Firebase Analytics is unavailable:', error);
    });
}
