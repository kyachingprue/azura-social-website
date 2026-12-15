'use client';

import {ChevronLeft, ChevronRight, Pause, Play, Send, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {sendMessage} from '@/src/store/slices/messagingSlice';
import {
  addStoryReaction,
  closeStoryViewer,
  markStoryViewed,
  openStoryViewer,
} from '@/src/store/slices/storiesSlice';
import {formatRelativeTime} from '@/src/utils/format';

export function StoryViewerModal() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const activeIndex = useAppSelector((s) => s.stories.activeStoryIndex);
  const stories = useAppSelector((s) => s.stories.stories);
  const users = useAppSelector((s) => s.auth.users);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const conversations = useAppSelector((s) => s.messaging.conversations);

  const [progressState, setProgressState] = useState({storyId: '', value: 0});
  const [paused, setPaused] = useState(false);
  const [replyText, setReplyText] = useState('');

  const story = activeIndex !== null ? stories[activeIndex] : null;
  const author = story ? users.find((u) => u.id === story.authorId) : null;
  const progress = progressState.storyId === story?.id ? progressState.value : 0;

  useEffect(() => {
    if (activeIndex === null || !story) return;
    dispatch(markStoryViewed(story.id));
  }, [activeIndex, story, dispatch]);

  useEffect(() => {
    if (activeIndex === null || !story || paused) return;
    const stepMs = 50;
    const increment = (stepMs / story.durationMs) * 100;
    const timer = window.setInterval(() => {
      setProgressState((prev) => {
        const value = prev.storyId === story.id ? prev.value : 0;
        if (value + increment >= 100) {
          if (activeIndex < stories.length - 1) {
            dispatch(openStoryViewer(activeIndex + 1));
          } else {
            dispatch(closeStoryViewer());
          }
          return {storyId: story.id, value: 0};
        }
        return {storyId: story.id, value: value + increment};
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [activeIndex, story, paused, stories.length, dispatch]);

  if (activeIndex === null || !story || !author) return null;

  const handlePrev = () => {
    if (activeIndex > 0) {
      dispatch(openStoryViewer(activeIndex - 1));
    }
  };

  const handleNext = () => {
    if (activeIndex < stories.length - 1) {
      dispatch(openStoryViewer(activeIndex + 1));
    } else {
      dispatch(closeStoryViewer());
    }
  };

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const targetConv = conversations[0];
    if (targetConv) {
      dispatch(
        sendMessage({
          conversationId: targetConv.id,
          senderId: currentUserId,
          body: `Replied to ${author.displayName}'s story: "${replyText.trim()}"`,
        })
      );
    }
    setReplyText('');
    toast.success(`Reply sent to ${author.displayName}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Story viewer"
    >
      <div className="relative flex h-full w-full max-w-md flex-col overflow-hidden sm:h-[85vh] sm:rounded-2xl bg-slate-900 border border-slate-800">
        {/* Progress Bars */}
        <div className="absolute top-0 left-0 right-0 z-20 p-3 bg-gradient-to-b from-black/75 via-black/35 to-transparent">
          <div className="flex items-center gap-1.5">
            {stories.map((s, idx) => (
              <div
                key={s.id}
                className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"
              >
                <div
                  className="h-full bg-cyan-400 transition-all duration-75"
                  style={{
                    width:
                      idx < activeIndex
                        ? '100%'
                        : idx === activeIndex
                        ? `${progress}%`
                        : '0%',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                dispatch(closeStoryViewer());
                navigate(`/profile/${author.id}`);
              }}
              className="flex items-center gap-2.5 text-left hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Avatar name={author.displayName} src={author.avatarUrl} size="sm" />
              <div>
                <div className="flex items-center gap-1">
                  <p className="text-xs font-semibold text-white hover:underline">
                    {author.displayName}
                  </p>
                  <VerifiedBadge
                    role={author.role}
                    isVerified={author.isVerified}
                    className="text-cyan-400 dark:text-cyan-400"
                  />
                </div>
                <p className="text-[11px] text-slate-300">
                  {formatRelativeTime(story.createdAt)}
                </p>
              </div>
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume story' : 'Pause story'}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 cursor-pointer"
              >
                {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => dispatch(closeStoryViewer())}
                aria-label="Close story viewer"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Media Canvas */}
        <div className="relative flex-1 bg-gradient-to-br from-blue-950 via-slate-900 to-cyan-950">
          {story.mediaUrl && (
            <img
              src={story.mediaUrl}
              alt={story.caption}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

          {/* Navigation Tap Zones */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous story"
            className="absolute left-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next story"
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white hover:bg-black/60 cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <p className="absolute bottom-24 left-4 right-4 text-sm font-medium text-white drop-shadow">
            {story.caption}
          </p>
        </div>

        {/* Bottom Reactions & Reply */}
        <div className="border-t border-slate-800 bg-slate-950 px-3 py-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {['🌊', '💙', '👏', '📷'].map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => {
                    dispatch(addStoryReaction({storyId: story.id, emoji}));
                    toast.success(`Reacted ${emoji}`);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 hover:bg-slate-700 text-sm cursor-pointer transition-transform active:scale-90"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              {story.reactions.length} reactions
            </span>
          </div>
          <form onSubmit={handleReply} className="flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${author.displayName}...`}
              className="h-9 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send story reply"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
