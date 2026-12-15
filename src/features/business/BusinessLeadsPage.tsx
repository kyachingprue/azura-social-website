'use client';

import {Download, MessageSquare, Plus} from 'lucide-react';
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
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {CHART_COLORS} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {addLead, advanceLeadStage} from '@/src/store/slices/dashboardSlice';
import {BusinessLead} from '@/src/types';
import {exportRowsToCsv, formatCurrency, formatRelativeTime} from '@/src/utils/format';

export function BusinessLeadsPage() {
  useDocumentMeta('Leads & Customer Messages', 'Track qualified inbound trade leads and customer inquiries.');

  const dispatch = useAppDispatch();
  const leads = useAppSelector((s) => s.dashboard.leads);
  const campaigns = useAppSelector((s) => s.dashboard.campaigns);

  const [stageFilter, setStageFilter] = useState<'all' | BusinessLead['stage']>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCampaign, setNewCampaign] = useState(
    campaigns[0]?.name || 'Winter Cobalt Tableware Launch'
  );
  const [newValue, setNewValue] = useState('12000');

  const filteredLeads = useMemo(() => {
    if (stageFilter === 'all') return leads;
    return leads.filter((l) => l.stage === stageFilter);
  }, [leads, stageFilter]);

  const funnelData = useMemo(() => {
    const stages: {key: BusinessLead['stage']; label: string}[] = [
      {key: 'new', label: 'New'},
      {key: 'qualified', label: 'Qualified'},
      {key: 'contacted', label: 'Contacted'},
      {key: 'converted', label: 'Converted'},
    ];
    return stages.map((st) => {
      const items = leads.filter((l) => l.stage === st.key);
      return {
        stage: st.label,
        value: items.reduce((s, l) => s + l.estimatedValue, 0),
        count: items.length,
      };
    });
  }, [leads]);

  const stageTone = (stage: BusinessLead['stage']) => {
    switch (stage) {
      case 'converted':
        return <StatusLabel tone="success" label="Converted" />;
      case 'qualified':
        return <StatusLabel tone="info" label="Qualified" />;
      case 'contacted':
        return <StatusLabel tone="warning" label="Contacted" />;
      default:
        return <StatusLabel tone="neutral" label="New Lead" />;
    }
  };

  const columns: DataColumn<BusinessLead>[] = [
    {
      key: 'name',
      header: 'Contact',
      sortable: true,
      sortValue: (row) => row.name,
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-slate-100">{row.name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {row.company} · {row.email}
          </p>
        </div>
      ),
    },
    {
      key: 'sourceCampaign',
      header: 'Attribution',
      render: (row) => <span className="text-xs">{row.sourceCampaign}</span>,
    },
    {
      key: 'stage',
      header: 'Stage',
      sortable: true,
      sortValue: (row) => row.stage,
      render: (row) => stageTone(row.stage),
    },
    {
      key: 'estimatedValue',
      header: 'Est. Value',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.estimatedValue,
      render: (row) => (
        <span className="font-mono font-medium">{formatCurrency(row.estimatedValue)}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Received',
      render: (row) => (
        <span className="text-xs text-slate-500">{formatRelativeTime(row.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Update Stage',
      align: 'right',
      render: (row) => (
        <select
          aria-label={`Update stage for ${row.name}`}
          value={row.stage}
          onChange={(e) => {
            dispatch(
              advanceLeadStage({
                leadId: row.id,
                stage: e.target.value as BusinessLead['stage'],
              })
            );
            toast.success(`Updated ${row.name} to ${e.target.value}`);
          }}
          className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
        >
          <option value="new">New</option>
          <option value="qualified">Qualified</option>
          <option value="contacted">Contacted</option>
          <option value="converted">Converted</option>
        </select>
      ),
    },
  ];

  const handleExport = () => {
    exportRowsToCsv(
      'azura-business-leads.csv',
      leads.map((l) => ({
        Name: l.name,
        Company: l.company,
        Email: l.email,
        Campaign: l.sourceCampaign,
        Stage: l.stage,
        ValueUSD: l.estimatedValue,
      }))
    );
    toast.success('Exported leads CSV');
  };

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newCompany.trim() || !newEmail.trim()) return;
    dispatch(
      addLead({
        id: `lead_${Date.now()}`,
        name: newName.trim(),
        company: newCompany.trim(),
        email: newEmail.trim(),
        sourceCampaign: newCampaign,
        stage: 'new',
        estimatedValue: Math.max(500, Number(newValue) || 5000),
        createdAt: new Date().toISOString(),
      })
    );
    setNewName('');
    setNewCompany('');
    setNewEmail('');
    setNewValue('12000');
    setModalOpen(false);
    toast.success('Added new trade lead to CRM');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Leads & Customer Engagement
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage campaign-attributed inquiries and customer message pipelines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Lead
          </Button>
        </div>
      </div>

      {/* Customer Engagement Highlights */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pipeline Value</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">
            {formatCurrency(leads.reduce((acc, l) => acc + l.estimatedValue, 0))}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg. Customer Reply SLA</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums">18 mins</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <p className="text-xs text-slate-500 dark:text-slate-400">Open Customer Threads</p>
          <p className="mt-1 flex items-center gap-2 font-display text-2xl font-bold tabular-nums">
            <MessageSquare className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            14
          </p>
        </div>
      </div>

      {/* Recharts Pipeline Stage Breakdown */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="mb-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Pipeline Value by Stage
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live CRM deal distribution across funnel stages
          </p>
        </div>
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
              <XAxis dataKey="stage" tick={{fontSize: 12}} stroke="#94a3b8" />
              <YAxis tick={{fontSize: 12}} stroke="#94a3b8" />
              <Tooltip content={<ChartTooltip valueFormatter={(v) => formatCurrency(v)} />} />
              <Bar
                dataKey="value"
                name="Estimated Pipeline Value"
                fill={CHART_COLORS.secondary}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Stage Filter */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
        {(['all', 'new', 'qualified', 'contacted', 'converted'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStageFilter(st)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors',
              stageFilter === st
                ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            {st}
          </button>
        ))}
      </div>

      <DataTable
        data={filteredLeads}
        columns={columns}
        searchPlaceholder="Search lead name, company, or campaign..."
        searchFilter={(row, q) =>
          row.name.toLowerCase().includes(q) ||
          row.company.toLowerCase().includes(q) ||
          row.sourceCampaign.toLowerCase().includes(q)
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Trade Lead"
        description="Log an inbound customer or wholesale inquiry into your CRM pipeline."
      >
        <form onSubmit={handleCreateLead} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Contact Name
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Clara Lindstrom"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Company
              </label>
              <input
                type="text"
                required
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                placeholder="e.g. Atelier Nord"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Work Email
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="clara@ateliernord.se"
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Estimated Value (USD)
              </label>
              <input
                type="number"
                required
                min={500}
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Source Campaign
            </label>
            <select
              value={newCampaign}
              onChange={(e) => setNewCampaign(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Lead</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
