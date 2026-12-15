import {getFirebaseEnv} from '@/src/lib/env';

interface FirebaseLookupResponse {
  users?: Array<{
    localId: string;
    email?: string;
    displayName?: string;
    photoUrl?: string;
  }>;
}

export async function verifyFirebaseIdToken(idToken: string) {
  const firebase = getFirebaseEnv();
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
      firebase.NEXT_PUBLIC_FIREBASE_API_KEY
    )}`,
    {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({idToken}),
      cache: 'no-store',
    }
  );

  if (!response.ok) {
    throw new Error('Firebase authentication failed.');
  }

  const payload = (await response.json()) as FirebaseLookupResponse;
  const user = payload.users?.[0];
  if (!user?.email) {
    throw new Error('Firebase account does not have a verified email.');
  }

  return {
    firebaseUid: user.localId,
    email: user.email.toLowerCase(),
    name: user.displayName ?? user.email.split('@')[0],
    image: user.photoUrl,
  };
}
