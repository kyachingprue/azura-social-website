import {useQuery} from '@tanstack/react-query';
import {mockApiService} from '@/src/services/mockApi';
import {AnalyticsDateRange} from '@/src/types';

export const queryKeys = {
  reels: ['reels'] as const,
  businessAnalytics: (range: AnalyticsDateRange) => ['business', 'analytics', range] as const,
  adminAnalytics: (range: AnalyticsDateRange) => ['admin', 'analytics', range] as const,
  moderationAnalytics: (range: AnalyticsDateRange) =>
    ['moderation', 'analytics', range] as const,
};

export function useReelsQuery() {
  return useQuery({
    queryKey: queryKeys.reels,
    queryFn: mockApiService.fetchReels,
    staleTime: 60_000,
  });
}

export function useBusinessAnalyticsQuery(range: AnalyticsDateRange) {
  return useQuery({
    queryKey: queryKeys.businessAnalytics(range),
    queryFn: () => mockApiService.fetchBusinessAnalytics(range),
    staleTime: 60_000,
  });
}

export function useAdminAnalyticsQuery(range: AnalyticsDateRange) {
  return useQuery({
    queryKey: queryKeys.adminAnalytics(range),
    queryFn: () => mockApiService.fetchAdminAnalytics(range),
    staleTime: 60_000,
  });
}

export function useModerationAnalyticsQuery(range: AnalyticsDateRange) {
  return useQuery({
    queryKey: queryKeys.moderationAnalytics(range),
    queryFn: () => mockApiService.fetchModerationAnalytics(range),
    staleTime: 60_000,
  });
}
