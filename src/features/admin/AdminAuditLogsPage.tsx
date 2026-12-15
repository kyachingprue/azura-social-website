'use client';

import {Download, ScrollText, ShieldCheck} from 'lucide-react';
import {useMemo, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {toast} from 'sonner';
import {ChartTooltip} from '@/src/components/shared/ChartTooltip';
import {type DataColumn, DataTable} from '@/src/components/shared/DataTable';
import {Button} from '@/src/components/ui/Button';
import {CHART_COLORS, ROLE_METADATA} from '@/src/constants';
import {useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {AuditLogEntry, UserRole} from '@/src/types';
import {exportRowsToCsv, formatRelativeTime} from '@/src/utils/format';

export function AdminAuditLogsPage() {
  useDocumentMeta(
    'System & Audit Logs',
    'Inspect security, moderation, RBAC, and billing audit trails with category analytics.'
  );

  const logs = useAppSelector((s) => s.dashboard.auditLogs);
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');

  const filtered = useMemo(() => {
    if (roleFilter === 'all') return logs;
    return logs.filter((l) => l.actorRole === roleFilter);
  }, [logs, roleFilter]);

  const categoryChartData = useMemo(() => {
    const groups: Record<string, number> = {
      RBAC: 0,
      Moderation: 0,
      Billing: 0,
      Platform: 0,
      Users: 0,
    };
    logs.forEach((l) => {
      if (l.action.startsWith('rbac')) groups.RBAC += 1;
      else if (l.action.startsWith('moderation') || l.action.startsWith('appeal'))
        groups.Moderation += 1;
      else if (l.action.startsWith('billing')) groups.Billing += 1;
      else if (l.action.startsWith('user') || l.action.startsWith('account'))
        groups.Users += 1;
      else groups.Platform += 1;
    });
    return Object.entries(groups).map(([category, count]) => ({category, count}));
  }, [logs]);

  const columns: DataColumn<AuditLogEntry>[] = [
    {
      key: 'action',
      header: 'Event Action',
      sortable: true,
      sortValue: (l) => l.action,
      render: (l) => (
        <div>
          <p className="font-mono text-xs font-semibold text-blue-600 dark:text-cyan-400">
            {l.action}
          </p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{l.details}</p>
        </div>
      ),
    },
    {
      key: 'actorName',
      header: 'Actor',
      sortable: true,
      sortValue: (l) => l.actorName,
      render: (l) => (
        <div>
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {l.actorName}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {ROLE_METADATA[l.actorRole].label}
          </p>
        </div>
      ),
    },
    {
      key: 'resource',
      header: 'Resource',
      render: (l) => <span className="text-xs">{l.resource}</span>,
    },
    {
      key: 'ipAddress',
      header: 'IP Address',
      render: (l) => (
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          {l.ipAddress}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Timestamp',
      align: 'right',
      sortable: true,
      sortValue: (l) => l.createdAt,
      render: (l) => (
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
          {formatRelativeTime(l.createdAt)}
        </span>
      ),
    },
  ];

  const handleExport = () => {
    exportRowsToCsv(
      'azura-audit-logs.csv',
      filtered.map((l) => ({
        Timestamp: l.createdAt,
        Actor: l.actorName,
        Role: l.actorRole,
        Action: l.action,
        Resource: l.resource,
        Details: l.details,
        IP: l.ipAddress,
      }))
    );
    toast.success('Audit logs exported to CSV');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            System Activity & Audit Logs
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Immutable trail of administrative, RBAC, billing, and moderation events.
          </p>
        </div>
        <Button variant="outline" onClick={handleExport}>
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Audit Summary + Category Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Recorded Audit Events</span>
              <ScrollText className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {logs.length}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Retained across admin & safety sessions
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Actor Role Scope</span>
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
              {logs.filter((l) => l.actorRole === UserRole.ADMIN).length} Admin ·{' '}
              {logs.filter((l) => l.actorRole === UserRole.MODERATOR).length} Mod
            </p>
          </div>
        </div>

        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Audit Volume by Domain
          </h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Distribution across RBAC, Moderation, Billing, Accounts, and Platform Config
          </p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey="count"
                  name="Audit Events"
                  fill={CHART_COLORS.primary}
                  radius={[5, 5, 0, 0]}
                  barSize={34}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Role Filter */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
        {(
          [
            {key: 'all', label: 'All Actors'},
            {key: UserRole.ADMIN, label: 'Admin Events'},
            {key: UserRole.MODERATOR, label: 'Moderator Events'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setRoleFilter(tab.key)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap',
              roleFilter === tab.key
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search action, actor, or resource..."
        searchFilter={(l, q) =>
          l.action.toLowerCase().includes(q) ||
          l.actorName.toLowerCase().includes(q) ||
          l.resource.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q)
        }
      />
    </div>
  );
}
