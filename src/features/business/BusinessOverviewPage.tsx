'use client';

import {
  ArrowUpRight,
  BarChart2,
  CalendarClock,
  Download,
  Eye,
  HeartHandshake,
  Home,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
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
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Button} from '@/src/components/ui/Button';
import {Skeleton} from '@/src/components/ui/Skeleton';
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useBusinessAnalyticsQuery} from '@/src/queries';
import {selectCurrentUser} from '@/src/store/selectors';
import {advanceLeadStage, setDateRange} from '@/src/store/slices/dashboardSlice';
import {AnalyticsDateRange, BusinessLead} from '@/src/types';
import {exportRowsToCsv, formatCompactNumber, formatCurrency} from '@/src/utils/format';

type OverviewChartMode = 'reach' | 'engagement' | 'followers';

const FORMAT_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.secondary,
  CHART_COLORS.sky,
  CHART_COLORS.slate,
];

export function BusinessOverviewPage() {
  useDocumentMeta(
    'Business Overview',
    'Executive SaaS command center for impressions, reach attribution, campaign ROI, and lead pipeline.'
  );

  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  const range = useAppSelector((s) => s.dashboard.dateRange);
  const campaigns = useAppSelector((s) => s.dashboard.campaigns);
  const leads = useAppSelector((s) => s.dashboard.leads);
  const posts = useAppSelector((s) => s.feed.posts);
  const activePlanCode = useAppSelector((s) => s.dashboard.activePlanCode);
  const {data, isLoading} = useBusinessAnalyticsQuery(range);

  const [chartMode, setChartMode] = useState<OverviewChartMode>('reach');
  const [postFilter, setPostFilter] = useState<'all' | 'design' | 'architecture' | 'photography'>('all');

  const totals = useMemo(() => {
    const series = data?.series || [];
    const totalImpressions = series.reduce((acc, item) => acc + item.impressions, 0);
    const totalOrganic = series.reduce((acc, item) => acc + item.organicReach, 0);
    const totalPaid = series.reduce((acc, item) => acc + item.paidReach, 0);
    const totalEngagement = series.reduce((acc, item) => acc + item.engagement, 0);
    const totalProfileVisits = series.reduce((acc, item) => acc + item.profileVisits, 0);
    const engagementRate =
      totalImpressions > 0 ? ((totalEngagement / totalImpressions) * 100).toFixed(2) : '6.84';
    const organicShare =
      totalImpressions > 0 ? Math.round((totalOrganic / totalImpressions) * 100) : 68;
    const paidShare = 100 - organicShare;

    return {
      totalImpressions,
      totalOrganic,
      totalPaid,
      totalEngagement,
      totalProfileVisits,
      engagementRate,
      organicShare,
      paidShare,
    };
  }, [data]);

  const activeSpend = campaigns.reduce((sum, c) => sum + c.spent, 0);
  const totalBudget = campaigns.reduce((sum, c) => sum + c.budget, 0);
  const totalConversions = campaigns.reduce((sum, c) => sum + c.conversions, 0);
  const pipelineValue = leads.reduce((sum, l) => sum + l.estimatedValue, 0);

  const campaignChartData = useMemo(
    () =>
      campaigns.map((c) => ({
        name: c.name.length > 18 ? `${c.name.slice(0, 18)}…` : c.name,
        budget: c.budget,
        spent: c.spent,
        conversions: c.conversions,
      })),
    [campaigns]
  );

  const topPosts = useMemo(() => {
    return [...posts]
      .filter((p) => p.status === 'published')
      .filter((p) => (postFilter === 'all' ? true : p.category === postFilter))
      .sort((a, b) => b.impressionsCount - a.impressionsCount)
      .slice(0, 5);
  }, [posts, postFilter]);

  const handleExportReport = () => {
    if (!data?.series.length) return;
    exportRowsToCsv(
      `azura-business-overview-${range}.csv`,
      data.series.map((row) => ({
        Period: row.date,
        Impressions: row.impressions,
        OrganicReach: row.organicReach,
        PaidReach: row.paidReach,
        Engagement: row.engagement,
        Likes: row.likes,
        Comments: row.comments,
        Shares: row.shares,
        Saves: row.saves,
        ProfileVisits: row.profileVisits,
        Followers: row.followers,
      }))
    );
    toast.success(`Exported ${range.toUpperCase()} performance report CSV`);
  };

  return (
    <div className="space-y-6">
      {/* Executive Header + Verified Identity + Command Actions */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
                {currentUser?.displayName || 'Business Performance'}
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
              Audience reach attribution, content ROI, and live lead velocity · Workspace Plan:{' '}
              <span className="font-semibold capitalize text-blue-600 dark:text-cyan-400">
                {activePlanCode}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link to="/">
              <Button size="sm" variant="outline">
                <Home className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                Open Social Feed
              </Button>
            </Link>
            <Link to="/business/posts">
              <Button size="sm" variant="outline">
                <CalendarClock className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                Schedule Post
              </Button>
            </Link>
            <Button size="sm" variant="outline" onClick={handleExportReport}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>

            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#060D1B]">
              {(['7d', '30d', '90d'] as AnalyticsDateRange[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => dispatch(setDateRange(r))}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-semibold uppercase cursor-pointer transition-colors',
                    range === r
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-xs'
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

      {/* Production KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Total Impressions ({range.toUpperCase()})</span>
            <Eye className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCompactNumber(totals.totalImpressions || 144100)}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5" />
              +18.4%
            </span>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {totals.organicShare}% organic · {totals.paidShare}% paid
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Engagement Rate</span>
            <HeartHandshake className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {totals.engagementRate}%
          </p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5" />
              +0.9%
            </span>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {formatCompactNumber(totals.totalEngagement)} interactions
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Audience & Profile Visits</span>
            <Users className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCompactNumber(currentUser?.followersCount || 64200)}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5" />
              +790 net
            </span>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {formatCompactNumber(totals.totalProfileVisits)} visits
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-medium">Ad Spend & Pipeline ROI</span>
            <BarChart2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(activeSpend)}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-cyan-400 tabular-nums">
              {totalConversions} conv.
            </span>
            <span className="text-slate-500 dark:text-slate-400 tabular-nums">
              {formatCurrency(pipelineValue)} pipeline
            </span>
          </div>
        </div>
      </div>

      {/* Primary Interactive Recharts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Multi-Mode Trajectory Chart */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                {chartMode === 'reach'
                  ? 'Organic vs Paid Reach Trajectory'
                  : chartMode === 'engagement'
                  ? 'Multi-Signal Engagement Breakdown'
                  : 'Follower Growth & Profile Visits'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Interactive attribution telemetry ({range.toUpperCase()})
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#060D1B]">
              {(
                [
                  {id: 'reach', label: 'Reach'},
                  {id: 'engagement', label: 'Interactions'},
                  {id: 'followers', label: 'Growth'},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartMode(tab.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors',
                    chartMode === tab.id
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {isLoading || !data ? (
            <Skeleton className="h-72 w-full" />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'reach' ? (
                  <AreaChart data={data.series}>
                    <defs>
                      <linearGradient id="azuraOrganicGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.34} />
                        <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="azuraPaidGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.34} />
                        <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="date" tick={{fontSize: 12}} stroke="#94a3b8" />
                    <YAxis tick={{fontSize: 12}} stroke="#94a3b8" />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend />
                    <Area
                      type="monotone"
                      dataKey="organicReach"
                      name="Organic Reach"
                      stroke={CHART_COLORS.primary}
                      strokeWidth={2.5}
                      fill="url(#azuraOrganicGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="paidReach"
                      name="Paid Reach"
                      stroke={CHART_COLORS.secondary}
                      strokeWidth={2.5}
                      fill="url(#azuraPaidGrad)"
                    />
                  </AreaChart>
                ) : chartMode === 'engagement' ? (
                  <BarChart data={data.series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                    <XAxis dataKey="date" tick={{fontSize: 12}} stroke="#94a3b8" />
                    <YAxis tick={{fontSize: 12}} stroke="#94a3b8" />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend />
                    <Bar
                      dataKey="likes"
                      name="Likes"
                      stackId="eng"
                      fill={CHART_COLORS.primary}
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="saves"
                      name="Saves"
                      stackId="eng"
                      fill={CHART_COLORS.secondary}
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="shares"
                      name="Shares"
                      stackId="eng"
                      fill={CHART_COLORS.sky}
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="comments"
                      name="Comments"
                      stackId="eng"
                      fill={CHART_COLORS.emerald}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                ) : (
                  <ComposedChart data={data.series}>
                    <defs>
                      <linearGradient id="azuraVisitGrad" x1="0" y1="0" x2="0" y2="1">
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
                      fill="url(#azuraVisitGrad)"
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
                )}
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Content Format Performance Donut */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-[#0B1426] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Content Format Mix
              </h3>
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Impressions share & engagement rate by format
            </p>
          </div>

          {isLoading || !data ? (
            <Skeleton className="h-52 w-full" />
          ) : (
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.contentMix}
                    dataKey="share"
                    nameKey="format"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={4}
                  >
                    {data.contentMix.map((_, idx) => (
                      <Cell key={idx} fill={FORMAT_COLORS[idx % FORMAT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v}% share`} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            {(data?.contentMix || []).map((item, idx) => (
              <div key={item.format} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-xs shrink-0"
                    style={{backgroundColor: FORMAT_COLORS[idx % FORMAT_COLORS.length]}}
                  />
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {item.format}
                  </span>
                </div>
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.share}% · {item.engagementRate}% ER
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Row: Campaign Budget vs Spend + Qualified Leads Pipeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Campaign Budget Utilization
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {formatCurrency(activeSpend)} spent of {formatCurrency(totalBudget)} allocated
              </p>
            </div>
            <Link
              to="/business/campaigns"
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-cyan-400"
            >
              Manage Campaigns
            </Link>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={campaignChartData} layout="vertical" margin={{left: 10}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                <XAxis type="number" tick={{fontSize: 11}} stroke="#94a3b8" />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={130}
                  tick={{fontSize: 11}}
                  stroke="#94a3b8"
                />
                <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />} />
                <Legend />
                <Bar
                  dataKey="budget"
                  name="Budget"
                  fill="#94a3b8"
                  fillOpacity={0.35}
                  radius={[0, 4, 4, 0]}
                />
                <Bar
                  dataKey="spent"
                  name="Spent"
                  fill={CHART_COLORS.primary}
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Trade Leads Snapshot */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Inbound Trade Leads
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {leads.length} inquiries · {formatCurrency(pipelineValue)} total pipeline
              </p>
            </div>
            <Link
              to="/business/leads"
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-cyan-400"
            >
              Open CRM
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {leads.slice(0, 4).map((lead) => (
              <div
                key={lead.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {lead.name}
                    </p>
                    <StatusLabel
                      tone={
                        lead.stage === 'converted'
                          ? 'success'
                          : lead.stage === 'qualified'
                          ? 'info'
                          : lead.stage === 'contacted'
                          ? 'warning'
                          : 'neutral'
                      }
                      label={lead.stage}
                    />
                  </div>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {lead.company} · {lead.sourceCampaign}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrency(lead.estimatedValue)}
                  </span>
                  <select
                    aria-label={`Change stage for ${lead.name}`}
                    value={lead.stage}
                    onChange={(e) => {
                      const nextStage = e.target.value as BusinessLead['stage'];
                      dispatch(advanceLeadStage({leadId: lead.id, stage: nextStage}));
                      toast.success(`${lead.name} moved to ${nextStage}`);
                    }}
                    className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-200"
                  >
                    <option value="new">New</option>
                    <option value="qualified">Qualified</option>
                    <option value="contacted">Contacted</option>
                    <option value="converted">Converted</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Best Performing Content Table with Category Filter */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Best-Performing Content
            </h3>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#060D1B]">
            {(['all', 'design', 'architecture', 'photography'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setPostFilter(cat)}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer transition-colors',
                  postFilter === cat
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#060D1B]/60 dark:text-slate-400">
                <th className="px-5 py-3">Post</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3 text-right">Impressions</th>
                <th className="px-5 py-3 text-right">Likes</th>
                <th className="px-5 py-3 text-right">Shares</th>
                <th className="px-5 py-3 text-right">Eng. Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {topPosts.map((post) => {
                const engRate =
                  post.impressionsCount > 0
                    ? (
                        ((post.likesCount + post.commentsCount + post.sharesCount) /
                          post.impressionsCount) *
                        100
                      ).toFixed(1)
                    : '0.0';
                return (
                  <tr key={post.id} className="hover:bg-slate-50/70 dark:hover:bg-[#132038]/40">
                    <td className="px-5 py-3 max-w-md">
                      <div className="flex items-center gap-3">
                        {post.media[0]?.url && (
                          <img
                            src={post.media[0].url}
                            alt={post.media[0].alt}
                            className="h-10 w-10 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                          {post.caption}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 capitalize text-slate-600 dark:text-slate-300">
                      {post.category}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatCompactNumber(post.impressionsCount)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatCompactNumber(post.likesCount)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatCompactNumber(post.sharesCount)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                      {engRate}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
