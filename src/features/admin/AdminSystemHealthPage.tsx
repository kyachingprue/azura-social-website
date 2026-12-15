'use client';

import {Activity, Cpu, Database, Download, Globe, Server} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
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
import {cn} from '@/src/lib/cn';
import {useAdminAnalyticsQuery} from '@/src/queries';
import {setDateRange} from '@/src/store/slices/dashboardSlice';
import {AnalyticsDateRange} from '@/src/types';
import {exportRowsToCsv} from '@/src/utils/format';

export function AdminSystemHealthPage() {
  useDocumentMeta(
    'Infrastructure & API Health',
    'Monitor regional CDN nodes, service uptime SLAs, gateway latency, and throughput.'
  );

  const dispatch = useAppDispatch();
  const range = useAppSelector((s) => s.dashboard.dateRange);
  const {data, isLoading} = useAdminAnalyticsQuery(range);

  const handleExportTelemetry = () => {
    if (!data?.services.length) return;
    exportRowsToCsv(
      `azura-infrastructure-${range}.csv`,
      data.services.map((svc) => ({
        Service: svc.name,
        Region: svc.region,
        UptimePct: svc.uptimePct,
        P95LatencyMs: svc.p95LatencyMs,
        RequestsPerMin: svc.requestsPerMin,
        ErrorRatePct: svc.errorRatePct,
        Status: svc.status,
      }))
    );
    toast.success('Exported service health telemetry CSV');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            API & Regional Infrastructure
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Gateway throughput, regional cluster latency, media storage allocation, and service uptime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      {/* 4 Infra KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Global 30d Uptime</span>
            <Server className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            99.96%
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            4/5 core services nominal
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Global P95 Latency</span>
            <Activity className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            56 ms
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            -12 ms vs prior period
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Edge Regions Active</span>
            <Globe className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            4 clusters
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            US-West · EU · AP · US-East
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Media CDN Storage</span>
            <Database className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            13.0 TB
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            62% object capacity allocated
          </p>
        </div>
      </div>

      {/* Recharts Telemetry Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            API Throughput & P95 Response Latency
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Gateway request volume (thousands) correlated with P95 latency (ms)
          </p>
          {isLoading || !data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data.series}>
                  <defs>
                    <linearGradient id="infraApiFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#94a3b8" fontSize={12} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    stroke="#94a3b8"
                    fontSize={12}
                    unit="ms"
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{fontSize: '12px'}} />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="apiRequestsK"
                    name="API Requests (K)"
                    stroke={CHART_COLORS.primary}
                    strokeWidth={2.5}
                    fill="url(#infraApiFill)"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="p95LatencyMs"
                    name="P95 Latency (ms)"
                    stroke={CHART_COLORS.secondary}
                    strokeWidth={2.5}
                    dot={{r: 3.5}}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Cluster Latency & Storage (TB)
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Edge response profile across primary deployment regions
          </p>
          {isLoading || !data ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.regionalNodes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="region" stroke="#94a3b8" fontSize={10} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{fontSize: '12px'}} />
                  <Bar
                    dataKey="latencyMs"
                    name="Latency (ms)"
                    fill={CHART_COLORS.primary}
                    radius={[5, 5, 0, 0]}
                    barSize={24}
                  />
                  <Bar
                    dataKey="usersShare"
                    name="Traffic (%)"
                    fill={CHART_COLORS.secondary}
                    radius={[5, 5, 0, 0]}
                    barSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Service Component Status Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Core Platform Service Matrix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Throughput, error rate, and SLA adherence across microservices
            </p>
          </div>
          <Cpu className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#060D1B]/60">
                <th className="px-5 py-3">Service</th>
                <th className="px-5 py-3">Deployment</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Uptime</th>
                <th className="px-5 py-3 text-right">P95</th>
                <th className="px-5 py-3 text-right">Req / Min</th>
                <th className="px-5 py-3 text-right">Error Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.services || []).map((svc) => (
                <tr key={svc.id} className="hover:bg-slate-50/70 dark:hover:bg-[#132038]/50">
                  <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-slate-100">
                    {svc.name}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                    {svc.region}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusLabel
                      tone={svc.status === 'operational' ? 'success' : 'warning'}
                      label={svc.status === 'operational' ? 'Operational' : 'Elevated Latency'}
                    />
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">
                    {svc.uptimePct.toFixed(2)}%
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">
                    {svc.p95LatencyMs} ms
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">
                    {svc.requestsPerMin.toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">
                    {svc.errorRatePct.toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
