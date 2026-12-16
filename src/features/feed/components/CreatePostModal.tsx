'use client';

import {zodResolver} from '@hookform/resolvers/zod';
import {Trash2, UploadCloud} from 'lucide-react';
import {useCallback, useState} from 'react';
import {type FileRejection, useDropzone} from 'react-dropzone';
import {useForm} from 'react-hook-form';
import {toast} from 'sonner';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useCreatePostMutation} from '@/src/mutations';
import {toGoogleDriveVideoUrl, uploadImage} from '@/src/lib/media';
import {type CreatePostFormValues, createPostSchema} from '@/src/schemas';
import {setCreatePostOpen} from '@/src/store/slices/uiSlice';
import {PostMedia} from '@/src/types';

interface PreviewUpload {
  id: string;
  url: string;
  name: string;
  file: File;
  uploadedUrl?: string;
}

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const createId = (prefix: string) => `${prefix}_${Date.now()}`;

export function CreatePostModal() {
  const open = useAppSelector((s) => s.ui.isCreatePostOpen);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const dispatch = useAppDispatch();
  const createMutation = useCreatePostMutation();
  const [previews, setPreviews] = useState<PreviewUpload[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [imageUploadProgress, setImageUploadProgress] = useState<number | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
  } = useForm<CreatePostFormValues>({
    resolver: zodResolver(createPostSchema),
    defaultValues: {
      caption: '',
      category: 'photography',
      location: '',
      hashtags: '',
    },
  });

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const remaining = MAX_IMAGES - previews.length;
      const selectedFiles = acceptedFiles.slice(0, remaining);
      if (selectedFiles.length < acceptedFiles.length) {
        toast.info(`You can add up to ${MAX_IMAGES} images per post.`);
      }

      const mapped = selectedFiles.map((file, idx) => ({
        id: `${createId('up')}_${idx}`,
        url: URL.createObjectURL(file),
        name: file.name,
        file,
      }));
      setPreviews((prev) => [...prev, ...mapped]);
    },
    [previews.length]
  );

  const onDropRejected = useCallback((fileRejections: FileRejection[]) => {
    const errors = fileRejections.flatMap((rejection) => rejection.errors);
    if (errors.some((error) => error.code === 'file-too-large')) {
      toast.error('Each image must be 10 MB or less.');
    } else if (errors.some((error) => error.code === 'too-many-files')) {
      toast.error(`Select up to ${MAX_IMAGES} images at a time.`);
    } else {
      toast.error('Only image files are supported.');
    }
  }, []);

  const {getRootProps, getInputProps, isDragActive} = useDropzone({
    onDrop,
    onDropRejected,
    accept: {'image/*': []},
    maxFiles: MAX_IMAGES,
    maxSize: MAX_IMAGE_SIZE,
    multiple: true,
    disabled: isSubmitting || uploading,
  });

  const handleClose = () => {
    dispatch(setCreatePostOpen(false));
  };

  const onSubmit = async (values: CreatePostFormValues) => {
    setUploading(true);
    try {
      const normalizedVideoUrl = videoUrl.trim()
        ? toGoogleDriveVideoUrl(videoUrl)
        : null;
      if (videoUrl.trim() && !normalizedVideoUrl) {
        throw new Error('Enter a valid Google Drive video link.');
      }

      const uploadedImages: string[] = [];
      const imagePreviews = previews;
      try {
        setImageUploadProgress(imagePreviews.length > 0 ? 0 : null);
        for (const [index, preview] of imagePreviews.entries()) {
          setImageUploadProgress(index + 1);
          const uploadedUrl =
            preview.uploadedUrl ?? (await uploadImage(preview.file));
          uploadedImages.push(uploadedUrl);
          if (!preview.uploadedUrl) {
            setPreviews((previous) =>
              previous.map((item) =>
                item.id === preview.id ? {...item, uploadedUrl} : item
              )
            );
          }
        }
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : 'Image upload failed.'
        );
        return;
      }
      const mediaList: PostMedia[] = [
        ...uploadedImages.map((url, idx) => ({
          id: `${createId('med')}_${idx}`,
          type: 'image' as const,
          url,
          alt: values.caption.slice(0, 80),
          aspectRatio: '4:3' as const,
        })),
        ...(normalizedVideoUrl
          ? [{
              id: createId('video'),
              type: 'video' as const,
              url: normalizedVideoUrl,
              alt: values.caption.slice(0, 80),
              aspectRatio: '16:9' as const,
            }]
          : []),
      ];

    const parsedTags = (values.hashtags || '')
      .split(/[\s,]+/)
      .map((t) => t.replace(/^#/, '').trim())
      .filter(Boolean);

      await createMutation.mutateAsync({
        id: createId('post'),
        authorId: currentUserId,
        caption: values.caption,
        category: values.category,
        hashtags: parsedTags.length > 0 ? parsedTags : ['AzuraMoments'],
        location: values.location || undefined,
        media: mediaList,
        likesCount: 0,
        commentsCount: 0,
        sharesCount: 0,
        impressionsCount: 1,
        createdAt: new Date().toISOString(),
        status: 'published',
      });

      reset();
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
      setPreviews([]);
      setVideoUrl('');
      handleClose();
    } finally {
      setImageUploadProgress(null);
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create New Post"
      description="Upload photos to ImgBB or paste a Google Drive video link."
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div
          {...getRootProps()}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors cursor-pointer ${
            isDragActive
              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
              : 'border-slate-200 hover:border-blue-400 dark:border-slate-700'
          }`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="h-7 w-7 text-blue-600 dark:text-cyan-400" />
          <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            Drop images here, or click to browse
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Select multiple images, up to 5 total and 10 MB each
          </p>
        </div>

        {previews.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {previews.map((item) => (
              <div
                key={item.id}
                className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <img
                  src={item.url}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  disabled={uploading || isSubmitting}
                  onClick={() => {
                    URL.revokeObjectURL(item.url);
                    setPreviews((prev) =>
                      prev.filter((preview) => preview.id !== item.id)
                    );
                  }}
                  aria-label="Remove attachment"
                  className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-md bg-slate-900/75 text-white hover:bg-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Google Drive video URL
          </label>
          <input
            type="url"
            value={videoUrl}
            onChange={(event) => setVideoUrl(event.target.value)}
            placeholder="https://drive.google.com/file/d/.../view"
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
          />
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Paste a share link and make sure the file is accessible to anyone with the link.
          </p>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Caption
          </label>
          <textarea
            rows={3}
            {...register('caption')}
            placeholder="Write a story behind your capture..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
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
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            >
              <option value="photography">Photography</option>
              <option value="architecture">Architecture</option>
              <option value="design">Design</option>
              <option value="travel">Travel</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Location
            </label>
            <input
              type="text"
              {...register('location')}
              placeholder="e.g. Lisbon, Portugal"
              className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Hashtags (space or comma separated)
          </label>
          <input
            type="text"
            {...register('hashtags')}
            placeholder="CoastalArchitecture MinimalistSpaces"
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting || uploading || createMutation.isPending}>
            {uploading
              ? imageUploadProgress === null
                ? 'Publishing...'
                : `Uploading ${imageUploadProgress}/${previews.length}...`
              : 'Publish Post'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
