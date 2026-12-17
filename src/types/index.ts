export enum UserRole {
  NORMAL_USER = 'normal_user',
  BUSINESS_ACCOUNT = 'business_account',
  MODERATOR = 'moderator',
  ADMIN = 'admin',
}

export type ThemeMode = 'light' | 'dark' | 'system';

export type AccountStatus = 'active' | 'suspended' | 'pending' | 'banned';

export type FeedCategory =
  | 'all'
  | 'following'
  | 'architecture'
  | 'photography'
  | 'design'
  | 'travel'
  | 'saved';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  coverUrl?: string;
  bio: string;
  location?: string;
  address?: string;
  website?: string;
  work?: string;
  school?: string;
  college?: string;
  university?: string;
  gender?: string;
  isVerified: boolean;
  isPrivate: boolean;
  status: AccountStatus;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  joinedAt: string;
  companyName?: string;
  industry?: string;
}

export interface PostMedia {
  id: string;
  type: 'image' | 'video';
  url?: string;
  visualPreset?: 'ocean-gradient' | 'blueprint-grid' | 'studio-reel' | 'editorial-card';
  alt: string;
  aspectRatio?: '4:3' | '3:4' | '16:9' | '1:1';
}

export interface CommentItem {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: string;
  likesCount: number;
  isLiked?: boolean;
  author?: CommentAuthor;
  parentId?: string;
  replies: CommentItem[];
}

export interface CommentAuthor {
  id: string;
  displayName: string;
  username: string;
  avatarUrl?: string;
}

export interface PostLinkPreview {
  title: string;
  description: string;
  domain: string;
  badgeText?: string;
}

export interface PostItem {
  id: string;
  authorId: string;
  caption: string;
  category: Exclude<FeedCategory, 'all' | 'following' | 'saved'>;
  hashtags: string[];
  location?: string;
  media: PostMedia[];
  linkPreview?: PostLinkPreview;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  impressionsCount: number;
  createdAt: string;
  status: 'published' | 'scheduled' | 'draft' | 'removed';
  scheduledFor?: string;
  isSponsored?: boolean;
  canComment?: boolean;
}

export interface CommunitySpace {
  id: string;
  name: string;
  membersLabel: string;
  category: Exclude<FeedCategory, 'all' | 'following' | 'saved'>;
  thumbnailUrl: string;
  accentColor: string;
}

export interface StorySlide {
  id: string;
  authorId: string;
  mediaUrl?: string;
  visualTheme: 'ocean' | 'slate' | 'cobalt' | 'glacier';
  caption: string;
  createdAt: string;
  durationMs: number;
  reactions: string[];
}

export interface ReelItem {
  id: string;
  authorId: string;
  title: string;
  caption: string;
  audioTitle: string;
  durationSec: number;
  visualPreset: 'tokyo' | 'coastal' | 'alpine' | 'ceramics';
  coverUrl?: string;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  playsCount: number;
  hashtags: string[];
}

export interface MessageAttachment {
  id: string;
  type: 'image' | 'file';
  name: string;
  previewUrl?: string;
  sizeLabel: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  isRead: boolean;
  reactions: string[];
  attachment?: MessageAttachment;
}

export interface Conversation {
  id: string;
  isGroup: boolean;
  title?: string;
  participantIds: string[];
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadCount: number;
  isTyping?: boolean;
}

export type NotificationType =
  | 'like'
  | 'comment'
  | 'follow'
  | 'follow_request'
  | 'follow_accepted'
  | 'follow_rejected'
  | 'new_follower'
  | 'mention'
  | 'campaign'
  | 'moderation'
  | 'system';

export interface NotificationItem {
  id: string;
  actorId?: string;
  type: NotificationType;
  title: string;
  description: string;
  createdAt: string;
  isRead: boolean;
  targetPath?: string;
}

export type ReportPriority = 'low' | 'medium' | 'high' | 'critical';
export type ReportStatus = 'pending' | 'in_review' | 'resolved' | 'dismissed';
export type ReportTargetType = 'post' | 'comment' | 'user';

export interface ModerationReport {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetAuthorId: string;
  reporterId: string;
  reason: 'spam' | 'harassment' | 'misinformation' | 'copyright' | 'policy_violation';
  details: string;
  contentExcerpt: string;
  priority: ReportPriority;
  status: ReportStatus;
  createdAt: string;
  resolvedAt?: string;
  resolutionNote?: string;
}

export interface ModerationActionLog {
  id: string;
  reportId?: string;
  moderatorId: string;
  targetUserId: string;
  action:
    | 'approved'
    | 'content_removed'
    | 'warning_issued'
    | 'suspended_7d'
    | 'banned'
    | 'dismissed'
    | 'appeal_overturned'
    | 'appeal_upheld';
  rationale: string;
  createdAt: string;
}

export interface ModerationAppeal {
  id: string;
  reportId?: string;
  userId: string;
  actionDisputed: 'content_removed' | 'suspended_7d' | 'warning_issued';
  appealReason: string;
  originalNote: string;
  submittedAt: string;
  status: 'pending' | 'overturned' | 'upheld';
  reviewerNote?: string;
  reviewedAt?: string;
}

export interface AutoModRule {
  id: string;
  keyword: string;
  severity: 'flag' | 'hold' | 'block';
  category: ModerationReport['reason'];
  hits24h: number;
  enabled: boolean;
}

export interface ModerationDeskSettings {
  autoQuarantine: boolean;
  autoEscalateCritical: boolean;
  escalationThreshold: number;
  linkSpamSensitivity: number;
  newAccountCooldownHours: number;
}

export interface BusinessCampaign {
  id: string;
  name: string;
  objective: 'Awareness' | 'Traffic' | 'Leads' | 'Conversions';
  status: 'active' | 'paused' | 'draft' | 'completed';
  budget: number;
  spent: number;
  impressions: number;
  clicks: number;
  conversions: number;
  startDate: string;
  endDate: string;
  adHeadline: string;
  targetAudience: string;
}

export interface BusinessLead {
  id: string;
  name: string;
  company: string;
  email: string;
  sourceCampaign: string;
  stage: 'new' | 'qualified' | 'contacted' | 'converted';
  estimatedValue: number;
  createdAt: string;
}

export interface SubscriptionPlan {
  id: string;
  code: 'starter' | 'growth' | 'enterprise';
  name: string;
  audience: string;
  monthlyPrice: number;
  annualPrice: number;
  seatsLimit: string;
  adSpendCap: string;
  analyticsRetention: string;
  features: string[];
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  resource: string;
  details: string;
  ipAddress: string;
  createdAt: string;
}

export interface RolePermissionMatrix {
  role: UserRole;
  label: string;
  description: string;
  permissions: {
    socialFeed: boolean;
    createContent: boolean;
    businessAnalytics: boolean;
    adCampaigns: boolean;
    moderationQueue: boolean;
    suspendUsers: boolean;
    systemConfig: boolean;
    auditLogs: boolean;
  };
}

export type AnalyticsDateRange = '7d' | '30d' | '90d';

export interface TenantSubscription {
  id: string;
  business: string;
  ownerHandle: string;
  planCode: 'starter' | 'growth' | 'enterprise';
  planName: string;
  cycle: 'Monthly' | 'Annual';
  mrr: number;
  seatsUsed: number;
  seatsTotal: string;
  status: 'Active' | 'Past Due' | 'Paused';
  renewalDate: string;
}

export interface AdminServiceNode {
  id: string;
  name: string;
  region: string;
  uptimePct: number;
  p95LatencyMs: number;
  requestsPerMin: number;
  errorRatePct: number;
  status: 'operational' | 'degraded';
}

export interface ModerationWatchlistItem {
  id: string;
  term: string;
  kind: 'hashtag' | 'domain' | 'phrase';
  riskTier: 'monitor' | 'throttle' | 'block';
  mentions24h: number;
  flaggedMatches: number;
  enabled: boolean;
  lastTriggeredAt: string;
}

export interface ModerationPlaybook {
  id: string;
  code: string;
  title: string;
  category: ModerationReport['reason'];
  severity: 'low' | 'medium' | 'high' | 'critical';
  slaMinutes: number;
  strikeWeight: number;
  summary: string;
  citationTemplate: string;
}
