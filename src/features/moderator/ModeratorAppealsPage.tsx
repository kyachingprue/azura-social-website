'use client';

import {CheckCircle2, Eye, RotateCcw, Scale, ShieldAlert, XCircle} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {type DataColumn, DataTable} from '@/src/components/shared/DataTable';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useResolveAppealMutation} from '@/src/mutations';
import {updateUserStatus} from '@/src/store/slices/authSlice';
import {ModerationAppeal} from '@/src/types';
import {formatRelativeTime} from '@/src/utils/format';

export function ModeratorAppealsPage() {
  useDocumentMeta(
    'Appeals Center',
    'Review contested content removals and temporary suspensions with secondary policy review.'
  );

  const dispatch = useAppDispatch();
  const appeals = useAppSelector((s) => s.dashboard.appeals);
  const users = useAppSelector((s) => s.auth.users);
  const resolveAppealMutation = useResolveAppealMutation();

  const [statusFilter, setStatusFilter] = useState<'all' | ModerationAppeal['status']>('all');
  const [selectedAppeal, setSelectedAppeal] = useState<ModerationAppeal | null>(null);
  const [reviewerNote, setReviewerNote] = useState('');

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return appeals;
    return appeals.filter((a) => a.status === statusFilter);
  }, [appeals, statusFilter]);

  const pendingCount = appeals.filter((a) => a.status === 'pending').length;
  const overturnedCount = appeals.filter((a) => a.status === 'overturned').length;
  const upheldCount = appeals.filter((a) => a.status === 'upheld').length;

  const columns: DataColumn<ModerationAppeal>[] = [
    {
      key: 'userId',
      header: 'Appellant',
      sortable: true,
      sortValue: (a) => a.userId,
      render: (a) => {
        const user = users.find((u) => u.id === a.userId);
        return (
          <div className="flex items-center gap-2.5">
            <Avatar name={user?.displayName || a.userId} src={user?.avatarUrl} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {user?.displayName || a.userId}
                </p>
                {user && <VerifiedBadge role={user.role} isVerified={user.isVerified} />}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                @{user?.username || a.userId} · {a.actionDisputed.replace('_', ' ')}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'appealReason',
      header: 'Appeal Statement',
      render: (a) => (
        <p className="max-w-sm truncate text-xs text-slate-600 dark:text-slate-300">
          {a.appealReason}
        </p>
      ),
    },
    {
      key: 'status',
      header: 'Review State',
      sortable: true,
      sortValue: (a) => a.status,
      render: (a) => {
        const tone =
          a.status === 'overturned'
            ? 'success'
            : a.status === 'upheld'
            ? 'danger'
            : 'warning';
        return <StatusLabel tone={tone} label={a.status} className="capitalize" />;
      },
    },
    {
      key: 'submittedAt',
      header: 'Submitted',
      sortable: true,
      sortValue: (a) => a.submittedAt,
      render: (a) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {formatRelativeTime(a.submittedAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Decision',
      align: 'right',
      render: (a) => (
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedAppeal(a);
            setReviewerNote(a.reviewerNote || '');
          }}
        >
          <Eye className="h-3.5 w-3.5" />
          Review
        </Button>
      ),
    },
  ];

  const handleDecision = async (decision: 'overturned' | 'upheld') => {
    if (!selectedAppeal) return;
    const note =
      reviewerNote.trim() ||
      (decision === 'overturned'
        ? 'Secondary review cleared flag; reinstated account standing and content.'
        : 'Secondary review confirmed original guideline violation.');

    if (decision === 'overturned') {
      dispatch(updateUserStatus({userId: selectedAppeal.userId, status: 'active'}));
    }

    await resolveAppealMutation.mutateAsync({
      appealId: selectedAppeal.id,
      decision,
      note,
    });
    setSelectedAppeal(null);
    setReviewerNote('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Appeals & Secondary Review
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Evaluate user disputes against removals or suspensions and reinstate false positives.
          </p>
        </div>

        <Link to="/moderator/queue">
          <Button size="sm" variant="outline">
            <ShieldAlert className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
            Back to Queue
          </Button>
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Awaiting Appeal Review</span>
            <Scale className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Overturned & Reinstated</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {overturnedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Decisions Upheld</span>
            <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {upheldCount}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
        {(['all', 'pending', 'overturned', 'upheld'] as const).map((st) => (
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
        data={filtered}
        columns={columns}
        searchPlaceholder="Search appeal statements or notes..."
        searchFilter={(row, q) => {
          const user = users.find((u) => u.id === row.userId);
          return (
            row.appealReason.toLowerCase().includes(q) ||
            row.originalNote.toLowerCase().includes(q) ||
            Boolean(user?.username.toLowerCase().includes(q)) ||
            Boolean(user?.displayName.toLowerCase().includes(q))
          );
        }}
        onRowClick={(row) => {
          setSelectedAppeal(row);
          setReviewerNote(row.reviewerNote || '');
        }}
      />

      {/* Appeal Decision Modal */}
      <Modal
        open={Boolean(selectedAppeal)}
        onClose={() => setSelectedAppeal(null)}
        title="Secondary Appeal Review"
        description={
          selectedAppeal
            ? `Appeal ${selectedAppeal.id} · Disputing ${selectedAppeal.actionDisputed.replace('_', ' ')}`
            : ''
        }
        maxWidthClass="max-w-xl"
      >
        {selectedAppeal && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#060D1B]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  User Appeal Statement
                </p>
                <p className="mt-1.5 text-sm text-slate-900 dark:text-slate-100">
                  &quot;{selectedAppeal.appealReason}&quot;
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#060D1B]">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Original Enforcement Note
                </p>
                <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
                  {selectedAppeal.originalNote}
                </p>
                {selectedAppeal.reportId && (
                  <Link
                    to={`/moderator/queue/${selectedAppeal.reportId}`}
                    className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:underline dark:text-cyan-400"
                  >
                    Inspect original report {selectedAppeal.reportId}
                  </Link>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Secondary Reviewer Determination
              </label>
              <textarea
                rows={3}
                value={reviewerNote}
                onChange={(e) => setReviewerNote(e.target.value)}
                placeholder="Document findings for overturning or upholding the prior moderation decision..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Button
                variant="outline"
                disabled={resolveAppealMutation.isPending}
                onClick={() => handleDecision('overturned')}
              >
                <RotateCcw className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Overturn & Reinstate
              </Button>
              <Button
                variant="danger"
                disabled={resolveAppealMutation.isPending}
                onClick={() => handleDecision('upheld')}
              >
                <XCircle className="h-4 w-4" />
                Uphold Enforcement
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
