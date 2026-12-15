'use client';

import {
  BookOpen,
  Clock,
  Copy,
  FileWarning,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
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
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {addPolicyPlaybook} from '@/src/store/slices/dashboardSlice';
import {ModerationPlaybook, ModerationReport} from '@/src/types';

type CategoryFilter = 'all' | ModerationReport['reason'];

export function ModeratorPoliciesPage() {
  useDocumentMeta(
    'Policy Enforcement Playbooks',
    'Standardized Trust & Safety citation templates, strike weights, SLA targets, and enforcement distribution.'
  );

  const dispatch = useAppDispatch();
  const playbooks = useAppSelector((s) => s.dashboard.playbooks);
  const history = useAppSelector((s) => s.dashboard.moderationHistory);

  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [code, setCode] = useState('§4.8');
  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<ModerationReport['reason']>('policy_violation');
  const [severity, setSeverity] =
    useState<ModerationPlaybook['severity']>('medium');
  const [slaMinutes, setSlaMinutes] = useState(20);
  const [strikeWeight, setStrikeWeight] = useState(1);
  const [summary, setSummary] = useState('');
  const [citationTemplate, setCitationTemplate] = useState('');

  const filteredPlaybooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return playbooks.filter((pb) => {
      if (categoryFilter !== 'all' && pb.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        pb.title.toLowerCase().includes(q) ||
        pb.code.toLowerCase().includes(q) ||
        pb.summary.toLowerCase().includes(q) ||
        pb.citationTemplate.toLowerCase().includes(q)
      );
    });
  }, [playbooks, categoryFilter, search]);

  const actionDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    history.forEach((h) => {
      const key = h.action.replace(/_/g, ' ');
      counts[key] = (counts[key] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([action, count]) => ({action, count}))
      .sort((a, b) => b.count - a.count);
  }, [history]);

  const avgSlaTarget = useMemo(() => {
    if (playbooks.length === 0) return 15;
    return Math.round(
      playbooks.reduce((sum, pb) => sum + pb.slaMinutes, 0) / playbooks.length
    );
  }, [playbooks]);

  const criticalPolicyCount = playbooks.filter(
    (pb) => pb.severity === 'critical' || pb.severity === 'high'
  ).length;

  const handleCopyCitation = async (pb: ModerationPlaybook) => {
    const text = `[${pb.code} ${pb.title}] ${pb.citationTemplate}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Copied ${pb.code} citation snippet to clipboard`);
    } catch {
      toast.success(`Prepared ${pb.code} citation snippet`);
    }
  };

  const handleCreatePlaybook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    dispatch(
      addPolicyPlaybook({
        id: `pb_${Date.now()}`,
        code: code.trim() || '§5.0',
        title: title.trim(),
        category,
        severity,
        slaMinutes,
        strikeWeight,
        summary: summary.trim(),
        citationTemplate:
          citationTemplate.trim() ||
          `Actioned under ${code.trim() || '§5.0'} (${title.trim()}).`,
      })
    );
    setModalOpen(false);
    setTitle('');
    setSummary('');
    setCitationTemplate('');
    toast.success(`Added policy playbook ${code.trim()}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Policy Playbooks & Citation Matrix
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Calibrated strike weights, SLA targets, and standardized audit-ready rationale snippets for Trust Ops specialists.
          </p>
        </div>

        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          New Policy Playbook
        </Button>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Policy Standards</span>
            <BookOpen className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {playbooks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {criticalPolicyCount} high/critical severity rules
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Average SLA Target</span>
            <Clock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {avgSlaTarget} min
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Weighted across all policy tiers
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Recorded Enforcement Actions</span>
            <ShieldCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {history.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Audited decisions using citation standards
          </p>
        </div>
      </div>

      {/* Enforcement Action Distribution BarChart */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Logged Enforcement Outcomes Distribution
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live count of moderation dispositions across the current action ledger
            </p>
          </div>
          <FileWarning className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={actionDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
              <XAxis dataKey="action" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              <Bar
                dataKey="count"
                name="Decisions"
                fill={CHART_COLORS.primary}
                radius={[4, 4, 0, 0]}
                barSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Filter + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
          {(
            [
              'all',
              'harassment',
              'spam',
              'misinformation',
              'copyright',
              'policy_violation',
            ] as CategoryFilter[]
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors whitespace-nowrap',
                categoryFilter === cat
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )}
            >
              {cat === 'all' ? 'All Categories' : cat.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search policy code or keyword..."
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B1426] dark:text-slate-100"
          />
        </div>
      </div>

      {/* Playbook Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filteredPlaybooks.map((pb) => {
          const sevTone =
            pb.severity === 'critical' || pb.severity === 'high'
              ? 'danger'
              : pb.severity === 'medium'
              ? 'warning'
              : 'info';

          return (
            <div
              key={pb.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-xs font-bold text-blue-700 dark:bg-cyan-950/60 dark:text-cyan-300">
                      {pb.code}
                    </span>
                    <StatusLabel tone={sevTone} label={pb.severity} className="uppercase" />
                    <span className="text-xs capitalize text-slate-500 dark:text-slate-400">
                      {pb.category.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>SLA: {pb.slaMinutes}m</span>
                    <span>+{pb.strikeWeight} strike</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    {pb.title}
                  </h4>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {pb.summary}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#060D1B]">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Standardized Audit Citation
                  </p>
                  <p className="mt-1 font-mono text-xs text-slate-700 dark:text-slate-300">
                    &quot;{pb.citationTemplate}&quot;
                  </p>
                </div>
              </div>

              <div className="mt-4 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopyCitation(pb)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Citation Snippet
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Playbook Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Policy Enforcement Playbook"
        description="Define SLA benchmarks, strike weights, and standardized rationale language."
      >
        <form onSubmit={handleCreatePlaybook} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Policy Code
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Policy Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Undisclosed Paid Sponsorship"
                required
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ModerationReport['reason'])
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              >
                <option value="policy_violation">Policy Violation</option>
                <option value="spam">Spam</option>
                <option value="harassment">Harassment</option>
                <option value="misinformation">Misinformation</option>
                <option value="copyright">Copyright</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Severity
              </label>
              <select
                value={severity}
                onChange={(e) =>
                  setSeverity(e.target.value as ModerationPlaybook['severity'])
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                SLA (min)
              </label>
              <input
                type="number"
                min={5}
                max={240}
                value={slaMinutes}
                onChange={(e) => setSlaMinutes(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Strike Weight (0–3)
            </label>
            <input
              type="number"
              min={0}
              max={3}
              value={strikeWeight}
              onChange={(e) => setStrikeWeight(Number(e.target.value))}
              className="mt-1 w-32 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Guidance Summary
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              required
              placeholder="Explain when moderators should apply this policy..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Audit Citation Template
            </label>
            <textarea
              rows={2}
              value={citationTemplate}
              onChange={(e) => setCitationTemplate(e.target.value)}
              placeholder="Standard notice copied into action logs and user notices..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Playbook</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
