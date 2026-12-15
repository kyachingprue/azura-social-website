'use client';

import {ShieldCheck, Users} from 'lucide-react';
import {useMemo} from 'react';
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
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {toggleRbacPermission} from '@/src/store/slices/dashboardSlice';
import {RolePermissionMatrix} from '@/src/types';

const PERMISSION_LABELS: {
  key: keyof RolePermissionMatrix['permissions'];
  label: string;
}[] = [
  {key: 'socialFeed', label: 'Social Feed'},
  {key: 'createContent', label: 'Create Posts'},
  {key: 'businessAnalytics', label: 'Biz Analytics'},
  {key: 'adCampaigns', label: 'Ad Campaigns'},
  {key: 'moderationQueue', label: 'Mod Queue'},
  {key: 'suspendUsers', label: 'Suspend Users'},
  {key: 'systemConfig', label: 'System Config'},
  {key: 'auditLogs', label: 'Audit Logs'},
];

export function AdminRolesPage() {
  useDocumentMeta(
    'Roles & RBAC',
    'Configure granular RBAC capabilities across the 4 platform roles with coverage telemetry.'
  );

  const dispatch = useAppDispatch();
  const matrix = useAppSelector((s) => s.dashboard.rbacMatrix);
  const users = useAppSelector((s) => s.auth.users);

  const coverageChartData = useMemo(
    () =>
      matrix.map((row) => {
        const enabled = Object.values(row.permissions).filter(Boolean).length;
        const memberCount = users.filter((u) => u.role === row.role).length;
        return {
          role: row.label,
          capabilities: enabled,
          members: memberCount,
        };
      }),
    [matrix, users]
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          Role & Permission Governance
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Interactive RBAC capability matrix across Normal User, Business Account, Moderator, and Admin.
        </p>
      </div>

      {/* Role Summary Strip + Coverage Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {matrix.map((row) => {
            const enabledCount = Object.values(row.permissions).filter(Boolean).length;
            const memberCount = users.filter((u) => u.role === row.role).length;
            return (
              <div
                key={row.role}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{row.label}</span>
                  <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                </div>
                <p className="mt-2 font-display text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {enabledCount} / {PERMISSION_LABELS.length} perms
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <Users className="h-3.5 w-3.5" />
                  {memberCount} assigned account(s)
                </p>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            Capability Footprint by Role
          </h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Active permissions vs assigned directory accounts per RBAC tier
          </p>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={coverageChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="role" stroke="#94a3b8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<ChartTooltip />} />
                <Bar
                  dataKey="capabilities"
                  name="Enabled Permissions"
                  fill={CHART_COLORS.primary}
                  radius={[5, 5, 0, 0]}
                  barSize={24}
                />
                <Bar
                  dataKey="members"
                  name="Accounts"
                  fill={CHART_COLORS.secondary}
                  radius={[5, 5, 0, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* RBAC Matrix */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#060D1B]/60">
                <th className="px-5 py-3">Role</th>
                {PERMISSION_LABELS.map((perm) => (
                  <th key={perm.key} className="px-3 py-3 text-center whitespace-nowrap">
                    {perm.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {matrix.map((row) => (
                <tr key={row.role} className="hover:bg-slate-50/60 dark:hover:bg-[#132038]/40">
                  <td className="px-5 py-4 min-w-[220px]">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {row.label}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {row.description}
                    </p>
                  </td>
                  {PERMISSION_LABELS.map((perm) => {
                    const checked = row.permissions[perm.key];
                    return (
                      <td key={perm.key} className="px-3 py-4 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${row.label} ${perm.label}`}
                          checked={checked}
                          onChange={() => {
                            dispatch(
                              toggleRbacPermission({
                                role: row.role,
                                permissionKey: perm.key,
                              })
                            );
                            toast.success(`Updated ${row.label} permission (${perm.label})`);
                          }}
                          className="h-4 w-4 accent-blue-600 cursor-pointer"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
