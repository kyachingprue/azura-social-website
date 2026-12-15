'use client';

import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Eye,
  ShieldCheck,
  UserCheck,
  UserX,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {toast} from 'sonner';
import {type DataColumn, DataTable} from '@/src/components/shared/DataTable';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {updateUserStatus} from '@/src/store/slices/authSlice';
import {logAccountEnforcement} from '@/src/store/slices/dashboardSlice';
import {AccountStatus, UserProfile} from '@/src/types';

export function ModeratorUsersPage() {
  useDocumentMeta(
    'Account Standing & Risk',
    'Inspect user warnings, open safety flags, and manage temporary or permanent account enforcement.'
  );

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const {userId: routeUserId} = useParams<{userId?: string}>();
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const users = useAppSelector((s) => s.auth.users);
  const reports = useAppSelector((s) => s.dashboard.reports);
  const history = useAppSelector((s) => s.dashboard.moderationHistory);

  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [enforcementNote, setEnforcementNote] = useState('');
  const selectedUser =
    users.find((user) => user.id === selectedUserId) ??
    (routeUserId ? users.find((user) => user.id === routeUserId) : null) ??
    null;

  const openUserModal = (user: UserProfile) => {
    setSelectedUserId(user.id);
    setEnforcementNote('');
    navigate(`/moderator/users/${user.id}`);
  };

  const closeUserModal = () => {
    setSelectedUserId(null);
    setEnforcementNote('');
    if (routeUserId) {
      navigate('/moderator/users');
    }
  };

  const filteredUsers = useMemo(() => {
    if (statusFilter === 'all') return users;
    return users.filter((u) => u.status === statusFilter);
  }, [users, statusFilter]);

  const activeCount = users.filter((u) => u.status === 'active').length;
  const restrictedCount = users.filter(
    (u) => u.status === 'suspended' || u.status === 'banned'
  ).length;
  const verifiedCount = users.filter((u) => u.isVerified).length;

  const getUserRiskStats = (userId: string) => {
    const openFlags = reports.filter(
      (r) =>
        r.targetAuthorId === userId &&
        (r.status === 'pending' || r.status === 'in_review')
    ).length;
    const strikes = history.filter(
      (h) =>
        h.targetUserId === userId &&
        (h.action === 'warning_issued' ||
          h.action === 'content_removed' ||
          h.action === 'suspended_7d' ||
          h.action === 'banned')
    ).length;
    return {openFlags, strikes};
  };

  const handleAccountAction = (
    user: UserProfile,
    mode: 'warn' | 'suspend' | 'ban' | 'restore'
  ) => {
    const note =
      enforcementNote.trim() ||
      (mode === 'restore'
        ? `Restored @${user.username} to active standing after review.`
        : mode === 'warn'
        ? `Issued formal policy warning to @${user.username}.`
        : mode === 'ban'
        ? `Permanently banned @${user.username} for repeated severe policy violations.`
        : `Applied 7-day temporary suspension to @${user.username}.`);

    if (mode === 'restore') {
      dispatch(updateUserStatus({userId: user.id, status: 'active'}));
      dispatch(
        logAccountEnforcement({
          moderatorId: currentUserId,
          targetUserId: user.id,
          actionType: 'approved',
          rationale: note,
        })
      );
      toast.success(`Restored @${user.username}`);
    } else if (mode === 'warn') {
      dispatch(
        logAccountEnforcement({
          moderatorId: currentUserId,
          targetUserId: user.id,
          actionType: 'warning_issued',
          rationale: note,
        })
      );
      toast.success(`Warning logged for @${user.username}`);
    } else if (mode === 'ban') {
      dispatch(updateUserStatus({userId: user.id, status: 'banned'}));
      dispatch(
        logAccountEnforcement({
          moderatorId: currentUserId,
          targetUserId: user.id,
          actionType: 'banned',
          rationale: note,
        })
      );
      toast.success(`Banned @${user.username}`);
    } else {
      dispatch(updateUserStatus({userId: user.id, status: 'suspended'}));
      dispatch(
        logAccountEnforcement({
          moderatorId: currentUserId,
          targetUserId: user.id,
          actionType: 'suspended_7d',
          rationale: note,
        })
      );
      toast.success(`Suspended @${user.username} for 7 days`);
    }

    closeUserModal();
  };

  const columns: DataColumn<UserProfile>[] = [
    {
      key: 'displayName',
      header: 'Account',
      sortable: true,
      sortValue: (u) => u.displayName,
      render: (u) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={u.displayName} src={u.avatarUrl} size="sm" />
          <div>
            <div className="flex items-center gap-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100">{u.displayName}</p>
              <VerifiedBadge role={u.role} isVerified={u.isVerified} />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              @{u.username} · {u.role.replace('_', ' ')}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Standing',
      sortable: true,
      sortValue: (u) => u.status,
      render: (u) => {
        const tone =
          u.status === 'active'
            ? 'success'
            : u.status === 'pending'
            ? 'warning'
            : 'danger';
        return <StatusLabel tone={tone} label={u.status} className="capitalize" />;
      },
    },
    {
      key: 'risk',
      header: 'Flags & Strikes',
      align: 'right',
      render: (u) => {
        const {openFlags, strikes} = getUserRiskStats(u.id);
        return (
          <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
            {openFlags} open · {strikes} strikes
          </span>
        );
      },
    },
    {
      key: 'postsCount',
      header: 'Posts',
      align: 'right',
      sortable: true,
      sortValue: (u) => u.postsCount,
      render: (u) => <span className="font-mono tabular-nums">{u.postsCount}</span>,
    },
    {
      key: 'actions',
      header: 'Review',
      align: 'right',
      render: (u) => (
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            openUserModal(u);
          }}
        >
          <Eye className="h-3.5 w-3.5" />
          Standing
        </Button>
      ),
    },
  ];

  const userReports = selectedUser
    ? reports.filter((r) => r.targetAuthorId === selectedUser.id)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Account Standing & Enforcement
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Inspect user strike history, review open incident reports, and apply calibrated account restrictions.
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Monitored Accounts</span>
            <UserCheck className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {users.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Good Standing</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {activeCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Suspended / Banned</span>
            <UserX className="h-4 w-4 text-red-600 dark:text-red-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {restrictedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Verified Accounts</span>
            <ShieldCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {verifiedCount}
          </p>
        </div>
      </div>

      {/* Standing Filter Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
        {(['all', 'active', 'suspended', 'banned'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors whitespace-nowrap',
              statusFilter === st
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            {st}
          </button>
        ))}
      </div>

      <DataTable
        data={filteredUsers}
        columns={columns}
        searchPlaceholder="Search username, display name, or role..."
        searchFilter={(u, q) =>
          u.displayName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q)
        }
        onRowClick={(u) => openUserModal(u)}
      />

      {/* Account Standing & Enforcement Modal */}
      <Modal
        open={Boolean(selectedUser)}
        onClose={closeUserModal}
        title="Account Safety Profile"
        description={selectedUser ? `@${selectedUser.username} · ID: ${selectedUser.id}` : ''}
        maxWidthClass="max-w-xl"
      >
        {selectedUser && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#060D1B]">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={selectedUser.displayName} src={selectedUser.avatarUrl} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                      {selectedUser.displayName}
                    </p>
                    <VerifiedBadge
                      role={selectedUser.role}
                      isVerified={selectedUser.isVerified}
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedUser.email} · {selectedUser.postsCount} posts
                  </p>
                </div>
              </div>
              <StatusLabel
                tone={selectedUser.status === 'active' ? 'success' : 'danger'}
                label={selectedUser.status}
                className="capitalize"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Linked Incident Reports ({userReports.length})
              </p>
              {userReports.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  No reports filed against this account.
                </p>
              ) : (
                <div className="mt-2 space-y-2">
                  {userReports.slice(0, 3).map((rep) => (
                    <div
                      key={rep.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <span className="truncate text-slate-700 dark:text-slate-300">
                        <strong className="font-mono text-slate-500">{rep.id}</strong> ·{' '}
                        {rep.reason.replace('_', ' ')} — &quot;{rep.contentExcerpt}&quot;
                      </span>
                      <Link
                        to={`/moderator/queue/${rep.id}`}
                        className="shrink-0 font-semibold text-blue-600 hover:underline dark:text-cyan-400"
                      >
                        Inspect
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Enforcement Rationale (Logged to Audit History)
              </label>
              <textarea
                rows={2}
                value={enforcementNote}
                onChange={(e) => setEnforcementNote(e.target.value)}
                placeholder="Explain policy basis for warning, suspension, ban, or reinstatement..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              {selectedUser.status !== 'active' && (
                <Button
                  variant="outline"
                  onClick={() => handleAccountAction(selectedUser, 'restore')}
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Restore Active
                </Button>
              )}
              <Button
                variant="secondary"
                onClick={() => handleAccountAction(selectedUser, 'warn')}
              >
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Issue Warning
              </Button>
              {selectedUser.status !== 'suspended' && (
                <Button
                  variant="danger"
                  onClick={() => handleAccountAction(selectedUser, 'suspend')}
                >
                  <UserX className="h-4 w-4" />
                  Suspend 7d
                </Button>
              )}
              {selectedUser.status !== 'banned' && (
                <Button
                  variant="danger"
                  onClick={() => handleAccountAction(selectedUser, 'ban')}
                >
                  <Ban className="h-4 w-4" />
                  Ban Account
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
