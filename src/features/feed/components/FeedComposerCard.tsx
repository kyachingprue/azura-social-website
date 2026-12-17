'use client';

import {
  BarChart2,
  Image as ImageIcon,
  MapPin,
  MoreHorizontal,
  Video,
  X,
} from 'lucide-react';
import {type ChangeEvent, useRef, useState} from 'react';
import {toast} from 'sonner';
import {Avatar} from '@/src/components/ui/Avatar';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useCreatePostMutation} from '@/src/mutations';
import {
  toGoogleDriveVideoUrl,
  uploadImage,
} from '@/src/lib/media';
import {selectCurrentUser} from '@/src/store/selectors';
import {setCreatePostOpen} from '@/src/store/slices/uiSlice';
import {FeedCategory, PostMedia} from '@/src/types';

type ComposerCategory = Exclude<FeedCategory, 'all' | 'following' | 'saved'>;

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

export function FeedComposerCard() {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector(selectCurrentUser);
  const createMutation = useCreatePostMutation();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<ComposerCategory>('photography');
  const [location, setLocation] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const [showVideoUrl, setShowVideoUrl] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [attachedImages, setAttachedImages] = useState<Array<{
    id: string;
    url: string;
    name: string;
    file: File;
    uploadedUrl?: string;
  }>>([]);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [imageUploadProgress, setImageUploadProgress] = useState<number | null>(
    null
  );

  const firstName = currentUser?.displayName.split(' ')[0] || 'there';

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const validFiles = files.filter((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`${file.name}: choose an image file.`);
        return false;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        toast.error(`${file.name}: images must be 10 MB or less.`);
        return false;
      }
      return true;
    });
    const remaining = MAX_IMAGES - attachedImages.length;
    const selectedFiles = validFiles.slice(0, remaining);
    if (selectedFiles.length < validFiles.length) {
      toast.info(`You can add up to ${MAX_IMAGES} images per post.`);
    }
    setAttachedImages((previous) => [
      ...previous,
      ...selectedFiles.map((file) => ({
        id: `image_${Date.now()}_${Math.random().toString(36).slice(2)}`,
        url: URL.createObjectURL(file),
        name: file.name,
        file,
      })),
    ]);
    setVideoUrl('');
    setShowVideoUrl(false);
  };

  const handlePublish = async () => {
    const trimmed = caption.trim();
    if (!trimmed && attachedImages.length === 0 && !videoUrl.trim()) {
      toast.info('Write something or attach media to publish a post.');
      return;
    }

    const normalizedVideoUrl = videoUrl.trim()
      ? toGoogleDriveVideoUrl(videoUrl)
      : null;
    if (videoUrl.trim() && !normalizedVideoUrl) {
      toast.error('Enter a valid Google Drive video link.');
      return;
    }

    const uploadedImages: string[] = [];
    try {
      setIsUploadingImages(true);
      setImageUploadProgress(attachedImages.length > 0 ? 0 : null);
      for (const [index, image] of attachedImages.entries()) {
        setImageUploadProgress(index + 1);
        const uploadedUrl =
          image.uploadedUrl ?? (await uploadImage(image.file));
        uploadedImages.push(uploadedUrl);
        if (!image.uploadedUrl) {
          setAttachedImages((previous) =>
            previous.map((item) =>
              item.id === image.id ? {...item, uploadedUrl} : item
            )
          );
        }
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Image upload failed.'
      );
      return;
    } finally {
      setIsUploadingImages(false);
      setImageUploadProgress(null);
    }

    const media: PostMedia[] = [
      ...uploadedImages.map((url, index) => ({
        id: `med_${Date.now()}_${index}`,
        type: 'image' as const,
        url,
        alt: trimmed.slice(0, 80) || attachedImages[index].name,
        aspectRatio: '4:3' as const,
      })),
      ...(normalizedVideoUrl
        ? [{
            id: `med_${Date.now()}_video`,
            type: 'video' as const,
            url: normalizedVideoUrl,
            alt: trimmed.slice(0, 80) || 'Google Drive video',
            aspectRatio: '16:9' as const,
          }]
        : []),
    ];

    const extractedTags = (trimmed.match(/#[a-zA-Z0-9_]+/g) || []).map((t) =>
      t.slice(1)
    );

    await createMutation.mutateAsync({
      id: `post_${Date.now()}`,
      authorId: currentUser?.id || 'usr_elena',
      caption: trimmed || 'Shared a new visual update.',
      category,
      hashtags: extractedTags.length > 0 ? extractedTags : ['AzuraMoments'],
      location: location.trim() || undefined,
      media,
      likesCount: 0,
      commentsCount: 0,
      sharesCount: 0,
      impressionsCount: 1,
      createdAt: new Date().toISOString(),
      status: 'published',
    });

    setCaption('');
    setLocation('');
    attachedImages.forEach((image) => URL.revokeObjectURL(image.url));
    setAttachedImages([]);
    setVideoUrl('');
    setShowExtras(false);
    setShowVideoUrl(false);
  };

  return (
    <section
      aria-label="Quick post composer"
      className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]"
    >
      <div className="flex items-start gap-3">
        <Avatar
          name={currentUser?.displayName || 'User'}
          src={currentUser?.avatarUrl}
          size="md"
        />
        <div className="min-w-0 flex-1 space-y-3">
          <textarea
            rows={caption.includes('\n') || caption.length > 90 ? 3 : 2}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={`What's on your mind, ${firstName}?`}
            className="w-full resize-none rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#081022] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500 dark:focus:bg-[#081022]"
          />

          {attachedImages.length > 0 && (
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {attachedImages.length}/{MAX_IMAGES} images selected
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {attachedImages.map((image) => (
                  <div
                    key={image.id}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800"
                  >
                    <img
                      src={image.url}
                      alt={image.name}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(image.url);
                        setAttachedImages((previous) =>
                          previous.filter((item) => item.id !== image.id)
                        );
                      }}
                      disabled={isUploadingImages || createMutation.isPending}
                      aria-label={`Remove ${image.name}`}
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/75 text-white hover:bg-red-600 cursor-pointer transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}

          {showExtras && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ComposerCategory)}
                aria-label="Post category"
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-slate-200"
              >
                <option value="photography">Category: Photography</option>
                <option value="architecture">Category: Architecture</option>
                <option value="design">Category: Design</option>
                <option value="travel">Category: Travel</option>
              </select>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Add location (e.g. Lisbon, PT)"
                className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-slate-100"
              />
            </div>
          )}

          {showVideoUrl && (
            <div>
              <input
                type="url"
                value={videoUrl}
                onChange={(event) => {
                  setVideoUrl(event.target.value);
                }}
                placeholder="Paste a Google Drive video link"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#081022] dark:text-slate-100"
              />
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Make sure the Drive file is available to anyone with the link.
              </p>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex max-w-full items-center gap-1 overflow-x-auto scroll-x-thin pb-1">
              <button
                type="button"
                onClick={() => {
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'image/*';
                    fileInputRef.current.click();
                  }
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                <span>Image</span>
              </button>

              <button
                type="button"
                onClick={() => setShowVideoUrl((visible) => !visible)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Video className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Video</span>
              </button>

              <button
                type="button"
                onClick={() => setShowExtras((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MapPin className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>Location</span>
              </button>

              <button
                type="button"
                onClick={() => dispatch(setCreatePostOpen(true))}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <BarChart2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>Carousel</span>
              </button>

              <button
                type="button"
                onClick={() => dispatch(setCreatePostOpen(true))}
                aria-label="More post options"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MoreHorizontal className="h-4 w-4" />
                <span>More</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handlePublish}
              disabled={
                isUploadingImages ||
                createMutation.isPending ||
                attachedImages.length >= MAX_IMAGES
              }
              className="ml-auto inline-flex h-8.5 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-5 text-xs font-semibold text-white shadow-xs hover:from-blue-700 hover:to-blue-600 disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              {isUploadingImages
                ? imageUploadProgress === null
                  ? 'Publishing...'
                  : `Uploading ${imageUploadProgress}/${attachedImages.length}...`
                : createMutation.isPending
                  ? 'Posting...'
                  : 'Post'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
