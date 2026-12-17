'use client';

import {toast} from 'sonner';
import {useAppDispatch} from '@/src/hooks/useAppStore';
import {changeFollowStatus} from '@/src/store/slices/authSlice';

function getErrorMessage(error: unknown): string {
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return 'Unable to update follow status.';
}

export function useFollowUser() {
  const dispatch = useAppDispatch();

  return async (
    userId: string,
    shouldFollow: boolean,
    displayName: string
  ): Promise<boolean> => {
    try {
      const result = await dispatch(changeFollowStatus({userId, shouldFollow})).unwrap();
      if (result.status === 'PENDING') {
        toast.success(`Follow request sent to ${displayName}`);
      } else if (result.status === 'ACCEPTED') {
        toast.success(`Following ${displayName}`);
      } else if (result.status === 'UNFOLLOWED') {
        toast.success(`Unfollowed ${displayName}`);
      } else if (result.status === 'CANCELED') {
        toast.success(`Canceled follow request to ${displayName}`);
      }
      return true;
    } catch (error) {
      console.error('Unable to update follow status.', error);
      toast.error(getErrorMessage(error));
      return false;
    }
  };
}
