'use client';

import {Eye, EyeOff, LoaderCircle} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Button} from '@/src/components/ui/Button';
import {cn} from '@/src/lib/cn';

export function AuthField({
  label,
  error,
  helperText,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  helperText?: string;
}) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-xs font-semibold text-white/90">
          {label}
        </span>
      )}
      <input
        {...props}
        className={cn(
          'h-11 w-full rounded-xl border border-white/20 bg-white/10 px-4 text-sm text-white placeholder:text-blue-100/55 outline-none transition focus:border-cyan-300 focus:bg-white/15 focus:ring-4 focus:ring-cyan-300/10',
          error && 'border-red-400/80',
          className
        )}
      />
      {error ? (
        <span className="mt-1.5 block text-xs text-red-300">{error}</span>
      ) : (
        helperText && (
          <span className="mt-1.5 block text-xs leading-4 text-blue-100/60">
            {helperText}
          </span>
        )
      )}
    </label>
  );
}

export function PasswordField({
  label,
  error,
  helperText,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  error?: string;
  helperText?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-xs font-semibold text-white/90">
          {label}
        </span>
      )}
      <span className="relative block">
        <input
          {...props}
          type={visible ? 'text' : 'password'}
          className={cn(
            'h-11 w-full rounded-xl border border-white/20 bg-white/10 px-4 pr-11 text-sm text-white placeholder:text-blue-100/55 outline-none transition focus:border-cyan-300 focus:bg-white/15 focus:ring-4 focus:ring-cyan-300/10',
            error && 'border-red-400/80'
          )}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center text-blue-100/60 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-cyan-300"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </span>
      {error ? (
        <span className="mt-1.5 block text-xs text-red-300">{error}</span>
      ) : (
        helperText && (
          <span className="mt-1.5 block text-xs leading-4 text-blue-100/60">
            {helperText}
          </span>
        )
      )}
    </label>
  );
}

export function PasswordRequirements({password}: {password?: string}) {
  const requirements = useMemo(
    () => [
      {label: 'At least 8 characters', met: (password?.length ?? 0) >= 8},
      {label: 'One lowercase letter', met: /[a-z]/.test(password ?? '')},
      {label: 'One uppercase letter', met: /[A-Z]/.test(password ?? '')},
      {label: 'One number', met: /\d/.test(password ?? '')},
      {label: 'One special character', met: /[^A-Za-z0-9]/.test(password ?? '')},
    ],
    [password]
  );

  if (!password) return null;

  return (
    <div className="flex items-center gap-2 px-1" aria-label="Password requirements">
      {requirements.map((requirement) => (
        <span
          key={requirement.label}
          aria-label={`${requirement.label}: ${requirement.met ? 'met' : 'not met'}`}
          className={cn(
            'h-2.5 w-2.5 rounded-full border transition-all duration-300',
            requirement.met
              ? 'scale-110 border-emerald-500 bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.12)]'
              : 'border-slate-300 bg-slate-100 motion-safe:animate-pulse dark:border-slate-600 dark:bg-slate-800'
          )}
        />
      ))}
    </div>
  );
}

export function SubmitButton({
  submitting,
  children,
}: {
  submitting: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="submit"
      disabled={submitting}
      className="h-11 w-full rounded-xl"
    >
      {submitting ? (
        <>
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span className="sr-only">Please wait</span>
        </>
      ) : (
        children
      )}
    </Button>
  );
}
