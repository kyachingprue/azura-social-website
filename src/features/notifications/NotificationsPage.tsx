'use client';

import {Bell, CheckCheck, Heart, MessageCircle, UserPlus} from 'lucide-react';
import {useEffect, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {EmptyState} from '@/src/components/ui/EmptyState';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {announceInboxChange} from '@/src/hooks/useInboxSummary';
import {cn} from '@/src/lib/cn';
import type {NotificationItem} from '@/src/types';
import {formatRelativeTime} from '@/src/utils/format';

interface NotificationWithActor extends NotificationItem {
  relatedFollowId?: string | null;
  relatedFollow?: {id: string; status: 'PENDING' | 'ACCEPTED' | 'REJECTED'} | null;
  actor?: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
  } | null;
}

export function NotificationsPage() {
  useDocumentMeta('Notifications', 'Stay updated on likes, comments, mentions, and new followers.');

  const navigate = useNavigate();
  const [items, setItems] = useState<NotificationWithActor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  useEffect(() => {
    let cancelled = false;
    const loadNotifications = async () => {
      try {
        const response = await fetch('/api/notifications', {cache: 'no-store'});
        if (!response.ok) throw new Error('Unable to load notifications.');
        const data = (await response.json()) as {
          notifications: NotificationWithActor[];
        };
        if (!cancelled) setItems(data.notifications);
      } catch (error) {
        console.error('Unable to load notifications.', error);
        if (!cancelled) toast.error('Unable to load notifications.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadNotifications();
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = items.filter((n) => (filter === 'unread' ? !n.isRead : true));
  const unreadCount = items.filter((item) => !item.isRead).length;
  const handleFollowRequest = async (
    item: NotificationWithActor,
    action: 'accept' | 'reject'
  ) => {
    if (!item.relatedFollowId) return;
    try {
      const response = await fetch(`/api/follow-requests/${encodeURIComponent(item.relatedFollowId)}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({action}),
      });
      if (!response.ok) throw new Error('Unable to process follow request.');
      setItems((current) =>
        current.map((notification) =>
          notification.id === item.id
            ? {
                ...notification,
                isRead: true,
                relatedFollow: {
                  id: item.relatedFollowId!,
                  status: action === 'accept' ? 'ACCEPTED' : 'REJECTED',
                },
              }
            : notification
        )
      );
      announceInboxChange();
      toast.success(action === 'accept' ? 'Follow request accepted' : 'Follow request rejected');
    } catch (error) {
      console.error('Unable to process follow request.', error);
      toast.error('Unable to process follow request.');
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'like':
        return <Heart className="h-4 w-4 text-blue-600 dark:text-cyan-400" />;
      case 'follow':
        return <UserPlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
      default:
        return <MessageCircle className="h-4 w-4 text-blue-600 dark:text-cyan-400" />;
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Notifications & Activity
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time interactions and account activity history.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          disabled={unreadCount === 0}
          onClick={async () => {
            try {
              const response = await fetch('/api/notifications', {
                method: 'PATCH',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({markAllRead: true}),
              });
              if (!response.ok) throw new Error('Unable to update notifications.');
              setItems((current) =>
                current.map((item) => ({...item, isRead: true}))
              );
              announceInboxChange();
              toast.success('All notifications marked as read');
            } catch (error) {
              console.error('Unable to mark notifications as read.', error);
              toast.error('Unable to update notifications.');
            }
          }}
        >
          <CheckCheck className="h-4 w-4" />
          Mark all read{unreadCount > 0 ? ` (${unreadCount})` : ''}
        </Button>
      </div>

      <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
        {(['all', 'unread'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              'rounded-md px-3.5 py-1.5 text-xs font-medium capitalize cursor-pointer',
              filter === tab
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1426]"
            />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'All caught up' : 'No activity yet'}
          description={
            filter === 'unread'
              ? 'You have no unread notifications right now.'
              : 'Likes, comments, mentions, and new followers will show up here.'
          }
        />
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0B1426]">
          {visible.map((item) => {
            const actor = item.actor;
            return (
              <div
                key={item.id}
                onClick={async () => {
                  if (!item.isRead) {
                    try {
                      const response = await fetch('/api/notifications', {
                        method: 'PATCH',
                        headers: {'Content-Type': 'application/json'},
                        body: JSON.stringify({notificationId: item.id}),
                      });
                      if (!response.ok) throw new Error('Unable to update notification.');
                      setItems((current) =>
                        current.map((notification) =>
                          notification.id === item.id
                            ? {...notification, isRead: true}
                            : notification
                        )
                      );
                      announceInboxChange();
                    } catch (error) {
                      console.error('Unable to mark notification as read.', error);
                      toast.error('Unable to update notification.');
                      return;
                    }
                  }
                  if (item.targetPath) navigate(item.targetPath);
                }}
                className={cn(
                  'flex w-full items-start gap-3.5 p-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-[#132038]/50 cursor-pointer',
                  !item.isRead && 'bg-blue-50/40 dark:bg-blue-950/20'
                )}
              >
                {actor ? (
                  <span className="shrink-0">
                    <Avatar
                      name={actor.name ?? actor.username ?? 'User'}
                      src={actor.image ?? undefined}
                      size="md"
                    />
                  </span>
                ) : (
                  <Avatar name="System" size="md" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                    <span className="text-xs text-slate-400 whitespace-nowrap">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                    {item.description}
                  </p>
                </div>
                <div className="mt-1 shrink-0">{getIcon(item.type)}</div>
                {item.relatedFollowId &&
                  item.relatedFollow?.status === 'PENDING' &&
                  item.type === 'follow_request' && (
                  <div
                    className="flex shrink-0 items-center gap-2"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <Button
                      size="sm"
                      onClick={async () => {
                        await handleFollowRequest(item, 'accept');
                      }}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await handleFollowRequest(item, 'reject');
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
