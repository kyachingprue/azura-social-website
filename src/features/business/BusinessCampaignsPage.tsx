'use client';

import {zodResolver} from '@hookform/resolvers/zod';
import {BarChart3, DollarSign, MousePointerClick, Pause, Play, Plus, Target} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useForm} from 'react-hook-form';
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
import {Modal} from '@/src/components/ui/Modal';
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useCreateCampaignMutation} from '@/src/mutations';
import {type CreateCampaignFormValues, createCampaignSchema} from '@/src/schemas';
import {toggleCampaignStatus} from '@/src/store/slices/dashboardSlice';
import {formatCompactNumber, formatCurrency} from '@/src/utils/format';

const createId = (prefix: string) => `${prefix}_${Date.now()}`;

export function BusinessCampaignsPage() {
  useDocumentMeta('Campaigns & Ads', 'Launch, pause, and measure ad campaigns across Azura Social.');

  const dispatch = useAppDispatch();
  const campaigns = useAppSelector((s) => s.dashboard.campaigns);
  const createCampaign = useCreateCampaignMutation();
  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused'>('all');

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors},
  } = useForm<CreateCampaignFormValues>({
    resolver: zodResolver(createCampaignSchema) as never,
    defaultValues: {
      name: '',
      objective: 'Conversions',
      budget: 2500,
      adHeadline: '',
      targetAudience: '',
    },
  });

  const filteredCampaigns = useMemo(() => {
    if (statusFilter === 'all') return campaigns;
    return campaigns.filter((c) => c.status === statusFilter);
  }, [campaigns, statusFilter]);

  const metrics = useMemo(() => {
    const totalBudget = campaigns.reduce((s, c) => s + c.budget, 0);
    const totalSpent = campaigns.reduce((s, c) => s + c.spent, 0);
    const totalImpressions = campaigns.reduce((s, c) => s + c.impressions, 0);
    const totalClicks = campaigns.reduce((s, c) => s + c.clicks, 0);
    const totalConversions = campaigns.reduce((s, c) => s + c.conversions, 0);
    const blendedCtr =
      totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : '0.00';
    return {totalBudget, totalSpent, totalClicks, totalConversions, blendedCtr};
  }, [campaigns]);

  const chartData = useMemo(
    () =>
      campaigns.map((c) => ({
        name: c.name.length > 18 ? `${c.name.slice(0, 18)}…` : c.name,
        budget: c.budget,
        spent: c.spent,
        conversions: c.conversions,
      })),
    [campaigns]
  );

  const onCreate = async (values: CreateCampaignFormValues) => {
    await createCampaign.mutateAsync({
      id: createId('cmp'),
      name: values.name,
      objective: values.objective,
      status: 'active',
      budget: Number(values.budget),
      spent: 0,
      impressions: 1200,
      clicks: 48,
      conversions: 4,
      startDate: '2026-12-14',
      endDate: '2027-01-14',
      adHeadline: values.adHeadline,
      targetAudience: values.targetAudience,
    });
    reset();
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Marketing Campaigns & Ads
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage ad budgets, audience segments, and live conversion metrics.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          New Campaign
        </Button>
      </div>

      {/* Campaign KPI Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Ad Spend</span>
            <DollarSign className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {formatCurrency(metrics.totalSpent)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            of {formatCurrency(metrics.totalBudget)} total budget
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Blended CTR</span>
            <MousePointerClick className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {metrics.blendedCtr}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatCompactNumber(metrics.totalClicks)} total clicks
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Attributed Conversions</span>
            <Target className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {metrics.totalConversions}
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            {formatCurrency(
              metrics.totalConversions > 0
                ? Math.round(metrics.totalSpent / metrics.totalConversions)
                : 0
            )}{' '}
            avg CPA
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Campaigns</span>
            <BarChart3 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {campaigns.filter((c) => c.status === 'active').length} / {campaigns.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Live auction pacing</p>
        </div>
      </div>

      {/* Recharts Spend vs Budget Comparison */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="mb-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Budget Allocation vs Ad Spend
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Compare pacing and spend efficiency across active and paused campaigns
          </p>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
              <XAxis dataKey="name" tick={{fontSize: 12}} stroke="#94a3b8" />
              <YAxis tick={{fontSize: 12}} stroke="#94a3b8" />
              <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />} />
              <Legend />
              <Bar
                dataKey="budget"
                name="Allocated Budget"
                fill="#94a3b8"
                fillOpacity={0.4}
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="spent"
                name="Current Spend"
                fill={CHART_COLORS.primary}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Status Filter */}
      <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
        {(['all', 'active', 'paused'] as const).map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors',
              statusFilter === status
                ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            {status} ({status === 'all' ? campaigns.length : campaigns.filter((c) => c.status === status).length})
          </button>
        ))}
      </div>

      {/* Campaign Cards */}
      <div className="grid grid-cols-1 gap-4">
        {filteredCampaigns.map((cmp) => {
          const ctr =
            cmp.impressions > 0 ? ((cmp.clicks / cmp.impressions) * 100).toFixed(2) : '0.00';
          const utilization = cmp.budget > 0 ? Math.min(100, Math.round((cmp.spent / cmp.budget) * 100)) : 0;
          const cpc = cmp.clicks > 0 ? (cmp.spent / cmp.clicks).toFixed(2) : '0.00';
          return (
            <div
              key={cmp.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {cmp.name}
                    </h3>
                    {cmp.status === 'active' ? (
                      <StatusLabel tone="success" label="Active" />
                    ) : (
                      <StatusLabel tone="neutral" label="Paused" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {cmp.objective} · {cmp.adHeadline} · Target: {cmp.targetAudience}
                  </p>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    dispatch(toggleCampaignStatus(cmp.id));
                    toast.success(
                      cmp.status === 'active' ? 'Campaign paused' : 'Campaign resumed'
                    );
                  }}
                >
                  {cmp.status === 'active' ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Resume
                    </>
                  )}
                </Button>
              </div>

              {/* Budget Pacing Bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  <span>Budget Pacing ({utilization}% utilized)</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(cmp.spent)} / {formatCurrency(cmp.budget)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 transition-all duration-300"
                    style={{width: `${utilization}%`}}
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-5 dark:border-slate-800">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Impressions</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
                    {formatCompactNumber(cmp.impressions)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Clicks</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
                    {formatCompactNumber(cmp.clicks)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">CTR</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">{ctr}%</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Avg. CPC</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">${cpc}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Conversions</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                    {cmp.conversions}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Launch Ad Campaign"
        description="Configure budget, ad headline, and target audience segment."
      >
        <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Campaign Name
            </label>
            <input
              type="text"
              {...register('name')}
              placeholder="e.g. Spring Architectural Collection"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Objective
              </label>
              <select
                {...register('objective')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              >
                <option value="Awareness">Awareness</option>
                <option value="Traffic">Traffic</option>
                <option value="Leads">Leads</option>
                <option value="Conversions">Conversions</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Budget (USD)
              </label>
              <input
                type="number"
                {...register('budget')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
              {errors.budget && (
                <p className="mt-1 text-xs text-red-600">{errors.budget.message}</p>
              )}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Ad Creative Headline
            </label>
            <input
              type="text"
              {...register('adHeadline')}
              placeholder="Handcrafted vessels for modern hospitality"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
            {errors.adHeadline && (
              <p className="mt-1 text-xs text-red-600">{errors.adHeadline.message}</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Target Audience
            </label>
            <input
              type="text"
              {...register('targetAudience')}
              placeholder="Interior Designers & Architects (25-44)"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
            {errors.targetAudience && (
              <p className="mt-1 text-xs text-red-600">{errors.targetAudience.message}</p>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Launch Campaign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
