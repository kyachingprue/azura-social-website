'use client';

import {Plus, ShieldCheck, Sliders, Trash2} from 'lucide-react';
import {useState} from 'react';
import {toast} from 'sonner';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {ThemeToggle} from '@/src/components/shared/ThemeToggle';
import {Button} from '@/src/components/ui/Button';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {
  addAutoModRule,
  deleteAutoModRule,
  toggleAutoModRule,
  updateModerationSettings,
} from '@/src/store/slices/dashboardSlice';
import {AutoModRule, ModerationReport} from '@/src/types';

export function ModeratorSettingsPage() {
  useDocumentMeta(
    'AutoMod & Rules',
    'Configure automated keyword filters, spam velocity thresholds, and queue escalation rules.'
  );

  const dispatch = useAppDispatch();
  const autoModRules = useAppSelector((s) => s.dashboard.autoModRules);
  const settings = useAppSelector((s) => s.dashboard.moderationSettings);

  const [autoQuarantine, setAutoQuarantine] = useState(settings.autoQuarantine);
  const [autoEscalateCritical, setAutoEscalateCritical] = useState(
    settings.autoEscalateCritical
  );
  const [escalationThreshold, setEscalationThreshold] = useState(
    settings.escalationThreshold
  );
  const [linkSpamSensitivity, setLinkSpamSensitivity] = useState(
    settings.linkSpamSensitivity
  );
  const [newAccountCooldownHours, setNewAccountCooldownHours] = useState(
    settings.newAccountCooldownHours
  );

  const [newKeyword, setNewKeyword] = useState('');
  const [newSeverity, setNewSeverity] = useState<AutoModRule['severity']>('hold');
  const [newCategory, setNewCategory] = useState<ModerationReport['reason']>('spam');

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newKeyword.trim().toLowerCase();
    if (!cleaned) {
      toast.error('Enter a keyword or phrase pattern to add');
      return;
    }
    dispatch(
      addAutoModRule({
        id: `rule_${Date.now()}`,
        keyword: cleaned,
        severity: newSeverity,
        category: newCategory,
        hits24h: 0,
        enabled: true,
      })
    );
    setNewKeyword('');
    toast.success(`Added AutoMod rule for "${cleaned}"`);
  };

  const handleSaveThresholds = () => {
    dispatch(
      updateModerationSettings({
        autoQuarantine,
        autoEscalateCritical,
        escalationThreshold,
        linkSpamSensitivity,
        newAccountCooldownHours,
      })
    );
    toast.success('AutoMod thresholds & escalation settings saved');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
          AutoMod Engine & Moderation Rules
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage real-time keyword filters, velocity escalation thresholds, and safety console preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Keyword & Pattern Filter Engine */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Keyword & URL Pattern Rules
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active rules screen incoming posts and comments before feed distribution
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-cyan-400" />
          </div>

          <form onSubmit={handleAddRule} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <input
              type="text"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              placeholder="Phrase or domain pattern (e.g. free-nitro-claim)"
              className="sm:col-span-5 h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
            <select
              aria-label="Rule severity"
              value={newSeverity}
              onChange={(e) => setNewSeverity(e.target.value as AutoModRule['severity'])}
              className="sm:col-span-3 h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-200"
            >
              <option value="flag">Flag for Queue</option>
              <option value="hold">Auto-Hold</option>
              <option value="block">Auto-Block</option>
            </select>
            <select
              aria-label="Rule category"
              value={newCategory}
              onChange={(e) =>
                setNewCategory(e.target.value as ModerationReport['reason'])
              }
              className="sm:col-span-2 h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-200"
            >
              <option value="spam">Spam</option>
              <option value="policy_violation">Policy</option>
              <option value="harassment">Harassment</option>
              <option value="copyright">Copyright</option>
            </select>
            <Button type="submit" size="sm" className="sm:col-span-2">
              <Plus className="h-3.5 w-3.5" />
              Add
            </Button>
          </form>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {autoModRules.map((rule) => {
              const tone =
                rule.severity === 'block'
                  ? 'danger'
                  : rule.severity === 'hold'
                  ? 'warning'
                  : 'info';
              return (
                <div
                  key={rule.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        &quot;{rule.keyword}&quot;
                      </code>
                      <StatusLabel
                        tone={tone}
                        label={rule.severity.toUpperCase()}
                      />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 capitalize tabular-nums">
                      {rule.category.replace('_', ' ')} · {rule.hits24h} triggers in 24h
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        dispatch(toggleAutoModRule(rule.id));
                        toast.success(
                          rule.enabled
                            ? `Paused rule "${rule.keyword}"`
                            : `Enabled rule "${rule.keyword}"`
                        );
                      }}
                      className={
                        rule.enabled
                          ? 'rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70 cursor-pointer'
                          : 'rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 cursor-pointer'
                      }
                    >
                      {rule.enabled ? 'Enabled' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete rule ${rule.keyword}`}
                      onClick={() => {
                        dispatch(deleteAutoModRule(rule.id));
                        toast.success(`Removed rule "${rule.keyword}"`);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Thresholds & Escalation Preferences */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Escalation & Triage Thresholds
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tune queue automation and console preferences
              </p>
            </div>
            <Sliders className="h-5 w-5 text-blue-600 dark:text-cyan-400" />
          </div>

          <label className="flex items-center justify-between gap-4 text-sm cursor-pointer">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                Auto-prioritize high-velocity spam reports
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Elevate repeated identical mention bursts to Critical priority.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoQuarantine}
              onChange={(e) => setAutoQuarantine(e.target.checked)}
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 text-sm cursor-pointer">
            <div>
              <p className="font-medium text-slate-800 dark:text-slate-200">
                Pin critical flags to Overview escalations
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Surface critical violations immediately on the Safety Overview hub.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoEscalateCritical}
              onChange={(e) => setAutoEscalateCritical(e.target.checked)}
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </label>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Reports before auto-escalation</span>
              <span className="font-mono tabular-nums text-blue-600 dark:text-cyan-400">
                {escalationThreshold} flags
              </span>
            </div>
            <input
              type="range"
              min={2}
              max={10}
              value={escalationThreshold}
              onChange={(e) => setEscalationThreshold(Number(e.target.value))}
              className="mt-2 w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>External link spam sensitivity</span>
              <span className="font-mono tabular-nums text-blue-600 dark:text-cyan-400">
                {linkSpamSensitivity}%
              </span>
            </div>
            <input
              type="range"
              min={40}
              max={95}
              value={linkSpamSensitivity}
              onChange={(e) => setLinkSpamSensitivity(Number(e.target.value))}
              className="mt-2 w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>New-account outbound link cooldown</span>
              <span className="font-mono tabular-nums text-blue-600 dark:text-cyan-400">
                {newAccountCooldownHours} hrs
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={72}
              step={6}
              value={newAccountCooldownHours}
              onChange={(e) => setNewAccountCooldownHours(Number(e.target.value))}
              className="mt-2 w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Console Appearance
            </span>
            <ThemeToggle />
          </div>

          <div className="flex justify-end pt-1">
            <Button onClick={handleSaveThresholds}>Save Rules & Thresholds</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
