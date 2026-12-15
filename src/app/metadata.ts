export interface RouteMetadata {
  title: string;
  description: string;
  robots?: string;
}

export const SITE_METADATA = {
  brandName: 'Azura Social',
  defaultTitle: 'Azura Social – Visual Networking & Creator Intelligence',
  defaultDescription:
    'Connect through curated visual feeds, stories, reels, and messaging, paired with dedicated Business, Moderation, and Admin consoles.',
  ogType: 'website',
  twitterCard: 'summary_large_image',
} as const;

export const ROUTE_METADATA: Record<string, RouteMetadata> = {
  '/': {
    title: 'Home',
    description: 'Explore curated architectural, street, and design stories from creators you follow.',
  },
  '/explore': {
    title: 'Explore',
    description: 'Discover trending photography, architecture, hashtags, and suggested creators.',
  },
  '/reels': {
    title: 'Reels',
    description: 'Watch short vertical visual stories from creators on Azura Social.',
  },
  '/messages': {
    title: 'Messages',
    description: 'Direct and group messaging with attachments, reactions, and read receipts.',
  },
  '/notifications': {
    title: 'Notifications',
    description: 'Stay updated on likes, comments, mentions, and new followers.',
  },
  '/profile': {
    title: 'Profile',
    description: 'Manage your public creator profile, posts, reels, and saved collections.',
  },
  '/settings': {
    title: 'Settings & Privacy',
    description: 'Manage theme preferences, account privacy, and blocked profiles.',
  },
  '/about': {
    title: 'Platform Architecture',
    description: 'Overview of Azura Social roles, frontend architecture, and system design.',
  },
  '/login': {
    title: 'Sign In',
    description: 'Sign in across Normal User, Business Account, Moderator, or Admin roles.',
  },
  '/business': {
    title: 'Business Overview',
    description: 'Monitor impressions, follower growth, engagement, and top-performing content.',
  },
  '/moderator': {
    title: 'Moderation Queue',
    description: 'Review priority-sorted reports, inspect content, and enforce community policy.',
  },
  '/admin': {
    title: 'Admin Platform Overview',
    description: 'Monitor active users, business accounts, moderation volume, and platform revenue.',
  },
};
