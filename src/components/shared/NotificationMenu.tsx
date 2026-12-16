'use client';

import {Bell, Heart, MessageCircle, UserPlus} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {Avatar} from '@/src/components/ui/Avatar';
import {cn} from '@/src/lib/cn';
import {formatRelativeTime} from '@/src/utils/format';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  description: string;
  createdAt: string;
  isRead: boolean;
  targetPath: string | null;
  actor: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
  } | null;
}

interface NotificationMenuProps {
  unreadCount: number;
  onNotificationsRead: () => void;
}

function ActivityIcon({type}: {type: string}) {
  if (type === 'like') {
    return <Heart className="h-4 w-4 text-rose-500" />;
  }
  if (type === 'follow') {
    return <UserPlus className="h-4 w-4 text-emerald-500" />;
  }
  return <MessageCircle className="h-4 w-4 text-blue-500 dark:text-cyan-400" />;
}

export function NotificationMenu({
  unreadCount,
  onNotificationsRead,
}: NotificationMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/notifications', {cache: 'no-store'});
      if (!response.ok) throw new Error('Unable to load notifications.');
      const data = (await response.json()) as {
        notifications: NotificationItem[];
      };
      setItems(data.notifications);

      if (
        unreadCount > 0 ||
        data.notifications.some((item) => !item.isRead)
      ) {
        const updateResponse = await fetch('/api/notifications', {
          method: 'PATCH',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({markAllRead: true}),
        });
        if (!updateResponse.ok) {
          throw new Error('Unable to mark notifications as read.');
        }
        setItems((current) =>
          current.map((item) => ({...item, isRead: true}))
        );
        onNotificationsRead();
      }
    } catch (error) {
      console.error('Unable to load the notification menu.', error);
      toast.error('Unable to load notifications.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
    void loadNotifications();
  };

  const openNotification = (item: NotificationItem) => {
    setIsOpen(false);
    if (item.targetPath) navigate(item.targetPath);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="relative grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D172B] dark:text-slate-300 dark:hover:bg-[#172847]"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white tabular-nums">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          role="dialog"
          aria-label="Recent notifications"
          className="absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 dark:border-slate-800 dark:bg-[#0B1426] dark:shadow-black/30"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Notifications
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Recent activity on your account
              </p>
            </div>
            {unreadCount > 0 && (
              <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-cyan-300">
                {unreadCount} new
              </span>
            )}
          </div>

          <div className="max-h-[min(26rem,65vh)] overflow-y-auto">
            {isLoading ? (
              <div className="space-y-3 p-4">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"
                  />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="px-5 py-9 text-center">
                <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                  <Bell className="h-4 w-4" />
                </span>
                <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  You’re all caught up
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  New activity will appear here.
                </p>
              </div>
            ) : (
              items.map((item) => {
                const actorName =
                  item.actor?.name?.trim() || item.actor?.username || 'Azura';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openNotification(item)}
                    className={cn(
                      'flex w-full items-start gap-3 border-b border-slate-100 px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-slate-50 dark:border-slate-800/80 dark:hover:bg-[#132038]',
                      !item.isRead && 'bg-blue-50/50 dark:bg-blue-950/20'
                    )}
                  >
                    <Avatar
                      name={actorName}
                      src={item.actor?.image ?? undefined}
                      size="sm"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="line-clamp-2 text-xs font-semibold leading-5 text-slate-800 dark:text-slate-100">
                          {item.title}
                        </span>
                        <ActivityIcon type={item.type} />
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-[11px] leading-4 text-slate-500 dark:text-slate-400">
                        {item.description}
                      </span>
                      <span className="mt-1 block text-[10px] text-slate-400">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </span>
                    {!item.isRead && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <Link
            to="/notifications"
            onClick={() => setIsOpen(false)}
            className="block border-t border-slate-100 px-4 py-3 text-center text-xs font-semibold text-blue-600 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:text-cyan-400 dark:hover:bg-[#132038]"
          >
            View all notifications
          </Link>
        </section>
      )}
    </div>
  );
}
