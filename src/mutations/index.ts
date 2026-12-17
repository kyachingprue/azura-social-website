import {useMutation, useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {readJsonResponse} from '@/src/lib/http';
import {
  addCampaign,
  bulkResolveReports,
  resolveAppeal,
  resolveReport,
  setSubscriptionPlan,
} from '@/src/store/slices/dashboardSlice';
import {
  addComment,
  createPost,
  setPostLikeState,
  setCommentLikeState,
  toggleSavePost,
} from '@/src/store/slices/feedSlice';
import {
  BusinessCampaign,
  CommentItem,
  ModerationActionLog,
  PostItem,
  ReportStatus,
} from '@/src/types';

interface CreatedPost {
  id: string;
  authorId: string;
  caption: string;
  category: PostItem['category'];
  hashtags: string[];
  location: string | null;
  status: 'PUBLISHED' | 'SCHEDULED' | 'DRAFT' | 'REMOVED';
  scheduledFor: string | null;
  createdAt: string;
  media: Array<{
    id: string;
    type: 'image' | 'video';
    url: string;
    alt: string;
    aspectRatio: string | null;
  }>;
  _count?: {
    comments: number;
    likes: number;
  };
  canComment?: boolean;
}

function toPostItem(post: CreatedPost): PostItem {
  return {
    id: post.id,
    authorId: post.authorId,
    caption: post.caption,
    category: post.category,
    hashtags: post.hashtags,
    location: post.location ?? undefined,
    media: post.media.map((media) => ({
      id: media.id,
      type: media.type,
      url: media.url,
      alt: media.alt,
      aspectRatio: media.aspectRatio as PostItem['media'][number]['aspectRatio'],
    })),
    likesCount: post._count?.likes ?? 0,
    commentsCount: post._count?.comments ?? 0,
    sharesCount: 0,
    impressionsCount: 1,
    createdAt: post.createdAt,
    status: post.status.toLowerCase() as PostItem['status'],
    scheduledFor: post.scheduledFor ?? undefined,
    canComment: post.canComment ?? true,
  };
}

export function useToggleLikeMutation() {
  const dispatch = useAppDispatch();
  const likedPostIds = useAppSelector((state) => state.feed.likedPostIds);
  return useMutation({
    mutationFn: async (postId: string) => {
      const wasLiked = likedPostIds.includes(postId);
      const liked = !wasLiked;
      dispatch(setPostLikeState({postId, liked}));

      try {
        const response = await fetch(`/api/posts/${postId}/like`, {
          method: liked ? 'POST' : 'DELETE',
        });
        const payload = await readJsonResponse<{
          liked?: boolean;
          error?: string;
        }>(response, 'Post like update');
        if (!response.ok || payload.liked !== liked) {
          throw new Error(payload.error ?? 'Unable to update post like status.');
        }
        return postId;
      } catch (error) {
        dispatch(setPostLikeState({postId, liked: wasLiked}));
        throw error;
      }
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : 'Unable to update post like status.'
      );
    },
  });
}

export function useToggleSaveMutation() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: async (postId: string) => {
      dispatch(toggleSavePost(postId));
      return postId;
    },
    onSuccess: () => {
      toast.success('Updated saved posts collection');
    },
  });
}

export function useCreatePostMutation() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (post: PostItem) => {
      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          caption: post.caption,
          category: post.category,
          location: post.location,
          hashtags: post.hashtags,
          media: post.media.map(({type, url, alt}) => ({type, url, alt})),
        }),
      });
      const payload = await readJsonResponse<{
        post?: CreatedPost;
        error?: string;
        details?: string;
      }>(response, 'Post creation');

      if (!response.ok || !payload.post) {
        throw new Error(
          payload.details ?? payload.error ?? 'Unable to publish post.'
        );
      }

      const createdPost = toPostItem(payload.post);
      dispatch(createPost(createdPost));
      return createdPost;
    },
    onSuccess: (post) => {
      queryClient.invalidateQueries({queryKey: ['feed']});
      toast.success(
        post.status === 'scheduled'
          ? 'Post scheduled in your content calendar'
          : 'Post published to your feed'
      );
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : 'Unable to publish post.'
      );
    },
  });
}

export function useAddCommentMutation() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: async (payload: {
      postId: string;
      body: string;
      parentId?: string;
    }) => {
      const response = await fetch(`/api/posts/${payload.postId}/comments`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          body: payload.body,
          parentId: payload.parentId,
        }),
      });
      const result = await readJsonResponse<{
        comment?: Omit<CommentItem, 'likesCount' | 'replies' | 'parentId'> & {
          parentId: string | null;
        };
        error?: string;
      }>(response, 'Comment creation');
      if (!response.ok || !result.comment) {
        throw new Error(result.error ?? 'Unable to add comment.');
      }

      const comment: CommentItem = {
        ...result.comment,
        parentId: result.comment.parentId ?? undefined,
        likesCount: 0,
        isLiked: false,
        replies: [],
      };
      dispatch(addComment(comment));
      return comment;
    },
    onSuccess: () => {
      toast.success('Comment posted');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Unable to add comment.');
    },
  });
}

export function useToggleCommentLikeMutation() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: async (payload: {
      postId: string;
      commentId: string;
      liked: boolean;
    }) => {
      const nextLiked = !payload.liked;
      dispatch(setCommentLikeState({
        postId: payload.postId,
        commentId: payload.commentId,
        liked: nextLiked,
      }));
      try {
        const response = await fetch(
          `/api/posts/${payload.postId}/comments/${payload.commentId}/like`,
          {method: nextLiked ? 'POST' : 'DELETE'}
        );
        const result = await readJsonResponse<{
          liked?: boolean;
          likesCount?: number;
          error?: string;
        }>(response, 'Comment like update');
        if (!response.ok || result.liked !== nextLiked) {
          throw new Error(result.error ?? 'Unable to update comment like.');
        }
        dispatch(setCommentLikeState({
          postId: payload.postId,
          commentId: payload.commentId,
          liked: nextLiked,
          likesCount: result.likesCount,
        }));
        return payload;
      } catch (error) {
        dispatch(setCommentLikeState({
          postId: payload.postId,
          commentId: payload.commentId,
          liked: payload.liked,
        }));
        throw error;
      }
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : 'Unable to update comment like.'
      );
    },
  });
}

export function useCreateCampaignMutation() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (campaign: BusinessCampaign) => {
      await new Promise((r) => setTimeout(r, 140));
      dispatch(addCampaign(campaign));
      return campaign;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: ['business']});
      toast.success('Marketing campaign launched');
    },
  });
}

export function useResolveReportMutation() {
  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  return useMutation({
    mutationFn: async (payload: {
      reportId: string;
      status: ReportStatus;
      actionType: ModerationActionLog['action'];
      rationale: string;
    }) => {
      await new Promise((r) => setTimeout(r, 140));
      dispatch(resolveReport({...payload, moderatorId: currentUserId}));
      return payload;
    },
    onSuccess: () => {
      toast.success('Moderation action recorded');
    },
  });
}

export function useBulkResolveReportsMutation() {
  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  return useMutation({
    mutationFn: async (payload: {
      reportIds: string[];
      status: ReportStatus;
      actionType: ModerationActionLog['action'];
      rationale: string;
    }) => {
      await new Promise((r) => setTimeout(r, 160));
      dispatch(bulkResolveReports({...payload, moderatorId: currentUserId}));
      return payload;
    },
    onSuccess: (data) => {
      toast.success(`Resolved ${data.reportIds.length} queued reports`);
    },
  });
}

export function useResolveAppealMutation() {
  const dispatch = useAppDispatch();
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  return useMutation({
    mutationFn: async (payload: {
      appealId: string;
      decision: 'overturned' | 'upheld';
      note: string;
    }) => {
      await new Promise((r) => setTimeout(r, 140));
      dispatch(resolveAppeal({...payload, moderatorId: currentUserId}));
      return payload;
    },
    onSuccess: (data) => {
      toast.success(
        data.decision === 'overturned'
          ? 'Appeal overturned and account standing restored'
          : 'Original enforcement decision upheld'
      );
    },
  });
}

export function useChangeSubscriptionMutation() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: async (payload: {
      planCode: 'starter' | 'growth' | 'enterprise';
      billingCycle: 'monthly' | 'annual';
    }) => {
      await new Promise((r) => setTimeout(r, 140));
      dispatch(setSubscriptionPlan(payload));
      return payload;
    },
    onSuccess: (data) => {
      toast.success(`Switched to ${data.planCode} (${data.billingCycle}) plan`);
    },
  });
}
