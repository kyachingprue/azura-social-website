'use client';

import {useSession} from 'next-auth/react';
import {useEffect} from 'react';
import {connectRealtime} from '@/src/lib/realtime';

export function RealtimeProvider() {
  const {status} = useSession();

  useEffect(() => {
    if (status !== 'authenticated') return;

    let cancelled = false;
    const connect = async () => {
      const response = await fetch('/api/socket/token', {method: 'POST'});
      if (!response.ok || cancelled) return;
      const {token} = (await response.json()) as {token: string};
      connectRealtime(token);
    };

    void connect();
    return () => {
      cancelled = true;
    };
  }, [status]);

  return null;
}
