import {getApps, initializeApp} from 'firebase/app';
import {getAuth, GoogleAuthProvider} from 'firebase/auth';
import {getFirebaseEnv} from '@/src/lib/env';

function getFirebaseApp() {
  const firebaseEnv = getFirebaseEnv();
  return (
    getApps()[0] ??
    initializeApp({
      apiKey: firebaseEnv.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: firebaseEnv.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: firebaseEnv.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: firebaseEnv.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: firebaseEnv.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: firebaseEnv.NEXT_PUBLIC_FIREBASE_APP_ID,
    })
  );
}

export function getFirebaseAuth() {
  return getAuth(getFirebaseApp());
}

export function getGoogleProvider() {
  return new GoogleAuthProvider();
}
