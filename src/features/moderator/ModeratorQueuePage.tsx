'use client';

import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  ShieldAlert,
  Trash2,
  UserX,
  XCircle,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {useNavigate, useParams} from 'react-router-dom';
import {toast} from 'sonner';
import {type DataColumn, DataTable} from '@/src/components/shared/DataTable';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useBulkResolveReportsMutation, useResolveReportMutation} from '@/src/mutations';
import {selectCurrentUser} from '@/src/store/selectors';
import {updateUserStatus} from '@/src/store/slices/authSlice';
import {claimReport} from '@/src/store/slices/dashboardSlice';
import {removePostByModeration} from '@/src/store/slices/feedSlice';
import {ModerationReport, ReportPriority, ReportStatus, ReportTargetType} from '@/src/types';
import {exportRowsToCsv, formatRelativeTime} from '@/src/utils/format';

const POLICY_TEMPLATES = [
  {
    label: '§4.2 Automated Spam',
    text: 'Removed automated promotional or mass-mention spam violating Section 4.2 of Community Guidelines.',
  },
  {
    label: '§2.1 Harassment',
    text: 'Issued enforcement action for targeted harassment and hostile conduct under Section 2.1.',
  },
  {
    label: '§5.1 Attribution',
    text: 'Verified copyright / unattributed media claim under Section 5.1 Creator Attribution Policy.',
  },
  {
    label: '§3.3 False Positive',
    text: 'Reviewed original context and confirmed no guideline violation occurred; cleared automated flag.',
  },
];

export function ModeratorQueuePage() {
  useDocumentMeta(
    'Moderation Queue',
    'Review priority-sorted reports, inspect content, run batch triage, and enforce policy.'
  );

  const {reportId} = useParams<{reportId?: string}>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const currentUser = useAppSelector(selectCurrentUser);
  const reports = useAppSelector((s) => s.dashboard.reports);
  const users = useAppSelector((s) => s.auth.users);
  const history = useAppSelector((s) => s.dashboard.moderationHistory);

  const resolveMutation = useResolveReportMutation();
  const bulkResolveMutation = useBulkResolveReportsMutation();

  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | ReportPriority>('all');
  const [targetFilter, setTargetFilter] = useState<'all' | ReportTargetType>('all');
  const [activeReportId, setActiveReportId] = useState<string | null>(null);
  const [rationale, setRationale] = useState('');
  const activeReport =
    reports.find((report) => report.id === (reportId ?? activeReportId)) ?? null;

  // Sync deep-linked /moderator/queue/:reportId parameter
  useEffect(() => {
    if (!reportId) return;
    const matched = reports.find((r) => r.id === reportId);
    if (!matched) {
      toast.error(`Report ${reportId} not found in queue`);
      navigate('/moderator/queue', {replace: true});
    }
  }, [reportId, reports, navigate]);

  const filtered = useMemo(() => {
    const priorityRank: Record<ReportPriority, number> = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
    };
    return [...reports]
      .filter((r) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
        if (targetFilter !== 'all' && r.targetType !== targetFilter) return false;
        return true;
      })
      .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);
  }, [reports, statusFilter, priorityFilter, targetFilter]);

  const pendingCount = reports.filter((r) => r.status === 'pending').length;
  const inReviewCount = reports.filter((r) => r.status === 'in_review').length;
  const criticalCount = reports.filter(
    (r) => r.priority === 'critical' && r.status !== 'resolved' && r.status !== 'dismissed'
  ).length;
  const resolvedCount = reports.filter(
    (r) => r.status === 'resolved' || r.status === 'dismissed'
  ).length;

  const openCase = (report: ModerationReport) => {
    setActiveReportId(report.id);
    setRationale(report.resolutionNote || '');
    if (reportId !== report.id) {
      navigate(`/moderator/queue/${report.id}`);
    }
  };

  const closeCaseModal = () => {
    setActiveReportId(null);
    setRationale('');
    if (reportId) {
      navigate('/moderator/queue', {replace: true});
    }
  };

  const renderStatus = (status: ReportStatus) => {
    switch (status) {
      case 'resolved':
        return <StatusLabel tone="success" label="Resolved" />;
      case 'in_review':
        return <StatusLabel tone="info" label="In Review" />;
      case 'dismissed':
        return <StatusLabel tone="neutral" label="Dismissed" />;
      default:
        return <StatusLabel tone="warning" label="Pending" />;
    }
  };

  const columns: DataColumn<ModerationReport>[] = [
    {
      key: 'targetType',
      header: 'Case & Excerpt',
      sortable: true,
      sortValue: (r) => r.reason,
      render: (r) => {
        const author = users.find((u) => u.id === r.targetAuthorId);
        return (
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[11px] text-slate-400">{r.id}</span>
              <span className="font-semibold capitalize text-slate-900 dark:text-slate-100">
                {r.targetType} · {r.reason.replace('_', ' ')}
              </span>
              {author && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  (@{author.username}
                  <VerifiedBadge role={author.role} isVerified={author.isVerified} />)
                </span>
              )}
            </div>
            <p className="mt-0.5 max-w-md truncate text-xs text-slate-500 dark:text-slate-400">
              {r.contentExcerpt}
            </p>
          </div>
        );
      },
    },
    {
      key: 'priority',
      header: 'Priority',
      sortable: true,
      sortValue: (r) => r.priority,
      render: (r) => {
        const tone =
          r.priority === 'critical' || r.priority === 'high'
            ? 'danger'
            : r.priority === 'medium'
            ? 'warning'
            : 'neutral';
        return <StatusLabel tone={tone} label={r.priority.toUpperCase()} />;
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (r) => r.status,
      render: (r) => renderStatus(r.status),
    },
    {
      key: 'createdAt',
      header: 'Age',
      sortable: true,
      sortValue: (r) => r.createdAt,
      render: (r) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          {formatRelativeTime(r.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Inspection',
      align: 'right',
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation();
            openCase(r);
          }}
        >
          <Eye className="h-3.5 w-3.5" />
          Inspect
        </Button>
      ),
    },
  ];

  const handleAction = async (
    actionType: 'approved' | 'dismissed' | 'content_removed' | 'warning_issued' | 'suspended_7d' | 'banned'
  ) => {
    if (!activeReport) return;
    const note =
      rationale.trim() ||
      `Executed ${actionType.replace('_', ' ')} following policy review.`;

    if (actionType === 'content_removed' && activeReport.targetType === 'post') {
      dispatch(removePostByModeration(activeReport.targetId));
    }
    if (actionType === 'suspended_7d') {
      dispatch(
        updateUserStatus({userId: activeReport.targetAuthorId, status: 'suspended'})
      );
    }
    if (actionType === 'banned') {
      dispatch(updateUserStatus({userId: activeReport.targetAuthorId, status: 'banned'}));
    }

    await resolveMutation.mutateAsync({
      reportId: activeReport.id,
      status: actionType === 'dismissed' ? 'dismissed' : 'resolved',
      actionType,
      rationale: note,
    });
    closeCaseModal();
  };

  const handleBulkDismiss = async (selectedIds: string[]) => {
    await bulkResolveMutation.mutateAsync({
      reportIds: selectedIds,
      status: 'resolved',
      actionType: 'approved',
      rationale: 'Batch reviewed and cleared as policy-compliant during queue triage.',
    });
  };

  const handleExportQueue = () => {
    exportRowsToCsv(
      'azura-moderation-queue.csv',
      filtered.map((r) => ({
        ReportID: r.id,
        TargetType: r.targetType,
        Reason: r.reason,
        Priority: r.priority,
        Status: r.status,
        AuthorID: r.targetAuthorId,
        Excerpt: r.contentExcerpt,
        CreatedAt: r.createdAt,
      }))
    );
    toast.success(`Exported ${filtered.length} queue cases to CSV`);
  };

  const activeAuthor = activeReport
    ? users.find((u) => u.id === activeReport.targetAuthorId)
    : null;
  const activeReporter = activeReport
    ? users.find((u) => u.id === activeReport.reporterId)
    : null;
  const activeAuthorHistoryCount = activeReport
    ? history.filter((h) => h.targetUserId === activeReport.targetAuthorId).length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Priority Moderation Queue
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Triage reported posts, comments, and accounts with policy citations and batch actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExportQueue}>
            <Download className="h-3.5 w-3.5" />
            Export Queue CSV
          </Button>
          {currentUser && (
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 dark:border-slate-800 dark:bg-[#0B1426]">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                {currentUser.displayName}
              </span>
              <VerifiedBadge role={currentUser.role} isVerified={currentUser.isVerified} />
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                @{currentUser.username}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Pending Triage</span>
            <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active In Review</span>
            <Clock className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {inReviewCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Critical Priority Open</span>
            <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {criticalCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Resolved & Dismissed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {resolvedCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
          {(['all', 'pending', 'in_review', 'resolved', 'dismissed'] as const).map((st) => (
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
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | ReportPriority)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-200"
        >
          <option value="all">All Priorities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          aria-label="Filter by target type"
          value={targetFilter}
          onChange={(e) => setTargetFilter(e.target.value as 'all' | ReportTargetType)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-200"
        >
          <option value="all">All Targets</option>
          <option value="post">Posts</option>
          <option value="comment">Comments</option>
          <option value="user">Accounts</option>
        </select>
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        selectable
        bulkActionLabel="Batch Approve Selected"
        onBulkAction={handleBulkDismiss}
        searchPlaceholder="Search report ID, excerpt, or reason..."
        searchFilter={(row, q) =>
          row.id.toLowerCase().includes(q) ||
          row.contentExcerpt.toLowerCase().includes(q) ||
          row.reason.toLowerCase().includes(q) ||
          row.details.toLowerCase().includes(q)
        }
        onRowClick={openCase}
      />

      {/* Deep-linked Case Inspection Modal */}
      <Modal
        open={Boolean(activeReport)}
        onClose={closeCaseModal}
        title="Content & Safety Case Review"
        description={
          activeReport
            ? `Case ${activeReport.id} · ${activeReport.targetType.toUpperCase()} · ${activeReport.priority.toUpperCase()} priority`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {activeReport && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#060D1B]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Flagged Content Excerpt
                </p>
                {activeReport.status === 'pending' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      dispatch(claimReport(activeReport.id));
                      toast.success(`Claimed case ${activeReport.id} for active review`);
                    }}
                  >
                    <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                    Claim Review
                  </Button>
                )}
              </div>

              <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                &quot;{activeReport.contentExcerpt}&quot;
              </p>

              <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:grid-cols-3">
                <div>
                  <span>Author: </span>
                  <strong className="inline-flex items-center gap-1 text-slate-800 dark:text-slate-200">
                    @{activeAuthor?.username || activeReport.targetAuthorId}
                    {activeAuthor && (
                      <VerifiedBadge
                        role={activeAuthor.role}
                        isVerified={activeAuthor.isVerified}
                      />
                    )}
                  </strong>
                </div>
                <div>
                  <span>Reporter: </span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    @{activeReporter?.username || activeReport.reporterId}
                  </strong>
                </div>
                <div className="tabular-nums">
                  <span>Prior Logs: </span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {activeAuthorHistoryCount} actions
                  </strong>
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                {activeReport.details}
              </p>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Moderator Rationale / Policy Citation
                </label>
                <span className="text-[11px] text-slate-400">Quick templates:</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {POLICY_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => setRationale(tpl.text)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 cursor-pointer transition-colors"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                placeholder="Document reason for approval, dismissal, warning, content removal, or suspension..."
                className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Button
                variant="outline"
                disabled={resolveMutation.isPending}
                onClick={() => handleAction('approved')}
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Approve
              </Button>
              <Button
                variant="ghost"
                disabled={resolveMutation.isPending}
                onClick={() => handleAction('dismissed')}
              >
                <XCircle className="h-4 w-4" />
                Dismiss
              </Button>
              <Button
                variant="secondary"
                disabled={resolveMutation.isPending}
                onClick={() => handleAction('warning_issued')}
              >
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Warn
              </Button>
              <Button
                variant="danger"
                disabled={resolveMutation.isPending}
                onClick={() => handleAction('content_removed')}
              >
                <Trash2 className="h-4 w-4" />
                Remove Content
              </Button>
              <Button
                variant="danger"
                disabled={resolveMutation.isPending}
                onClick={() => handleAction('suspended_7d')}
              >
                <UserX className="h-4 w-4" />
                Suspend 7d
              </Button>
              <Button
                variant="danger"
                disabled={resolveMutation.isPending}
                onClick={() => handleAction('banned')}
              >
                <Ban className="h-4 w-4" />
                Ban
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
