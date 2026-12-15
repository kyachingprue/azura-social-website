'use client';

import {CheckCircle2, Download, History, ShieldAlert, UserX} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {toast} from 'sonner';
import {ChartTooltip} from '@/src/components/shared/ChartTooltip';
import {type DataColumn, DataTable} from '@/src/components/shared/DataTable';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Button} from '@/src/components/ui/Button';
import {CHART_COLORS} from '@/src/constants';
import {useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {ModerationActionLog} from '@/src/types';
import {exportRowsToCsv, formatRelativeTime} from '@/src/utils/format';

type ActionFilter = 'all' | ModerationActionLog['action'];

export function ModeratorHistoryPage() {
  useDocumentMeta(
    'Moderation Action History',
    'Audit log of content approvals, warnings, removals, appeals, and suspensions.'
  );

  const history = useAppSelector((s) => s.dashboard.moderationHistory);
  const users = useAppSelector((s) => s.auth.users);

  const [actionFilter, setActionFilter] = useState<ActionFilter>('all');

  const filtered = useMemo(() => {
    if (actionFilter === 'all') return history;
    return history.filter((entry) => entry.action === actionFilter);
  }, [history, actionFilter]);

  const breakdownData = useMemo(() => {
    const groups: Record<string, number> = {
      Approved: 0,
      Warnings: 0,
      Removed: 0,
      Suspensions: 0,
      Appeals: 0,
    };
    history.forEach((entry) => {
      if (entry.action === 'approved' || entry.action === 'dismissed') groups.Approved += 1;
      else if (entry.action === 'warning_issued') groups.Warnings += 1;
      else if (entry.action === 'content_removed') groups.Removed += 1;
      else if (entry.action === 'suspended_7d' || entry.action === 'banned')
        groups.Suspensions += 1;
      else groups.Appeals += 1;
    });
    return Object.entries(groups).map(([name, count]) => ({name, count}));
  }, [history]);

  const approvalsCount = history.filter(
    (h) => h.action === 'approved' || h.action === 'appeal_overturned'
  ).length;
  const strictActionsCount = history.filter(
    (h) =>
      h.action === 'content_removed' ||
      h.action === 'suspended_7d' ||
      h.action === 'banned'
  ).length;

  const handleExportCsv = () => {
    exportRowsToCsv(
      'azura-moderation-ledger.csv',
      filtered.map((entry) => {
        const target = users.find((u) => u.id === entry.targetUserId);
        const mod = users.find((u) => u.id === entry.moderatorId);
        return {
          LogID: entry.id,
          ReportID: entry.reportId || 'Direct',
          Action: entry.action,
          TargetUsername: target?.username || entry.targetUserId,
          Moderator: mod?.displayName || entry.moderatorId,
          Rationale: entry.rationale,
          Timestamp: entry.createdAt,
        };
      })
    );
    toast.success(`Exported ${filtered.length} moderation ledger rows`);
  };

  const columns: DataColumn<ModerationActionLog>[] = [
    {
      key: 'action',
      header: 'Action',
      sortable: true,
      sortValue: (e) => e.action,
      render: (entry) => {
        const tone =
          entry.action === 'approved' || entry.action === 'appeal_overturned'
            ? 'success'
            : entry.action === 'warning_issued' || entry.action === 'dismissed'
            ? 'warning'
            : 'danger';
        return (
          <StatusLabel
            tone={tone}
            label={entry.action.replace('_', ' ')}
            className="capitalize"
          />
        );
      },
    },
    {
      key: 'targetUserId',
      header: 'Target Account',
      sortable: true,
      sortValue: (e) => e.targetUserId,
      render: (entry) => {
        const target = users.find((u) => u.id === entry.targetUserId);
        return (
          <div className="flex items-center gap-1 text-xs font-medium text-slate-900 dark:text-slate-100">
            <span>@{target?.username || entry.targetUserId}</span>
            {target && <VerifiedBadge role={target.role} isVerified={target.isVerified} />}
          </div>
        );
      },
    },
    {
      key: 'moderatorId',
      header: 'Reviewed By',
      render: (entry) => {
        const mod = users.find((u) => u.id === entry.moderatorId);
        return (
          <span className="text-xs text-slate-600 dark:text-slate-300">
            {mod?.displayName || entry.moderatorId}
          </span>
        );
      },
    },
    {
      key: 'rationale',
      header: 'Policy Rationale',
      render: (entry) => (
        <p className="max-w-md text-xs text-slate-600 dark:text-slate-300">
          {entry.rationale}
        </p>
      ),
    },
    {
      key: 'createdAt',
      header: 'Logged',
      align: 'right',
      sortable: true,
      sortValue: (e) => e.createdAt,
      render: (entry) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          {formatRelativeTime(entry.createdAt)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Moderation Activity Ledger
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Complete searchable record of decisions, warnings, removals, and appeal outcomes.
          </p>
        </div>

        <Button size="sm" variant="outline" onClick={handleExportCsv}>
          <Download className="h-3.5 w-3.5" />
          Export Ledger CSV
        </Button>
      </div>

      {/* KPIs + Distribution Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-1">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Total Logged Decisions</span>
              <History className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {history.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Cleared & Reinstated</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {approvalsCount}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Removals & Suspensions</span>
              <UserX className="h-4 w-4 text-red-600 dark:text-red-400" />
            </div>
            <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {strictActionsCount}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Enforcement Distribution by Action Type
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Breakdown across approvals, warnings, content removals, and restrictions
              </p>
            </div>
            <ShieldAlert className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdownData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey="count"
                  name="Logged Actions"
                  fill={CHART_COLORS.primary}
                  radius={[6, 6, 0, 0]}
                  barSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
        {(
          [
            {key: 'all', label: 'All Actions'},
            {key: 'approved', label: 'Approved'},
            {key: 'warning_issued', label: 'Warnings'},
            {key: 'content_removed', label: 'Removed'},
            {key: 'suspended_7d', label: 'Suspended'},
            {key: 'appeal_overturned', label: 'Overturned'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActionFilter(tab.key)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
              actionFilter === tab.key
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search rationale, action, or account..."
        searchFilter={(entry, q) => {
          const target = users.find((u) => u.id === entry.targetUserId);
          return (
            entry.rationale.toLowerCase().includes(q) ||
            entry.action.toLowerCase().includes(q) ||
            Boolean(target?.username.toLowerCase().includes(q))
          );
        }}
      />
    </div>
  );
}
