'use client';

import {Bell, CheckCheck, Heart, MessageCircle, UserPlus} from 'lucide-react';
import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {EmptyState} from '@/src/components/ui/EmptyState';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {
  markAllNotificationsRead,
  markNotificationRead,
} from '@/src/store/slices/notificationsSlice';
import {formatRelativeTime} from '@/src/utils/format';

export function NotificationsPage() {
  useDocumentMeta('Notifications', 'Stay updated on likes, comments, mentions, and new followers.');

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const items = useAppSelector((s) => s.notifications.items);
  const users = useAppSelector((s) => s.auth.users);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const visible = items.filter((n) => (filter === 'unread' ? !n.isRead : true));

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
          onClick={() => {
            dispatch(markAllNotificationsRead());
            toast.success('All notifications marked as read');
          }}
        >
          <CheckCheck className="h-4 w-4" />
          Mark all read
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

      {visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up"
          description="You have no unread notifications right now."
        />
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0B1426]">
          {visible.map((item) => {
            const actor = users.find((u) => u.id === item.actorId);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  dispatch(markNotificationRead(item.id));
                  if (item.targetPath) navigate(item.targetPath);
                }}
                className={cn(
                  'flex w-full items-start gap-3.5 p-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-[#132038]/50 cursor-pointer',
                  !item.isRead && 'bg-blue-50/40 dark:bg-blue-950/20'
                )}
              >
                {actor ? (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch(markNotificationRead(item.id));
                      navigate(`/profile/${actor.id}`);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                        dispatch(markNotificationRead(item.id));
                        navigate(`/profile/${actor.id}`);
                      }
                    }}
                    className="shrink-0 hover:opacity-85 transition-opacity"
                  >
                    <Avatar
                      name={actor.displayName}
                      src={actor.avatarUrl}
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
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
