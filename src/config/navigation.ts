import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  CalendarClock,
  Compass,
  CreditCard,
  FileWarning,
  Film,
  Hash,
  History,
  Home,
  Image,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  Scale,
  ScrollText,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {UserRole} from '@/src/types';

export interface NavItemConfig {
  label: string;
  path: string;
  icon: LucideIcon;
}

export const SOCIAL_NAV_ITEMS: NavItemConfig[] = [
  {label: 'Home', path: '/', icon: Home},
  {label: 'Explore', path: '/explore', icon: Compass},
  {label: 'Reels', path: '/reels', icon: Film},
  {label: 'Messages', path: '/messages', icon: MessageCircle},
  {label: 'Notifications', path: '/notifications', icon: Bell},
  {label: 'Profile', path: '/profile', icon: User},
  {label: 'Settings', path: '/settings', icon: Settings},
];

export const BUSINESS_NAV_ITEMS: NavItemConfig[] = [
  {label: 'Overview', path: '/business', icon: LayoutDashboard},
  {label: 'Posts & Schedule', path: '/business/posts', icon: CalendarClock},
  {label: 'Audience Analytics', path: '/business/analytics', icon: BarChart3},
  {label: 'Campaigns & Ads', path: '/business/campaigns', icon: Megaphone},
  {label: 'Leads & Inbox', path: '/business/leads', icon: Briefcase},
  {label: 'Billing & Plans', path: '/business/billing', icon: CreditCard},
  {label: 'Business Settings', path: '/business/settings', icon: Settings},
];

export const MODERATOR_NAV_ITEMS: NavItemConfig[] = [
  {label: 'Safety Overview', path: '/moderator', icon: LayoutDashboard},
  {label: 'SLA Analytics', path: '/moderator/analytics', icon: Activity},
  {label: 'Moderation Queue', path: '/moderator/queue', icon: ShieldAlert},
  {label: 'Media Inspector', path: '/moderator/media', icon: Image},
  {label: 'Appeals Center', path: '/moderator/appeals', icon: Scale},
  {label: 'Account Standing', path: '/moderator/users', icon: UserCheck},
  {label: 'Watchlists & Surge', path: '/moderator/watchlists', icon: Hash},
  {label: 'Policy Playbooks', path: '/moderator/policies', icon: BookOpen},
  {label: 'Action History', path: '/moderator/history', icon: History},
  {label: 'AutoMod & Rules', path: '/moderator/settings', icon: Sliders},
];

export const ADMIN_NAV_ITEMS: NavItemConfig[] = [
  {label: 'Platform Overview', path: '/admin', icon: LayoutDashboard},
  {label: 'Growth Telemetry', path: '/admin/analytics', icon: Activity},
  {label: 'User Directory', path: '/admin/users', icon: Users},
  {label: 'Roles & RBAC', path: '/admin/roles', icon: ShieldCheck},
  {label: 'Content & Ads', path: '/admin/content', icon: FileWarning},
  {label: 'Trust & Safety', path: '/admin/moderation', icon: ShieldAlert},
  {label: 'Subscriptions', path: '/admin/billing', icon: CreditCard},
  {label: 'Infrastructure', path: '/admin/system-health', icon: Server},
  {label: 'Audit Logs', path: '/admin/audit-logs', icon: ScrollText},
  {label: 'System Config', path: '/admin/settings', icon: Settings},
];

export function getNavForRole(role: UserRole): NavItemConfig[] {
  switch (role) {
    case UserRole.BUSINESS_ACCOUNT:
      return BUSINESS_NAV_ITEMS;
    case UserRole.MODERATOR:
      return MODERATOR_NAV_ITEMS;
    case UserRole.ADMIN:
      return ADMIN_NAV_ITEMS;
    case UserRole.NORMAL_USER:
    default:
      return SOCIAL_NAV_ITEMS;
  }
}
