'use client';

import {Lock, LogOut, ShieldBan, UserCheck} from 'lucide-react';
import {signOut as nextAuthSignOut} from 'next-auth/react';
import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {ThemeToggle} from '@/src/components/shared/ThemeToggle';
import {Button} from '@/src/components/ui/Button';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {
  signOut as clearAuthSession,
  unblockUser,
  updateCurrentProfile,
} from '@/src/store/slices/authSlice';

export function SettingsPage() {
  useDocumentMeta('Account & Privacy Settings', 'Manage theme, privacy preferences, and blocked accounts.');

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const users = useAppSelector((s) => s.auth.users);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const currentUser = users.find((u) => u.id === currentUserId);
  const blockedIds = useAppSelector((s) => s.auth.blockedUserIds);

  if (!currentUser) return null;

  const togglePrivacy = async () => {
    const isPrivate = !currentUser.isPrivate;
    try {
      const response = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({isPrivate}),
      });
      const payload = (await response.json()) as {error?: string};
      if (!response.ok) {
        throw new Error(payload.error ?? 'Unable to update account privacy.');
      }

      dispatch(
        updateCurrentProfile({
          displayName: currentUser.displayName,
          username: currentUser.username,
          bio: currentUser.bio,
          location: currentUser.location,
          website: currentUser.website,
          isPrivate,
        })
      );
      toast.success(isPrivate ? 'Account set to Private' : 'Account set to Public');
    } catch (error) {
      console.error('Unable to update account privacy.', error);
      toast.error(
        error instanceof Error ? error.message : 'Unable to update account privacy.'
      );
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await nextAuthSignOut({redirect: false});
      dispatch(clearAuthSession());
      navigate('/login', {replace: true});
    } catch (error) {
      console.error('Unable to log out.', error);
      toast.error('Unable to log out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Settings & Privacy
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Configure appearance, account privacy, and blocked profiles.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426] space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Appearance
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Color Theme
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose Light, Deep Navy Dark, or follow your OS preference.
            </p>
          </div>
          <ThemeToggle />
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426] space-y-4">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Privacy & Safety
          </h2>
        </div>

        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Private Account
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Only approved followers can view your full posts and story updates.
            </p>
          </div>
          <Button
            size="sm"
            variant={currentUser.isPrivate ? 'primary' : 'outline'}
            onClick={togglePrivacy}
          >
            {currentUser.isPrivate ? 'Private Enabled' : 'Public Account'}
          </Button>
        </div>

        <div>
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Blocked Accounts ({blockedIds.length})
          </p>
          {blockedIds.length === 0 ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              You have not blocked any accounts.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {blockedIds.map((id) => {
                const blockedUser = users.find((u) => u.id === id);
                if (!blockedUser) return null;
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <ShieldBan className="h-4 w-4 text-red-500" />
                      <span>{blockedUser.displayName}</span>
                      <span className="text-xs text-slate-400">
                        @{blockedUser.username}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        dispatch(unblockUser(id));
                        toast.success(`Unblocked @${blockedUser.username}`);
                      }}
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      Unblock
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Log out
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Sign out of your Azura Social account on this device.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleLogout}
          disabled={loggingOut}
          className="border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
        >
          <LogOut className="h-4 w-4" />
          {loggingOut ? 'Logging out...' : 'Log out'}
        </Button>
      </section>
    </div>
  );
}
