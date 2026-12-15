'use client';

import {CreditCard, DollarSign, Download, Settings2, Users} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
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
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {SUBSCRIPTION_PLANS} from '@/src/mock-data/dashboards';
import {updateTenantSubscription} from '@/src/store/slices/dashboardSlice';
import {TenantSubscription} from '@/src/types';
import {exportRowsToCsv, formatCurrency} from '@/src/utils/format';

const TIER_COLORS = [CHART_COLORS.sky, CHART_COLORS.primary, CHART_COLORS.secondary];

export function AdminBillingPage() {
  useDocumentMeta(
    'Platform Subscriptions',
    'Manage commercial business tiers, MRR totals, tenant status, and billing exports.'
  );

  const dispatch = useAppDispatch();
  const tenantSubscriptions = useAppSelector((s) => s.dashboard.tenantSubscriptions);

  const [editingTenant, setEditingTenant] = useState<TenantSubscription | null>(null);
  const [selectedPlanCode, setSelectedPlanCode] =
    useState<TenantSubscription['planCode']>('growth');
  const [selectedStatus, setSelectedStatus] =
    useState<TenantSubscription['status']>('Active');

  const totalMrr = tenantSubscriptions
    .filter((t) => t.status === 'Active')
    .reduce((sum, t) => sum + t.mrr, 0);
  const totalSeatsUsed = tenantSubscriptions.reduce((sum, t) => sum + t.seatsUsed, 0);
  const pastDueCount = tenantSubscriptions.filter((t) => t.status === 'Past Due').length;

  const mrrByTier = useMemo(() => {
    return SUBSCRIPTION_PLANS.map((plan) => {
      const subs = tenantSubscriptions.filter((t) => t.planCode === plan.code);
      return {
        tier: plan.name,
        mrr: subs.reduce((sum, s) => sum + s.mrr, 0),
        accounts: subs.length,
      };
    });
  }, [tenantSubscriptions]);

  const openManageModal = (tenant: TenantSubscription) => {
    setEditingTenant(tenant);
    setSelectedPlanCode(tenant.planCode);
    setSelectedStatus(tenant.status);
  };

  const handleSaveTenant = () => {
    if (!editingTenant) return;
    const planObj = SUBSCRIPTION_PLANS.find((p) => p.code === selectedPlanCode);
    const nextMrr = planObj
      ? editingTenant.cycle === 'Annual'
        ? planObj.annualPrice
        : planObj.monthlyPrice
      : editingTenant.mrr;

    dispatch(
      updateTenantSubscription({
        id: editingTenant.id,
        planCode: selectedPlanCode,
        planName: planObj?.name || editingTenant.planName,
        mrr: nextMrr,
        status: selectedStatus,
      })
    );
    toast.success(`Updated subscription for ${editingTenant.business}`);
    setEditingTenant(null);
  };

  const handleExportBilling = () => {
    exportRowsToCsv(
      'azura-tenant-subscriptions.csv',
      tenantSubscriptions.map((t) => ({
        Business: t.business,
        Owner: t.ownerHandle,
        Plan: t.planName,
        Cycle: t.cycle,
        MRR: t.mrr,
        SeatsUsed: t.seatsUsed,
        Status: t.status,
        RenewalDate: t.renewalDate,
      }))
    );
    toast.success('Exported tenant billing ledger CSV');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Subscription & Revenue Management
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Commercial tier pricing, MRR distribution, and active tenant workspace controls.
          </p>
        </div>

        <Button size="sm" variant="outline" onClick={handleExportBilling}>
          <Download className="h-3.5 w-3.5" />
          Export Billing CSV
        </Button>
      </div>

      {/* 3 Billing KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Workspace MRR</span>
            <DollarSign className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(totalMrr)} / mo
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {formatCurrency(totalMrr * 12)} annualized ARR
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Provisioned Team Seats</span>
            <Users className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {totalSeatsUsed} seats
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across {tenantSubscriptions.length} commercial workspaces
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Billing Exceptions</span>
            <CreditCard className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {pastDueCount} past due
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Automated dunning active
          </p>
        </div>
      </div>

      {/* Plan Catalog Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {SUBSCRIPTION_PLANS.map((plan) => (
          <div
            key={plan.id}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]"
          >
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              {plan.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{plan.audience}</p>
            <p className="mt-3 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {formatCurrency(plan.monthlyPrice)}
              <span className="text-xs font-normal text-slate-500"> / mo</span>
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {plan.seatsLimit} · {plan.adSpendCap}
            </p>
          </div>
        ))}
      </div>

      {/* Recharts Revenue Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            MRR Contribution by Subscription Tier
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Recurring monthly revenue across commercial tiers
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mrrByTier}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="tier" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />} />
                <Bar
                  dataKey="mrr"
                  name="Monthly Recurring Revenue"
                  fill={CHART_COLORS.primary}
                  radius={[6, 6, 0, 0]}
                  barSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Workspace Count by Tier
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Distribution of active business tenants
          </p>
          <div className="mt-2 h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={mrrByTier}
                  dataKey="accounts"
                  nameKey="tier"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={3}
                >
                  {mrrByTier.map((entry, idx) => (
                    <Cell key={entry.tier} fill={TIER_COLORS[idx % TIER_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
            {mrrByTier.map((item, idx) => (
              <div key={item.tier} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{backgroundColor: TIER_COLORS[idx % TIER_COLORS.length]}}
                  />
                  {item.tier}
                </span>
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.accounts} tenant(s)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tenant Subscriptions Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#060D1B]/60">
                <th className="px-5 py-3">Business Account</th>
                <th className="px-5 py-3">Plan Tier</th>
                <th className="px-5 py-3">Seats</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Monthly Value</th>
                <th className="px-5 py-3 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {tenantSubscriptions.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-[#132038]/40">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {row.business}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {row.ownerHandle} · Renews {row.renewalDate}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                    {row.planName} ({row.cycle})
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                    {row.seatsUsed} / {row.seatsTotal}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusLabel
                      tone={
                        row.status === 'Active'
                          ? 'success'
                          : row.status === 'Past Due'
                          ? 'warning'
                          : 'neutral'
                      }
                      label={row.status}
                    />
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(row.mrr)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Button size="sm" variant="outline" onClick={() => openManageModal(row)}>
                      <Settings2 className="h-3.5 w-3.5" />
                      Manage
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage Tenant Modal */}
      <Modal
        open={Boolean(editingTenant)}
        onClose={() => setEditingTenant(null)}
        title="Manage Tenant Subscription"
        description={editingTenant ? `${editingTenant.business} (${editingTenant.ownerHandle})` : ''}
      >
        {editingTenant && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Subscription Tier
              </label>
              <select
                value={selectedPlanCode}
                onChange={(e) =>
                  setSelectedPlanCode(e.target.value as TenantSubscription['planCode'])
                }
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              >
                {SUBSCRIPTION_PLANS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name} ({formatCurrency(p.monthlyPrice)}/mo)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Billing Status
              </label>
              <select
                value={selectedStatus}
                onChange={(e) =>
                  setSelectedStatus(e.target.value as TenantSubscription['status'])
                }
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              >
                <option value="Active">Active</option>
                <option value="Past Due">Past Due</option>
                <option value="Paused">Paused</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Button variant="ghost" onClick={() => setEditingTenant(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveTenant}>Save Changes</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
