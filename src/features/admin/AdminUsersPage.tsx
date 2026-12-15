'use client';

import {BadgeCheck, CheckCircle2, Download, ShieldAlert, Users} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {useNavigate, useParams} from 'react-router-dom';
import {toast} from 'sonner';
import {type DataColumn, DataTable} from '@/src/components/shared/DataTable';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {ROLE_METADATA} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {
  toggleUserVerified,
  updateUserRole,
  updateUserStatus,
} from '@/src/store/slices/authSlice';
import {appendAuditLog} from '@/src/store/slices/dashboardSlice';
import {UserProfile, UserRole} from '@/src/types';
import {exportRowsToCsv, formatCompactNumber, formatShortDate} from '@/src/utils/format';

export function AdminUsersPage() {
  useDocumentMeta(
    'User & Role Directory',
    'Manage normal users, business accounts, and moderators with deep-linked governance and bulk actions.'
  );

  const {userId} = useParams<{userId?: string}>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const users = useAppSelector((s) => s.auth.users);
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const selectedUser =
    users.find((user) => user.id === selectedUserId) ??
    (userId ? users.find((user) => user.id === userId) : null) ??
    null;

  useEffect(() => {
    if (!userId) return;
    const found = users.find((u) => u.id === userId);
    if (!found) {
      toast.error(`Account ${userId} not found`);
      navigate('/admin/users', {replace: true});
    }
  }, [userId, users, navigate]);

  const closeModal = () => {
    setSelectedUserId(null);
    if (userId) {
      navigate('/admin/users', {replace: true});
    }
  };

  const openModal = (user: UserProfile) => {
    setSelectedUserId(user.id);
    if (userId !== user.id) {
      navigate(`/admin/users/${user.id}`);
    }
  };

  const filtered = useMemo(() => {
    if (roleFilter === 'all') return users;
    return users.filter((u) => u.role === roleFilter);
  }, [users, roleFilter]);

  const activeCount = users.filter((u) => u.status === 'active').length;
  const verifiedCount = users.filter((u) => u.isVerified).length;
  const restrictedCount = users.filter((u) => u.status !== 'active').length;

  const handleBulkSuspend = (ids: string[]) => {
    ids.forEach((id) => {
      dispatch(updateUserStatus({userId: id, status: 'suspended'}));
    });
    dispatch(
      appendAuditLog({
        id: `aud_${Date.now()}`,
        actorName: 'Claire Morgan',
        actorRole: UserRole.ADMIN,
        action: 'users.bulk.suspended',
        resource: `${ids.length} accounts`,
        details: `Bulk suspended accounts: ${ids.join(', ')}`,
        ipAddress: '198.51.100.24',
        createdAt: new Date().toISOString(),
      })
    );
    toast.success(`Suspended ${ids.length} selected account(s)`);
  };

  const handleExportDirectory = () => {
    exportRowsToCsv(
      'azura-user-directory.csv',
      filtered.map((u) => ({
        ID: u.id,
        DisplayName: u.displayName,
        Username: u.username,
        Email: u.email,
        Role: ROLE_METADATA[u.role].label,
        Status: u.status,
        Verified: u.isVerified ? 'Yes' : 'No',
        Followers: u.followersCount,
        JoinedAt: u.joinedAt,
      }))
    );
    toast.success(`Exported ${filtered.length} user records to CSV`);
  };

  const columns: DataColumn<UserProfile>[] = [
    {
      key: 'displayName',
      header: 'User',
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
              @{u.username} · {u.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      sortValue: (u) => u.role,
      render: (u) => (
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
          {ROLE_METADATA[u.role].label}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (u) => u.status,
      render: (u) =>
        u.status === 'active' ? (
          <StatusLabel tone="success" label="Active" />
        ) : (
          <StatusLabel tone="danger" label={u.status} className="capitalize" />
        ),
    },
    {
      key: 'followersCount',
      header: 'Followers',
      align: 'right',
      sortable: true,
      sortValue: (u) => u.followersCount,
      render: (u) => (
        <span className="font-mono tabular-nums">
          {formatCompactNumber(u.followersCount)}
        </span>
      ),
    },
    {
      key: 'joinedAt',
      header: 'Joined',
      sortable: true,
      sortValue: (u) => u.joinedAt,
      render: (u) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {formatShortDate(u.joinedAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            User, Business & Moderator Directory
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Search, sort, inspect, verify accounts, reassign roles, or apply bulk governance actions.
          </p>
        </div>

        <Button size="sm" variant="outline" onClick={handleExportDirectory}>
          <Download className="h-3.5 w-3.5" />
          Export Directory CSV
        </Button>
      </div>

      {/* 4 Directory KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Registered</span>
            <Users className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {users.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Standing</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {activeCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Verified Accounts</span>
            <BadgeCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {verifiedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Restricted / Suspended</span>
            <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {restrictedCount}
          </p>
        </div>
      </div>

      {/* Role Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['all', ...Object.values(UserRole)] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleFilter(r)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
              roleFilter === r
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            {r === 'all' ? 'All Accounts' : ROLE_METADATA[r].label}
          </button>
        ))}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        selectable
        bulkActionLabel="Suspend Selected"
        onBulkAction={handleBulkSuspend}
        searchPlaceholder="Search name, @handle, or email..."
        searchFilter={(u, q) =>
          u.displayName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
        }
        onRowClick={openModal}
      />

      {/* Deep-Linked Account Governance Modal */}
      <Modal
        open={Boolean(selectedUser)}
        onClose={closeModal}
        title="Account Governance"
        description={
          selectedUser
            ? `@${selectedUser.username} · ${selectedUser.email} · ID: ${selectedUser.id}`
            : ''
        }
      >
        {selectedUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={selectedUser.displayName} src={selectedUser.avatarUrl} size="lg" />
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    {selectedUser.displayName}
                  </p>
                  <VerifiedBadge role={selectedUser.role} isVerified={selectedUser.isVerified} />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedUser.bio}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Assign Platform Role
              </label>
              <select
                value={selectedUser.role}
                onChange={(e) => {
                  const nextRole = e.target.value as UserRole;
                  dispatch(updateUserRole({userId: selectedUser.id, role: nextRole}));
                  dispatch(
                    appendAuditLog({
                      id: `aud_${Date.now()}`,
                      actorName: 'Claire Morgan',
                      actorRole: UserRole.ADMIN,
                      action: 'user.role.reassigned',
                      resource: `@${selectedUser.username}`,
                      details: `Updated role to ${ROLE_METADATA[nextRole].label}`,
                      ipAddress: '198.51.100.24',
                      createdAt: new Date().toISOString(),
                    })
                  );
                  toast.success(`Updated role to ${ROLE_METADATA[nextRole].label}`);
                }}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              >
                {Object.values(UserRole).map((role) => (
                  <option key={role} value={role}>
                    {ROLE_METADATA[role].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#060D1B]">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Verification Badge Status
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {selectedUser.isVerified
                    ? 'Verified badge active for authorized business/staff identity'
                    : 'Not verified'}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  dispatch(toggleUserVerified(selectedUser.id));
                  toast.success(
                    !selectedUser.isVerified
                      ? `Verified @${selectedUser.username}`
                      : `Removed verification from @${selectedUser.username}`
                  );
                }}
              >
                <BadgeCheck className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                {selectedUser.isVerified ? 'Revoke Badge' : 'Grant Badge'}
              </Button>
            </div>

            <div className="flex justify-between items-center border-t border-slate-100 pt-4 dark:border-slate-800">
              <Button
                variant={selectedUser.status !== 'active' ? 'outline' : 'danger'}
                onClick={() => {
                  const nextStatus =
                    selectedUser.status !== 'active' ? 'active' : 'suspended';
                  dispatch(updateUserStatus({userId: selectedUser.id, status: nextStatus}));
                  toast.success(`Account status set to ${nextStatus}`);
                }}
              >
                {selectedUser.status !== 'active' ? 'Activate Account' : 'Suspend Account'}
              </Button>
              <Button variant="secondary" onClick={closeModal}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
