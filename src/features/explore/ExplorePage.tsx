'use client';

import {Compass, Heart, MessageCircle, Search, TrendingUp} from 'lucide-react';
import {useMemo, useState} from 'react';
import {Link} from 'react-router-dom';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {EmptyState} from '@/src/components/ui/EmptyState';
import {Modal} from '@/src/components/ui/Modal';
import {TRENDING_HASHTAGS} from '@/src/constants';
import {PostCard} from '@/src/features/feed/components/PostCard';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useFollowUser} from '@/src/hooks/useFollowUser';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {setActiveSearchQuery} from '@/src/store/slices/uiSlice';
import {PostItem} from '@/src/types';
import {formatCompactNumber} from '@/src/utils/format';

const EXPLORE_TABS = ['trending', 'architecture', 'photography', 'design', 'travel'] as const;

export function ExplorePage() {
  useDocumentMeta('Explore', 'Discover trending photography, architecture, hashtags, and creators.');

  const dispatch = useAppDispatch();
  const followUser = useFollowUser();
  const query = useAppSelector((s) => s.ui.activeSearchQuery);
  const posts = useAppSelector((s) => s.feed.posts);
  const users = useAppSelector((s) => s.auth.users);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const followingIds = useAppSelector((s) => s.auth.followingIds);
  const followingGraph = useAppSelector((s) => s.auth.followingGraph);

  const [tab, setTab] = useState<(typeof EXPLORE_TABS)[number]>('trending');
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);

  const matchingUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => u.id !== currentUserId && u.status === 'active')
      .filter((u) => {
        if (!q) return true;
        return (
          u.displayName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.bio.toLowerCase().includes(q)
        );
      });
  }, [users, currentUserId, query]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return posts
      .filter((p) => p.status === 'published')
      .filter((post) => {
        const author = users.find((user) => user.id === post.authorId);
        if (!author) return false;
        return (
          !author.isPrivate ||
          author.id === currentUserId ||
          followingIds.includes(author.id)
        );
      })
      .filter((p) => (tab === 'trending' ? true : p.category === tab))
      .filter((p) => {
        if (!q) return true;
        return (
          p.caption.toLowerCase().includes(q) ||
          p.hashtags.some((h) => h.toLowerCase().includes(q)) ||
          (p.location || '').toLowerCase().includes(q)
        );
      });
  }, [posts, users, currentUserId, followingIds, tab, query]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-6">
      {/* Search & Hashtag Strip */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Explore Community
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Search creators, trending visual stories, and curated hashtags.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => dispatch(setActiveSearchQuery(e.target.value))}
            placeholder="Filter by creator, city, or #tag..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-100"
          />
        </div>
      </div>

      {/* Trending Hashtags Bar */}
      <div className="flex items-center gap-2 overflow-x-auto scroll-x-thin pb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
          <TrendingUp className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
          Trending:
        </span>
        {TRENDING_HASHTAGS.map((item) => (
          <button
            key={item.tag}
            type="button"
            onClick={() => dispatch(setActiveSearchQuery(item.tag))}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
              query.toLowerCase() === item.tag.toLowerCase()
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-cyan-500 dark:bg-blue-950/60 dark:text-cyan-300'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            #{item.tag}
          </button>
        ))}
        {query && (
          <button
            type="button"
            onClick={() => dispatch(setActiveSearchQuery(''))}
            className="text-xs font-medium text-blue-600 hover:underline dark:text-cyan-400 shrink-0 ml-1 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Suggested Accounts Row */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          Suggested Accounts
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {matchingUsers.slice(0, 4).map((account) => {
            const isFollowing = followingIds.includes(account.id);
            const followsYou = (followingGraph[account.id] ?? []).includes(currentUserId);
            return (
              <div
                key={account.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-3 dark:border-slate-800"
              >
                <Link
                  to={`/profile/${account.id}`}
                  className="flex items-center gap-2.5 min-w-0 group"
                >
                  <Avatar name={account.displayName} src={account.avatarUrl} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                        {account.displayName}
                      </p>
                      <VerifiedBadge role={account.role} isVerified={account.isVerified} />
                    </div>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatCompactNumber(account.followersCount)} followers
                    </p>
                  </div>
                </Link>
                <Button
                  size="sm"
                  variant={isFollowing ? 'secondary' : 'primary'}
                  onClick={() =>
                    void followUser(account.id, !isFollowing, account.displayName)
                  }
                >
                  {isFollowing ? 'Following' : followsYou ? 'Follow Back' : 'Follow'}
                </Button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto scroll-x-thin pb-2">
        {EXPLORE_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-3.5 py-2 text-xs font-medium capitalize whitespace-nowrap shrink-0 transition-colors cursor-pointer',
              tab === t
                ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:bg-[#0B1426] dark:border-slate-800 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Responsive Media Grid */}
      {filteredPosts.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No matching posts found"
          description="Try clearing your search query or exploring another category."
          action={
            <Button
              variant="outline"
              onClick={() => {
                dispatch(setActiveSearchQuery(''));
                setTab('trending');
              }}
            >
              Reset Explore Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPosts.map((post) => {
            const firstMedia = post.media[0];
            const author = users.find((u) => u.id === post.authorId);
            return (
              <button
                key={post.id}
                type="button"
                onClick={() => setSelectedPost(post)}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
              >
                {firstMedia?.url && (
                  <img
                    src={firstMedia.url}
                    alt={firstMedia.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent p-4 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <p className="inline-flex items-center gap-1 text-xs font-semibold text-white">
                    <span>{author?.displayName}</span>
                    {author && (
                      <VerifiedBadge
                        role={author.role}
                        isVerified={author.isVerified}
                        className="text-cyan-400 dark:text-cyan-400"
                      />
                    )}
                    <span>· #{post.hashtags[0]}</span>
                  </p>
                  <div className="mt-1 flex items-center gap-4 text-xs text-slate-200 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5" />
                      {formatCompactNumber(post.likesCount)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="h-3.5 w-3.5" />
                      {formatCompactNumber(post.commentsCount)}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedPost)}
        onClose={() => setSelectedPost(null)}
        title="Post Details"
        maxWidthClass="max-w-xl"
      >
        {selectedPost && <PostCard post={selectedPost} />}
      </Modal>
    </div>
  );
}
