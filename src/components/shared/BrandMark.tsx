import {Link} from 'react-router-dom';
import {cn} from '@/src/lib/cn';

interface BrandMarkProps {
  to?: string;
  collapsed?: boolean;
  className?: string;
}

export function BrandMark({to = '/', collapsed = false, className}: BrandMarkProps) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded-md',
        className
      )}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-xs">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 fill-current" aria-hidden="true">
          <path d="M12 3L4.5 20h3.6l1.5-3.6h4.8L15.9 20h3.6L12 3zm0 5.8l1.7 4.4h-3.4L12 8.8z" />
        </svg>
      </span>
      {!collapsed && (
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Azura
        </span>
      )}
    </Link>
  );
}
