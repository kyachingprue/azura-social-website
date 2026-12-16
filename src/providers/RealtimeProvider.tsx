'use client';

import {useSession} from 'next-auth/react';
import {useEffect} from 'react';
import {connectRealtime} from '@/src/lib/realtime';
import {announceInboxChange} from '@/src/hooks/useInboxSummary';

export function RealtimeProvider() {
  const {status} = useSession();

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
      socket.on('message:new', refreshInbox);
      socket.on('notification:new', refreshInbox);
      detachInboxListeners = () => {
        socket.off('message:new', refreshInbox);
        socket.off('notification:new', refreshInbox);
      };
    };

    void connect();
    return () => {
      cancelled = true;
      detachInboxListeners();
    };
  }, [status]);

  return null;
}
