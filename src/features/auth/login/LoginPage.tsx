'use client';

import {zodResolver} from '@hookform/resolvers/zod';
import {signIn} from 'next-auth/react';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {useState} from 'react';
import {useForm} from 'react-hook-form';
import {toast} from 'sonner';
import {credentialsSchema} from '@/src/lib/auth-schemas';
import {AuthPageLayout} from '../components/AuthPageLayout';
import {
  AuthField,
  PasswordField,
  SubmitButton,
} from '../components/AuthFields';
import {GoogleAuthButton} from '../components/GoogleAuthButton';

export function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') ?? '/';
  const [submitting, setSubmitting] = useState(false);
  const loginForm = useForm({
    resolver: zodResolver(credentialsSchema),
    defaultValues: {email: '', password: ''},
  });

  const handleCredentials = async (values: {
    email: string;
    password: string;
  }) => {
    setSubmitting(true);
    try {
      const result = await signIn('credentials', {
        ...values,
        redirect: false,
      });

      if (result?.error) {
        toast.error('The email or password is incorrect.');
        return;
      }

      toast.success('Welcome back.');
      router.replace(callbackUrl);
      router.refresh();
    } catch {
      toast.error('Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageLayout title="Login">
      <GoogleAuthButton />
      <AuthDivider />
      <form
        onSubmit={loginForm.handleSubmit(handleCredentials)}
        className="space-y-5"
      >
        <AuthField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          aria-label="Email address"
          error={loginForm.formState.errors.email?.message}
          {...loginForm.register('email')}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          aria-label="Password"
          error={loginForm.formState.errors.password?.message}
          {...loginForm.register('password')}
        />
        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-white/80 transition hover:text-cyan-300"
          >
            Forgot Password?
          </Link>
        </div>
        <SubmitButton submitting={submitting}>Login</SubmitButton>
      </form>
      <AuthSwitch callbackUrl={callbackUrl} />
    </AuthPageLayout>
  );
}

function AuthDivider() {
  return (
    <div className="mb-6 flex items-center gap-3">
      <div className="h-px flex-1 bg-white/25" />
      <span className="text-xs font-medium text-blue-100/70">OR</span>
      <div className="h-px flex-1 bg-white/25" />
    </div>
  );
}

function AuthSwitch({callbackUrl}: {callbackUrl: string}) {
  return (
    <div className="mt-7 border-t border-white/20 pt-6 text-center">
      <p className="text-sm text-white/80">
        Don&apos;t have an account?{' '}
        <Link
          href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-bold text-white underline decoration-cyan-300 underline-offset-4 transition hover:text-cyan-300"
        >
          Register
        </Link>
      </p>
    </div>
  );
}
