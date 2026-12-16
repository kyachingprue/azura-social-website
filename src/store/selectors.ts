import {createSelector} from '@reduxjs/toolkit';
import type {RootState} from '@/src/store';
import type {CommentItem} from '@/src/types';

export const selectUsers = (state: RootState) => state.auth.users;
export const selectCurrentUserId = (state: RootState) => state.auth.currentUserId;
export const selectCurrentRole = (state: RootState) => state.auth.currentRole;
export const selectFollowingIds = (state: RootState) => state.auth.followingIds;
export const selectBlockedUserIds = (state: RootState) => state.auth.blockedUserIds;

export const selectCurrentUser = createSelector(
  [selectUsers, selectCurrentUserId],
  (users, userId) => users.find((u) => u.id === userId)
);

export const selectAllPosts = (state: RootState) => state.feed.posts;
export const selectFeedCategory = (state: RootState) => state.feed.activeCategory;
export const selectLikedPostIds = (state: RootState) => state.feed.likedPostIds;
export const selectSavedPostIds = (state: RootState) => state.feed.savedPostIds;
const EMPTY_COMMENTS: CommentItem[] = [];

export const selectCommentsByPost = createSelector(
  [
    (state: RootState) => state.feed.commentsByPost,
    (_state: RootState, postId: string) => postId,
  ],
  (commentsByPost, postId) => commentsByPost[postId] ?? EMPTY_COMMENTS
);

export const selectVisibleFeedPosts = createSelector(
  [
    selectAllPosts,
    selectFeedCategory,
    selectFollowingIds,
    selectBlockedUserIds,
    selectCurrentUserId,
    selectSavedPostIds,
    selectUsers,
  ],
  (
    posts,
    activeCategory,
    followingIds,
    blockedUserIds,
    currentUserId,
    savedPostIds,
    users
  ) =>
    posts.filter((post) => {
      if (post.status !== 'published') return false;
      if (blockedUserIds.includes(post.authorId)) return false;
      const author = users.find((user) => user.id === post.authorId);
      if (!author) return false;
      if (
        author.isPrivate &&
        author.id !== currentUserId &&
        !followingIds.includes(author.id)
      ) {
        return false;
      }
      if (activeCategory === 'all') return true;
      if (activeCategory === 'saved') return savedPostIds.includes(post.id);
      if (activeCategory === 'following') {
        return followingIds.includes(post.authorId) || post.authorId === currentUserId;
      }
      return post.category === activeCategory;
    })
);

export const selectUnreadNotificationsCount = createSelector(
  [(state: RootState) => state.notifications.items],
  (items) => items.filter((n) => !n.isRead).length
);

export const selectUnreadMessagesCount = createSelector(
  [(state: RootState) => state.messaging.conversations],
  (conversations) => conversations.reduce((total, conv) => total + conv.unreadCount, 0)
);

export const selectPendingReportsCount = createSelector(
  [(state: RootState) => state.dashboard.reports],
  (reports) => reports.filter((r) => r.status === 'pending').length
);
