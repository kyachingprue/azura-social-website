'use client';

import {Check, CreditCard, Download} from 'lucide-react';
import {useState} from 'react';
import {toast} from 'sonner';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {Button} from '@/src/components/ui/Button';
import {SUBSCRIPTION_PLANS} from '@/src/mock-data/dashboards';
import {useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useChangeSubscriptionMutation} from '@/src/mutations';
import {exportRowsToCsv} from '@/src/utils/format';

export function BusinessBillingPage() {
  useDocumentMeta('Billing & Subscriptions', 'Manage your business workspace subscription tier and invoices.');

  const activePlanCode = useAppSelector((s) => s.dashboard.activePlanCode);
  const currentCycle = useAppSelector((s) => s.dashboard.billingCycle);
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(currentCycle);
  const changePlan = useChangeSubscriptionMutation();

  const invoices = [
    {id: 'INV-2026-12', date: 'Dec 01, 2026', plan: 'Business Growth', amount: '$888.00', status: 'Paid'},
    {id: 'INV-2025-12', date: 'Dec 01, 2025', plan: 'Business Growth', amount: '$888.00', status: 'Paid'},
  ];

  const handleDownloadInvoice = (inv: (typeof invoices)[number]) => {
    exportRowsToCsv(`${inv.id}.csv`, [
      {
        InvoiceID: inv.id,
        BillingDate: inv.date,
        Plan: inv.plan,
        Amount: inv.amount,
        Status: inv.status,
      },
    ]);
    toast.success(`Downloaded statement ${inv.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Subscription & Billing
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Compare business plans, manage seat limits, and review billing statements.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
          {(['monthly', 'annual'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCycle(c)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors',
                cycle === c
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )}
            >
              {c} {c === 'annual' && '· Save 17%'}
            </button>
          ))}
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isActive = plan.code === activePlanCode;
          const price = cycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
          return (
            <div
              key={plan.id}
              className={cn(
                'flex flex-col justify-between rounded-xl border bg-white p-6 dark:bg-[#0B1426]',
                isActive
                  ? 'border-blue-600 dark:border-cyan-500'
                  : 'border-slate-200 dark:border-slate-800'
              )}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    {plan.name}
                  </h3>
                  {isActive && <StatusLabel tone="info" label="Current Plan" />}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {plan.audience}
                </p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    ${price}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    / month ({cycle})
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 border-y border-slate-100 py-3 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                  <p className="font-medium">{plan.seatsLimit}</p>
                  <p className="font-medium">{plan.adSpendCap}</p>
                  <p className="font-medium">{plan.analyticsRetention}</p>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                className="mt-6 w-full"
                variant={isActive ? 'secondary' : 'primary'}
                disabled={isActive}
                onClick={() =>
                  changePlan.mutate({planCode: plan.code, billingCycle: cycle})
                }
              >
                {isActive ? 'Active Workspace Plan' : `Switch to ${plan.name}`}
              </Button>
            </div>
          );
        })}
      </div>

      {/* Invoices Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <CreditCard className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Billing History
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#060D1B]/60 dark:text-slate-400">
                <th className="px-5 py-3">Invoice</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Statement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70 dark:hover:bg-[#132038]/40">
                  <td className="px-5 py-3 font-mono text-xs">{inv.id}</td>
                  <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">{inv.date}</td>
                  <td className="px-5 py-3 text-xs">{inv.plan}</td>
                  <td className="px-5 py-3">
                    <StatusLabel tone="success" label={inv.status} />
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                    {inv.amount}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDownloadInvoice(inv)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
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
