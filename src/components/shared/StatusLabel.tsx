import {AlertTriangle, CheckCircle2, Clock, PauseCircle, XCircle} from 'lucide-react';
import {cn} from '@/src/lib/cn';

type SemanticTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const toneMap: Record<SemanticTone, {text: string; icon: typeof CheckCircle2}> = {
  success: {
    text: 'text-emerald-700 dark:text-emerald-400',
    icon: CheckCircle2,
  },
  warning: {
    text: 'text-amber-700 dark:text-amber-400',
    icon: Clock,
  },
  danger: {
    text: 'text-red-700 dark:text-red-400',
    icon: XCircle,
  },
  info: {
    text: 'text-blue-700 dark:text-cyan-400',
    icon: AlertTriangle,
  },
  neutral: {
    text: 'text-slate-600 dark:text-slate-400',
    icon: PauseCircle,
  },
};

export function StatusLabel({
  tone,
  label,
  className,
}: {
  tone: SemanticTone;
  label: string;
  className?: string;
}) {
  const {text, icon: Icon} = toneMap[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap',
        text,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
