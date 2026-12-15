import {useState} from 'react';
import {cn} from '@/src/lib/cn';
import {getInitials} from '@/src/utils/format';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  hasStoryRing?: boolean;
  storyViewed?: boolean;
  className?: string;
}

const sizeMap = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
  '2xl': 'h-32 w-32 text-2xl sm:h-36 sm:w-36',
};

export function Avatar({
  name,
  src,
  size = 'md',
  hasStoryRing = false,
  storyViewed = false,
  className,
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  const inner =
    src && !imgError ? (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={cn(
          'rounded-full object-cover bg-slate-200 dark:bg-slate-800',
          sizeMap[size],
          hasStoryRing && 'border-2 border-white dark:border-[#0B1426]'
        )}
      />
    ) : (
      <div
        aria-label={name}
        className={cn(
          'flex items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 font-display font-semibold text-white select-none',
          sizeMap[size],
          hasStoryRing && 'border-2 border-white dark:border-[#0B1426]'
        )}
      >
        {getInitials(name)}
      </div>
    );

  if (!hasStoryRing) {
    return <div className={cn('relative inline-flex shrink-0', className)}>{inner}</div>;
  }

  return (
    <div
      className={cn(
        'relative inline-flex shrink-0 rounded-full p-[2.5px]',
        storyViewed
          ? 'bg-slate-300 dark:bg-slate-700'
          : 'bg-gradient-to-tr from-blue-600 via-sky-500 to-cyan-400',
        className
      )}
    >
      {inner}
    </div>
  );
}
