'use client';

import {Eye, FileText, Megaphone, Search, Trash2} from 'lucide-react';
import {useMemo, useState} from 'react';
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
import {toggleCampaignStatus} from '@/src/store/slices/dashboardSlice';
import {removePostByModeration} from '@/src/store/slices/feedSlice';
import {formatCompactNumber, formatCurrency} from '@/src/utils/format';

export function AdminContentPage() {
  useDocumentMeta(
    'Content & Advertisement Oversight',
    'Review platform posts, active ads, campaign budget utilization, and moderation compliance.'
  );

  const dispatch = useAppDispatch();
  const posts = useAppSelector((s) => s.feed.posts);
  const campaigns = useAppSelector((s) => s.dashboard.campaigns);
  const users = useAppSelector((s) => s.auth.users);

  const [postStatusFilter, setPostStatusFilter] = useState<
    'all' | 'published' | 'scheduled' | 'removed'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (postStatusFilter !== 'all' && post.status !== postStatusFilter) return false;
      if (!q) return true;
      const author = users.find((u) => u.id === post.authorId);
      return (
        post.caption.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        Boolean(author?.username.toLowerCase().includes(q))
      );
    });
  }, [posts, postStatusFilter, searchQuery, users]);

  const totalImpressions = posts.reduce((sum, p) => sum + p.impressionsCount, 0);
  const activeAdsCount = campaigns.filter((c) => c.status === 'active').length;
  const totalAdSpend = campaigns.reduce((sum, c) => sum + c.spent, 0);

  const campaignChartData = useMemo(
    () =>
      campaigns.map((c) => ({
        name: c.name.length > 18 ? `${c.name.slice(0, 18)}…` : c.name,
        budget: c.budget,
        spent: c.spent,
      })),
    [campaigns]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Content & Advertisement Oversight
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Global moderation control over published posts and sponsored brand advertisements.
        </p>
      </div>

      {/* 3 Oversight KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Indexed Platform Posts</span>
            <FileText className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {posts.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Post Impressions</span>
            <Eye className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCompactNumber(totalImpressions)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Ad Campaigns & Spend</span>
            <Megaphone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {activeAdsCount} active · {formatCurrency(totalAdSpend)}
          </p>
        </div>
      </div>

      {/* Ad Budget vs Spend Chart */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
          Sponsored Campaign Budget Utilization
        </h3>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Allocated campaign budget compared with live spend across commercial accounts
        </p>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={campaignChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />} />
              <Legend wrapperStyle={{fontSize: '12px'}} />
              <Bar
                dataKey="budget"
                name="Allocated Budget"
                fill={CHART_COLORS.primary}
                radius={[5, 5, 0, 0]}
                barSize={26}
              />
              <Bar
                dataKey="spent"
                name="Current Spend"
                fill={CHART_COLORS.secondary}
                radius={[5, 5, 0, 0]}
                barSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Posts Oversight */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Published Platform Content ({filteredPosts.length})
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter caption or @user..."
                className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-800 dark:bg-[#060D1B]">
              {(['all', 'published', 'scheduled', 'removed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPostStatusFilter(st)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer transition-colors whitespace-nowrap',
                    postStatusFilter === st
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#060D1B]/60">
                <th className="px-5 py-3">Post</th>
                <th className="px-5 py-3">Author</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Impressions</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredPosts.map((post) => {
                const author = users.find((u) => u.id === post.authorId);
                return (
                  <tr key={post.id} className="hover:bg-slate-50/60 dark:hover:bg-[#132038]/40">
                    <td className="px-5 py-3 max-w-md truncate font-medium text-slate-900 dark:text-slate-100">
                      {post.caption}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                      @{author?.username}
                    </td>
                    <td className="px-5 py-3">
                      {post.status === 'removed' ? (
                        <StatusLabel tone="danger" label="Removed" />
                      ) : post.status === 'scheduled' ? (
                        <StatusLabel tone="warning" label="Scheduled" />
                      ) : (
                        <StatusLabel tone="success" label="Published" />
                      )}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatCompactNumber(post.impressionsCount)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {post.status !== 'removed' && (
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            dispatch(removePostByModeration(post.id));
                            toast.success('Post removed from public feed');
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Advertisement Oversight */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Sponsored Advertisements
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#060D1B]/60">
                <th className="px-5 py-3">Campaign</th>
                <th className="px-5 py-3">Objective</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Spent / Budget</th>
                <th className="px-5 py-3 text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {campaigns.map((cmp) => (
                <tr key={cmp.id} className="hover:bg-slate-50/60 dark:hover:bg-[#132038]/40">
                  <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                    {cmp.name}
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                    {cmp.objective}
                  </td>
                  <td className="px-5 py-3">
                    {cmp.status === 'active' ? (
                      <StatusLabel tone="success" label="Active" />
                    ) : (
                      <StatusLabel tone="neutral" label="Paused" />
                    )}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">
                    {formatCurrency(cmp.spent)} / {formatCurrency(cmp.budget)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        dispatch(toggleCampaignStatus(cmp.id));
                        toast.success(`Toggled ad campaign ${cmp.name}`);
                      }}
                    >
                      {cmp.status === 'active' ? 'Suspend Ad' : 'Approve Ad'}
                    </Button>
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
