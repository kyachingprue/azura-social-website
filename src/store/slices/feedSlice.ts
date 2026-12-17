import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {CommentItem, FeedCategory, PostItem} from '@/src/types';

interface FeedState {
  posts: PostItem[];
  commentsByPost: Record<string, CommentItem[]>;
  likedPostIds: string[];
  savedPostIds: string[];
  joinedCommunityIds: string[];
  dismissedSuggestedIds: string[];
  activeCategory: FeedCategory;
}

function findComment(
  comments: CommentItem[],
  commentId: string
): CommentItem | undefined {
  for (const comment of comments) {
    if (comment.id === commentId) return comment;
    const reply = findComment(comment.replies, commentId);
    if (reply) return reply;
  }
  return undefined;
}

const initialState: FeedState = {
  posts: [],
  commentsByPost: {},
  likedPostIds: [],
  savedPostIds: [],
  joinedCommunityIds: [],
  dismissedSuggestedIds: [],
  activeCategory: 'all',
};

export const feedSlice = createSlice({
  name: 'feed',
  initialState,
  reducers: {
    hydratePosts(state, action: PayloadAction<PostItem[]>) {
      state.posts = action.payload;
    },
    setFeedCategory(state, action: PayloadAction<FeedCategory>) {
      state.activeCategory = action.payload;
    },
    setPostLikeState(
      state,
      action: PayloadAction<{postId: string; liked: boolean}>
    ) {
      const {postId, liked} = action.payload;
      const post = state.posts.find((p) => p.id === postId);
      const wasLiked = state.likedPostIds.includes(postId);
      if (liked && !wasLiked) {
        state.likedPostIds.push(postId);
        if (post) post.likesCount += 1;
      } else if (!liked && wasLiked) {
        state.likedPostIds = state.likedPostIds.filter((id) => id !== postId);
        if (post) post.likesCount = Math.max(0, post.likesCount - 1);
      }
    },
    setLikedPostIds(state, action: PayloadAction<string[]>) {
      state.likedPostIds = action.payload;
    },
    toggleSavePost(state, action: PayloadAction<string>) {
      const postId = action.payload;
      if (state.savedPostIds.includes(postId)) {
        state.savedPostIds = state.savedPostIds.filter((id) => id !== postId);
      } else {
        state.savedPostIds.push(postId);
      }
    },
    incrementSharePost(state, action: PayloadAction<string>) {
      const post = state.posts.find((p) => p.id === action.payload);
      if (post) {
        post.sharesCount += 1;
      }
    },
    createPost(state, action: PayloadAction<PostItem>) {
      state.posts.unshift(action.payload);
    },
    deletePost(state, action: PayloadAction<string>) {
      state.posts = state.posts.filter((p) => p.id !== action.payload);
    },
    publishScheduledPost(state, action: PayloadAction<string>) {
      const post = state.posts.find((p) => p.id === action.payload);
      if (post) {
        post.status = 'published';
        post.scheduledFor = undefined;
        post.createdAt = new Date().toISOString();
      }
    },
    removePostByModeration(state, action: PayloadAction<string>) {
      const post = state.posts.find((p) => p.id === action.payload);
      if (post) {
        post.status = 'removed';
      }
    },
    restorePostByModeration(state, action: PayloadAction<string>) {
      const post = state.posts.find((p) => p.id === action.payload);
      if (post && post.status === 'removed') {
        post.status = 'published';
      }
    },
    addComment(state, action: PayloadAction<CommentItem>) {
      const newComment = action.payload;
      const {postId, parentId} = newComment;
      if (!state.commentsByPost[postId]) {
        state.commentsByPost[postId] = [];
      }
      if (parentId) {
        const parent = findComment(state.commentsByPost[postId], parentId);
        if (parent) {
          parent.replies.push(newComment);
        } else {
          state.commentsByPost[postId].push(newComment);
        }
      } else {
        state.commentsByPost[postId].push(newComment);
      }
      const post = state.posts.find((p) => p.id === postId);
      if (post) {
        post.commentsCount += 1;
      }
    },
    setCommentsForPost(
      state,
      action: PayloadAction<{postId: string; comments: CommentItem[]}>
    ) {
      state.commentsByPost[action.payload.postId] = action.payload.comments;
    },
    setCommentLikeState(
      state,
      action: PayloadAction<{
        postId: string;
        commentId: string;
        liked: boolean;
        likesCount?: number;
      }>
    ) {
      const comments = state.commentsByPost[action.payload.postId] ?? [];
      const comment = findComment(comments, action.payload.commentId);
      if (!comment) return;
      comment.isLiked = action.payload.liked;
      comment.likesCount =
        action.payload.likesCount ??
        Math.max(0, comment.likesCount + (action.payload.liked ? 1 : -1));
    },
    toggleJoinCommunity(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (state.joinedCommunityIds.includes(id)) {
        state.joinedCommunityIds = state.joinedCommunityIds.filter((c) => c !== id);
      } else {
        state.joinedCommunityIds.push(id);
      }
    },
    dismissSuggestedUser(state, action: PayloadAction<string>) {
      if (!state.dismissedSuggestedIds.includes(action.payload)) {
        state.dismissedSuggestedIds.push(action.payload);
      }
    },
  },
});

export const {
  hydratePosts,
  setFeedCategory,
  setPostLikeState,
  setLikedPostIds,
  toggleSavePost,
  incrementSharePost,
  createPost,
  deletePost,
  publishScheduledPost,
  removePostByModeration,
  restorePostByModeration,
  addComment,
  setCommentsForPost,
  setCommentLikeState,
  toggleJoinCommunity,
  dismissSuggestedUser,
} = feedSlice.actions;

export default feedSlice.reducer;
