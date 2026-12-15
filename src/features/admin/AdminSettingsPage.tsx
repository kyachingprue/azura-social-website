'use client';

import {Shield, Sliders} from 'lucide-react';
import {toast} from 'sonner';
import {ThemeToggle} from '@/src/components/shared/ThemeToggle';
import {Button} from '@/src/components/ui/Button';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {updatePlatformConfig} from '@/src/store/slices/dashboardSlice';

export function AdminSettingsPage() {
  useDocumentMeta(
    'Platform Configuration',
    'Configure signup policies, verification rules, spam sensitivity, media limits, and console settings.'
  );

  const dispatch = useAppDispatch();
  const config = useAppSelector((s) => s.dashboard.platformConfig);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Platform Configuration & Console Settings
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Global platform rules; changes automatically append to the Admin Audit Log.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Access & Registration Policies
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Control onboarding, business domain checks, and platform maintenance mode
              </p>
            </div>
            <Shield className="h-5 w-5 text-blue-600 dark:text-cyan-400" />
          </div>

          <label className="flex items-center justify-between gap-4 text-sm cursor-pointer">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                Allow Public Account Registrations
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Enable new users to register directly without an invitation token.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.allowPublicSignups}
              onChange={(e) =>
                dispatch(updatePlatformConfig({allowPublicSignups: e.target.checked}))
              }
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm cursor-pointer">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                Require Business Domain Verification
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Business Accounts must verify organization ownership before running ads.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.requireBusinessVerification}
              onChange={(e) =>
                dispatch(
                  updatePlatformConfig({requireBusinessVerification: e.target.checked})
                )
              }
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm cursor-pointer">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                Scheduled Maintenance Advisory Flag
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Notify enterprise tenant admins prior to scheduled infrastructure upgrades.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.maintenanceBanner}
              onChange={(e) =>
                dispatch(updatePlatformConfig({maintenanceBanner: e.target.checked}))
              }
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </label>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Media & Safety Thresholds
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adjust upload caps, automated spam scoring, and theme
              </p>
            </div>
            <Sliders className="h-5 w-5 text-blue-600 dark:text-cyan-400" />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Maximum Carousel Frames per Post</span>
              <span className="font-mono tabular-nums text-blue-600 dark:text-cyan-400">
                {config.maxCarouselMedia} frames
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={15}
              value={config.maxCarouselMedia}
              onChange={(e) =>
                dispatch(updatePlatformConfig({maxCarouselMedia: Number(e.target.value)}))
              }
              className="mt-2 w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Auto-Flag Spam Confidence Threshold</span>
              <span className="font-mono tabular-nums text-blue-600 dark:text-cyan-400">
                {config.autoFlagSpamThreshold}%
              </span>
            </div>
            <input
              type="range"
              min={50}
              max={98}
              value={config.autoFlagSpamThreshold}
              onChange={(e) =>
                dispatch(
                  updatePlatformConfig({autoFlagSpamThreshold: Number(e.target.value)})
                )
              }
              className="mt-2 w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Admin Console Theme
            </span>
            <ThemeToggle />
          </div>

          <div className="flex justify-end">
            <Button onClick={() => toast.success('Platform configuration persisted')}>
              Apply Configuration
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
