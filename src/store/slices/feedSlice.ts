import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {MOCK_COMMENTS, MOCK_POSTS} from '@/src/mock-data/social';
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

const initialState: FeedState = {
  posts: MOCK_POSTS,
  commentsByPost: MOCK_COMMENTS,
  likedPostIds: ['post_02'],
  savedPostIds: ['post_01'],
  joinedCommunityIds: ['comm_photo', 'comm_arch', 'comm_travel'],
  dismissedSuggestedIds: [],
  activeCategory: 'all',
};

export const feedSlice = createSlice({
  name: 'feed',
  initialState,
  reducers: {
    setFeedCategory(state, action: PayloadAction<FeedCategory>) {
      state.activeCategory = action.payload;
    },
    toggleLikePost(state, action: PayloadAction<string>) {
      const postId = action.payload;
      const post = state.posts.find((p) => p.id === postId);
      if (!post) return;
      const liked = state.likedPostIds.includes(postId);
      if (liked) {
        state.likedPostIds = state.likedPostIds.filter((id) => id !== postId);
        post.likesCount = Math.max(0, post.likesCount - 1);
      } else {
        state.likedPostIds.push(postId);
        post.likesCount += 1;
      }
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
    addComment(
      state,
      action: PayloadAction<{
        postId: string;
        authorId: string;
        body: string;
        parentId?: string;
      }>
    ) {
      const {postId, authorId, body, parentId} = action.payload;
      const newComment: CommentItem = {
        id: `cmt_${Date.now()}`,
        postId,
        authorId,
        body,
        createdAt: new Date().toISOString(),
        likesCount: 0,
        parentId,
        replies: [],
      };
      if (!state.commentsByPost[postId]) {
        state.commentsByPost[postId] = [];
      }
      if (parentId) {
        const parent = state.commentsByPost[postId].find((c) => c.id === parentId);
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
  setFeedCategory,
  toggleLikePost,
  toggleSavePost,
  incrementSharePost,
  createPost,
  deletePost,
  publishScheduledPost,
  removePostByModeration,
  restorePostByModeration,
  addComment,
  toggleJoinCommunity,
  dismissSuggestedUser,
} = feedSlice.actions;

export default feedSlice.reducer;
