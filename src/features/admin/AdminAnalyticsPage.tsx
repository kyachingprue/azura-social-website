'use client';

import {Activity, Download, TrendingUp, UserPlus, Users} from 'lucide-react';
import {useMemo} from 'react';
import {
  Area,
  AreaChart,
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
import {Button} from '@/src/components/ui/Button';
import {Skeleton} from '@/src/components/ui/Skeleton';
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useAdminAnalyticsQuery} from '@/src/queries';
import {setDateRange} from '@/src/store/slices/dashboardSlice';
import {AnalyticsDateRange} from '@/src/types';
import {exportRowsToCsv, formatCurrency} from '@/src/utils/format';

const STREAM_COLORS = [CHART_COLORS.primary, CHART_COLORS.secondary, CHART_COLORS.sky];

export function AdminAnalyticsPage() {
  useDocumentMeta(
    'Growth & Cohort Telemetry',
    'Analyze user acquisition velocity, 12-week retention cohorts, creator activation, and revenue attribution.'
  );

  const dispatch = useAppDispatch();
  const range = useAppSelector((s) => s.dashboard.dateRange);
  const {data, isLoading} = useAdminAnalyticsQuery(range);

  const summary = useMemo(() => {
    const series = data?.series || [];
    const totalSignups = series.reduce((sum, s) => sum + s.newSignups, 0);
    const totalPosts = series.reduce((sum, s) => sum + s.newPosts, 0);
    const totalRevenue = series.reduce((sum, s) => sum + s.revenue, 0);
    const week12Retention =
      data?.cohorts && data.cohorts.length > 0
        ? data.cohorts[data.cohorts.length - 1].retention
        : 52;
    return {totalSignups, totalPosts, totalRevenue, week12Retention};
  }, [data]);

  const handleExport = () => {
    if (!data?.cohorts.length) return;
    exportRowsToCsv(
      `azura-growth-cohorts-${range}.csv`,
      data.cohorts.map((c) => ({
        Cohort: c.cohort,
        RetentionPct: c.retention,
        StickinessPct: c.stickiness,
        CreatorActivationPct: c.creatorActivation,
      }))
    );
    toast.success('Exported cohort retention telemetry CSV');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Growth & Cohort Telemetry
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Acquisition funnels, 12-week retention curves, stickiness ratios, and revenue stream breakdown.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export Cohort CSV
          </Button>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
            {(['7d', '30d', '90d'] as AnalyticsDateRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => dispatch(setDateRange(r))}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-semibold uppercase cursor-pointer transition-colors whitespace-nowrap',
                  range === r
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Telemetry KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>New Accounts ({range.toUpperCase()})</span>
            <UserPlus className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.totalSignups}
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            +16.4% vs prior window
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Week-12 Retention</span>
            <Users className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.week12Retention}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            57% DAU/MAU stickiness
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Creator Publishing Volume</span>
            <Activity className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.totalPosts.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            67% creator activation at wk 12
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Attributed Gross Revenue</span>
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(summary.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            64% recurring SaaS revenue
          </p>
        </div>
      </div>

      {/* Primary Diagrams Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            12-Week Retention & Creator Activation Curve
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Cohort retention (%) alongside DAU/MAU stickiness and creator publishing activation
          </p>
          {isLoading || !data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.cohorts}>
                  <defs>
                    <linearGradient id="cohortRetFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="cohortActFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.25} />
                      <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="cohort" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} unit="%" />
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} />
                  <Legend wrapperStyle={{fontSize: '12px'}} />
                  <Area
                    type="monotone"
                    dataKey="retention"
                    name="User Retention"
                    stroke={CHART_COLORS.primary}
                    strokeWidth={2.5}
                    fill="url(#cohortRetFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="creatorActivation"
                    name="Creator Activation"
                    stroke={CHART_COLORS.secondary}
                    strokeWidth={2.5}
                    fill="url(#cohortActFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="stickiness"
                    name="DAU/MAU Stickiness"
                    stroke={CHART_COLORS.amber}
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Revenue Stream Attribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Monthly run rate split across commercial monetization pillars
          </p>

          {isLoading || !data ? (
            <Skeleton className="mt-4 h-56 w-full" />
          ) : (
            <>
              <div className="mt-2 h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.revenueStreams}
                      dataKey="amount"
                      nameKey="stream"
                      innerRadius={44}
                      outerRadius={70}
                      paddingAngle={3}
                    >
                      {data.revenueStreams.map((item, idx) => (
                        <Cell
                          key={item.stream}
                          fill={STREAM_COLORS[idx % STREAM_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {data.revenueStreams.map((item, idx) => (
                  <div key={item.stream} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{backgroundColor: STREAM_COLORS[idx % STREAM_COLORS.length]}}
                      />
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                        {item.stream}
                      </span>
                    </div>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatCurrency(item.amount)} ({item.share}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Acquisition vs Publishing Composed Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
          Acquisition Velocity vs Content Output ({range.toUpperCase()})
        </h3>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Comparing new user signups, active session volume, and published media posts
        </p>
        {isLoading || !data ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{fontSize: '12px'}} />
                <Bar
                  dataKey="newSignups"
                  name="New Signups"
                  fill={CHART_COLORS.primary}
                  radius={[4, 4, 0, 0]}
                  barSize={22}
                />
                <Line
                  type="monotone"
                  dataKey="newPosts"
                  name="Published Posts"
                  stroke={CHART_COLORS.secondary}
                  strokeWidth={2.5}
                  dot={{r: 3.5}}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
