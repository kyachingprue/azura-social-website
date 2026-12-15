import {UserRole} from '@/src/types';

export const ROLE_METADATA: Record<
  UserRole,
  {
    label: string;
    shortLabel: string;
    homePath: string;
    summary: string;
    defaultUserId: string;
  }
> = {
  [UserRole.NORMAL_USER]: {
    label: 'Normal User',
    shortLabel: 'Social App',
    homePath: '/',
    summary: 'Consumer social feed, stories, reels, messaging, and creator profile.',
    defaultUserId: 'usr_elena',
  },
  [UserRole.BUSINESS_ACCOUNT]: {
    label: 'Business Account',
    shortLabel: 'Business Suite',
    homePath: '/business',
    summary: 'Main social media app plus SaaS analytics, scheduler, campaigns, leads, and billing.',
    defaultUserId: 'usr_studio_kestrel',
  },
  [UserRole.MODERATOR]: {
    label: 'Moderator',
    shortLabel: 'Moderation Desk',
    homePath: '/moderator',
    summary: 'Priority review queue, reported content actions, and user safety enforcement.',
    defaultUserId: 'usr_mod_david',
  },
  [UserRole.ADMIN]: {
    label: 'Admin',
    shortLabel: 'Admin Console',
    homePath: '/admin',
    summary: 'Platform telemetry, user & RBAC governance, revenue, and audit logs.',
    defaultUserId: 'usr_admin_claire',
  },
};

export const CHART_COLORS = {
  primary: '#2563EB', // Blue 600
  secondary: '#06B6D4', // Cyan 500
  sky: '#0EA5E9', // Sky 500
  indigo: '#1D4ED8', // Blue 700
  emerald: '#16A34A', // Green 600
  amber: '#D97706', // Amber 600
  slate: '#64748B', // Slate 500
} as const;

export const TRENDING_HASHTAGS = [
  {
    tag: 'CoastalArchitecture',
    postsCount: 24500,
    growth: '+18%',
    color: '#3B82F6',
    sparkline: [12, 18, 15, 22, 20, 29, 26, 36, 34, 42],
  },
  {
    tag: 'BlueHourTokyo',
    postsCount: 18700,
    growth: '+24%',
    color: '#10B981',
    sparkline: [10, 14, 13, 19, 24, 21, 28, 30, 35, 39],
  },
  {
    tag: 'CobaltCeramics',
    postsCount: 15200,
    growth: '+14%',
    color: '#8B5CF6',
    sparkline: [16, 15, 19, 18, 25, 24, 31, 29, 36, 38],
  },
  {
    tag: 'AlpineSunrise',
    postsCount: 11800,
    growth: '+32%',
    color: '#F59E0B',
    sparkline: [11, 16, 20, 18, 26, 29, 24, 28, 32, 31],
  },
  {
    tag: 'MinimalistSpaces',
    postsCount: 9600,
    growth: '+9%',
    color: '#EC4899',
    sparkline: [9, 12, 11, 17, 15, 21, 24, 22, 27, 30],
  },
];

export const COMMUNITY_SPACES = [
  {
    id: 'comm_photo',
    name: 'Photography World',
    membersLabel: '128K members',
    category: 'photography' as const,
    thumbnailUrl: '/images/feed_tokyo_rain_1797269532235.jpg',
    accentColor: 'from-blue-600 to-cyan-500',
  },
  {
    id: 'comm_arch',
    name: 'Coastal Architecture',
    membersLabel: '98K members',
    category: 'architecture' as const,
    thumbnailUrl: '/images/feed_coastal_architecture_1797269531975.jpg',
    accentColor: 'from-cyan-600 to-sky-500',
  },
  {
    id: 'comm_design',
    name: 'Design & Ceramics',
    membersLabel: '76K members',
    category: 'design' as const,
    thumbnailUrl: '/images/feed_studio_ceramics_1797269532939.jpg',
    accentColor: 'from-indigo-600 to-blue-500',
  },
  {
    id: 'comm_travel',
    name: 'Alpine Expeditions',
    membersLabel: '54K members',
    category: 'travel' as const,
    thumbnailUrl: '/images/feed_alpine_ridge_1797269532952.jpg',
    accentColor: 'from-sky-600 to-teal-500',
  },
  {
    id: 'comm_minimal',
    name: 'Minimalist Spaces',
    membersLabel: '32K members',
    category: 'architecture' as const,
    thumbnailUrl: '/images/avatar_creator_portrait_1797269532628.jpg',
    accentColor: 'from-violet-600 to-indigo-500',
  },
];
