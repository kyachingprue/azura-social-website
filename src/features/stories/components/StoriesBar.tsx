'use client';

import {Plus} from 'lucide-react';
import {Avatar} from '@/src/components/ui/Avatar';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {cn} from '@/src/lib/cn';
import {openStoryViewer} from '@/src/store/slices/storiesSlice';
import {setCreateStoryOpen} from '@/src/store/slices/uiSlice';
import {CreateStoryModal} from './CreateStoryModal';
import {StoryViewerModal} from './StoryViewerModal';

export function StoriesBar() {
  const dispatch = useAppDispatch();
  const stories = useAppSelector((s) => s.stories.stories);
  const viewedIds = useAppSelector((s) => s.stories.viewedStoryIds);
  const users = useAppSelector((s) => s.auth.users);

  return (
    <>
      <section
        aria-label="Stories"
        className="rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Stories
          </h2>
          <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            {stories.length} active
          </span>
        </div>

        <div className="flex items-stretch gap-2.5 sm:gap-3 overflow-x-auto scroll-x-thin pb-2">
          {/* Add Story Tile */}
          <button
            type="button"
            onClick={() => dispatch(setCreateStoryOpen(true))}
            className="flex w-18 sm:w-20 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-2 py-2.5 sm:py-3 text-center hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-[#081022] dark:hover:border-cyan-800 dark:hover:bg-[#101C36] transition-colors group cursor-pointer"
          >
            <span className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-sm transition-transform group-hover:scale-105">
              <Plus className="h-5 w-5" />
            </span>
            <span className="w-full truncate text-[11px] font-semibold text-slate-700 group-hover:text-blue-600 dark:text-slate-200 dark:group-hover:text-cyan-300">
              Add Story
            </span>
          </button>

          {stories.map((story, idx) => {
            const author = users.find((u) => u.id === story.authorId);
            if (!author) return null;
            const isViewed = viewedIds.includes(story.id);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => dispatch(openStoryViewer(idx))}
                className={cn(
                  'flex w-18 sm:w-20 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border px-2 py-2.5 sm:py-3 text-center transition-colors group cursor-pointer',
                  'border-slate-200/80 bg-slate-50/50 hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-[#081022] dark:hover:border-cyan-800 dark:hover:bg-[#101C36]'
                )}
              >
                <div className="relative">
                  <Avatar
                    name={author.displayName}
                    src={author.avatarUrl}
                    size="lg"
                    hasStoryRing
                    storyViewed={isViewed}
                  />
                  {!isViewed && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-blue-500 dark:border-[#081022]"
                    />
                  )}
                </div>
                <span className="w-full truncate text-[11px] font-medium text-slate-700 group-hover:text-blue-600 dark:text-slate-200 dark:group-hover:text-cyan-300">
                  {author.displayName}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <StoryViewerModal />
      <CreateStoryModal />
    </>
  );
}
