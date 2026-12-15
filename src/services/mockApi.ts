import {
  ADMIN_PLATFORM_SERIES,
  ADMIN_REGIONAL_NODES,
  ADMIN_RETENTION_COHORTS,
  ADMIN_REVENUE_STREAM_SPLIT,
  ADMIN_SERVICE_COMPONENTS,
  AUDIENCE_DEMOGRAPHICS,
  AUDIENCE_REGIONS,
  BUSINESS_ENGAGEMENT_SERIES,
  CONTENT_MIX_SERIES,
  MODERATION_FLAG_SOURCES,
  MODERATION_PEAK_HOURS,
  MODERATION_VELOCITY_SERIES,
  POSTING_WINDOWS,
} from '@/src/mock-data/dashboards';
import {MOCK_REELS} from '@/src/mock-data/social';
import {AdminServiceNode, AnalyticsDateRange, ReelItem} from '@/src/types';

export interface BusinessAnalyticsResponse {
  series: (typeof BUSINESS_ENGAGEMENT_SERIES)['7d'];
  demographics: typeof AUDIENCE_DEMOGRAPHICS;
  regions: typeof AUDIENCE_REGIONS;
  contentMix: typeof CONTENT_MIX_SERIES;
  postingWindows: typeof POSTING_WINDOWS;
}

export interface AdminAnalyticsResponse {
  series: (typeof ADMIN_PLATFORM_SERIES)['7d'];
  regionalNodes: typeof ADMIN_REGIONAL_NODES;
  cohorts: typeof ADMIN_RETENTION_COHORTS;
  revenueStreams: typeof ADMIN_REVENUE_STREAM_SPLIT;
  services: AdminServiceNode[];
}

export interface ModerationAnalyticsResponse {
  series: (typeof MODERATION_VELOCITY_SERIES)['7d'];
  flagSources: typeof MODERATION_FLAG_SOURCES;
  peakHours: typeof MODERATION_PEAK_HOURS;
}

export interface IPlatformMockService {
  fetchReels: () => Promise<ReelItem[]>;
  fetchBusinessAnalytics: (range: AnalyticsDateRange) => Promise<BusinessAnalyticsResponse>;
  fetchAdminAnalytics: (range: AnalyticsDateRange) => Promise<AdminAnalyticsResponse>;
  fetchModerationAnalytics: (range: AnalyticsDateRange) => Promise<ModerationAnalyticsResponse>;
}

function simulateLatency<T>(payload: T, ms = 180): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(payload), ms);
  });
}

export const mockApiService: IPlatformMockService = {
  fetchReels: () => simulateLatency(MOCK_REELS, 160),
  fetchBusinessAnalytics: (range: AnalyticsDateRange) =>
    simulateLatency(
      {
        series: BUSINESS_ENGAGEMENT_SERIES[range],
        demographics: AUDIENCE_DEMOGRAPHICS,
        regions: AUDIENCE_REGIONS,
        contentMix: CONTENT_MIX_SERIES,
        postingWindows: POSTING_WINDOWS,
      },
      180
    ),
  fetchAdminAnalytics: (range: AnalyticsDateRange) =>
    simulateLatency(
      {
        series: ADMIN_PLATFORM_SERIES[range],
        regionalNodes: ADMIN_REGIONAL_NODES,
        cohorts: ADMIN_RETENTION_COHORTS,
        revenueStreams: ADMIN_REVENUE_STREAM_SPLIT,
        services: ADMIN_SERVICE_COMPONENTS,
      },
      180
    ),
  fetchModerationAnalytics: (range: AnalyticsDateRange) =>
    simulateLatency(
      {
        series: MODERATION_VELOCITY_SERIES[range],
        flagSources: MODERATION_FLAG_SOURCES,
        peakHours: MODERATION_PEAK_HOURS,
      },
      160
    ),
};
