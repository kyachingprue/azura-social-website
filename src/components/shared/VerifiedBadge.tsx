import {BadgeCheck} from 'lucide-react';
import {cn} from '@/src/lib/cn';
import {UserRole} from '@/src/types';

interface VerifiedBadgeProps {
  role: UserRole;
  isVerified?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function VerifiedBadge({
  role,
  isVerified = true,
  size = 'sm',
  className,
}: VerifiedBadgeProps) {
  // Normal Users do not display a verification badge; Business, Moderator, and Admin do.
  if (role === UserRole.NORMAL_USER || !isVerified) {
    return null;
  }

  return (
    <BadgeCheck
      aria-label="Verified account"
      className={cn(
        'shrink-0 text-blue-600 dark:text-cyan-400',
        size === 'sm' ? 'h-4 w-4' : 'h-5 w-5',
        className
      )}
    />
  );
}
