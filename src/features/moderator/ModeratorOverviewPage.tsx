'use client';

import {
  Activity,
  ArrowUpRight,
  Clock,
  Download,
  Image as ImageIcon,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {toast} from 'sonner';
import {ChartTooltip} from '@/src/components/shared/ChartTooltip';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Button} from '@/src/components/ui/Button';
import {Skeleton} from '@/src/components/ui/Skeleton';
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useModerationAnalyticsQuery} from '@/src/queries';
import {selectCurrentUser} from '@/src/store/selectors';
import {setDateRange} from '@/src/store/slices/dashboardSlice';
import {AnalyticsDateRange} from '@/src/types';
import {exportRowsToCsv, formatRelativeTime} from '@/src/utils/format';

type VelocityMode = 'throughput' | 'sla';

const REASON_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.secondary,
  CHART_COLORS.amber,
  CHART_COLORS.sky,
  CHART_COLORS.slate,
];

export function ModeratorOverviewPage() {
  useDocumentMeta(
    'Safety Overview',
    'Trust & Safety command center for queue SLA velocity, violation telemetry, escalations, and appeals.'
  );

  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  const range = useAppSelector((s) => s.dashboard.dateRange);
  const reports = useAppSelector((s) => s.dashboard.reports);
  const appeals = useAppSelector((s) => s.dashboard.appeals);
  const history = useAppSelector((s) => s.dashboard.moderationHistory);
  const autoModRules = useAppSelector((s) => s.dashboard.autoModRules);
  const watchlistItems = useAppSelector((s) => s.dashboard.watchlistItems);
  const playbooks = useAppSelector((s) => s.dashboard.playbooks);
  const posts = useAppSelector((s) => s.feed.posts);
  const users = useAppSelector((s) => s.auth.users);

  const {data, isLoading} = useModerationAnalyticsQuery(range);
  const [chartMode, setChartMode] = useState<VelocityMode>('throughput');

  const openReports = useMemo(
    () => reports.filter((r) => r.status === 'pending' || r.status === 'in_review'),
    [reports]
  );
  const criticalOpen = useMemo(
    () => openReports.filter((r) => r.priority === 'critical' || r.priority === 'high'),
    [openReports]
  );
  const pendingAppeals = useMemo(
    () => appeals.filter((a) => a.status === 'pending'),
    [appeals]
  );
  const suspendedCount = useMemo(
    () => users.filter((u) => u.status === 'suspended' || u.status === 'banned').length,
    [users]
  );
  const activeAutoModCount = useMemo(
    () => autoModRules.filter((r) => r.enabled).length,
    [autoModRules]
  );

  const reasonBreakdown = useMemo(() => {
    const counts: Record<string, number> = {
      spam: 0,
      harassment: 0,
      copyright: 0,
      misinformation: 0,
      policy_violation: 0,
    };
    reports.forEach((r) => {
      counts[r.reason] = (counts[r.reason] || 0) + 1;
    });
    const labels: Record<string, string> = {
      spam: 'Spam & Bots',
      harassment: 'Harassment',
      copyright: 'Copyright',
      misinformation: 'Misinformation',
      policy_violation: 'Policy Violation',
    };
    const total = Math.max(1, reports.length);
    return Object.entries(counts)
      .map(([key, count]) => ({
        key,
        name: labels[key] || key,
        count,
        share: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  }, [reports]);

  const velocitySummary = useMemo(() => {
    const series = data?.series || [];
    const totalIncoming = series.reduce((sum, item) => sum + item.incoming, 0);
    const totalResolved = series.reduce((sum, item) => sum + item.resolved, 0);
    const avgSla =
      series.length > 0
        ? (series.reduce((sum, item) => sum + item.medianSlaMin, 0) / series.length).toFixed(1)
        : '11.4';
    const resolutionRate =
      totalIncoming > 0 ? Math.min(100, Math.round((totalResolved / totalIncoming) * 100)) : 96;
    return {totalIncoming, totalResolved, avgSla, resolutionRate};
  }, [data]);

  const handleExportSafetyReport = () => {
    if (!data?.series.length) return;
    exportRowsToCsv(
      `azura-trust-safety-${range}.csv`,
      data.series.map((row) => ({
        Period: row.date,
        IncomingReports: row.incoming,
        ResolvedCases: row.resolved,
        EscalatedCases: row.escalated,
        MedianSlaMinutes: row.medianSlaMin,
      }))
    );
    toast.success(`Exported ${range.toUpperCase()} Trust & Safety SLA report`);
  };

  return (
    <div className="space-y-6">
      {/* Executive Moderator Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                {currentUser?.displayName || 'Trust & Safety Desk'}
              </h2>
              {currentUser && (
                <VerifiedBadge
                  role={currentUser.role}
                  isVerified={currentUser.isVerified}
                  size="md"
                />
              )}
              {currentUser && (
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  @{currentUser.username} · ID: {currentUser.id}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Queue SLA compliance, violation breakdown, active appeals, and automated rule coverage.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/moderator/queue">
              <Button size="sm">
                <ShieldAlert className="h-3.5 w-3.5" />
                Open Queue ({openReports.length})
              </Button>
            </Link>
            <Link to="/moderator/analytics">
              <Button size="sm" variant="outline">
                <Activity className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                SLA Telemetry
              </Button>
            </Link>
            <Link to="/moderator/media">
              <Button size="sm" variant="outline">
                <ImageIcon className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                Media Inspector ({posts.length})
              </Button>
            </Link>
            <Link to="/moderator/appeals">
              <Button size="sm" variant="outline">
                <Scale className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                Appeals ({pendingAppeals.length})
              </Button>
            </Link>
            <Button size="sm" variant="outline" onClick={handleExportSafetyReport}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#060D1B]">
              {(['7d', '30d', '90d'] as AnalyticsDateRange[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => dispatch(setDateRange(r))}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-semibold uppercase cursor-pointer transition-colors whitespace-nowrap',
                    range === r
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4 Primary Safety KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Open Moderation Queue</span>
            <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {openReports.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {criticalOpen.length} high/critical priority · {reports.length} total cases
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Median Triage SLA</span>
            <Clock className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {velocitySummary.avgSla} min
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
            Under 15.0m SLA target · {velocitySummary.resolutionRate}% cleared
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Pending User Appeals</span>
            <Scale className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {pendingAppeals.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {appeals.length} total contested · {suspendedCount} restricted accounts
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>AutoMod Rule Coverage</span>
            <Sliders className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {activeAutoModCount} / {autoModRules.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {history.length} policy actions logged in ledger
          </p>
        </div>
      </div>

      {/* Main Analytics Row: Velocity Chart + Violation Mix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {chartMode === 'throughput'
                  ? 'Queue Intake vs Resolution Velocity'
                  : 'Median Triage SLA Latency (Minutes)'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chartMode === 'throughput'
                  ? 'Incoming user/AutoMod flags compared with resolved and escalated cases'
                  : 'Time from report ingestion to first moderator disposition (15m SLA benchmark)'}
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#060D1B]">
              <button
                type="button"
                onClick={() => setChartMode('throughput')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
                  chartMode === 'throughput'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                )}
              >
                Throughput
              </button>
              <button
                type="button"
                onClick={() => setChartMode('sla')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
                  chartMode === 'sla'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                )}
              >
                SLA Latency
              </button>
            </div>
          </div>

          {isLoading || !data ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'throughput' ? (
                  <ComposedChart data={data.series}>
                    <defs>
                      <linearGradient id="modResolvedFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{fontSize: '12px'}} />
                    <Bar
                      dataKey="incoming"
                      name="Incoming Reports"
                      fill={CHART_COLORS.primary}
                      radius={[4, 4, 0, 0]}
                      barSize={18}
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved Cases"
                      stroke={CHART_COLORS.secondary}
                      strokeWidth={2.5}
                      fill="url(#modResolvedFill)"
                    />
                    <Line
                      type="monotone"
                      dataKey="escalated"
                      name="Escalated"
                      stroke={CHART_COLORS.amber}
                      strokeWidth={2}
                      dot={{r: 3}}
                    />
                  </ComposedChart>
                ) : (
                  <ComposedChart data={data.series}>
                    <defs>
                      <linearGradient id="modSlaFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={12}
                      domain={[0, 20]}
                      unit="m"
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{fontSize: '12px'}} />
                    <Area
                      type="monotone"
                      dataKey="medianSlaMin"
                      name="Median Triage (min)"
                      stroke={CHART_COLORS.primary}
                      strokeWidth={2.5}
                      fill="url(#modSlaFill)"
                    />
                  </ComposedChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Violation Category Donut */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Violation Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active report distribution by policy category
          </p>

          <div className="mt-3 h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={reasonBreakdown}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={3}
                >
                  {reasonBreakdown.map((entry, idx) => (
                    <Cell key={entry.key} fill={REASON_COLORS[idx % REASON_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            {reasonBreakdown.map((item, idx) => (
              <div key={item.key} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{backgroundColor: REASON_COLORS[idx % REASON_COLORS.length]}}
                  />
                  <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                    {item.name}
                  </span>
                </div>
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.count} ({item.share}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: High-Priority Escalations + Recent Enforcement Ledger */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Priority Escalations */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Urgent Escalations Requiring Review
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Jump directly into case inspection via deep-linked case routes
              </p>
            </div>
            <Link
              to="/moderator/queue"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-cyan-400 whitespace-nowrap"
            >
              View full queue
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {criticalOpen.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-[#060D1B]">
              <ShieldCheck className="mx-auto h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                All high-priority reports cleared
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Remaining low and medium flags can be reviewed in the standard queue.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {criticalOpen.map((report) => {
                const author = users.find((u) => u.id === report.targetAuthorId);
                return (
                  <div
                    key={report.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusLabel
                          tone={report.priority === 'critical' ? 'danger' : 'warning'}
                          label={report.priority.toUpperCase()}
                        />
                        <span className="font-mono text-xs text-slate-400">{report.id}</span>
                        <span className="text-xs font-semibold capitalize text-slate-900 dark:text-slate-100">
                          {report.targetType} · {report.reason.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-300">
                        &quot;{report.contentExcerpt}&quot;
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Author:{' '}
                        <Link
                          to={`/moderator/users/${report.targetAuthorId}`}
                          className="font-semibold text-blue-600 hover:underline dark:text-cyan-400"
                        >
                          @{author?.username || report.targetAuthorId}
                        </Link>{' '}
                        · {formatRelativeTime(report.createdAt)}
                      </p>
                    </div>
                    <Link to={`/moderator/queue/${report.id}`}>
                      <Button size="sm" variant="outline">
                        Inspect Case
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Enforcement Actions */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Recent Enforcement Ledger
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest policy decisions recorded by Trust Ops
              </p>
            </div>
            <Link
              to="/moderator/history"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-cyan-400 whitespace-nowrap"
            >
              Audit log
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.slice(0, 5).map((entry) => {
              const target = users.find((u) => u.id === entry.targetUserId);
              const tone =
                entry.action === 'approved' || entry.action === 'appeal_overturned'
                  ? 'success'
                  : entry.action === 'warning_issued' || entry.action === 'dismissed'
                  ? 'warning'
                  : 'danger';
              return (
                <div key={entry.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <StatusLabel tone={tone} label={entry.action.replace('_', ' ')} />
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatRelativeTime(entry.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-800 dark:text-slate-200">
                    @{target?.username || entry.targetUserId}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {entry.rationale}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Operations Navigation Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          to="/moderator/analytics"
          className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-[#0B1426] dark:hover:border-cyan-800"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              SLA & Telemetry
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Inspect intraday flag surges & AutoMod ratio
          </p>
        </Link>

        <Link
          to="/moderator/media"
          className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-[#0B1426] dark:hover:border-cyan-800"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Live Media Inspector
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Audit {posts.length} feed posts & short reels directly
          </p>
        </Link>

        <Link
          to="/moderator/watchlists"
          className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-[#0B1426] dark:hover:border-cyan-800"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Watchlists & Surge
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Monitor {watchlistItems.filter((w) => w.enabled).length} trending terms & spam domains
          </p>
        </Link>

        <Link
          to="/moderator/policies"
          className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-[#0B1426] dark:hover:border-cyan-800"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Policy Playbooks
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Browse {playbooks.length} citation standards & strike weights
          </p>
        </Link>

        <Link
          to="/moderator/users"
          className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-[#0B1426] dark:hover:border-cyan-800"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Account Standing
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Manage {suspendedCount} restricted accounts & strikes
          </p>
        </Link>

        <Link
          to="/moderator/settings"
          className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-[#0B1426] dark:hover:border-cyan-800"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              AutoMod Rules Engine
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400" />
          </div>
          <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Configure {activeAutoModCount} active keyword filters & thresholds
          </p>
        </Link>
      </div>
    </div>
  );
}
