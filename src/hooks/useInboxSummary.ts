'use client';

import {useCallback, useEffect, useState} from 'react';

const INBOX_REFRESH_EVENT = 'azura:inbox-refresh';

export function announceInboxChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(INBOX_REFRESH_EVENT));
  }
}

export function useInboxSummary() {
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/inbox-summary', {cache: 'no-store'});
      if (response.status === 401) {
        setUnreadNotifications(0);
        setUnreadMessages(0);
        return;
      }
      if (!response.ok) throw new Error('Unable to load inbox summary.');

      const summary = (await response.json()) as {
        unreadNotifications: number;
        unreadMessages: number;
      };
      setUnreadNotifications(summary.unreadNotifications);
      setUnreadMessages(summary.unreadMessages);
    } catch (error) {
      console.error('Unable to load inbox summary.', error);
    }
  }, []);

  useEffect(() => {
    const initialRefreshId = window.setTimeout(() => void refresh(), 0);
    const intervalId = window.setInterval(() => void refresh(), 30_000);
    const onFocus = () => void refresh();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void refresh();
    };

    window.addEventListener('focus', onFocus);
    window.addEventListener(INBOX_REFRESH_EVENT, onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearTimeout(initialRefreshId);
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener(INBOX_REFRESH_EVENT, onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [refresh]);

  return {unreadNotifications, unreadMessages, refresh};
}
