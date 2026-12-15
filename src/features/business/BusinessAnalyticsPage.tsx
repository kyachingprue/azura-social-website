'use client';

import {Clock, Download, Globe2, TrendingUp, Users} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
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
import {useBusinessAnalyticsQuery} from '@/src/queries';
import {setDateRange} from '@/src/store/slices/dashboardSlice';
import {AnalyticsDateRange} from '@/src/types';
import {exportRowsToCsv, formatCompactNumber} from '@/src/utils/format';

const PIE_PALETTE = [
  CHART_COLORS.primary,
  CHART_COLORS.secondary,
  CHART_COLORS.sky,
  CHART_COLORS.slate,
];

export function BusinessAnalyticsPage() {
  useDocumentMeta(
    'Audience Analytics',
    'Deep-dive into follower growth, optimal posting hours, age cohorts, and regional distribution.'
  );

  const dispatch = useAppDispatch();
  const range = useAppSelector((s) => s.dashboard.dateRange);
  const {data, isLoading} = useBusinessAnalyticsQuery(range);

  const series = data?.series || [];
  const latestFollowers = series[series.length - 1]?.followers || 64200;
  const totalVisits = series.reduce((sum, item) => sum + item.profileVisits, 0);
  const totalSaves = series.reduce((sum, item) => sum + item.saves, 0);

  const handleExport = () => {
    if (!series.length) return;
    exportRowsToCsv(
      `azura-audience-analytics-${range}.csv`,
      series.map((row) => ({
        Period: row.date,
        Followers: row.followers,
        ProfileVisits: row.profileVisits,
        Impressions: row.impressions,
        Likes: row.likes,
        Comments: row.comments,
        Shares: row.shares,
        Saves: row.saves,
      }))
    );
    toast.success('Audience analytics CSV downloaded');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Audience & Follower Intelligence
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Follower growth velocity, engagement signals, optimal posting windows, and demographics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button size="sm" variant="outline" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
            {(['7d', '30d', '90d'] as AnalyticsDateRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => dispatch(setDateRange(r))}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium uppercase cursor-pointer transition-colors',
                  range === r
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Audience KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Current Followers</span>
            <Users className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {formatCompactNumber(latestFollowers)}
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            +4.8% retention velocity
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Profile Visits</span>
            <TrendingUp className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {formatCompactNumber(totalVisits)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            14.2% link-in-bio CTR
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>High-Intent Saves</span>
            <Globe2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {formatCompactNumber(totalSaves)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Strongest on design carousels
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Peak Engagement Hour</span>
            <Clock className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">6:00 PM</p>
          <p className="mt-1 text-xs text-blue-600 dark:text-cyan-400">
            94/100 audience activity index
          </p>
        </div>
      </div>

      {/* Dual-Axis Follower Growth + Profile Visits */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Follower Trajectory & Profile Visits
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Cumulative follower base paired with profile discovery visits ({range.toUpperCase()})
          </p>
          {isLoading || !data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data.series}>
                  <defs>
                    <linearGradient id="analyticsVisitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="date" tick={{fontSize: 12}} stroke="#94a3b8" />
                  <YAxis yAxisId="left" tick={{fontSize: 12}} stroke="#94a3b8" />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={['auto', 'auto']}
                    tick={{fontSize: 12}}
                    stroke="#94a3b8"
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="profileVisits"
                    name="Profile Visits"
                    stroke={CHART_COLORS.secondary}
                    strokeWidth={2}
                    fill="url(#analyticsVisitGrad)"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="followers"
                    name="Total Followers"
                    stroke={CHART_COLORS.primary}
                    strokeWidth={2.5}
                    dot={{r: 4, fill: CHART_COLORS.primary}}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Optimal Posting Windows */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Optimal Posting Windows
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Audience online activity & average reach by local hour
          </p>
          {isLoading || !data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.postingWindows}>
                  <defs>
                    <linearGradient id="postingWindowGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.32} />
                      <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                  <XAxis dataKey="hour" tick={{fontSize: 12}} stroke="#94a3b8" />
                  <YAxis tick={{fontSize: 12}} stroke="#94a3b8" />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="reach"
                    name="Avg Reach"
                    stroke={CHART_COLORS.primary}
                    strokeWidth={2.5}
                    fill="url(#postingWindowGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Stacked Engagement Signals */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Engagement Signals Breakdown
        </h3>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Likes, saves, shares, and comments across {range.toUpperCase()}
        </p>
        {isLoading || !data ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis dataKey="date" tick={{fontSize: 12}} stroke="#94a3b8" />
                <YAxis tick={{fontSize: 12}} stroke="#94a3b8" />
                <Tooltip content={<ChartTooltip />} />
                <Legend />
                <Bar dataKey="likes" name="Likes" stackId="s" fill={CHART_COLORS.primary} />
                <Bar dataKey="saves" name="Saves" stackId="s" fill={CHART_COLORS.secondary} />
                <Bar dataKey="shares" name="Shares" stackId="s" fill={CHART_COLORS.sky} />
                <Bar
                  dataKey="comments"
                  name="Comments"
                  stackId="s"
                  fill={CHART_COLORS.emerald}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Demographics & Regions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Age Demographics
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Share of active engaged followers by age cohort
          </p>
          {isLoading || !data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.demographics}
                    dataKey="percentage"
                    nameKey="segment"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {data.demographics.map((_, idx) => (
                      <Cell key={idx} fill={PIE_PALETTE[idx % PIE_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Regional Distribution
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Top geographic markets driving impressions and trade inquiries
          </p>
          <div className="space-y-4 pt-2">
            {(data?.regions || []).map((reg) => (
              <div key={reg.region}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {reg.region}
                  </span>
                  <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                    {reg.share}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500"
                    style={{width: `${reg.share}%`}}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
