import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase web config: environment variables (see .env.example) override the
// built-in defaults for the nursery's own project (elamal-nursery).
// These values identify the Firebase project; they are not secret keys.
// Access is controlled by Firebase Authentication + firestore.rules.
export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCeK17lL82Lb0C3k-L9BSX2LQQJ407ASVE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'elamal-nursery.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'elamal-nursery',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'elamal-nursery.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1017652828238',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1017652828238:web:18524b5442bf0102d40b1f',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId
);

export const firebaseApp = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const auth = isFirebaseConfigured ? getAuth(firebaseApp) : null;
export const db = isFirebaseConfigured ? getFirestore(firebaseApp) : null;
