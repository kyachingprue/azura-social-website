import {Briefcase, Check, ChevronDown, ShieldAlert, ShieldCheck, User} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {ROLE_METADATA} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {cn} from '@/src/lib/cn';
import {switchRole} from '@/src/store/slices/authSlice';
import {UserRole} from '@/src/types';

const ROLE_ICONS = {
  [UserRole.NORMAL_USER]: User,
  [UserRole.BUSINESS_ACCOUNT]: Briefcase,
  [UserRole.MODERATOR]: ShieldAlert,
  [UserRole.ADMIN]: ShieldCheck,
};

export function RoleSwitcher() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const currentRole = useAppSelector((s) => s.auth.currentRole);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const CurrentIcon = ROLE_ICONS[currentRole];
  const currentMeta = ROLE_METADATA[currentRole];

  const handleSelectRole = (role: UserRole) => {
    dispatch(switchRole(role));
    setOpen(false);
    navigate(ROLE_METADATA[role].homePath);
    toast.success(`Switched workspace to ${ROLE_METADATA[role].label}`);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-100 dark:hover:bg-[#132038] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        <CurrentIcon className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
        <span className="hidden sm:inline">{currentMeta.label}</span>
        <span className="sm:hidden">{currentMeta.shortLabel}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-[#0B1426] z-50">
          <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Switch Role Perspective
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Preview all 4 role experiences in frontend mode
            </p>
          </div>
          <div className="mt-1 space-y-0.5">
            {Object.values(UserRole).map((role) => {
              const Icon = ROLE_ICONS[role];
              const meta = ROLE_METADATA[role];
              const active = currentRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleSelectRole(role)}
                  className={cn(
                    'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer',
                    active
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-cyan-300'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-[#132038]'
                  )}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{meta.label}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {meta.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
