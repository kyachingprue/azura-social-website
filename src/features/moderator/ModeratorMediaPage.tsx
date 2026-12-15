'use client';

import {
  CheckCircle2,
  Eye,
  Film,
  Flag,
  Image as ImageIcon,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useReelsQuery} from '@/src/queries';
import {
  logAccountEnforcement,
  submitUserReport,
} from '@/src/store/slices/dashboardSlice';
import {
  removePostByModeration,
  restorePostByModeration,
} from '@/src/store/slices/feedSlice';
import {ModerationReport, PostItem, ReelItem, ReportPriority} from '@/src/types';
import {formatCompactNumber, formatRelativeTime} from '@/src/utils/format';

type InspectorTab = 'posts' | 'reels';
type StatusFilter = 'all' | 'published' | 'scheduled' | 'removed';

interface FlagTarget {
  targetType: 'post' | 'comment' | 'user';
  targetId: string;
  targetAuthorId: string;
  excerpt: string;
}

export function ModeratorMediaPage() {
  useDocumentMeta(
    'Live Media & Reels Inspector',
    'Audit published feed posts, scheduled campaigns, and short-form reels with direct moderation takedown and queue escalation.'
  );

  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const users = useAppSelector((s) => s.auth.users);
  const posts = useAppSelector((s) => s.feed.posts);
  const reports = useAppSelector((s) => s.dashboard.reports);

  const {data: reels = []} = useReelsQuery();

  const [activeTab, setActiveTab] = useState<InspectorTab>('posts');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const [flagTarget, setFlagTarget] = useState<FlagTarget | null>(null);
  const [flagReason, setFlagReason] =
    useState<ModerationReport['reason']>('policy_violation');
  const [flagPriority, setFlagPriority] = useState<ReportPriority>('high');
  const [flagDetails, setFlagDetails] = useState('');

  const categories = useMemo(() => {
    const set = new Set(posts.map((p) => p.category));
    return ['all', ...Array.from(set)];
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (statusFilter !== 'all' && post.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && post.category !== categoryFilter) return false;
      if (!q) return true;
      const author = users.find((u) => u.id === post.authorId);
      return (
        post.caption.toLowerCase().includes(q) ||
        post.id.toLowerCase().includes(q) ||
        post.hashtags.some((h) => h.toLowerCase().includes(q)) ||
        Boolean(author?.username.toLowerCase().includes(q)) ||
        Boolean(author?.displayName.toLowerCase().includes(q))
      );
    });
  }, [posts, statusFilter, categoryFilter, search, users]);

  const filteredReels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reels.filter((reel) => {
      if (!q) return true;
      const author = users.find((u) => u.id === reel.authorId);
      return (
        reel.title.toLowerCase().includes(q) ||
        reel.caption.toLowerCase().includes(q) ||
        reel.hashtags.some((h) => h.toLowerCase().includes(q)) ||
        Boolean(author?.username.toLowerCase().includes(q))
      );
    });
  }, [reels, search, users]);

  const publishedCount = posts.filter((p) => p.status === 'published').length;
  const removedCount = posts.filter((p) => p.status === 'removed').length;
  const scheduledCount = posts.filter((p) => p.status === 'scheduled').length;

  const handleRemovePost = (post: PostItem) => {
    dispatch(removePostByModeration(post.id));
    dispatch(
      logAccountEnforcement({
        moderatorId: currentUserId,
        targetUserId: post.authorId,
        actionType: 'content_removed',
        rationale: `Removed post ${post.id} via Live Media Inspector.`,
      })
    );
    toast.success(`Removed post ${post.id} from public feeds`);
  };

  const handleRestorePost = (post: PostItem) => {
    dispatch(restorePostByModeration(post.id));
    dispatch(
      logAccountEnforcement({
        moderatorId: currentUserId,
        targetUserId: post.authorId,
        actionType: 'approved',
        rationale: `Restored post ${post.id} after Media Inspector re-evaluation.`,
      })
    );
    toast.success(`Restored post ${post.id} to published feed`);
  };

  const handleSubmitFlag = () => {
    if (!flagTarget) return;
    const newId = `rep_${Date.now()}`;
    dispatch(
      submitUserReport({
        id: newId,
        targetType: flagTarget.targetType,
        targetId: flagTarget.targetId,
        targetAuthorId: flagTarget.targetAuthorId,
        reporterId: currentUserId,
        reason: flagReason,
        details:
          flagDetails.trim() ||
          'Escalated proactively from Moderator Live Media Inspector.',
        contentExcerpt: flagTarget.excerpt,
        priority: flagPriority,
        status: 'pending',
        createdAt: new Date().toISOString(),
      })
    );
    setFlagTarget(null);
    setFlagDetails('');
    toast.success(`Escalated ${flagTarget.targetId} to Moderation Queue (${newId})`);
    navigate(`/moderator/queue/${newId}`);
  };

  const getLinkedReportId = (targetId: string) =>
    reports.find(
      (r) =>
        r.targetId === targetId &&
        (r.status === 'pending' || r.status === 'in_review')
    )?.id;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Live Media & Reels Inspector
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Proactively audit published feed posts, scheduled media, and short reels — flag, takedown, or restore in real time.
          </p>
        </div>

        <Link to="/moderator/queue">
          <Button size="sm" variant="outline">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            View Escalated Queue
          </Button>
        </Link>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Published Feed Posts</span>
            <ImageIcon className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {publishedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Short-Form Reels</span>
            <Film className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {reels.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Scheduled Brand Drops</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {scheduledCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Removed Media</span>
            <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {removedCount}
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#060D1B]">
            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap',
                activeTab === 'posts'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )}
            >
              Feed Posts ({posts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reels')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap',
                activeTab === 'reels'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )}
            >
              Short Reels ({reels.length})
            </button>
          </div>

          {activeTab === 'posts' && (
            <>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#060D1B]">
                {(['all', 'published', 'scheduled', 'removed'] as StatusFilter[]).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer transition-colors whitespace-nowrap',
                        statusFilter === st
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                      )}
                    >
                      {st}
                    </button>
                  )
                )}
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter category"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium capitalize text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-200"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'all' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search captions, @handle, #tag..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
          />
        </div>
      </div>

      {/* Content Grid */}
      {activeTab === 'posts' ? (
        filteredPosts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#0B1426]">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              No feed posts match your current filters
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Adjust status, category, or search keywords to inspect additional assets.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredPosts.map((post) => {
              const author = users.find((u) => u.id === post.authorId);
              const linkedReport = getLinkedReportId(post.id);
              const tone =
                post.status === 'published'
                  ? 'success'
                  : post.status === 'scheduled'
                  ? 'warning'
                  : 'danger';

              return (
                <div
                  key={post.id}
                  className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1426]"
                >
                  <div>
                    {/* Media Thumbnail */}
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-[#060D1B]">
                      {post.media[0]?.url ? (
                        <img
                          src={post.media[0].url}
                          alt={post.media[0].alt || post.caption}
                          className={cn(
                            'h-full w-full object-cover transition-opacity',
                            post.status === 'removed' && 'opacity-40 grayscale'
                          )}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-400">
                          Text-only post
                        </div>
                      )}
                      <div className="absolute left-3 top-3 flex items-center gap-2">
                        <StatusLabel
                          tone={tone}
                          label={post.status}
                          className="capitalize"
                        />
                        {post.isSponsored && (
                          <StatusLabel tone="info" label="Sponsored" />
                        )}
                      </div>
                      <span className="absolute right-3 top-3 rounded bg-slate-900/75 px-2 py-0.5 font-mono text-[11px] text-white">
                        {post.id}
                      </span>
                    </div>

                    <div className="p-4 space-y-3">
                      {/* Author Header */}
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          to={`/moderator/users/${post.authorId}`}
                          className="flex items-center gap-2.5 min-w-0 group"
                        >
                          <Avatar
                            name={author?.displayName || post.authorId}
                            src={author?.avatarUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                                {author?.displayName || post.authorId}
                              </span>
                              {author && (
                                <VerifiedBadge
                                  role={author.role}
                                  isVerified={author.isVerified}
                                />
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              @{author?.username || post.authorId} · {formatRelativeTime(post.createdAt)}
                            </p>
                          </div>
                        </Link>
                        <span className="text-xs font-medium capitalize text-slate-500 dark:text-slate-400">
                          {post.category}
                        </span>
                      </div>

                      <p className="line-clamp-3 text-sm text-slate-700 dark:text-slate-300">
                        {post.caption}
                      </p>

                      {/* Telemetry Metrics */}
                      <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 tabular-nums">
                        <span>{formatCompactNumber(post.impressionsCount)} views</span>
                        <span>{formatCompactNumber(post.likesCount)} likes</span>
                        <span>{formatCompactNumber(post.commentsCount)} comments</span>
                        <span>{formatCompactNumber(post.sharesCount)} shares</span>
                      </div>
                    </div>
                  </div>

                  {/* Moderation Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-[#060D1B]">
                    <div className="flex items-center gap-2">
                      {linkedReport ? (
                        <Link to={`/moderator/queue/${linkedReport}`}>
                          <Button size="sm" variant="outline">
                            <Eye className="h-3.5 w-3.5" />
                            Case {linkedReport}
                          </Button>
                        </Link>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setFlagTarget({
                              targetType: 'post',
                              targetId: post.id,
                              targetAuthorId: post.authorId,
                              excerpt: post.caption.slice(0, 120),
                            });
                            setFlagReason('policy_violation');
                            setFlagPriority('high');
                          }}
                        >
                          <Flag className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                          Flag to Queue
                        </Button>
                      )}
                    </div>

                    {post.status === 'removed' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRestorePost(post)}
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        Restore Content
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleRemovePost(post)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove Content
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredReels.map((reel: ReelItem) => {
            const author = users.find((u) => u.id === reel.authorId);
            const linkedReport = getLinkedReportId(reel.id);

            return (
              <div
                key={reel.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1426]"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-[#060D1B]">
                    <img
                      src={reel.coverUrl}
                      alt={reel.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute left-3 top-3 flex items-center gap-2">
                      <StatusLabel tone="info" label={`Reel · ${reel.durationSec}s`} />
                    </div>
                    <span className="absolute right-3 top-3 rounded bg-slate-900/75 px-2 py-0.5 font-mono text-[11px] text-white">
                      {reel.id}
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/moderator/users/${reel.authorId}`}
                        className="flex items-center gap-2.5 min-w-0 group"
                      >
                        <Avatar
                          name={author?.displayName || reel.authorId}
                          src={author?.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                              {author?.displayName || reel.authorId}
                            </span>
                            {author && (
                              <VerifiedBadge
                                role={author.role}
                                isVerified={author.isVerified}
                              />
                            )}
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            @{author?.username || reel.authorId} · {reel.audioTitle}
                          </p>
                        </div>
                      </Link>
                    </div>

                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      {reel.title}
                    </h4>
                    <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                      {reel.caption}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 tabular-nums">
                      <span>{formatCompactNumber(reel.playsCount)} plays</span>
                      <span>{formatCompactNumber(reel.likesCount)} likes</span>
                      <span>{formatCompactNumber(reel.commentsCount)} comments</span>
                      <span>{formatCompactNumber(reel.sharesCount)} shares</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-[#060D1B]">
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {reel.hashtags.map((h) => `#${h}`).join(' ')}
                  </span>
                  {linkedReport ? (
                    <Link to={`/moderator/queue/${linkedReport}`}>
                      <Button size="sm" variant="outline">
                        <Eye className="h-3.5 w-3.5" />
                        Inspect {linkedReport}
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setFlagTarget({
                          targetType: 'post',
                          targetId: reel.id,
                          targetAuthorId: reel.authorId,
                          excerpt: `${reel.title} — ${reel.caption.slice(0, 90)}`,
                        });
                        setFlagReason('copyright');
                        setFlagPriority('medium');
                      }}
                    >
                      <Flag className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      Flag Reel
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Flag to Moderation Queue Modal */}
      <Modal
        open={Boolean(flagTarget)}
        onClose={() => setFlagTarget(null)}
        title="Escalate Content to Moderation Queue"
        description={flagTarget ? `Target Asset: ${flagTarget.targetId}` : ''}
      >
        {flagTarget && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#060D1B] dark:text-slate-300">
              &quot;{flagTarget.excerpt}&quot;
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Policy Category
                </label>
                <select
                  value={flagReason}
                  onChange={(e) =>
                    setFlagReason(e.target.value as ModerationReport['reason'])
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
                >
                  <option value="policy_violation">Policy Violation</option>
                  <option value="spam">Spam & Manipulation</option>
                  <option value="harassment">Harassment</option>
                  <option value="misinformation">Misinformation</option>
                  <option value="copyright">Copyright / Audio Claim</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Triage Priority
                </label>
                <select
                  value={flagPriority}
                  onChange={(e) => setFlagPriority(e.target.value as ReportPriority)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Inspector Notes
              </label>
              <textarea
                rows={3}
                value={flagDetails}
                onChange={(e) => setFlagDetails(e.target.value)}
                placeholder="Document specific visual, audio, or metadata concern..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <Button variant="outline" onClick={() => setFlagTarget(null)}>
                Cancel
              </Button>
              <Button onClick={handleSubmitFlag}>
                <Flag className="h-3.5 w-3.5" />
                Create Report & Inspect
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
