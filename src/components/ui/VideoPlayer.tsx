'use client';

import {
  Maximize,
  PictureInPicture2,
  Settings,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {toast} from 'sonner';
import {cn} from '@/src/lib/cn';
import {isGoogleDriveVideoUrl} from '@/src/lib/media';

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;

interface VideoPlayerProps {
  src: string;
  title: string;
  className?: string;
}

export function VideoPlayer({src, title, className}: VideoPlayerProps) {
  const isEmbeddedVideo = isGoogleDriveVideoUrl(src);
  const playerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loop, setLoop] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const updateFullscreen = () => {
      setIsFullscreen(document.fullscreenElement === playerRef.current);
    };
    document.addEventListener('fullscreenchange', updateFullscreen);
    return () => document.removeEventListener('fullscreenchange', updateFullscreen);
  }, []);

  const changePlaybackRate = (rate: number) => {
    if (videoRef.current) videoRef.current.playbackRate = rate;
    setPlaybackRate(rate);
  };

  const toggleLoop = () => {
    const nextLoop = !loop;
    if (videoRef.current) videoRef.current.loop = nextLoop;
    setLoop(nextLoop);
  };

  const toggleFullscreen = async () => {
    if (!playerRef.current) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await playerRef.current.requestFullscreen();
      }
    } catch (error) {
      console.error('Unable to change video fullscreen mode.', error);
      toast.error('Fullscreen is not available in this browser.');
    }
  };

  const openPictureInPicture = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) {
      toast.info('Picture-in-picture is not available for this video.');
      return;
    }

    try {
      await video.requestPictureInPicture();
      setSettingsOpen(false);
    } catch (error) {
      console.error('Unable to open picture-in-picture.', error);
      toast.error('Unable to open picture-in-picture.');
    }
  };

  return (
    <div
      ref={playerRef}
      className={cn(
        'relative aspect-video w-full overflow-hidden bg-slate-950',
        className
      )}
    >
      {isEmbeddedVideo ? (
        <iframe
          src={src}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="h-full w-full transition-transform duration-200"
          style={{transform: `scale(${zoom})`}}
        />
      ) : (
        <video
          ref={videoRef}
          src={src}
          title={title}
          controls
          playsInline
          preload="metadata"
          loop={loop}
          className="h-full w-full object-contain transition-transform duration-200"
          style={{transform: `scale(${zoom})`}}
        />
      )}

      <div className="absolute left-2 top-2 flex items-center gap-1 rounded-lg bg-slate-950/75 p-1 text-white shadow-sm backdrop-blur-sm">
        <button
          type="button"
          onClick={() => setZoom((current) => Math.max(MIN_ZOOM, current - 0.25))}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom video out"
          title="Zoom out"
          className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-white/15 disabled:opacity-40"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          aria-label="Reset video zoom"
          title="Reset zoom"
          className="min-w-10 text-center font-mono text-[10px] tabular-nums"
        >
          {zoom.toFixed(2).replace(/0$/, '')}×
        </button>
        <button
          type="button"
          onClick={() => setZoom((current) => Math.min(MAX_ZOOM, current + 0.25))}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom video in"
          title="Zoom in"
          className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-white/15 disabled:opacity-40"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setSettingsOpen((open) => !open)}
          aria-label="Video settings"
          aria-expanded={settingsOpen}
          title="Video settings"
          className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-white/15"
        >
          <Settings className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-white/15"
        >
          <Maximize className="h-4 w-4" />
        </button>
      </div>

      {settingsOpen && (
        <div className="absolute left-2 top-12 z-10 w-48 rounded-xl border border-slate-700 bg-slate-950/95 p-3 text-white shadow-xl backdrop-blur">
          {isEmbeddedVideo ? (
            <p className="text-xs leading-relaxed text-slate-300">
              Playback speed and captions are available in the embedded player.
            </p>
          ) : (
            <>
              <label className="block text-[11px] font-semibold text-slate-300">
                Playback speed
              </label>
              <select
                value={playbackRate}
                onChange={(event) => changePlaybackRate(Number(event.target.value))}
                className="mt-1.5 h-8 w-full rounded-md border border-slate-700 bg-slate-900 px-2 text-xs text-white"
              >
                {PLAYBACK_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}×
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={toggleLoop}
                aria-pressed={loop}
                className="mt-2 w-full rounded-md px-2 py-1.5 text-left text-xs hover:bg-white/10"
              >
                {loop ? 'Turn loop off' : 'Loop video'}
              </button>
              <button
                type="button"
                onClick={() => void openPictureInPicture()}
                className="mt-1 flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-white/10"
              >
                <PictureInPicture2 className="h-4 w-4" />
                Picture-in-picture
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
