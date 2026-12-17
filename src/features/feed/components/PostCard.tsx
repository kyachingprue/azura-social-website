'use client';

import {
  Bookmark,
  ExternalLink,
  Flag,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Repeat2,
  ShieldBan,
  Trash2,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useEffect, useState} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {toast} from 'sonner';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {ImageViewer} from '@/src/components/ui/ImageViewer';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useAutoRevealScroll} from '@/src/hooks/useAutoRevealScroll';
import {useFollowUser} from '@/src/hooks/useFollowUser';
import {cn} from '@/src/lib/cn';
import {
  useAddCommentMutation,
  useToggleCommentLikeMutation,
  useToggleLikeMutation,
  useToggleSaveMutation,
} from '@/src/mutations';
import {blockUser} from '@/src/store/slices/authSlice';
import {
  deletePost,
  incrementSharePost,
  setCommentsForPost,
} from '@/src/store/slices/feedSlice';
import {selectCommentsByPost} from '@/src/store/selectors';
import {openReportModal} from '@/src/store/slices/uiSlice';
import {CommentItem, PostItem} from '@/src/types';
import {formatCompactNumber, formatRelativeTime} from '@/src/utils/format';
import {isGoogleDriveVideoUrl} from '@/src/lib/media';

export function PostCard({post}: {post: PostItem}) {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const followUser = useFollowUser();
  const users = useAppSelector((s) => s.auth.users);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const followingIds = useAppSelector((s) => s.auth.followingIds);
  const followingGraph = useAppSelector((s) => s.auth.followingGraph);
  const likedPostIds = useAppSelector((s) => s.feed.likedPostIds);
  const savedPostIds = useAppSelector((s) => s.feed.savedPostIds);
  const comments = useAppSelector((state) => selectCommentsByPost(state, post.id));

  const toggleLike = useToggleLikeMutation();
  const toggleSave = useToggleSaveMutation();
  const addComment = useAddCommentMutation();
  const toggleCommentLike = useToggleCommentLikeMutation();

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [heartPulse, setHeartPulse] = useState(false);
  const [imageViewerIndex, setImageViewerIndex] = useState<number | null>(null);
  const {isScrolling: commentsScrolling, onScroll: onCommentsScroll} =
    useAutoRevealScroll();

  useEffect(() => {
    const search = new URLSearchParams(location.search);
    if (search.get('postId') !== post.id) return;

    document.getElementById(`post-${post.id}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }, [location.search, post.id]);

  useEffect(() => {
    if (!showComments) return;
    let cancelled = false;
    void fetch(`/api/posts/${post.id}/comments`, {cache: 'no-store'})
      .then(async (response) => {
        if (!response.ok) throw new Error('Unable to load comments.');
        const data = (await response.json()) as {comments: CommentItem[]};
        if (!cancelled) {
          dispatch(setCommentsForPost({postId: post.id, comments: data.comments}));
        }
      })
      .catch((error) => {
        console.error('Unable to load comments.', error);
        if (!cancelled) toast.error('Unable to load comments.');
      });
    return () => {
      cancelled = true;
    };
  }, [dispatch, post.id, showComments]);

  const author = users.find((u) => u.id === post.authorId);
  if (!author) return null;

  const isLiked = likedPostIds.includes(post.id);
  const isSaved = savedPostIds.includes(post.id);
  const isFollowing = followingIds.includes(author.id);
  const followsYou = (followingGraph[author.id] ?? []).includes(currentUserId);
  const isOwnPost = author.id === currentUserId;
  const canComment = post.canComment ?? (isOwnPost || isFollowing);
  const hasVideoMedia = post.media.some((item) => item.type === 'video');
  const viewableMedia = post.media.flatMap((item) =>
    item.type === 'image' && item.url
      ? [{id: item.id, url: item.url, alt: item.alt}]
      : []
  );
  const viewableImages = viewableMedia.map(({url, alt}) => ({url, alt}));

  const handleDoubleTapLike = () => {
    if (!isLiked && !toggleLike.isPending) {
      toggleLike.mutate(post.id);
    }
    setHeartPulse(true);
    setTimeout(() => setHeartPulse(false), 650);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canComment || !commentText.trim()) return;
    addComment.mutate({
      postId: post.id,
      body: commentText.trim(),
    }, {
      onSuccess: () => setCommentText(''),
    });
    setShowComments(true);
  };

  const handleReplySubmit = (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!canComment || !replyText.trim()) return;
    addComment.mutate({
      postId: post.id,
      body: replyText.trim(),
      parentId,
    }, {
      onSuccess: () => {
        setReplyText('');
        setReplyingToId(null);
      },
    });
  };

  const renderReply = (reply: CommentItem, depth: number): React.ReactNode => {
    const replyAuthor = users.find((user) => user.id === reply.authorId);
    const authorName =
      reply.author?.displayName ?? replyAuthor?.displayName ?? 'Azura member';
    const authorUsername =
      reply.author?.username ?? replyAuthor?.username ?? 'user';
    const profileId =
      reply.author?.id ?? replyAuthor?.id ?? reply.authorId;

    return (
      <div key={reply.id} className={cn('space-y-2', depth > 0 && 'ml-8')}>
        <div className="flex items-start gap-2 text-xs">
          <Link to={`/profile/${profileId}`} className="shrink-0">
            <Avatar
              name={authorName}
              src={reply.author?.avatarUrl ?? replyAuthor?.avatarUrl}
              size="xs"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <Link
              to={`/profile/${profileId}`}
              className="font-semibold text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-cyan-300"
            >
              {authorName}
            </Link>
            <span className="ml-1.5 text-slate-400">@{authorUsername}</span>
            <div className="mt-1 rounded-2xl rounded-tl-md bg-slate-50 px-3 py-2 text-sm leading-5 text-slate-800 dark:bg-[#132038] dark:text-slate-200">
              {reply.body}
            </div>
            <div className="mt-1 flex items-center gap-3 text-[10px] text-slate-400">
              <span>{formatRelativeTime(reply.createdAt)}</span>
              <button
                type="button"
                onClick={() =>
                  toggleCommentLike.mutate({
                    postId: post.id,
                    commentId: reply.id,
                    liked: Boolean(reply.isLiked),
                  })
                }
                disabled={!canComment || toggleCommentLike.isPending}
                className={cn(
                  'font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-40',
                  reply.isLiked
                    ? 'text-blue-600 dark:text-cyan-300'
                    : 'text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-300'
                )}
              >
                Like{reply.likesCount > 0 ? ` · ${reply.likesCount}` : ''}
              </button>
              {canComment && (
                <button
                  type="button"
                  onClick={() =>
                    setReplyingToId((id) => (id === reply.id ? null : reply.id))
                  }
                  className="font-medium text-slate-500 hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
                >
                  Reply
                </button>
              )}
            </div>
          </div>
        </div>

        {canComment && replyingToId === reply.id && (
          <form
            onSubmit={(event) => handleReplySubmit(event, reply.id)}
            className="ml-8 flex items-center gap-2"
          >
            <input
              type="text"
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              placeholder={`Reply to ${authorUsername}...`}
              className="h-8 flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={addComment.isPending}
              className="h-8 rounded-md bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
            >
              Send
            </button>
          </form>
        )}

        {reply.replies.map((nestedReply) =>
          renderReply(nestedReply, depth + 1)
        )}
      </div>
    );
  };

  const captionContent = (
    <div className="space-y-1.5">
      <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
        {post.caption}
      </p>
      {post.hashtags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-blue-600 dark:text-cyan-400">
          {post.hashtags.map((tag) => (
            <span key={tag}>#{tag}</span>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <article
      id={`post-${post.id}`}
      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors dark:border-slate-800/80 dark:bg-[#0B1426]"
    >
      {/* Author Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={`/profile/${author.id}`}
            aria-label={`View ${author.displayName}'s profile`}
            className="shrink-0 transition-opacity hover:opacity-85"
          >
            <Avatar name={author.displayName} src={author.avatarUrl} size="md" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                to={`/profile/${author.id}`}
                className="truncate text-sm font-semibold text-slate-900 hover:text-blue-600 hover:underline dark:text-slate-100 dark:hover:text-cyan-300"
              >
                {author.displayName}
              </Link>
              <VerifiedBadge role={author.role} isVerified={author.isVerified} />
              <Link
                to={`/profile/${author.id}`}
                className="truncate text-xs text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-300"
              >
                @{author.username}
              </Link>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {formatRelativeTime(post.createdAt)}
              </span>
              {!isOwnPost && (
                <>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void followUser(author.id, !isFollowing, author.displayName)
                    }
                    className={cn(
                      'text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors',
                      isFollowing
                        ? 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                        : 'text-blue-600 hover:text-blue-700 dark:text-cyan-400 dark:hover:text-cyan-300'
                    )}
                  >
                    {isFollowing ? 'Following' : followsYou ? 'Follow Back' : 'Follow'}
                  </button>
                </>
              )}
            </div>

            {(post.location || post.isSponsored) && (
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                {post.location && <span>{post.location}</span>}
                {post.location && post.isSponsored && <span aria-hidden="true">·</span>}
                {post.isSponsored && (
                  <span className="font-medium text-blue-600 dark:text-cyan-400">
                    Sponsored
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Post options"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#172847] dark:hover:text-slate-200 cursor-pointer transition-colors"
          >
            <MoreHorizontal className="h-4.5 w-4.5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1 w-48 rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-800 dark:bg-[#0B1426] z-20">
              {isOwnPost ? (
                <button
                  type="button"
                  onClick={() => {
                    dispatch(deletePost(post.id));
                    toast.success('Post deleted from feed');
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Post
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(
                        openReportModal({
                          targetType: 'post',
                          targetId: post.id,
                          targetAuthorId: post.authorId,
                          excerpt: post.caption,
                        })
                      );
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-[#172847] dark:hover:text-cyan-300 cursor-pointer"
                  >
                    <Flag className="h-3.5 w-3.5 text-amber-600" />
                    Report Post
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(blockUser(author.id));
                      toast.info(`Blocked @${author.username}`);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                  >
                    <ShieldBan className="h-3.5 w-3.5" />
                    Block @{author.username}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {!hasVideoMedia && <div className="mt-3">{captionContent}</div>}

      {/* Embedded Link Preview Card (when post has linkPreview) */}
      {post.linkPreview && (
        <div className="mt-3 flex flex-col sm:flex-row overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#081022]">
          <div className="flex sm:w-36 shrink-0 items-center justify-center bg-gradient-to-br from-blue-600 to-cyan-500 p-5 text-white">
            <svg viewBox="0 0 24 24" className="h-9 w-9 fill-current" aria-hidden="true">
              <path d="M12 3L4.5 20h3.6l1.5-3.6h4.8L15.9 20h3.6L12 3zm0 5.8l1.7 4.4h-3.4L12 8.8z" />
            </svg>
          </div>
          <div className="flex flex-1 flex-col justify-between p-3.5">
            <div>
              {post.linkPreview.badgeText && (
                <p className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400">
                  {post.linkPreview.badgeText}
                </p>
              )}
              <h3 className="mt-0.5 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                {post.linkPreview.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                {post.linkPreview.description}
              </p>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <ExternalLink className="h-3 w-3" />
              <span>{post.linkPreview.domain}</span>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Image Mosaic or Single Media Showcase */}
      {post.media.length > 0 && (
        <div
          className="relative mt-3 select-none"
          onDoubleClick={handleDoubleTapLike}
        >
          {post.media.length >= 3 ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {post.media.map((item, idx) => (
                <div
                  key={item.id}
                  className={cn(
                    'overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 dark:border-slate-800 dark:bg-[#081022]',
                    idx === 0 && 'col-span-2 sm:col-span-1'
                  )}
                >
                  {item.type === 'video' && item.url ? (
                    isGoogleDriveVideoUrl(item.url) ? (
                      <iframe
                        src={item.url}
                        title={item.alt}
                        allow="autoplay; encrypted-media; picture-in-picture"
                        allowFullScreen
                        className="h-44 sm:h-48 w-full"
                      />
                    ) : (
                      <video
                        src={item.url}
                        controls
                        playsInline
                        className="h-44 sm:h-48 w-full object-cover"
                      />
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setImageViewerIndex(
                          viewableMedia.findIndex((image) => image.id === item.id)
                        )
                      }
                      aria-label={`View image: ${item.alt}`}
                      className="block h-44 sm:h-48 w-full cursor-zoom-in"
                    >
                      <img
                        src={item.url}
                        alt={item.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : post.media.length === 2 ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {post.media.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 dark:border-slate-800 dark:bg-[#081022]"
                >
                  {item.type === 'video' && item.url ? (
                    isGoogleDriveVideoUrl(item.url) ? (
                      <iframe
                        src={item.url}
                        title={item.alt}
                        allow="autoplay; encrypted-media; picture-in-picture"
                        allowFullScreen
                        className="h-56 w-full"
                      />
                    ) : (
                      <video
                        src={item.url}
                        controls
                        playsInline
                        className="h-56 w-full object-cover"
                      />
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setImageViewerIndex(
                          viewableMedia.findIndex((image) => image.id === item.id)
                        )
                      }
                      aria-label={`View image: ${item.alt}`}
                      className="block h-56 w-full cursor-zoom-in"
                    >
                      <img
                        src={item.url}
                        alt={item.alt}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 dark:border-slate-800 dark:bg-[#081022]">
              {post.media[0].type === 'video' && post.media[0].url ? (
                isGoogleDriveVideoUrl(post.media[0].url) ? (
                  <iframe
                    src={post.media[0].url}
                    title={post.media[0].alt}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    className="aspect-video w-full"
                  />
                ) : (
                  <video
                    src={post.media[0].url}
                    controls
                    playsInline
                    className="max-h-[460px] w-full object-cover"
                  />
                )
              ) : (
                <button
                  type="button"
                  onClick={() => setImageViewerIndex(0)}
                  aria-label={`View image: ${post.media[0].alt}`}
                  className="block w-full cursor-zoom-in"
                >
                  <img
                    src={post.media[0].url}
                    alt={post.media[0].alt}
                    referrerPolicy="no-referrer"
                    className="max-h-[460px] w-full object-cover"
                  />
                </button>
              )}
            </div>
          )}

          <AnimatePresence>
            {heartPulse && (
              <motion.div
                initial={{scale: 0.4, opacity: 0}}
                animate={{scale: 1.1, opacity: 1}}
                exit={{scale: 1.4, opacity: 0}}
                transition={{duration: 0.25}}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <Heart className="h-20 w-20 fill-white text-white drop-shadow-lg" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {hasVideoMedia && (
        <div className="mt-3 space-y-2">
          {captionContent}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold capitalize dark:bg-slate-800">
              {post.category}
            </span>
            {post.location && <span>{post.location}</span>}
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div className="mt-3.5 flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800/70">
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => toggleLike.mutate(post.id)}
            disabled={toggleLike.isPending}
            aria-label={isLiked ? 'Unlike post' : 'Like post'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-500 dark:text-slate-300 dark:hover:text-rose-400 cursor-pointer transition-colors disabled:cursor-wait"
          >
            <Heart
              className={cn(
                'h-4.5 w-4.5 transition-transform active:scale-90',
                isLiked && 'fill-rose-500 text-rose-500'
              )}
            />
            <span className="tabular-nums">
              {formatCompactNumber(post.likesCount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            aria-label="Toggle comments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-cyan-400 cursor-pointer transition-colors"
          >
            <MessageCircle className="h-4.5 w-4.5" />
            <span className="tabular-nums">
              {formatCompactNumber(post.commentsCount)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              dispatch(incrementSharePost(post.id));
              toast.success('Post link copied to clipboard');
            }}
            aria-label="Share post"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600 dark:text-slate-300 dark:hover:text-emerald-400 cursor-pointer transition-colors"
          >
            <Repeat2 className="h-4.5 w-4.5" />
            <span className="tabular-nums">
              {formatCompactNumber(post.sharesCount)}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => toggleSave.mutate(post.id)}
          aria-label={isSaved ? 'Remove bookmark' : 'Save post'}
          className="text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-400 cursor-pointer transition-colors"
        >
          <Bookmark
            className={cn(
              'h-4.5 w-4.5',
              isSaved && 'fill-blue-600 text-blue-600 dark:fill-cyan-400 dark:text-cyan-400'
            )}
          />
        </button>
      </div>

      {/* Comments Drawer */}
      {comments.length > 0 && !showComments && (
        <button
          type="button"
          onClick={() => setShowComments(true)}
          className="mt-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-cyan-300 cursor-pointer"
        >
          View all {post.commentsCount} comments
        </button>
      )}

      {showComments && (
        <div
          onScroll={onCommentsScroll}
          className={cn(
            'mt-3 max-h-64 space-y-3 border-t border-slate-100 pt-3 pr-1 dark:border-slate-800 scroll-y-reveal',
            commentsScrolling && 'is-scrolling'
          )}
        >
          {comments.map((cmt) => {
            const cmtAuthor = users.find((u) => u.id === cmt.authorId);
            return (
              <div key={cmt.id} className="space-y-2">
                <div className="flex items-start gap-2.5 text-xs">
                  {cmt.author || cmtAuthor ? (
                    <Link
                      to={`/profile/${cmt.author?.id ?? cmtAuthor?.id ?? cmt.authorId}`}
                      className="shrink-0"
                    >
                      <Avatar
                        name={cmt.author?.displayName ?? cmtAuthor?.displayName ?? 'Azura member'}
                        src={cmt.author?.avatarUrl ?? cmtAuthor?.avatarUrl}
                        size="xs"
                      />
                    </Link>
                  ) : (
                    <Avatar name="User" size="xs" />
                  )}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-x-1.5">
                      <Link
                        to={`/profile/${cmt.author?.id ?? cmtAuthor?.id ?? cmt.authorId}`}
                        className="font-semibold text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-cyan-300"
                      >
                        {cmt.author?.displayName ?? cmtAuthor?.displayName ?? 'Azura member'}
                      </Link>
                      <span className="text-slate-400">
                        @{cmt.author?.username ?? cmtAuthor?.username ?? 'user'}
                      </span>
                    </div>
                    <div className="mt-1 rounded-2xl rounded-tl-md bg-slate-50 px-3 py-2 text-sm leading-5 text-slate-800 dark:bg-[#132038] dark:text-slate-200">
                      {cmt.body}
                    </div>
                    <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-400">
                      <span>{formatRelativeTime(cmt.createdAt)}</span>
                      <button
                        type="button"
                        onClick={() =>
                          toggleCommentLike.mutate({
                            postId: post.id,
                            commentId: cmt.id,
                            liked: Boolean(cmt.isLiked),
                          })
                        }
                        disabled={!canComment || toggleCommentLike.isPending}
                        className={cn(
                          'font-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-40',
                          cmt.isLiked
                            ? 'text-blue-600 dark:text-cyan-300'
                            : 'text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-300'
                        )}
                      >
                        Like{cmt.likesCount > 0 ? ` · ${cmt.likesCount}` : ''}
                      </button>
                      {canComment && (
                        <button
                          type="button"
                          onClick={() =>
                            setReplyingToId((id) => (id === cmt.id ? null : cmt.id))
                          }
                          className="font-medium text-slate-500 hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
                        >
                          Reply
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {cmt.replies.map((reply) => renderReply(reply, 1))}

                {canComment && replyingToId === cmt.id && (
                  <form
                    onSubmit={(e) => handleReplySubmit(e, cmt.id)}
                    className="ml-8 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply to ${cmtAuthor?.username}...`}
                      className="h-8 flex-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
                    />
                    <button
                      type="submit"
                      disabled={addComment.isPending}
                      className="h-8 rounded-md bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Send
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Comment Input */}
      <form
        onSubmit={handleCommentSubmit}
        className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800/70"
      >
        <input
          type="text"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder={
            canComment ? 'Add a comment...' : 'Follow this account to comment'
          }
          disabled={!canComment}
          className="h-8 flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
        />
        <button
          type="submit"
          disabled={!canComment || !commentText.trim() || addComment.isPending}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-40 dark:text-cyan-400 dark:hover:text-cyan-300 cursor-pointer"
        >
          Post
        </button>
      </form>

      {imageViewerIndex !== null && viewableImages.length > 0 && (
        <ImageViewer
          images={viewableImages}
          activeIndex={imageViewerIndex}
          onClose={() => setImageViewerIndex(null)}
          onChange={setImageViewerIndex}
        />
      )}
    </article>
  );
}
