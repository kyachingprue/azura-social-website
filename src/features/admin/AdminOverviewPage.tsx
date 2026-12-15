'use client';

import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  ChevronRight,
  Download,
  Server,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {Skeleton} from '@/src/components/ui/Skeleton';
import {CHART_COLORS, ROLE_METADATA} from '@/src/constants';
import {RegionalTrafficMap} from '@/src/features/admin/components/RegionalTrafficMap';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useAutoRevealScroll} from '@/src/hooks/useAutoRevealScroll';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useAdminAnalyticsQuery} from '@/src/queries';
import {selectCurrentUser} from '@/src/store/selectors';
import {setDateRange} from '@/src/store/slices/dashboardSlice';
import {AnalyticsDateRange, UserRole} from '@/src/types';
import {
  exportRowsToCsv,
  formatCompactNumber,
  formatCurrency,
  formatRelativeTime,
  formatShortDate,
} from '@/src/utils/format';

type DirectoryTab = 'registered' | 'subscribers' | 'safety';
type DonutMode = 'roles' | 'verification' | 'status';
type PerformerMode = 'creators' | 'campaigns';
type ActivityBarMode = 'content' | 'revenue';

const DONUT_COLORS = ['#2563EB', '#F59E0B', '#06B6D4', '#8B5CF6'];
const REGION_BAR_COLORS = ['bg-blue-600', 'bg-amber-500', 'bg-cyan-500', 'bg-emerald-500'];

export function AdminOverviewPage() {
  useDocumentMeta(
    'Admin Dashboard',
    'Executive SaaS command center for platform scale, subscriptions, geographic telemetry, and governance.'
  );

  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  const range = useAppSelector((s) => s.dashboard.dateRange);
  const users = useAppSelector((s) => s.auth.users);
  const posts = useAppSelector((s) => s.feed.posts);
  const reports = useAppSelector((s) => s.dashboard.reports);
  const appeals = useAppSelector((s) => s.dashboard.appeals);
  const campaigns = useAppSelector((s) => s.dashboard.campaigns);
  const auditLogs = useAppSelector((s) => s.dashboard.auditLogs);
  const tenantSubscriptions = useAppSelector((s) => s.dashboard.tenantSubscriptions);

  const {data, isLoading} = useAdminAnalyticsQuery(range);

  const [directoryTab, setDirectoryTab] = useState<DirectoryTab>('registered');
  const [donutMode, setDonutMode] = useState<DonutMode>('roles');
  const [performerMode, setPerformerMode] = useState<PerformerMode>('creators');
  const [activityBarMode, setActivityBarMode] = useState<ActivityBarMode>('content');
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);

  const {isScrolling: performersScrolling, onScroll: onPerformersScroll} =
    useAutoRevealScroll();

  const totals = useMemo(() => {
    const series = data?.series || [];
    const count = Math.max(1, series.length);
    const totalRevenue = series.reduce((sum, d) => sum + d.revenue, 0);
    const totalSubscriptionMrr = series.reduce((sum, d) => sum + d.subscriptionMrr, 0);
    const totalAdRevenue = series.reduce((sum, d) => sum + d.adRevenue, 0);
    const totalSignups = series.reduce((sum, d) => sum + d.newSignups, 0);
    const totalPostsInPeriod = series.reduce((sum, d) => sum + d.newPosts, 0);
    const latestActive = series.length > 0 ? series[series.length - 1].activeUsers : 146;
    const latestLatency = series.length > 0 ? series[series.length - 1].p95LatencyMs : 56;

    return {
      totalRevenue,
      totalSubscriptionMrr,
      totalAdRevenue,
      totalSignups,
      totalPostsInPeriod,
      latestActive,
      latestLatency,
      avgRevenuePerPeriod: Math.round(totalRevenue / count),
      avgSignupsPerPeriod: Math.round(totalSignups / count),
    };
  }, [data]);

  const activeUsersCount = users.filter((u) => u.status === 'active').length;
  const verifiedAccountsCount = users.filter((u) => u.isVerified).length;
  const standardUsersCount = users.filter((u) => u.role === UserRole.NORMAL_USER).length;
  const openReports = reports.filter(
    (r) => r.status === 'pending' || r.status === 'in_review'
  );
  const pendingAppealsCount = appeals.filter((a) => a.status === 'pending').length;
  const activeTenants = tenantSubscriptions.filter((s) => s.status === 'Active');
  const activeTenantMrr = activeTenants.reduce((sum, s) => sum + s.mrr, 0);
  const totalCampaignSpend = campaigns.reduce((sum, c) => sum + c.spent, 0);

  const donutData = useMemo(() => {
    if (donutMode === 'verification') {
      return [
        {name: 'Verified', value: verifiedAccountsCount},
        {name: 'Standard', value: Math.max(0, users.length - verifiedAccountsCount)},
      ];
    }
    if (donutMode === 'status') {
      return [
        {name: 'Active', value: activeUsersCount},
        {
          name: 'Restricted',
          value: Math.max(0, users.length - activeUsersCount),
        },
      ];
    }
    return Object.values(UserRole).map((role) => ({
      name: ROLE_METADATA[role].label,
      value: users.filter((u) => u.role === role).length,
    }));
  }, [donutMode, users, verifiedAccountsCount, activeUsersCount]);

  const sortedCreators = useMemo(() => {
    return [...users].sort((a, b) => b.followersCount - a.followersCount).slice(0, 6);
  }, [users]);

  const handleExportPlatformReport = () => {
    if (!data?.series.length) return;
    exportRowsToCsv(
      `azura-admin-dashboard-${range}.csv`,
      data.series.map((row) => ({
        Period: row.date,
        ActiveUsersK: row.activeUsers,
        NewSignups: row.newSignups,
        NewPosts: row.newPosts,
        SubscriptionMRR: row.subscriptionMrr,
        AdRevenue: row.adRevenue,
        TotalRevenue: row.revenue,
        ApiRequestsK: row.apiRequestsK,
        P95LatencyMs: row.p95LatencyMs,
      }))
    );
    toast.success(`Exported ${range.toUpperCase()} platform executive report CSV`);
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Breadcrumb Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              Dashboard
            </h2>
            {currentUser && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>·</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {currentUser.displayName}
                </span>
                <VerifiedBadge
                  role={currentUser.role}
                  isVerified={currentUser.isVerified}
                />
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Platform telemetry, tenant subscriptions, user growth, and regional edge performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mr-1">
            <span>Dashboard</span>
            <span>/</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Admin
            </span>
          </div>

          <Button size="sm" variant="outline" onClick={handleExportPlatformReport}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
            {(['7d', '30d', '90d'] as AnalyticsDateRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => dispatch(setDateRange(r))}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold uppercase cursor-pointer transition-colors whitespace-nowrap',
                  range === r
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Row 1: 5 Gradient-Tinted KPI Cards (matching reference screenshot) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {/* Card 1: Total Users */}
        <div className="rounded-2xl border border-cyan-200/70 bg-gradient-to-br from-cyan-50/90 via-white to-white p-5 shadow-xs dark:border-cyan-900/50 dark:from-cyan-950/35 dark:via-[#0B1426] dark:to-[#0B1426]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Users
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {totals.latestActive}k
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cyan-500 text-white shadow-sm shadow-cyan-500/25">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="inline-flex items-center font-semibold text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5" />+{totals.totalSignups}
            </span>
            <span>signups ({range}) · {users.length} directory</span>
          </p>
        </div>

        {/* Card 2: Total Subscriptions */}
        <div className="rounded-2xl border border-violet-200/70 bg-gradient-to-br from-violet-50/90 via-white to-white p-5 shadow-xs dark:border-violet-900/50 dark:from-violet-950/35 dark:via-[#0B1426] dark:to-[#0B1426]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Active Subscriptions
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {activeTenants.length} / {tenantSubscriptions.length}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white shadow-sm shadow-violet-600/25">
              <Award className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="inline-flex items-center font-semibold text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5" />
              {formatCurrency(activeTenantMrr)}
            </span>
            <span>active tenant MRR</span>
          </p>
        </div>

        {/* Card 3: Verified & Creators */}
        <div className="rounded-2xl border border-sky-200/70 bg-gradient-to-br from-sky-50/90 via-white to-white p-5 shadow-xs dark:border-sky-900/50 dark:from-sky-950/35 dark:via-[#0B1426] dark:to-[#0B1426]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Verified Accounts
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {verifiedAccountsCount}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm shadow-blue-600/25">
              <UserCheck className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="inline-flex items-center font-semibold text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5" />+{posts.length}
            </span>
            <span>posts · {standardUsersCount} standard</span>
          </p>
        </div>

        {/* Card 4: Total Income */}
        <div className="rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/90 via-white to-white p-5 shadow-xs dark:border-emerald-900/50 dark:from-emerald-950/35 dark:via-[#0B1426] dark:to-[#0B1426]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Income ({range.toUpperCase()})
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(totals.totalRevenue)}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm shadow-emerald-500/25">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="inline-flex items-center font-semibold text-emerald-600 dark:text-emerald-400">
              <ArrowUpRight className="h-3.5 w-3.5" />
              {formatCurrency(totals.totalSubscriptionMrr)}
            </span>
            <span>SaaS + {formatCurrency(totals.totalAdRevenue)} ads</span>
          </p>
        </div>

        {/* Card 5: Safety & Ops Load */}
        <div className="rounded-2xl border border-rose-200/70 bg-gradient-to-br from-rose-50/90 via-white to-white p-5 shadow-xs dark:border-rose-900/50 dark:from-rose-950/35 dark:via-[#0B1426] dark:to-[#0B1426] sm:col-span-2 lg:col-span-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Safety & Latency
              </p>
              <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {openReports.length} open
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-500 text-white shadow-sm shadow-rose-500/25">
              <ShieldAlert className="h-5 w-5" />
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span className="inline-flex items-center font-semibold text-rose-600 dark:text-rose-400">
              <ArrowDownRight className="h-3.5 w-3.5" />
              {totals.latestLatency}ms
            </span>
            <span>P95 · {pendingAppealsCount} appeals pending</span>
          </p>
        </div>
      </div>

      {/* Row 2: 3-Panel Analytics Triad (Revenue Curve + Sessions Bars + Users Donut) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Smooth Revenue Statistic Area Chart */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Revenue Statistic
              </h3>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(totals.totalRevenue)}
                </span>
                <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 tabular-nums">
                  +14.2% ▲
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  +{formatCurrency(totals.avgRevenuePerPeriod)} / period
                </span>
              </div>
            </div>

            <select
              aria-label="Revenue timeframe"
              value={range}
              onChange={(e) => dispatch(setDateRange(e.target.value as AnalyticsDateRange))}
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-200 cursor-pointer"
            >
              <option value="7d">Weekly (7d)</option>
              <option value="30d">Monthly (30d)</option>
              <option value="90d">Quarterly (90d)</option>
            </select>
          </div>

          {isLoading || !data ? (
            <Skeleton className="mt-4 h-56 w-full" />
          ) : (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.series} margin={{top: 8, right: 8, left: -12, bottom: 0}}>
                  <defs>
                    <linearGradient id="wowRevenueFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.22)" />
                  <XAxis
                    dataKey="date"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  />
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    name="Platform Revenue"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fill="url(#wowRevenueFill)"
                    activeDot={{r: 5, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 2}}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Center: Total Active Sessions Vertical Bar Chart */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Active Sessions
              </h3>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {totals.latestActive}k
                </span>
                <span className="rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-cyan-300 tabular-nums">
                  +{totals.avgSignupsPerPeriod}/d
                </span>
              </div>
            </div>
          </div>

          {isLoading || !data ? (
            <Skeleton className="mt-4 h-56 w-full" />
          ) : (
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.series} margin={{top: 8, right: 4, left: -24, bottom: 0}}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.18)" />
                  <XAxis
                    dataKey="date"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v}k sessions`} />} />
                  <Bar
                    dataKey="activeUsers"
                    name="Active Sessions (k)"
                    fill="#3B82F6"
                    radius={[6, 6, 4, 4]}
                    barSize={16}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Right: Users Overview Donut Chart */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Users Overview
            </h3>
            <select
              aria-label="Donut breakdown filter"
              value={donutMode}
              onChange={(e) => setDonutMode(e.target.value as DonutMode)}
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-200 cursor-pointer"
            >
              <option value="roles">By Role</option>
              <option value="verification">Verified</option>
              <option value="status">Status</option>
            </select>
          </div>

          <div className="mt-2 h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={74}
                  paddingAngle={3}
                  stroke="none"
                >
                  {donutData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            {donutData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs min-w-0">
                <span className="flex items-center gap-1.5 truncate text-slate-600 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length]}}
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 3: Tabbed Latest Registered / Subscriptions Table + Top Performers */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Tabbed Directory & Subscriptions Table */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-4 overflow-x-auto scroll-x-thin pb-1">
              <button
                type="button"
                onClick={() => setDirectoryTab('registered')}
                className={cn(
                  'inline-flex items-center gap-2 border-b-2 pb-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  directoryTab === 'registered'
                    ? 'border-blue-600 text-blue-600 dark:border-cyan-400 dark:text-cyan-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-cyan-300'
                )}
              >
                <span>Latest Registered</span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                    directoryTab === 'registered'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  )}
                >
                  {users.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDirectoryTab('subscribers')}
                className={cn(
                  'inline-flex items-center gap-2 border-b-2 pb-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  directoryTab === 'subscribers'
                    ? 'border-blue-600 text-blue-600 dark:border-cyan-400 dark:text-cyan-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-cyan-300'
                )}
              >
                <span>Latest Subscribers</span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                    directoryTab === 'subscribers'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  )}
                >
                  {tenantSubscriptions.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDirectoryTab('safety')}
                className={cn(
                  'inline-flex items-center gap-2 border-b-2 pb-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  directoryTab === 'safety'
                    ? 'border-blue-600 text-blue-600 dark:border-cyan-400 dark:text-cyan-400'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-cyan-300'
                )}
              >
                <span>Safety Escalations</span>
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                    directoryTab === 'safety'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  )}
                >
                  {openReports.length}
                </span>
              </button>
            </div>

            <Link
              to={
                directoryTab === 'registered'
                  ? '/admin/users'
                  : directoryTab === 'subscribers'
                  ? '/admin/billing'
                  : '/admin/moderation'
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-cyan-400 whitespace-nowrap"
            >
              <span>View All</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-3 overflow-x-auto scroll-x-thin">
            {directoryTab === 'registered' && (
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:text-slate-500">
                    <th className="py-2.5 pr-3">User</th>
                    <th className="py-2.5 px-3">Registered On</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {users.slice(0, 5).map((u) => (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#111D35]/70 transition-colors"
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={u.displayName} src={u.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                                {u.displayName}
                              </span>
                              <VerifiedBadge role={u.role} isVerified={u.isVerified} />
                            </div>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {formatShortDate(u.joinedAt)}
                      </td>
                      <td className="py-3 px-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {ROLE_METADATA[u.role].label}
                      </td>
                      <td className="py-3 px-3">
                        <StatusLabel
                          tone={
                            u.status === 'active'
                              ? 'success'
                              : u.status === 'pending'
                              ? 'warning'
                              : 'danger'
                          }
                          label={u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                        />
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Link
                          to={`/admin/users/${u.id}`}
                          className="font-semibold text-blue-600 hover:underline dark:text-cyan-400"
                        >
                          Inspect
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {directoryTab === 'subscribers' && (
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:text-slate-500">
                    <th className="py-2.5 pr-3">Organization</th>
                    <th className="py-2.5 px-3">Renewal</th>
                    <th className="py-2.5 px-3">Plan & MRR</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {tenantSubscriptions.map((sub) => (
                    <tr
                      key={sub.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#111D35]/70 transition-colors"
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={sub.business} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                              {sub.business}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {sub.ownerHandle} · {sub.seatsUsed}/{sub.seatsTotal}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {sub.renewalDate}
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-800 dark:text-slate-200 tabular-nums whitespace-nowrap">
                        {sub.planName} · {formatCurrency(sub.mrr)}/mo
                      </td>
                      <td className="py-3 px-3">
                        <StatusLabel
                          tone={
                            sub.status === 'Active'
                              ? 'success'
                              : sub.status === 'Past Due'
                              ? 'warning'
                              : 'neutral'
                          }
                          label={sub.status}
                        />
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Link
                          to="/admin/billing"
                          className="font-semibold text-blue-600 hover:underline dark:text-cyan-400"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {directoryTab === 'safety' && (
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:text-slate-500">
                    <th className="py-2.5 pr-3">Flagged Item</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Reported</th>
                    <th className="py-2.5 px-3">Severity</th>
                    <th className="py-2.5 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {openReports.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500 dark:text-slate-400">
                        All safety escalations have been resolved.
                      </td>
                    </tr>
                  ) : (
                    openReports.slice(0, 5).map((rep) => {
                      const author = users.find((u) => u.id === rep.targetAuthorId);
                      return (
                        <tr
                          key={rep.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-[#111D35]/70 transition-colors"
                        >
                          <td className="py-3 pr-3 max-w-[230px]">
                            <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                              @{author?.username || rep.targetAuthorId}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {rep.contentExcerpt}
                            </p>
                          </td>
                          <td className="py-3 px-3 capitalize text-slate-700 dark:text-slate-200 whitespace-nowrap">
                            {rep.targetType} · {rep.reason.replace('_', ' ')}
                          </td>
                          <td className="py-3 px-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                            {formatRelativeTime(rep.createdAt)}
                          </td>
                          <td className="py-3 px-3">
                            <StatusLabel
                              tone={rep.priority === 'critical' ? 'danger' : 'warning'}
                              label={rep.priority.toUpperCase()}
                            />
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <Link
                              to={`/admin/users/${rep.targetAuthorId}`}
                              className="font-semibold text-blue-600 hover:underline dark:text-cyan-400"
                            >
                              Review
                            </Link>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right: Top Performers List */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Top Performers
            </h3>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-[#060D1B]">
                <button
                  type="button"
                  onClick={() => setPerformerMode('creators')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer',
                    performerMode === 'creators'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-cyan-300'
                  )}
                >
                  Accounts
                </button>
                <button
                  type="button"
                  onClick={() => setPerformerMode('campaigns')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer',
                    performerMode === 'campaigns'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-cyan-300'
                  )}
                >
                  Ads
                </button>
              </div>
              <Link
                to={performerMode === 'creators' ? '/admin/users' : '/admin/content'}
                className="text-xs font-semibold text-blue-600 hover:underline dark:text-cyan-400 whitespace-nowrap"
              >
                View All
              </Link>
            </div>
          </div>

          <div
            onScroll={onPerformersScroll}
            className={cn(
              'mt-4 max-h-72 space-y-2.5 scroll-y-reveal pr-1',
              performersScrolling && 'is-scrolling'
            )}
          >
            {performerMode === 'creators'
              ? sortedCreators.map((creator) => (
                  <button
                    key={creator.id}
                    type="button"
                    onClick={() => navigate(`/admin/users/${creator.id}`)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-slate-50 dark:hover:bg-[#13203A] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        name={creator.displayName}
                        src={creator.avatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="truncate text-xs font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                            {creator.displayName}
                          </span>
                          <VerifiedBadge
                            role={creator.role}
                            isVerified={creator.isVerified}
                          />
                        </div>
                        <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          @{creator.username} · {creator.id}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {formatCompactNumber(creator.followersCount)}
                    </span>
                  </button>
                ))
              : campaigns.map((cmp) => (
                  <button
                    key={cmp.id}
                    type="button"
                    onClick={() => navigate('/admin/content')}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-left hover:border-blue-300 dark:border-slate-800 dark:bg-[#060D1B] dark:hover:border-cyan-700 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {cmp.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {cmp.objective} · {cmp.conversions} conversions
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatCurrency(cmp.spent)}
                    </span>
                  </button>
                ))}
          </div>
        </div>
      </div>

      {/* Row 4: Top Regions Map + Grouped Platform Content & Revenue Bars */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Top Countries / Regional Edge Traffic */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Top Regions & Clusters
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any edge node to inspect traffic share and P95 latency
              </p>
            </div>
            <Link
              to="/admin/system-health"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-cyan-400 whitespace-nowrap"
            >
              <span>Infra</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {isLoading || !data ? (
            <Skeleton className="h-56 w-full" />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
              <RegionalTrafficMap
                nodes={data.regionalNodes}
                selectedRegion={selectedRegion}
                onSelectRegion={(region) => setSelectedRegion(region)}
              />

              <div className="space-y-3">
                {data.regionalNodes.map((node, index) => {
                  const isActive =
                    (selectedRegion ?? data.regionalNodes[0]?.region) === node.region;
                  const barColor = REGION_BAR_COLORS[index % REGION_BAR_COLORS.length];
                  return (
                    <button
                      key={node.region}
                      type="button"
                      onClick={() => setSelectedRegion(node.region)}
                      className={cn(
                        'w-full rounded-xl p-2 text-left transition-colors cursor-pointer',
                        isActive
                          ? 'bg-blue-50/80 dark:bg-[#132240]'
                          : 'hover:bg-slate-50 dark:hover:bg-[#111D35]'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                          {node.region}
                        </span>
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                          {node.usersShare}%
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className={cn('h-full rounded-full', barColor)}
                            style={{width: `${node.usersShare}%`}}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {node.latencyMs}ms
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Grouped Dual-Bar Content & Monetization Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {activityBarMode === 'content'
                  ? 'Platform Content & Signups'
                  : 'Subscription MRR vs Ad Revenue'}
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 tabular-nums">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                  {activityBarMode === 'content'
                    ? `Posts: ${totals.totalPostsInPeriod}`
                    : `SaaS MRR: ${formatCurrency(totals.totalSubscriptionMrr)}`}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 tabular-nums">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                  {activityBarMode === 'content'
                    ? `New Signups: ${totals.totalSignups}`
                    : `Ad Spend: ${formatCurrency(totals.totalAdRevenue)}`}
                </span>
              </div>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-[#060D1B]">
              <button
                type="button"
                onClick={() => setActivityBarMode('content')}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  activityBarMode === 'content'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-cyan-300'
                )}
              >
                Posts & Signups
              </button>
              <button
                type="button"
                onClick={() => setActivityBarMode('revenue')}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  activityBarMode === 'revenue'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-cyan-300'
                )}
              >
                MRR vs Ads
              </button>
            </div>
          </div>

          {isLoading || !data ? (
            <Skeleton className="mt-4 h-60 w-full" />
          ) : (
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.series} barGap={5} margin={{top: 8, right: 8, left: -12, bottom: 0}}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
                  <XAxis
                    dataKey="date"
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      activityBarMode === 'revenue'
                        ? `$${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`
                        : `${v}`
                    }
                  />
                  <Tooltip
                    content={
                      <ChartTooltip
                        valueFormatter={(v) =>
                          activityBarMode === 'revenue' ? formatCurrency(v) : `${v}`
                        }
                      />
                    }
                  />
                  {activityBarMode === 'content' ? (
                    <>
                      <Bar
                        dataKey="newPosts"
                        name="New Posts"
                        fill={CHART_COLORS.primary}
                        radius={[4, 4, 0, 0]}
                        barSize={14}
                      />
                      <Bar
                        dataKey="newSignups"
                        name="New Signups"
                        fill="#F59E0B"
                        radius={[4, 4, 0, 0]}
                        barSize={14}
                      />
                    </>
                  ) : (
                    <>
                      <Bar
                        dataKey="subscriptionMrr"
                        name="Subscription MRR"
                        fill={CHART_COLORS.primary}
                        radius={[4, 4, 0, 0]}
                        barSize={14}
                      />
                      <Bar
                        dataKey="adRevenue"
                        name="Ad Revenue"
                        fill="#F59E0B"
                        radius={[4, 4, 0, 0]}
                        barSize={14}
                      />
                    </>
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Row 5: Audit Trail Preview + Quick Admin Routes */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Recent Governance Audit Trail
            </h3>
            <Link
              to="/admin/audit-logs"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-cyan-400"
            >
              <span>All Logs</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {auditLogs.slice(0, 4).map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate font-mono text-xs font-semibold text-blue-600 dark:text-cyan-400">
                    {log.action}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-700 dark:text-slate-200">
                    {log.actorName} · {log.resource}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                  {formatRelativeTime(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Link
            to="/admin/analytics"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors hover:border-blue-300 dark:border-slate-800/80 dark:bg-[#0B1426] dark:hover:border-cyan-700"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Growth & Cohorts</span>
              <Activity className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
              12-week retention & revenue attribution
            </p>
          </Link>

          <Link
            to="/admin/roles"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors hover:border-blue-300 dark:border-slate-800/80 dark:bg-[#0B1426] dark:hover:border-cyan-700"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Roles & RBAC Matrix</span>
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
              Manage 4-tier access permissions
            </p>
          </Link>

          <Link
            to="/admin/system-health"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors hover:border-blue-300 dark:border-slate-800/80 dark:bg-[#0B1426] dark:hover:border-cyan-700"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Infrastructure SLAs</span>
              <Server className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
              99.96% uptime · {totals.latestLatency}ms P95
            </p>
          </Link>

          <Link
            to="/admin/content"
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors hover:border-blue-300 dark:border-slate-800/80 dark:bg-[#0B1426] dark:hover:border-cyan-700"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Content & Ads Spend</span>
              <ArrowUpRight className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
              {formatCurrency(totalCampaignSpend)} active campaign spend
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
