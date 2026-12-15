'use client';

import {zodResolver} from '@hookform/resolvers/zod';
import {signInWithPopup} from 'firebase/auth';
import {ArrowRight, CheckCircle2, LoaderCircle} from 'lucide-react';
import {signIn} from 'next-auth/react';
import {useRouter, useSearchParams} from 'next/navigation';
import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {toast} from 'sonner';
import {BrandMark} from '@/src/components/shared/BrandMark';
import {ThemeToggle} from '@/src/components/shared/ThemeToggle';
import {Button} from '@/src/components/ui/Button';
import {getFirebaseAuth, getGoogleProvider} from '@/src/lib/firebase';
import {
  credentialsSchema,
  registerSchema,
} from '@/src/lib/auth-schemas';
import {cn} from '@/src/lib/cn';

type AuthMode = 'login' | 'register';

export function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') ?? '/';
  const [mode, setMode] = useState<AuthMode>('login');
  const [submitting, setSubmitting] = useState(false);

  const loginForm = useForm({
    resolver: zodResolver(credentialsSchema),
    defaultValues: {email: '', password: ''},
  });
  const registerForm = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const handleCredentials = async (values: {
    email: string;
    password: string;
  }) => {
    setSubmitting(true);
    const result = await signIn('credentials', {
      ...values,
      redirect: false,
    });
    setSubmitting(false);

    if (result?.error) {
      toast.error('The email or password is incorrect.');
      return;
    }

    toast.success('Welcome back.');
    router.push(callbackUrl);
    router.refresh();
  };

  const handleRegister = async (values: {
    name: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => {
    setSubmitting(true);
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(values),
    });
    const payload = (await response.json()) as {error?: string};

    if (!response.ok) {
      setSubmitting(false);
      toast.error(payload.error ?? 'Registration failed.');
      return;
    }

    const result = await signIn('credentials', {
      email: values.email,
      password: values.password,
      redirect: false,
    });
    setSubmitting(false);

    if (result?.error) {
      toast.error('Account created. Please sign in.');
      setMode('login');
      return;
    }

    toast.success('Your account is ready.');
    router.push(callbackUrl);
    router.refresh();
  };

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
      router.push(callbackUrl);
      router.refresh();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Google sign-in failed.';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const activeForm = mode === 'login' ? loginForm : registerForm;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060D1B] dark:text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3.5 dark:border-slate-800 dark:bg-[#0B1426]">
        <BrandMark to="/about" />
        <ThemeToggle compact />
      </header>

      <main className="grid min-h-[calc(100vh-65px)] grid-cols-1 lg:grid-cols-[1.08fr_0.92fr]">
        <section className="hidden items-center overflow-hidden bg-[#071526] p-12 lg:flex">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">
              Azura Social
            </p>
            <h1 className="mt-5 font-display text-5xl font-bold leading-tight text-white">
              Build meaningful connections that move ideas forward.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
              Share your work, discover communities, and manage every conversation
              from one secure workspace.
            </p>
            <div className="mt-10 grid gap-4 text-sm text-slate-200 sm:grid-cols-2">
              {['Secure Auth.js sessions', 'Real-time conversations', 'Production-ready APIs'].map(
                (item) => (
                  <span key={item} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-cyan-300" />
                    {item}
                  </span>
                )
              )}
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center p-5 sm:p-10">
          <div className="w-full max-w-md">
            <div className="mb-8">
              <p className="text-sm font-semibold text-blue-600 dark:text-cyan-300">
                {mode === 'login' ? 'Welcome back' : 'Start your journey'}
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold">
                {mode === 'login' ? 'Sign in to Azura' : 'Create your account'}
              </h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {mode === 'login'
                  ? 'Use your account credentials or continue with Google.'
                  : 'Join the community with a secure password-protected account.'}
              </p>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogle}
              className="flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-[#0B1426] dark:hover:bg-[#132038]"
            >
              <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-xs font-bold text-blue-600">
                G
              </span>
              Continue with Google
            </button>

            <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              or continue with email
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>

            {mode === 'login' ? (
              <form
                onSubmit={loginForm.handleSubmit(handleCredentials)}
                className="space-y-4"
              >
                <AuthField
                  label="Email"
                  type="email"
                  autoComplete="email"
                  error={loginForm.formState.errors.email?.message}
                  {...loginForm.register('email')}
                />
                <AuthField
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  error={loginForm.formState.errors.password?.message}
                  {...loginForm.register('password')}
                />
                <SubmitButton submitting={submitting}>Sign in</SubmitButton>
              </form>
            ) : (
              <form
                onSubmit={registerForm.handleSubmit(handleRegister)}
                className="space-y-3"
              >
                <AuthField
                  label="Full name"
                  autoComplete="name"
                  error={registerForm.formState.errors.name?.message}
                  {...registerForm.register('name')}
                />
                <AuthField
                  label="Username"
                  autoComplete="username"
                  error={registerForm.formState.errors.username?.message}
                  {...registerForm.register('username')}
                />
                <AuthField
                  label="Email"
                  type="email"
                  autoComplete="email"
                  error={registerForm.formState.errors.email?.message}
                  {...registerForm.register('email')}
                />
                <AuthField
                  label="Password"
                  type="password"
                  autoComplete="new-password"
                  error={registerForm.formState.errors.password?.message}
                  {...registerForm.register('password')}
                />
                <AuthField
                  label="Confirm password"
                  type="password"
                  autoComplete="new-password"
                  error={registerForm.formState.errors.confirmPassword?.message}
                  {...registerForm.register('confirmPassword')}
                />
                <SubmitButton submitting={submitting}>Create account</SubmitButton>
              </form>
            )}

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              {mode === 'login' ? 'New to Azura?' : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  activeForm.clearErrors();
                }}
                className="font-semibold text-blue-600 hover:text-blue-700 dark:text-cyan-300"
              >
                {mode === 'login' ? 'Create account' : 'Sign in'}
              </button>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

function AuthField({
  label,
  error,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
        {label}
      </span>
      <input
        {...props}
        className={cn(
          'h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#060D1B]',
          error && 'border-red-500',
          className
        )}
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

function SubmitButton({
  submitting,
  children,
}: {
  submitting: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button type="submit" disabled={submitting} className="w-full">
      {submitting ? (
        <LoaderCircle className="h-4 w-4 animate-spin" />
      ) : (
        <>
          {children}
          <ArrowRight className="h-4 w-4" />
        </>
      )}
    </Button>
  );
}
