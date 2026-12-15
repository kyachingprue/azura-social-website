'use client';

import {Compass, PlusSquare, X} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {toast} from 'sonner';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {EmptyState} from '@/src/components/ui/EmptyState';
import {Skeleton} from '@/src/components/ui/Skeleton';
import {
  COMMUNITY_SPACES,
  ROLE_METADATA,
  TRENDING_HASHTAGS,
} from '@/src/constants';
import {StoriesBar} from '@/src/features/stories/components/StoriesBar';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useAutoRevealScroll} from '@/src/hooks/useAutoRevealScroll';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {
  selectCurrentUser,
  selectCurrentUserId,
  selectFollowingIds,
  selectUsers,
  selectVisibleFeedPosts,
} from '@/src/store/selectors';
import {toggleFollowUser} from '@/src/store/slices/authSlice';
import {
  dismissSuggestedUser,
  setFeedCategory,
  toggleJoinCommunity,
} from '@/src/store/slices/feedSlice';
import {setActiveSearchQuery, setCreatePostOpen} from '@/src/store/slices/uiSlice';
import {FeedCategory, UserRole} from '@/src/types';
import {formatCompactNumber} from '@/src/utils/format';
import {FeedComposerCard} from './components/FeedComposerCard';
import {PostCard} from './components/PostCard';

const FEED_CATEGORIES: {id: FeedCategory; label: string}[] = [
  {id: 'all', label: 'All Posts'},
  {id: 'following', label: 'Following'},
  {id: 'architecture', label: 'Architecture'},
  {id: 'photography', label: 'Photography'},
  {id: 'design', label: 'Design'},
  {id: 'travel', label: 'Travel'},
  {id: 'saved', label: 'Saved'},
];

function TrendSparkline({
  points,
  color,
  id,
}: {
  points: number[];
  color: string;
  id: string;
}) {
  const width = 76;
  const height = 26;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(1, max - min);

  const coords = points.map((val, idx) => {
    const x = (idx / Math.max(1, points.length - 1)) * width;
    const y = height - 4 - ((val - min) / range) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${coords.join(' L ')}`;
  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#spark-${id})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FeedPage() {
  useDocumentMeta(
    'Home',
    'Explore curated architectural, street, and design stories from creators you follow.'
  );

  const dispatch = useAppDispatch();
  const {isScrolling: rightRailScrolling, onScroll: onRightRailScroll} =
    useAutoRevealScroll();

  const filteredPosts = useAppSelector(selectVisibleFeedPosts);
  const activeCategory = useAppSelector((s) => s.feed.activeCategory);
  const joinedCommunityIds = useAppSelector((s) => s.feed.joinedCommunityIds);
  const dismissedSuggestedIds = useAppSelector((s) => s.feed.dismissedSuggestedIds);
  const users = useAppSelector(selectUsers);
  const currentUser = useAppSelector(selectCurrentUser);
  const currentUserId = useAppSelector(selectCurrentUserId);
  const followingIds = useAppSelector(selectFollowingIds);
  const followingGraph = useAppSelector((s) => s.auth.followingGraph);

  const [visibleLimit, setVisibleLimit] = useState(5);
  const [loadingMore, setLoadingMore] = useState(false);

  const visiblePosts = filteredPosts.slice(0, visibleLimit);
  const hasMore = visibleLimit < filteredPosts.length;

  const suggestedCreators = useMemo(
    () =>
      users.filter(
        (u) =>
          u.id !== currentUserId &&
          u.status === 'active' &&
          !dismissedSuggestedIds.includes(u.id) &&
          (u.role === 'normal_user' || u.role === 'business_account')
      ),
    [users, currentUserId, dismissedSuggestedIds]
  );

  const handleLoadMore = () => {
    setLoadingMore(true);
    setTimeout(() => {
      setVisibleLimit((n) => n + 4);
      setLoadingMore(false);
    }, 350);
  };

  const trendingCard = (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
          Trending Now
        </h2>
        <Link
          to="/explore"
          className="text-xs font-medium text-blue-600 hover:underline dark:text-cyan-400"
        >
          View all
        </Link>
      </div>

      <div className="mt-3.5 space-y-3">
        {TRENDING_HASHTAGS.map((item, idx) => (
          <Link
            key={item.tag}
            to="/explore"
            onClick={() => dispatch(setActiveSearchQuery(item.tag))}
            className="flex items-center justify-between gap-3 rounded-xl px-1.5 py-1 hover:bg-slate-50 dark:hover:bg-[#132038] transition-colors group"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="mt-0.5 font-mono text-xs font-semibold text-slate-400 dark:text-slate-500 tabular-nums">
                {idx + 1}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                  #{item.tag}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatCompactNumber(item.postsCount)} posts
                </p>
              </div>
            </div>

            <TrendSparkline
              points={item.sparkline}
              color={item.color}
              id={item.tag}
            />
          </Link>
        ))}
      </div>
    </div>
  );

  const communitiesCard = (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
          Communities
        </h2>
        <Link
          to="/explore"
          className="text-xs font-medium text-blue-600 hover:underline dark:text-cyan-400"
        >
          View all
        </Link>
      </div>

      <div className="mt-3.5 space-y-3">
        {COMMUNITY_SPACES.map((comm) => {
          const joined = joinedCommunityIds.includes(comm.id);
          return (
            <div
              key={comm.id}
              className="flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => dispatch(setFeedCategory(comm.category))}
                className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
              >
                <img
                  src={comm.thumbnailUrl}
                  alt={comm.name}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                    {comm.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {comm.membersLabel}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  dispatch(toggleJoinCommunity(comm.id));
                  toast.success(
                    joined ? `Left ${comm.name}` : `Joined ${comm.name}`
                  );
                }}
                className={cn(
                  'rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0',
                  joined
                    ? 'border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-[#132038] dark:text-slate-200 dark:hover:bg-[#1A2B4B]'
                    : 'bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
                )}
              >
                {joined ? 'Joined' : 'Join'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  const suggestedCard =
    suggestedCreators.length > 0 ? (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Suggested for you
          </h2>
          <Link
            to="/explore"
            className="text-xs font-medium text-blue-600 hover:underline dark:text-cyan-400"
          >
            View all
          </Link>
        </div>

        <div className="mt-3.5 space-y-3">
          {suggestedCreators.slice(0, 3).map((creator) => {
            const isFollowing = followingIds.includes(creator.id);
            const followsYou = (followingGraph[creator.id] ?? []).includes(currentUserId);
            return (
              <div
                key={creator.id}
                className="flex items-center justify-between gap-2.5"
              >
                <Link
                  to={`/profile/${creator.id}`}
                  className="flex items-center gap-2.5 min-w-0 group"
                >
                  <Avatar
                    name={creator.displayName}
                    src={creator.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="truncate text-xs font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                        {creator.displayName}
                      </p>
                      <VerifiedBadge
                        role={creator.role}
                        isVerified={creator.isVerified}
                      />
                    </div>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      @{creator.username}
                      {followsYou && ' · Follows you'}
                    </p>
                  </div>
                </Link>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(toggleFollowUser(creator.id));
                      toast.success(
                        isFollowing
                          ? `Unfollowed ${creator.displayName}`
                          : `Following ${creator.displayName}`
                      );
                    }}
                    className={cn(
                      'rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                      isFollowing
                        ? 'border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-[#132038] dark:text-slate-200 dark:hover:bg-[#1A2B4B]'
                        : 'bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
                    )}
                  >
                    {isFollowing ? 'Following' : followsYou ? 'Follow Back' : 'Follow'}
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch(dismissSuggestedUser(creator.id))}
                    aria-label={`Dismiss ${creator.displayName}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#172847] dark:hover:text-slate-200 cursor-pointer transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ) : null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Center Home Column */}
      <div className="space-y-4 lg:col-span-8 min-w-0">
        {/* Compact Small & Medium Identity Strip */}
        {currentUser && (
          <div className="lg:hidden flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
            <Link to="/profile" className="flex items-center gap-2.5 min-w-0">
              <Avatar
                name={currentUser.displayName}
                src={currentUser.avatarUrl}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {currentUser.displayName}
                  </span>
                  <VerifiedBadge
                    role={currentUser.role}
                    isVerified={currentUser.isVerified}
                  />
                </div>
                <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  @{currentUser.username} · ID: {currentUser.id}
                </p>
              </div>
            </Link>
            {currentUser.role !== UserRole.NORMAL_USER && (
              <Link to={ROLE_METADATA[currentUser.role].homePath}>
                <Button size="sm" variant="outline">
                  Console
                </Button>
              </Link>
            )}
          </div>
        )}

        {/* Stories Strip */}
        <StoriesBar />

        {/* Inline Post Composer ("What's on your mind?") */}
        <FeedComposerCard />

        {/* Category Filter Tabs (Visible small horizontal scrollbar when overflowing) */}
        <div className="flex items-center gap-1.5 overflow-x-auto scroll-x-thin rounded-2xl border border-slate-200/90 bg-white px-2 pt-2 pb-2.5 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
          {FEED_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => dispatch(setFeedCategory(cat.id))}
                className={cn(
                  'rounded-xl px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                  active
                    ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                )}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Posts Stream */}
        {visiblePosts.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No posts in this view yet"
            description="Switch filters or publish a new visual story using the composer above."
            action={
              <Button onClick={() => dispatch(setCreatePostOpen(true))}>
                <PlusSquare className="h-4 w-4" />
                Create Post
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {visiblePosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}

            {loadingMore && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0B1426]">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
                <Skeleton className="h-56 w-full" />
              </div>
            )}

            {hasMore && !loadingMore && (
              <div className="flex justify-center pt-2">
                <Button variant="outline" onClick={handleLoadMore}>
                  Load More Posts
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Small & Medium Device Discovery Grid (visible below lg) */}
        <section
          aria-label="Discovery and communities"
          className="lg:hidden grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2"
        >
          {trendingCard}
          {communitiesCard}
          {suggestedCard && <div className="sm:col-span-2">{suggestedCard}</div>}
        </section>
      </div>

      {/* Desktop Right Discovery & Trends Rail (Auto-reveal vertical scroll) */}
      <aside
        onScroll={onRightRailScroll}
        className={cn(
          'hidden lg:block lg:col-span-4 space-y-4 sticky top-20 self-start max-h-[calc(100vh-5.75rem)] pr-0.5 scroll-y-reveal',
          rightRailScrolling && 'is-scrolling'
        )}
      >
        {/* Active Signed-in Identity Card */}
        {currentUser && (
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
            <div className="flex items-center justify-between gap-3">
              <Link to="/profile" className="flex items-center gap-3 min-w-0 group">
                <Avatar
                  name={currentUser.displayName}
                  src={currentUser.avatarUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                      {currentUser.displayName}
                    </p>
                    <VerifiedBadge
                      role={currentUser.role}
                      isVerified={currentUser.isVerified}
                    />
                  </div>
                  <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    @{currentUser.username} · ID: {currentUser.id}
                  </p>
                </div>
              </Link>
              {currentUser.role !== UserRole.NORMAL_USER && (
                <Link to={ROLE_METADATA[currentUser.role].homePath}>
                  <Button size="sm" variant="outline">
                    Console
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}

        {trendingCard}
        {communitiesCard}
        {suggestedCard}
      </aside>
    </div>
  );
}
