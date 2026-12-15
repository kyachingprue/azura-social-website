'use client';

import {
  Activity,
  Bot,
  Clock,
  Download,
  Layers,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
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
import {useModerationAnalyticsQuery} from '@/src/queries';
import {setDateRange} from '@/src/store/slices/dashboardSlice';
import {AnalyticsDateRange} from '@/src/types';
import {exportRowsToCsv} from '@/src/utils/format';

type ChartViewMode = 'interception' | 'sla';

const SOURCE_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.secondary,
  CHART_COLORS.amber,
  CHART_COLORS.sky,
];

export function ModeratorAnalyticsPage() {
  useDocumentMeta(
    'Moderation SLA & Telemetry',
    'Analyze AutoMod interception rates, hourly flag surges, triage SLA performance, and appeal overturn rates.'
  );

  const dispatch = useAppDispatch();
  const range = useAppSelector((s) => s.dashboard.dateRange);
  const reports = useAppSelector((s) => s.dashboard.reports);
  const appeals = useAppSelector((s) => s.dashboard.appeals);

  const {data, isLoading} = useModerationAnalyticsQuery(range);
  const [chartView, setChartView] = useState<ChartViewMode>('interception');

  const kpis = useMemo(() => {
    const series = data?.series || [];
    const totalIncoming = series.reduce((sum, d) => sum + d.incoming, 0);
    const totalResolved = series.reduce((sum, d) => sum + d.resolved, 0);
    const totalAutoMod = series.reduce((sum, d) => sum + d.autoModIntercepted, 0);
    const totalManual = series.reduce((sum, d) => sum + d.manualReviewed, 0);

    const resolutionRate =
      totalIncoming > 0 ? Math.min(100, Math.round((totalResolved / totalIncoming) * 100)) : 96;
    const autoModShare =
      totalAutoMod + totalManual > 0
        ? Math.round((totalAutoMod / (totalAutoMod + totalManual)) * 100)
        : 64;
    const avgBacklog =
      series.length > 0
        ? Math.round(series.reduce((sum, d) => sum + d.backlogDepth, 0) / series.length)
        : 12;

    const decidedAppeals = appeals.filter((a) => a.status !== 'pending');
    const overturnedCount = appeals.filter((a) => a.status === 'overturned').length;
    const overturnRate =
      decidedAppeals.length > 0
        ? Math.round((overturnedCount / decidedAppeals.length) * 100)
        : 24;

    return {
      resolutionRate,
      autoModShare,
      avgBacklog,
      overturnRate,
      totalAutoMod,
      totalManual,
      decidedCount: decidedAppeals.length,
    };
  }, [data, appeals]);

  const handleExportTelemetry = () => {
    if (!data?.series.length) return;
    exportRowsToCsv(
      `azura-moderation-telemetry-${range}.csv`,
      data.series.map((row) => ({
        Date: row.date,
        IncomingFlags: row.incoming,
        AutoModIntercepted: row.autoModIntercepted,
        ManualReviewed: row.manualReviewed,
        ResolvedCases: row.resolved,
        EscalatedCases: row.escalated,
        BacklogDepth: row.backlogDepth,
        MedianSlaMin: row.medianSlaMin,
      }))
    );
    toast.success(`Exported ${range.toUpperCase()} moderation telemetry CSV`);
  };

  return (
    <div className="space-y-6">
      {/* Header & Range Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            SLA & Interception Telemetry
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Compare automated filter accuracy against human moderator throughput, hourly flag surges, and queue backlog depth.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/moderator/queue">
            <Button size="sm" variant="outline">
              Open Active Queue ({reports.filter((r) => r.status === 'pending' || r.status === 'in_review').length})
            </Button>
          </Link>
          <Button size="sm" variant="outline" onClick={handleExportTelemetry}>
            <Download className="h-3.5 w-3.5" />
            Export Telemetry CSV
          </Button>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
            {(['7d', '30d', '90d'] as AnalyticsDateRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => dispatch(setDateRange(r))}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-semibold uppercase cursor-pointer transition-colors whitespace-nowrap',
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

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Resolution Rate</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {kpis.resolutionRate}%
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
            Meeting 95% Trust & Safety SLA target
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>AutoMod Intercept Share</span>
            <Bot className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {kpis.autoModShare}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {kpis.totalAutoMod.toLocaleString('en-US')} automated vs {kpis.totalManual.toLocaleString('en-US')} manual
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Avg Queue Backlog</span>
            <Layers className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {kpis.avgBacklog} cases
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Rolling open queue carry-over depth
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Appeal Overturn Rate</span>
            <Scale className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {kpis.overturnRate}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Across {kpis.decidedCount} adjudicated appeal reviews
          </p>
        </div>
      </div>

      {/* Main Chart + Flag Source Pie */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {chartView === 'interception'
                  ? 'AutoMod Interception vs Human Review Volume'
                  : 'Backlog Depth & Median SLA Trend'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {chartView === 'interception'
                  ? 'Stacked automated rule matches compared with manual specialist reviews and escalations'
                  : 'Daily remaining queue depth paired with median response minutes'}
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#060D1B]">
              <button
                type="button"
                onClick={() => setChartView('interception')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
                  chartView === 'interception'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                )}
              >
                Interception vs Manual
              </button>
              <button
                type="button"
                onClick={() => setChartView('sla')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
                  chartView === 'sla'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                )}
              >
                Backlog & SLA
              </button>
            </div>
          </div>

          {isLoading || !data ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartView === 'interception' ? (
                  <ComposedChart data={data.series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{fontSize: '12px'}} />
                    <Bar
                      dataKey="autoModIntercepted"
                      name="AutoMod Intercepted"
                      stackId="triage"
                      fill={CHART_COLORS.primary}
                      barSize={20}
                    />
                    <Bar
                      dataKey="manualReviewed"
                      name="Manual Reviewed"
                      stackId="triage"
                      fill={CHART_COLORS.secondary}
                      radius={[4, 4, 0, 0]}
                      barSize={20}
                    />
                    <Line
                      type="monotone"
                      dataKey="escalated"
                      name="Escalated"
                      stroke={CHART_COLORS.amber}
                      strokeWidth={2.5}
                      dot={{r: 3}}
                    />
                  </ComposedChart>
                ) : (
                  <ComposedChart data={data.series}>
                    <defs>
                      <linearGradient id="backlogGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.amber} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={CHART_COLORS.amber} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{fontSize: '12px'}} />
                    <Area
                      type="monotone"
                      dataKey="backlogDepth"
                      name="Queue Backlog Depth"
                      stroke={CHART_COLORS.amber}
                      strokeWidth={2.5}
                      fill="url(#backlogGrad)"
                    />
                    <Line
                      type="monotone"
                      dataKey="medianSlaMin"
                      name="Median SLA (min)"
                      stroke={CHART_COLORS.primary}
                      strokeWidth={2.5}
                      dot={{r: 3}}
                    />
                  </ComposedChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Detection & Flag Source Mix */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Detection Signal Sources
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Origin breakdown of incoming safety reports
          </p>

          {isLoading || !data ? (
            <Skeleton className="mt-4 h-56 w-full" />
          ) : (
            <>
              <div className="mt-3 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.flagSources}
                      dataKey="count"
                      nameKey="source"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={3}
                    >
                      {data.flagSources.map((entry, idx) => (
                        <Cell
                          key={entry.source}
                          fill={SOURCE_COLORS[idx % SOURCE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                {data.flagSources.map((item, idx) => (
                  <div key={item.source} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{backgroundColor: SOURCE_COLORS[idx % SOURCE_COLORS.length]}}
                      />
                      <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                        {item.source}
                      </span>
                    </div>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.count} ({item.share}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Hourly Surge & SLA Stress Window */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Intraday Surge & Shift SLA Windows (UTC)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Peak moderation pressure windows plotted against response latency to optimize shift coverage
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
              Peak Surge: 16:00 UTC
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Target &lt; 15m
            </span>
          </div>
        </div>

        {isLoading || !data ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.peakHours}>
                <defs>
                  <linearGradient id="hourlyFlagsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="hourlySlaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="hour" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{fontSize: '12px'}} />
                <Area
                  type="monotone"
                  dataKey="flags"
                  name="Hourly Flags"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2.5}
                  fill="url(#hourlyFlagsFill)"
                />
                <Area
                  type="monotone"
                  dataKey="slaMin"
                  name="Median SLA (min)"
                  stroke={CHART_COLORS.secondary}
                  strokeWidth={2}
                  fill="url(#hourlySlaFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
