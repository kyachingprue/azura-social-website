import {useMutation, useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {
  addCampaign,
  bulkResolveReports,
  resolveAppeal,
  resolveReport,
  setSubscriptionPlan,
} from '@/src/store/slices/dashboardSlice';
import {addComment, createPost, toggleLikePost, toggleSavePost} from '@/src/store/slices/feedSlice';
import {BusinessCampaign, ModerationActionLog, PostItem, ReportStatus} from '@/src/types';

export function useToggleLikeMutation() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: async (postId: string) => {
      dispatch(toggleLikePost(postId));
      return postId;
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
      await new Promise((r) => setTimeout(r, 150));
      dispatch(createPost(post));
      return post;
    },
    onSuccess: (post) => {
      queryClient.invalidateQueries({queryKey: ['feed']});
      toast.success(
        post.status === 'scheduled'
          ? 'Post scheduled in your content calendar'
          : 'Post published to your feed'
      );
    },
  });
}

export function useAddCommentMutation() {
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: async (payload: {
      postId: string;
      authorId: string;
      body: string;
      parentId?: string;
    }) => {
      dispatch(addComment(payload));
      return payload;
    },
    onSuccess: () => {
      toast.success('Comment posted');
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
