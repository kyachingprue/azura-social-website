'use client';

import {useSession} from 'next-auth/react';
import {useEffect} from 'react';
import {useAppDispatch} from '@/src/hooks/useAppStore';
import {hydrateSession} from '@/src/store/slices/authSlice';
import {UserRole} from '@/src/types';

export function SessionSync() {
  const {data: session, status} = useSession();
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      dispatch(
        hydrateSession({
          role: session.user.role ?? UserRole.NORMAL_USER,
          userId: session.user.id,
        })
      );
    }
  }, [dispatch, session, status]);

  return null;
}
