'use client';

import {useSession} from 'next-auth/react';
import {useEffect} from 'react';
import {connectRealtime} from '@/src/lib/realtime';
import {announceInboxChange} from '@/src/hooks/useInboxSummary';
import {useAppDispatch} from '@/src/hooks/useAppStore';
import {setFollowAccepted} from '@/src/store/slices/authSlice';

export function RealtimeProvider() {
  const {status} = useSession();
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (status !== 'authenticated') return;

    let cancelled = false;
    let detachInboxListeners = () => {};
    const connect = async () => {
      const response = await fetch('/api/socket/token', {method: 'POST'});
      if (!response.ok || cancelled) return;
      const {token} = (await response.json()) as {token: string};
      const socket = connectRealtime(token);
      const refreshInbox = () => announceInboxChange();
      const onFollowChanged = (payload: unknown) => {
        if (
          payload &&
          typeof payload === 'object' &&
          'status' in payload &&
          payload.status === 'ACCEPTED' &&
          'targetUserId' in payload &&
          typeof payload.targetUserId === 'string'
        ) {
          dispatch(setFollowAccepted(payload.targetUserId));
        }
      };
      socket.on('message:new', refreshInbox);
      socket.on('notification:new', refreshInbox);
      socket.on('follow:changed', onFollowChanged);
      detachInboxListeners = () => {
        socket.off('message:new', refreshInbox);
        socket.off('notification:new', refreshInbox);
        socket.off('follow:changed', onFollowChanged);
      };
    };

    void connect();
    return () => {
      cancelled = true;
      detachInboxListeners();
    };
  }, [dispatch, status]);

  return null;
}
