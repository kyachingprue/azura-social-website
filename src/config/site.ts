export const SITE_CONFIG = {
  name: 'Azura Social',
  tagline: 'Visual Networking & Creator Intelligence',
  supportEmail: 'support@azura.social',
  versionLabel: 'Frontend Phase 1 (Mock Data Mode)',
  pagination: {
    defaultPageSize: 6,
    feedBatchSize: 4,
  },
  media: {
    maxCarouselSlides: 10,
    acceptedTypes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'],
  },
} as const;
