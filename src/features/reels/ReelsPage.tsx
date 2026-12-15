'use client';

import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {toast} from 'sonner';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {Skeleton} from '@/src/components/ui/Skeleton';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {useReelsQuery} from '@/src/queries';
import {toggleFollowUser} from '@/src/store/slices/authSlice';
import {formatCompactNumber} from '@/src/utils/format';

export function ReelsPage() {
  useDocumentMeta('Reels', 'Watch short vertical visual stories from creators on Azura Social.');

  const {data: reels = [], isLoading} = useReelsQuery();
  const users = useAppSelector((s) => s.auth.users);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const followingIds = useAppSelector((s) => s.auth.followingIds);
  const followingGraph = useAppSelector((s) => s.auth.followingGraph);
  const dispatch = useAppDispatch();

  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progressState, setProgressState] = useState({reelIndex: 0, value: 0});
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const activeReel = reels[activeIdx];
  const author = activeReel ? users.find((u) => u.id === activeReel.authorId) : null;

  const progress = progressState.reelIndex === activeIdx ? progressState.value : 0;

  useEffect(() => {
    if (!playing || !activeReel) return;
    const interval = window.setInterval(() => {
      setProgressState((prev) => ({
        reelIndex: activeIdx,
        value: prev.reelIndex === activeIdx && prev.value < 100 ? prev.value + 1.5 : 1.5,
      }));
    }, 150);
    return () => window.clearInterval(interval);
  }, [playing, activeReel, activeIdx]);

  if (isLoading || !activeReel || !author) {
    return (
      <div className="mx-auto flex max-w-md justify-center px-4 py-8">
        <Skeleton className="h-[72vh] w-full rounded-2xl" />
      </div>
    );
  }

  const isLiked = likedIds.includes(activeReel.id);
  const isSaved = savedIds.includes(activeReel.id);
  const isFollowing = followingIds.includes(author.id);
  const followsYou = (followingGraph[author.id] ?? []).includes(currentUserId);

  const toggleLike = () => {
    setLikedIds((prev) =>
      prev.includes(activeReel.id)
        ? prev.filter((id) => id !== activeReel.id)
        : [...prev, activeReel.id]
    );
  };

  const toggleSave = () => {
    setSavedIds((prev) =>
      prev.includes(activeReel.id)
        ? prev.filter((id) => id !== activeReel.id)
        : [...prev, activeReel.id]
    );
    toast.success(isSaved ? 'Removed from saved reels' : 'Reel saved');
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center justify-center px-4 py-6">
      <div className="flex w-full items-center justify-center gap-4">
        {/* Reel Viewport Card */}
        <div className="relative h-[74vh] min-h-[500px] w-full max-w-[400px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-lg dark:border-slate-800">
          {activeReel.coverUrl && (
            <img
              src={activeReel.coverUrl}
              alt={activeReel.title}
              referrerPolicy="no-referrer"
              className={cn(
                'h-full w-full object-cover transition-transform duration-700',
                playing ? 'scale-105' : 'scale-100'
              )}
            />
          )}

          {/* Contrast Scrim */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-slate-950/35" />

          {/* Top Playback Controls */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
            <span className="font-mono text-xs font-medium text-white/90 tabular-nums">
              {activeIdx + 1} / {reels.length} · 0:{activeReel.durationSec}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Pause reel' : 'Play reel'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/60 text-white hover:bg-slate-950/80 cursor-pointer"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/60 text-white hover:bg-slate-950/80 cursor-pointer"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Right Vertical Action Rail */}
          <div className="absolute right-3 bottom-24 flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={toggleLike}
              className="flex flex-col items-center gap-1 text-white cursor-pointer"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/55 hover:bg-slate-950/80">
                <Heart
                  className={cn(
                    'h-5 w-5',
                    isLiked && 'fill-cyan-400 text-cyan-400'
                  )}
                />
              </span>
              <span className="text-[11px] font-medium tabular-nums">
                {formatCompactNumber(activeReel.likesCount + (isLiked ? 1 : 0))}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toast.info(`${activeReel.commentsCount} comments on this reel`)}
              className="flex flex-col items-center gap-1 text-white cursor-pointer"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/55 hover:bg-slate-950/80">
                <MessageCircle className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-medium tabular-nums">
                {formatCompactNumber(activeReel.commentsCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={() => toast.success('Reel link copied')}
              className="flex flex-col items-center gap-1 text-white cursor-pointer"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/55 hover:bg-slate-950/80">
                <Send className="h-5 w-5" />
              </span>
              <span className="text-[11px] font-medium tabular-nums">
                {formatCompactNumber(activeReel.sharesCount)}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleSave}
              aria-label="Save reel"
              className="flex flex-col items-center gap-1 text-white cursor-pointer"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-950/55 hover:bg-slate-950/80">
                <Bookmark
                  className={cn(
                    'h-5 w-5',
                    isSaved && 'fill-cyan-400 text-cyan-400'
                  )}
                />
              </span>
            </button>
          </div>

          {/* Creator & Caption Footer */}
          <div className="absolute bottom-4 left-4 right-16 space-y-2 text-white">
            <div className="flex items-center gap-2.5">
              <Link
                to={`/profile/${author.id}`}
                className="flex items-center gap-2 hover:opacity-90 transition-opacity"
              >
                <Avatar name={author.displayName} src={author.avatarUrl} size="sm" />
                <div className="flex items-center gap-1">
                  <span className="text-sm font-semibold hover:underline">
                    @{author.username}
                  </span>
                  <VerifiedBadge
                    role={author.role}
                    isVerified={author.isVerified}
                    className="text-cyan-400 dark:text-cyan-400"
                  />
                </div>
              </Link>
              {author.id !== currentUserId && (
                <Button
                  size="sm"
                  variant={isFollowing ? 'secondary' : 'primary'}
                  onClick={() => {
                    dispatch(toggleFollowUser(author.id));
                    toast.success(
                      isFollowing
                        ? `Unfollowed ${author.displayName}`
                        : `Following ${author.displayName}`
                    );
                  }}
                  className="h-7 px-2.5 text-xs"
                >
                  {isFollowing ? 'Following' : followsYou ? 'Follow Back' : 'Follow'}
                </Button>
              )}
            </div>
            <p className="text-xs leading-relaxed text-slate-100 line-clamp-2">
              {activeReel.caption}
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-cyan-300">
              <Music2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{activeReel.audioTitle}</span>
            </div>
          </div>

          {/* Playback Scrubber */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-150"
              style={{width: `${progress}%`}}
            />
          </div>
        </div>

        {/* Up / Down Reel Stepper */}
        <div className="hidden sm:flex flex-col gap-2">
          <button
            type="button"
            disabled={activeIdx === 0}
            onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
            aria-label="Previous reel"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-200 dark:hover:bg-[#172847] dark:hover:text-cyan-300 cursor-pointer"
          >
            <ChevronUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            disabled={activeIdx === reels.length - 1}
            onClick={() => setActiveIdx((i) => Math.min(reels.length - 1, i + 1))}
            aria-label="Next reel"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-40 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-200 dark:hover:bg-[#172847] dark:hover:text-cyan-300 cursor-pointer"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Reel Switcher */}
      <div className="mt-4 flex sm:hidden items-center gap-3">
        <Button
          size="sm"
          variant="outline"
          disabled={activeIdx === 0}
          onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={activeIdx === reels.length - 1}
          onClick={() => setActiveIdx((i) => Math.min(reels.length - 1, i + 1))}
        >
          Next Reel
        </Button>
      </div>
    </div>
  );
}
