'use client';

import {
  Activity,
  Ban,
  Flame,
  Hash,
  Plus,
  ShieldAlert,
  Sliders,
  Trash2,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {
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
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {
  addWatchlistItem,
  cycleWatchlistRisk,
  deleteWatchlistItem,
  toggleWatchlistItem,
} from '@/src/store/slices/dashboardSlice';
import {ModerationWatchlistItem} from '@/src/types';
import {formatCompactNumber, formatRelativeTime} from '@/src/utils/format';

type RiskFilter = 'all' | ModerationWatchlistItem['riskTier'];

export function ModeratorWatchlistsPage() {
  useDocumentMeta(
    'Watchlists & Surge Monitor',
    'Monitor trending hashtags, suspicious domains, and coordinated spam surges with dynamic risk throttling.'
  );

  const dispatch = useAppDispatch();
  const watchlistItems = useAppSelector((s) => s.dashboard.watchlistItems);
  const posts = useAppSelector((s) => s.feed.posts);

  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [newTerm, setNewTerm] = useState('');
  const [newKind, setNewKind] =
    useState<ModerationWatchlistItem['kind']>('hashtag');
  const [newTier, setNewTier] =
    useState<ModerationWatchlistItem['riskTier']>('monitor');

  const filteredItems = useMemo(() => {
    if (riskFilter === 'all') return watchlistItems;
    return watchlistItems.filter((item) => item.riskTier === riskFilter);
  }, [watchlistItems, riskFilter]);

  const activeWatchCount = watchlistItems.filter((w) => w.enabled).length;
  const blockedCount = watchlistItems.filter((w) => w.riskTier === 'block').length;
  const totalMentions24h = watchlistItems.reduce((s, w) => s + w.mentions24h, 0);
  const totalMatches = watchlistItems.reduce((s, w) => s + w.flaggedMatches, 0);

  const chartData = useMemo(
    () =>
      watchlistItems.slice(0, 7).map((item) => ({
        term: item.term.length > 18 ? `${item.term.slice(0, 16)}…` : item.term,
        mentions24h: item.mentions24h,
        flaggedMatches: item.flaggedMatches,
      })),
    [watchlistItems]
  );

  const handleAddWatchlist = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTerm.trim();
    if (!cleaned) return;
    const normalized =
      newKind === 'hashtag' && !cleaned.startsWith('#') ? `#${cleaned}` : cleaned;

    dispatch(
      addWatchlistItem({
        id: `wl_${Date.now()}`,
        term: normalized,
        kind: newKind,
        riskTier: newTier,
        mentions24h: 48,
        flaggedMatches: newTier === 'block' ? 14 : newTier === 'throttle' ? 6 : 2,
        enabled: true,
        lastTriggeredAt: new Date().toISOString(),
      })
    );
    setNewTerm('');
    toast.success(`Added "${normalized}" to active surge watchlist`);
  };

  const countFeedMentions = (term: string) => {
    const clean = term.replace(/^#/, '').toLowerCase();
    return posts.filter(
      (p) =>
        p.caption.toLowerCase().includes(clean) ||
        p.hashtags.some((h) => h.toLowerCase().includes(clean))
    ).length;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Watchlists & Surge Telemetry
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track velocity spikes across hashtags, external domains, and coordinated phrases with instant throttle or block controls.
          </p>
        </div>

        <Link to="/moderator/media">
          <Button size="sm" variant="outline">
            Inspect Matching Media
          </Button>
        </Link>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Monitors</span>
            <Hash className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {activeWatchCount} / {watchlistItems.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>24h Mention Velocity</span>
            <Flame className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCompactNumber(totalMentions24h)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Flagged Matches</span>
            <ShieldAlert className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {totalMatches.toLocaleString('en-US')}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Hard-Blocked Terms</span>
            <Ban className="h-4 w-4 text-red-600 dark:text-red-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {blockedCount}
          </p>
        </div>
      </div>

      {/* Surge BarChart + Add Watchlist Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                24h Surge Mentions vs Flagged Hits
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comparison of total organic volume and safety-flagged matches per watched entity
              </p>
            </div>
            <Activity className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="term" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{fontSize: '12px'}} />
                <Bar
                  dataKey="mentions24h"
                  name="24h Mentions"
                  fill={CHART_COLORS.primary}
                  radius={[4, 4, 0, 0]}
                  barSize={18}
                />
                <Bar
                  dataKey="flaggedMatches"
                  name="Flagged Hits"
                  fill={CHART_COLORS.amber}
                  radius={[4, 4, 0, 0]}
                  barSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Register New Watchlist Term */}
        <form
          onSubmit={handleAddWatchlist}
          className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]"
        >
          <div className="space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Register Surge Watch Term
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monitor emerging hashtags, domains, or coordinated campaign strings before queue overflow.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Hashtag, Domain, or Phrase
              </label>
              <input
                type="text"
                value={newTerm}
                onChange={(e) => setNewTerm(e.target.value)}
                placeholder="e.g. #GiveawayBot or promo-claim.io"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Entity Kind
                </label>
                <select
                  value={newKind}
                  onChange={(e) =>
                    setNewKind(e.target.value as ModerationWatchlistItem['kind'])
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
                >
                  <option value="hashtag">Hashtag</option>
                  <option value="domain">External Domain</option>
                  <option value="phrase">Coordinated Phrase</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Risk Action Tier
                </label>
                <select
                  value={newTier}
                  onChange={(e) =>
                    setNewTier(e.target.value as ModerationWatchlistItem['riskTier'])
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
                >
                  <option value="monitor">Monitor (Telemetry)</option>
                  <option value="throttle">Throttle Reach</option>
                  <option value="block">Hard Block</option>
                </select>
              </div>
            </div>
          </div>

          <Button type="submit" className="mt-5 w-full">
            <Plus className="h-4 w-4" />
            Deploy Watchlist Monitor
          </Button>
        </form>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
        {(['all', 'block', 'throttle', 'monitor'] as RiskFilter[]).map((tier) => (
          <button
            key={tier}
            type="button"
            onClick={() => setRiskFilter(tier)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors whitespace-nowrap',
              riskFilter === tier
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            {tier === 'all' ? 'All Tiers' : tier}
          </button>
        ))}
      </div>

      {/* Watchlist Items List */}
      <div className="space-y-3">
        {filteredItems.map((item) => {
          const feedHits = countFeedMentions(item.term);
          const tierTone =
            item.riskTier === 'block'
              ? 'danger'
              : item.riskTier === 'throttle'
              ? 'warning'
              : 'info';

          return (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                    {item.term}
                  </span>
                  <StatusLabel tone={tierTone} label={item.riskTier} className="uppercase" />
                  <StatusLabel
                    tone={item.enabled ? 'success' : 'neutral'}
                    label={item.enabled ? 'Active' : 'Paused'}
                  />
                  <span className="text-xs capitalize text-slate-500 dark:text-slate-400">
                    · {item.kind}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.mentions24h.toLocaleString('en-US')} mentions (24h) ·{' '}
                  {item.flaggedMatches} flagged matches · {feedHits} live feed posts · Last
                  triggered {formatRelativeTime(item.lastTriggeredAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    dispatch(cycleWatchlistRisk(item.id));
                    toast.success(`Updated enforcement tier for ${item.term}`);
                  }}
                >
                  <Sliders className="h-3.5 w-3.5" />
                  Cycle Tier
                </Button>
                <Button
                  size="sm"
                  variant={item.enabled ? 'secondary' : 'primary'}
                  onClick={() => {
                    dispatch(toggleWatchlistItem(item.id));
                    toast.success(
                      `${item.enabled ? 'Paused' : 'Enabled'} watch for ${item.term}`
                    );
                  }}
                >
                  {item.enabled ? 'Pause' : 'Enable'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    dispatch(deleteWatchlistItem(item.id));
                    toast.success(`Removed ${item.term} from watchlists`);
                  }}
                  aria-label={`Delete ${item.term}`}
                >
                  <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
