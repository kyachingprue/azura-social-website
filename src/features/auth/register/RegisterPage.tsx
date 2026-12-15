'use client';

import {zodResolver} from '@hookform/resolvers/zod';
import {signIn} from 'next-auth/react';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {useState} from 'react';
import {useForm, useWatch} from 'react-hook-form';
import {toast} from 'sonner';
import {registerSchema} from '@/src/lib/auth-schemas';
import {AuthPageLayout} from '../components/AuthPageLayout';
import {
  AuthField,
  PasswordField,
  PasswordRequirements,
  SubmitButton,
} from '../components/AuthFields';
import {GoogleAuthButton} from '../components/GoogleAuthButton';

export function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') ?? '/';
  const [submitting, setSubmitting] = useState(false);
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
  const password = useWatch({
    control: registerForm.control,
    name: 'password',
  });

  const handleRegister = async (values: {
    name: string;
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => {
    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(values),
      });
      const payload = (await response.json()) as {error?: string};

      if (!response.ok) {
        toast.error(payload.error ?? 'Registration failed.');
        return;
      }

      const result = await signIn('credentials', {
        email: values.email,
        password: values.password,
        redirect: false,
      });

      if (result?.error) {
        toast.error('Account created. Please sign in.');
        router.replace(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        return;
      }

      toast.success('Your account is ready.');
      router.replace(callbackUrl);
      router.refresh();
    } catch {
      toast.error('Unable to create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthPageLayout title="Create your Account" widthClassName="max-w-[500px]">
      <GoogleAuthButton />
      <AuthDivider />
      <form
        onSubmit={registerForm.handleSubmit(handleRegister)}
        className="space-y-5"
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <AuthField
            label="Full name"
            autoComplete="name"
            placeholder="Full name"
            aria-label="Full name"
            error={registerForm.formState.errors.name?.message}
            {...registerForm.register('name')}
          />
          <AuthField
            label="Username"
            autoComplete="username"
            placeholder="Username"
            aria-label="Username"
            error={registerForm.formState.errors.username?.message}
            {...registerForm.register('username')}
          />
        </div>
        <AuthField
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="Enter your email"
          aria-label="Email address"
          error={registerForm.formState.errors.email?.message}
          {...registerForm.register('email')}
        />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <PasswordField
            label="Password"
            autoComplete="new-password"
            placeholder="New password"
            aria-label="New password"
            error={registerForm.formState.errors.password?.message}
            {...registerForm.register('password')}
          />
          <PasswordField
            label="Confirm password"
            autoComplete="new-password"
            placeholder="Confirm password"
            aria-label="Confirm password"
            error={registerForm.formState.errors.confirmPassword?.message}
            {...registerForm.register('confirmPassword')}
          />
        </div>
        <PasswordRequirements password={password} />
        <SubmitButton submitting={submitting}>Register</SubmitButton>
      </form>
      <AuthSwitch callbackUrl={callbackUrl} />
    </AuthPageLayout>
  );
}

function AuthDivider() {
  return (
    <div className="mb-4 flex items-center gap-3">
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
        Already have an account?{' '}
        <Link
          href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
          className="font-bold text-white underline decoration-cyan-300 underline-offset-4 transition hover:text-cyan-300"
        >
          Login
        </Link>
      </p>
    </div>
  );
}
