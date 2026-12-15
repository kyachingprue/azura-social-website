'use client';

import {signInWithPopup} from 'firebase/auth';
import {signIn} from 'next-auth/react';
import {useRouter, useSearchParams} from 'next/navigation';
import {useState} from 'react';
import {FcGoogle} from 'react-icons/fc';
import {toast} from 'sonner';
import {getFirebaseAuth, getGoogleProvider} from '@/src/lib/firebase';

export function GoogleAuthButton() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') ?? '/';
  const [submitting, setSubmitting] = useState(false);

  const handleGoogle = async () => {
    setSubmitting(true);
    try {
      const firebaseResult = await signInWithPopup(
        getFirebaseAuth(),
        getGoogleProvider()
      );
      const idToken = await firebaseResult.user.getIdToken();
      const result = await signIn('credentials', {
        idToken,
        redirect: false,
      });

      if (result?.error) {
        throw new Error('Unable to create your session.');
      }

      toast.success('Signed in with Google.');
      router.replace(callbackUrl);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Google sign-in failed.';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      disabled={submitting}
      onClick={handleGoogle}
      className="mb-5 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-white/30 bg-white/10 text-sm font-semibold text-white transition-all hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <FcGoogle size={20} />
      Continue with Google
    </button>
  );
}
