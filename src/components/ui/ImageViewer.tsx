'use client';

import {ChevronLeft, ChevronRight, X} from 'lucide-react';
import {useCallback, useEffect} from 'react';

export interface ViewableImage {
  url: string;
  alt: string;
}

interface ImageViewerProps {
  images: ViewableImage[];
  activeIndex: number;
  onClose: () => void;
  onChange: (index: number) => void;
}

export function ImageViewer({
  images,
  activeIndex,
  onClose,
  onChange,
}: ImageViewerProps) {
  const showPrevious = useCallback(() => {
    onChange((activeIndex - 1 + images.length) % images.length);
  }, [activeIndex, images.length, onChange]);
  const showNext = useCallback(() => {
    onChange((activeIndex + 1) % images.length);
  }, [activeIndex, images.length, onChange]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (images.length > 1 && event.key === 'ArrowLeft') showPrevious();
      if (images.length > 1 && event.key === 'ArrowRight') showNext();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [images.length, onClose, showNext, showPrevious]);

  const activeImage = images[activeIndex];
  if (!activeImage) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/95 p-3 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="Image viewer"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image viewer"
        className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
      >
        <X className="h-5 w-5" />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              showPrevious();
            }}
            aria-label="Previous image"
            className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75 sm:left-6"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              showNext();
            }}
            aria-label="Next image"
            className="absolute right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75 sm:right-6"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      <figure
        className="flex h-full w-full max-w-7xl flex-col items-center justify-center gap-3"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          src={activeImage.url}
          alt={activeImage.alt}
          referrerPolicy="no-referrer"
          className="max-h-[calc(100%-3rem)] max-w-full object-contain"
        />
        <figcaption className="text-center text-xs text-slate-300">
          {activeImage.alt}
          {images.length > 1 && ` · ${activeIndex + 1} of ${images.length}`}
        </figcaption>
      </figure>
    </div>
  );
}
