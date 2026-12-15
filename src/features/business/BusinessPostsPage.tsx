'use client';

import {zodResolver} from '@hookform/resolvers/zod';
import {CalendarClock, CheckCircle2, Eye, Plus, Search, Send, Trash2} from 'lucide-react';
import {useMemo, useState} from 'react';
import {useForm} from 'react-hook-form';
import {toast} from 'sonner';
import {StatusLabel} from '@/src/components/shared/StatusLabel';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useCreatePostMutation} from '@/src/mutations';
import {type SchedulePostFormValues, schedulePostSchema} from '@/src/schemas';
import {deletePost, publishScheduledPost} from '@/src/store/slices/feedSlice';
import {formatCompactNumber, formatShortDate} from '@/src/utils/format';

const createId = (prefix: string) => `${prefix}_${Date.now()}`;

export function BusinessPostsPage() {
  useDocumentMeta('Posts & Content Scheduler', 'Manage published business posts and schedule upcoming drops.');

  const dispatch = useAppDispatch();
  const posts = useAppSelector((s) => s.feed.posts);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const createPost = useCreatePostMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'scheduled'>('all');
  const [search, setSearch] = useState('');

  const allPosts = useMemo(
    () => posts.filter((p) => p.status !== 'removed'),
    [posts]
  );

  const visiblePosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPosts
      .filter((p) => (statusFilter === 'all' ? true : p.status === statusFilter))
      .filter((p) =>
        !q
          ? true
          : p.caption.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      );
  }, [allPosts, statusFilter, search]);

  const publishedCount = allPosts.filter((p) => p.status === 'published').length;
  const scheduledCount = allPosts.filter((p) => p.status === 'scheduled').length;
  const totalImpressions = allPosts.reduce((s, p) => s + p.impressionsCount, 0);

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors},
  } = useForm<SchedulePostFormValues>({
    resolver: zodResolver(schedulePostSchema),
    defaultValues: {
      caption: '',
      category: 'design',
      scheduledDate: '2026-12-18T14:00',
    },
  });

  const onSchedule = async (values: SchedulePostFormValues) => {
    await createPost.mutateAsync({
      id: createId('post_sched'),
      authorId: currentUserId,
      caption: values.caption,
      category: values.category,
      hashtags: ['KestrelStudio', 'ScheduledDrop'],
      media: [
        {
          id: createId('med_s'),
          type: 'image',
          url: '/images/feed_studio_ceramics_1797269532939.jpg',
          alt: values.caption,
          aspectRatio: '4:3',
        },
      ],
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      impressionsCount: 0,
      createdAt: new Date().toISOString(),
      status: 'scheduled',
      scheduledFor: new Date(values.scheduledDate).toISOString(),
    });
    reset();
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
            Posts & Content Calendar
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Review published drops, monitor engagement rates, and publish scheduled releases.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Schedule Post
        </Button>
      </div>

      {/* Editorial KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Published Posts</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">{publishedCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Scheduled Queue</span>
            <CalendarClock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">{scheduledCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1426]">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Cumulative Impressions</span>
            <Eye className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
          </div>
          <p className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {formatCompactNumber(totalImpressions)}
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1426]">
          {(['all', 'published', 'scheduled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer transition-colors',
                statusFilter === st
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter caption or category..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-100"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0B1426]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#060D1B]/60 dark:text-slate-400">
                <th className="px-5 py-3">Content</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date / Schedule</th>
                <th className="px-5 py-3 text-right">Impressions</th>
                <th className="px-5 py-3 text-right">Eng. Rate</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visiblePosts.map((post) => {
                const engRate =
                  post.impressionsCount > 0
                    ? (
                        ((post.likesCount + post.commentsCount + post.sharesCount) /
                          post.impressionsCount) *
                        100
                      ).toFixed(1)
                    : '—';
                return (
                  <tr key={post.id} className="hover:bg-slate-50/60 dark:hover:bg-[#132038]/40">
                    <td className="px-5 py-3 max-w-md">
                      <div className="flex items-center gap-3">
                        {post.media[0]?.url && (
                          <img
                            src={post.media[0].url}
                            alt={post.media[0].alt}
                            className="h-10 w-10 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                          {post.caption}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 capitalize text-xs text-slate-600 dark:text-slate-300">
                      {post.category}
                    </td>
                    <td className="px-5 py-3">
                      {post.status === 'scheduled' ? (
                        <StatusLabel tone="warning" label="Scheduled" />
                      ) : (
                        <StatusLabel tone="success" label="Published" />
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatShortDate(post.scheduledFor || post.createdAt)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums">
                      {formatCompactNumber(post.impressionsCount)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                      {engRate === '—' ? '—' : `${engRate}%`}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {post.status === 'scheduled' && (
                          <button
                            type="button"
                            onClick={() => {
                              dispatch(publishScheduledPost(post.id));
                              toast.success('Post published immediately to feed');
                            }}
                            title="Publish now"
                            aria-label="Publish scheduled post now"
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 text-xs font-medium text-blue-700 hover:bg-blue-100 dark:border-cyan-800 dark:bg-blue-950/50 dark:text-cyan-300 dark:hover:bg-blue-950/80 cursor-pointer"
                          >
                            <Send className="h-3 w-3" />
                            Publish
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            dispatch(deletePost(post.id));
                            toast.success('Removed post from schedule');
                          }}
                          aria-label="Delete post"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Business Post"
        description="Queue a post for automatic publishing in your editorial calendar."
      >
        <form onSubmit={handleSubmit(onSchedule)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Post Caption
            </label>
            <textarea
              rows={3}
              {...register('caption')}
              placeholder="Announce product releases, behind-the-scenes kiln openings, or trade previews..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
            {errors.caption && (
              <p className="mt-1 text-xs text-red-600">{errors.caption.message}</p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                {...register('category')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              >
                <option value="design">Design</option>
                <option value="architecture">Architecture</option>
                <option value="photography">Photography</option>
                <option value="travel">Travel</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Publish Date & Time
              </label>
              <input
                type="datetime-local"
                {...register('scheduledDate')}
                className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <CalendarClock className="h-4 w-4" />
              Schedule Post
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
