'use client';

import {useState} from 'react';
import {toast} from 'sonner';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {ThemeToggle} from '@/src/components/shared/ThemeToggle';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Button} from '@/src/components/ui/Button';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {updateCurrentProfile} from '@/src/store/slices/authSlice';

export function BusinessSettingsPage() {
  useDocumentMeta('Business Settings', 'Manage brand identity, tax billing profile, and notification rules.');

  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((s) =>
    s.auth.users.find((u) => u.id === s.auth.currentUserId)
  );
  const [companyName, setCompanyName] = useState(
    currentUser?.companyName || 'Kestrel Ceramics LLC'
  );
  const [industry, setIndustry] = useState(currentUser?.industry || 'Design & Home Goods');
  const [leadAlerts, setLeadAlerts] = useState(true);
  const [budgetAlerts, setBudgetAlerts] = useState(true);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser) {
      dispatch(
        updateCurrentProfile({
          displayName: currentUser.displayName,
          username: currentUser.username,
          bio: currentUser.bio,
          location: currentUser.location,
          website: currentUser.website,
          companyName: companyName.trim(),
        })
      );
    }
    toast.success('Business workspace settings saved');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Business Account Settings
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your verified organization profile, alerts, and display preferences.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0B1426]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-display text-base font-semibold">Organization Profile</h3>
              {currentUser && (
                <VerifiedBadge role={currentUser.role} isVerified={currentUser.isVerified} />
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Verified business identity shown on sponsored campaigns
            </p>
          </div>
          <StatusLabel tone="success" label="Verified Business" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Legal Company Name
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Industry Category
            </label>
            <input
              type="text"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <h3 className="font-display text-sm font-semibold">Business Notifications</h3>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span className="text-slate-700 dark:text-slate-300">
              Notify immediately on new qualified trade leads
            </span>
            <input
              type="checkbox"
              checked={leadAlerts}
              onChange={(e) => setLeadAlerts(e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
          </label>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span className="text-slate-700 dark:text-slate-300">
              Alert when campaign spend reaches 80% of cap
            </span>
            <input
              type="checkbox"
              checked={budgetAlerts}
              onChange={(e) => setBudgetAlerts(e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Dashboard Theme
          </span>
          <ThemeToggle />
        </div>

        <div className="flex justify-end pt-2">
          <Button type="submit">Save Workspace Settings</Button>
        </div>
      </form>
    </div>
  );
}
