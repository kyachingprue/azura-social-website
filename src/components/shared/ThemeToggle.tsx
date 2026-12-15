import {Monitor, Moon, Sun} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {type MouseEvent, useId, useState} from 'react';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {cn} from '@/src/lib/cn';
import {applyAnimatedThemeChange} from '@/src/lib/themeTransition';
import {setThemeMode} from '@/src/store/slices/themeSlice';
import {ThemeMode} from '@/src/types';

function getClickOrigin(e: MouseEvent<HTMLElement>) {
  if (e.clientX === 0 && e.clientY === 0) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
  }
  return {x: e.clientX, y: e.clientY};
}

export function ThemeToggle({compact = false}: {compact?: boolean}) {
  const mode = useAppSelector((s) => s.theme.mode);
  const dispatch = useAppDispatch();
  const indicatorId = useId();
  const [pulseKey, setPulseKey] = useState(0);

  const options: {value: ThemeMode; label: string; icon: typeof Sun}[] = [
    {value: 'light', label: 'Light', icon: Sun},
    {value: 'dark', label: 'Dark', icon: Moon},
    {value: 'system', label: 'System', icon: Monitor},
  ];

  const handleSelectMode = (nextMode: ThemeMode, e: MouseEvent<HTMLElement>) => {
    if (nextMode === mode) return;
    const origin = getClickOrigin(e);
    setPulseKey((k) => k + 1);
    applyAnimatedThemeChange(nextMode, () => dispatch(setThemeMode(nextMode)), origin);
  };

  if (compact) {
    const nextMode: ThemeMode =
      mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
    const CurrentIcon =
      mode === 'light' ? Sun : mode === 'dark' ? Moon : Monitor;

    return (
      <motion.button
        type="button"
        whileTap={{scale: 0.92}}
        onClick={(e) => handleSelectMode(nextMode, e)}
        title={`Theme: ${mode} (click to switch to ${nextMode})`}
        aria-label={`Switch theme (current: ${mode})`}
        className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-200 dark:hover:bg-[#132038] cursor-pointer transition-colors"
      >
        {/* Subtle click halo ring */}
        <AnimatePresence>
          {pulseKey > 0 && (
            <motion.span
              key={pulseKey}
              initial={{scale: 0.3, opacity: 0.55}}
              animate={{scale: 1.9, opacity: 0}}
              exit={{opacity: 0}}
              transition={{duration: 0.45, ease: [0.16, 1, 0.3, 1]}}
              className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-blue-500/30 to-cyan-400/30"
            />
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={mode}
            initial={{rotate: -75, scale: 0.55, opacity: 0}}
            animate={{rotate: 0, scale: 1, opacity: 1}}
            exit={{rotate: 75, scale: 0.55, opacity: 0}}
            transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
            className="relative flex items-center justify-center"
          >
            <CurrentIcon
              className={cn(
                'h-4 w-4',
                mode === 'light'
                  ? 'text-amber-500'
                  : mode === 'dark'
                  ? 'text-cyan-400'
                  : 'text-blue-600 dark:text-sky-400'
              )}
            />
          </motion.span>
        </AnimatePresence>
      </motion.button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      className="relative inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#060D1B]"
    >
      {options.map(({value, label, icon: Icon}) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={(e) => handleSelectMode(value, e)}
            className={cn(
              'relative z-10 inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
              active
                ? 'text-blue-700 dark:text-cyan-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            )}
          >
            {active && (
              <motion.span
                layoutId={`theme-pill-${indicatorId}`}
                transition={{type: 'spring', stiffness: 420, damping: 32}}
                className="absolute inset-0 -z-10 rounded-lg bg-white shadow-xs ring-1 ring-slate-200/80 dark:bg-[#132038] dark:ring-cyan-500/30"
              />
            )}
            <motion.span
              animate={active ? {rotate: [0, -14, 0], scale: [1, 1.15, 1]} : {scale: 1}}
              transition={{duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
              className="inline-flex"
            >
              <Icon className="h-3.5 w-3.5" />
            </motion.span>
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
