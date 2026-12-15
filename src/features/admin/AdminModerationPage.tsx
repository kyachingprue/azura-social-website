'use client';

import {CheckCircle2, Scale, ShieldAlert, ShieldCheck, Sliders} from 'lucide-react';
import {useMemo} from 'react';
import {Link} from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {toast} from 'sonner';
import {ChartTooltip} from '@/src/components/shared/ChartTooltip';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {Button} from '@/src/components/ui/Button';
import {Skeleton} from '@/src/components/ui/Skeleton';
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {useModerationAnalyticsQuery} from '@/src/queries';
import {resolveReport} from '@/src/store/slices/dashboardSlice';
import {formatRelativeTime} from '@/src/utils/format';

export function AdminModerationPage() {
  useDocumentMeta(
    'Trust & Safety Oversight',
    'Executive visibility into moderation queue SLA, active appeals, AutoMod rule coverage, and escalations.'
  );

  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const range = useAppSelector((s) => s.dashboard.dateRange);
  const reports = useAppSelector((s) => s.dashboard.reports);
  const appeals = useAppSelector((s) => s.dashboard.appeals);
  const autoModRules = useAppSelector((s) => s.dashboard.autoModRules);
  const users = useAppSelector((s) => s.auth.users);

  const {data, isLoading} = useModerationAnalyticsQuery(range);

  const openReports = useMemo(
    () => reports.filter((r) => r.status === 'pending' || r.status === 'in_review'),
    [reports]
  );
  const criticalReports = useMemo(
    () => openReports.filter((r) => r.priority === 'critical' || r.priority === 'high'),
    [openReports]
  );
  const pendingAppeals = appeals.filter((a) => a.status === 'pending');
  const activeAutoModCount = autoModRules.filter((r) => r.enabled).length;

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      spam: 0,
      harassment: 0,
      copyright: 0,
      misinformation: 0,
      policy_violation: 0,
    };
    reports.forEach((r) => {
      map[r.reason] = (map[r.reason] || 0) + 1;
    });
    return Object.entries(map).map(([reason, count]) => ({
      reason: reason.replace('_', ' '),
      count,
    }));
  }, [reports]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Platform Trust & Safety Oversight
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cross-team visibility into moderation SLAs, open escalations, appeals, and AutoMod policies.
          </p>
        </div>

        <Link to="/admin/settings">
          <Button size="sm" variant="outline">
            <Sliders className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
            Platform Safety Policies
          </Button>
        </Link>
      </div>

      {/* 4 Safety Oversight KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Open Moderation Queue</span>
            <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {openReports.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {criticalReports.length} high/critical flags
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Pending User Appeals</span>
            <Scale className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {pendingAppeals.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {appeals.length} total contested cases
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active AutoMod Rules</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {activeAutoModCount} / {autoModRules.length}
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
            114 triggers intercepted in 24h
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Median Resolution SLA</span>
            <CheckCircle2 className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            11.4 min
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Target threshold: 15.0 min
          </p>
        </div>
      </div>

      {/* Diagrams Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Platform Incident Intake vs Resolved ({range.toUpperCase()})
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Total reports ingested across user flags and AutoMod triggers compared with closed cases
          </p>
          {isLoading || !data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.series}>
                  <defs>
                    <linearGradient id="adminModInc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="adminModRes" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{fontSize: '12px'}} />
                  <Area
                    type="monotone"
                    dataKey="incoming"
                    name="Incoming Flags"
                    stroke={CHART_COLORS.primary}
                    strokeWidth={2.5}
                    fill="url(#adminModInc)"
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved Cases"
                    stroke={CHART_COLORS.secondary}
                    strokeWidth={2.5}
                    fill="url(#adminModRes)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Reports by Policy Category
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Distribution of active and recently resolved incidents
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryCounts}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="reason" stroke="#94a3b8" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey="count"
                  name="Reports"
                  fill={CHART_COLORS.primary}
                  radius={[5, 5, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Admin Executive Escalation Triage */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Open High-Priority Escalations
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Admins can directly inspect the target account or dismiss/resolve escalated cases
          </p>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {openReports.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              All escalated moderation items have been resolved.
            </div>
          ) : (
            openReports.map((rep) => {
              const author = users.find((u) => u.id === rep.targetAuthorId);
              return (
                <div
                  key={rep.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusLabel
                        tone={rep.priority === 'critical' ? 'danger' : 'warning'}
                        label={rep.priority.toUpperCase()}
                      />
                      <span className="font-mono text-xs text-slate-400">{rep.id}</span>
                      <span className="text-xs font-semibold capitalize text-slate-900 dark:text-slate-100">
                        {rep.targetType} · {rep.reason.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatRelativeTime(rep.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                      &quot;{rep.contentExcerpt}&quot;
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Target: @{author?.username || rep.targetAuthorId} · {rep.details}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/admin/users/${rep.targetAuthorId}`}>
                      <Button size="sm" variant="outline">
                        Inspect Account
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      onClick={() => {
                        dispatch(
                          resolveReport({
                            reportId: rep.id,
                            moderatorId: currentUserId,
                            status: 'resolved',
                            actionType: 'content_removed',
                            rationale: 'Resolved via Admin Trust & Safety Oversight.',
                          })
                        );
                        toast.success(`Resolved escalated case ${rep.id}`);
                      }}
                    >
                      Resolve Escalation
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
