import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {
  INITIAL_RBAC_MATRIX,
  MOCK_AUDIT_LOGS,
  MOCK_AUTOMOD_RULES,
  MOCK_BUSINESS_LEADS,
  MOCK_CAMPAIGNS,
  MOCK_MODERATION_APPEALS,
  MOCK_MODERATION_HISTORY,
  MOCK_POLICY_PLAYBOOKS,
  MOCK_REPORTS,
  MOCK_TENANT_SUBSCRIPTIONS,
  MOCK_WATCHLIST_ITEMS,
} from '@/src/mock-data/dashboards';
import {
  AnalyticsDateRange,
  AuditLogEntry,
  AutoModRule,
  BusinessCampaign,
  BusinessLead,
  ModerationActionLog,
  ModerationAppeal,
  ModerationDeskSettings,
  ModerationPlaybook,
  ModerationReport,
  ModerationWatchlistItem,
  ReportStatus,
  RolePermissionMatrix,
  TenantSubscription,
  UserRole,
} from '@/src/types';

interface PlatformConfig {
  allowPublicSignups: boolean;
  maxCarouselMedia: number;
  autoFlagSpamThreshold: number;
  requireBusinessVerification: boolean;
  maintenanceBanner: boolean;
}

interface DashboardState {
  dateRange: AnalyticsDateRange;
  campaigns: BusinessCampaign[];
  leads: BusinessLead[];
  activePlanCode: 'starter' | 'growth' | 'enterprise';
  billingCycle: 'monthly' | 'annual';
  tenantSubscriptions: TenantSubscription[];
  reports: ModerationReport[];
  moderationHistory: ModerationActionLog[];
  appeals: ModerationAppeal[];
  autoModRules: AutoModRule[];
  watchlistItems: ModerationWatchlistItem[];
  playbooks: ModerationPlaybook[];
  moderationSettings: ModerationDeskSettings;
  auditLogs: AuditLogEntry[];
  rbacMatrix: RolePermissionMatrix[];
  platformConfig: PlatformConfig;
}

const initialState: DashboardState = {
  dateRange: '7d',
  campaigns: MOCK_CAMPAIGNS,
  leads: MOCK_BUSINESS_LEADS,
  activePlanCode: 'growth',
  billingCycle: 'annual',
  tenantSubscriptions: MOCK_TENANT_SUBSCRIPTIONS,
  reports: MOCK_REPORTS,
  moderationHistory: MOCK_MODERATION_HISTORY,
  appeals: MOCK_MODERATION_APPEALS,
  autoModRules: MOCK_AUTOMOD_RULES,
  watchlistItems: MOCK_WATCHLIST_ITEMS,
  playbooks: MOCK_POLICY_PLAYBOOKS,
  moderationSettings: {
    autoQuarantine: true,
    autoEscalateCritical: true,
    escalationThreshold: 3,
    linkSpamSensitivity: 78,
    newAccountCooldownHours: 24,
  },
  auditLogs: MOCK_AUDIT_LOGS,
  rbacMatrix: INITIAL_RBAC_MATRIX,
  platformConfig: {
    allowPublicSignups: true,
    maxCarouselMedia: 10,
    autoFlagSpamThreshold: 85,
    requireBusinessVerification: true,
    maintenanceBanner: false,
  },
};

export const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    setDateRange(state, action: PayloadAction<AnalyticsDateRange>) {
      state.dateRange = action.payload;
    },
    addCampaign(state, action: PayloadAction<BusinessCampaign>) {
      state.campaigns.unshift(action.payload);
    },
    toggleCampaignStatus(state, action: PayloadAction<string>) {
      const cmp = state.campaigns.find((c) => c.id === action.payload);
      if (cmp) {
        cmp.status = cmp.status === 'active' ? 'paused' : 'active';
      }
    },
    addLead(state, action: PayloadAction<BusinessLead>) {
      state.leads.unshift(action.payload);
    },
    advanceLeadStage(
      state,
      action: PayloadAction<{leadId: string; stage: BusinessLead['stage']}>
    ) {
      const lead = state.leads.find((l) => l.id === action.payload.leadId);
      if (lead) {
        lead.stage = action.payload.stage;
      }
    },
    setSubscriptionPlan(
      state,
      action: PayloadAction<{
        planCode: 'starter' | 'growth' | 'enterprise';
        billingCycle: 'monthly' | 'annual';
      }>
    ) {
      state.activePlanCode = action.payload.planCode;
      state.billingCycle = action.payload.billingCycle;
    },
    submitUserReport(state, action: PayloadAction<ModerationReport>) {
      state.reports.unshift(action.payload);
    },
    claimReport(state, action: PayloadAction<string>) {
      const report = state.reports.find((r) => r.id === action.payload);
      if (report && report.status === 'pending') {
        report.status = 'in_review';
      }
    },
    resolveReport(
      state,
      action: PayloadAction<{
        reportId: string;
        moderatorId: string;
        status: ReportStatus;
        actionType: ModerationActionLog['action'];
        rationale: string;
      }>
    ) {
      const {reportId, moderatorId, status, actionType, rationale} = action.payload;
      const report = state.reports.find((r) => r.id === reportId);
      if (!report) return;
      report.status = status;
      report.resolvedAt = new Date().toISOString();
      report.resolutionNote = rationale;
      state.moderationHistory.unshift({
        id: `mact_${Date.now()}`,
        reportId,
        moderatorId,
        targetUserId: report.targetAuthorId,
        action: actionType,
        rationale,
        createdAt: new Date().toISOString(),
      });
      state.auditLogs.unshift({
        id: `aud_${Date.now()}`,
        actorName: 'David Chen',
        actorRole: UserRole.MODERATOR,
        action: `moderation.${actionType}`,
        resource: `Report ${reportId}`,
        details: rationale,
        ipAddress: '198.51.100.41',
        createdAt: new Date().toISOString(),
      });
    },
    bulkResolveReports(
      state,
      action: PayloadAction<{
        reportIds: string[];
        moderatorId: string;
        status: ReportStatus;
        actionType: ModerationActionLog['action'];
        rationale: string;
      }>
    ) {
      const {reportIds, moderatorId, status, actionType, rationale} = action.payload;
      const now = new Date().toISOString();
      reportIds.forEach((reportId, index) => {
        const report = state.reports.find((r) => r.id === reportId);
        if (!report) return;
        report.status = status;
        report.resolvedAt = now;
        report.resolutionNote = rationale;
        state.moderationHistory.unshift({
          id: `mact_${Date.now()}_${index}`,
          reportId,
          moderatorId,
          targetUserId: report.targetAuthorId,
          action: actionType,
          rationale,
          createdAt: now,
        });
      });
      if (reportIds.length > 0) {
        state.auditLogs.unshift({
          id: `aud_${Date.now()}`,
          actorName: 'David Chen',
          actorRole: UserRole.MODERATOR,
          action: `moderation.bulk_${actionType}`,
          resource: `${reportIds.length} Reports`,
          details: rationale,
          ipAddress: '198.51.100.41',
          createdAt: now,
        });
      }
    },
    logAccountEnforcement(
      state,
      action: PayloadAction<{
        moderatorId: string;
        targetUserId: string;
        actionType: ModerationActionLog['action'];
        rationale: string;
      }>
    ) {
      const {moderatorId, targetUserId, actionType, rationale} = action.payload;
      const now = new Date().toISOString();
      state.moderationHistory.unshift({
        id: `mact_${Date.now()}`,
        moderatorId,
        targetUserId,
        action: actionType,
        rationale,
        createdAt: now,
      });
      state.auditLogs.unshift({
        id: `aud_${Date.now()}`,
        actorName: 'David Chen',
        actorRole: UserRole.MODERATOR,
        action: `account.${actionType}`,
        resource: `User ${targetUserId}`,
        details: rationale,
        ipAddress: '198.51.100.41',
        createdAt: now,
      });
    },
    resolveAppeal(
      state,
      action: PayloadAction<{
        appealId: string;
        moderatorId: string;
        decision: 'overturned' | 'upheld';
        note: string;
      }>
    ) {
      const {appealId, moderatorId, decision, note} = action.payload;
      const appeal = state.appeals.find((a) => a.id === appealId);
      if (!appeal) return;
      const now = new Date().toISOString();
      appeal.status = decision;
      appeal.reviewerNote = note;
      appeal.reviewedAt = now;

      const actionType =
        decision === 'overturned' ? 'appeal_overturned' : 'appeal_upheld';

      state.moderationHistory.unshift({
        id: `mact_${Date.now()}`,
        reportId: appeal.reportId,
        moderatorId,
        targetUserId: appeal.userId,
        action: actionType,
        rationale: note,
        createdAt: now,
      });
      state.auditLogs.unshift({
        id: `aud_${Date.now()}`,
        actorName: 'David Chen',
        actorRole: UserRole.MODERATOR,
        action: `appeal.${decision}`,
        resource: `Appeal ${appealId}`,
        details: note,
        ipAddress: '198.51.100.41',
        createdAt: now,
      });
    },
    addAutoModRule(state, action: PayloadAction<AutoModRule>) {
      state.autoModRules.unshift(action.payload);
    },
    toggleAutoModRule(state, action: PayloadAction<string>) {
      const rule = state.autoModRules.find((r) => r.id === action.payload);
      if (rule) {
        rule.enabled = !rule.enabled;
      }
    },
    deleteAutoModRule(state, action: PayloadAction<string>) {
      state.autoModRules = state.autoModRules.filter((r) => r.id !== action.payload);
    },
    updateModerationSettings(
      state,
      action: PayloadAction<Partial<ModerationDeskSettings>>
    ) {
      state.moderationSettings = {...state.moderationSettings, ...action.payload};
    },
    toggleRbacPermission(
      state,
      action: PayloadAction<{
        role: UserRole;
        permissionKey: keyof RolePermissionMatrix['permissions'];
      }>
    ) {
      const row = state.rbacMatrix.find((r) => r.role === action.payload.role);
      if (row) {
        row.permissions[action.payload.permissionKey] =
          !row.permissions[action.payload.permissionKey];
        state.auditLogs.unshift({
          id: `aud_${Date.now()}`,
          actorName: 'Claire Morgan',
          actorRole: UserRole.ADMIN,
          action: 'rbac.permission.toggled',
          resource: `Role: ${row.label}`,
          details: `Updated "${action.payload.permissionKey}" to ${row.permissions[action.payload.permissionKey]}.`,
          ipAddress: '198.51.100.24',
          createdAt: new Date().toISOString(),
        });
      }
    },
    updatePlatformConfig(state, action: PayloadAction<Partial<PlatformConfig>>) {
      state.platformConfig = {...state.platformConfig, ...action.payload};
      state.auditLogs.unshift({
        id: `aud_${Date.now()}`,
        actorName: 'Claire Morgan',
        actorRole: UserRole.ADMIN,
        action: 'platform.config.updated',
        resource: 'System Configuration',
        details: 'Saved platform configuration preferences.',
        ipAddress: '198.51.100.24',
        createdAt: new Date().toISOString(),
      });
    },
    appendAuditLog(state, action: PayloadAction<AuditLogEntry>) {
      state.auditLogs.unshift(action.payload);
    },
    updateTenantSubscription(
      state,
      action: PayloadAction<{
        id: string;
        planCode?: TenantSubscription['planCode'];
        planName?: string;
        mrr?: number;
        status?: TenantSubscription['status'];
      }>
    ) {
      const sub = state.tenantSubscriptions.find((s) => s.id === action.payload.id);
      if (!sub) return;
      if (action.payload.planCode) sub.planCode = action.payload.planCode;
      if (action.payload.planName) sub.planName = action.payload.planName;
      if (typeof action.payload.mrr === 'number') sub.mrr = action.payload.mrr;
      if (action.payload.status) sub.status = action.payload.status;
      state.auditLogs.unshift({
        id: `aud_${Date.now()}`,
        actorName: 'Claire Morgan',
        actorRole: UserRole.ADMIN,
        action: 'billing.tenant.updated',
        resource: `Tenant: ${sub.business}`,
        details: `Updated plan to ${sub.planName} (${sub.status}).`,
        ipAddress: '198.51.100.24',
        createdAt: new Date().toISOString(),
      });
    },
    addWatchlistItem(state, action: PayloadAction<ModerationWatchlistItem>) {
      state.watchlistItems.unshift(action.payload);
    },
    toggleWatchlistItem(state, action: PayloadAction<string>) {
      const item = state.watchlistItems.find((w) => w.id === action.payload);
      if (item) {
        item.enabled = !item.enabled;
      }
    },
    cycleWatchlistRisk(state, action: PayloadAction<string>) {
      const item = state.watchlistItems.find((w) => w.id === action.payload);
      if (!item) return;
      item.riskTier =
        item.riskTier === 'monitor'
          ? 'throttle'
          : item.riskTier === 'throttle'
          ? 'block'
          : 'monitor';
    },
    deleteWatchlistItem(state, action: PayloadAction<string>) {
      state.watchlistItems = state.watchlistItems.filter((w) => w.id !== action.payload);
    },
    addPolicyPlaybook(state, action: PayloadAction<ModerationPlaybook>) {
      state.playbooks.unshift(action.payload);
    },
  },
});

export const {
  setDateRange,
  addCampaign,
  toggleCampaignStatus,
  addLead,
  advanceLeadStage,
  setSubscriptionPlan,
  submitUserReport,
  claimReport,
  resolveReport,
  bulkResolveReports,
  logAccountEnforcement,
  resolveAppeal,
  addAutoModRule,
  toggleAutoModRule,
  deleteAutoModRule,
  updateModerationSettings,
  toggleRbacPermission,
  updatePlatformConfig,
  appendAuditLog,
  updateTenantSubscription,
  addWatchlistItem,
  toggleWatchlistItem,
  cycleWatchlistRisk,
  deleteWatchlistItem,
  addPolicyPlaybook,
} = dashboardSlice.actions;

export default dashboardSlice.reducer;
