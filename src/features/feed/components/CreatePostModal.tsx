'use client';

import {zodResolver} from '@hookform/resolvers/zod';
import {ImagePlus, Trash2, UploadCloud} from 'lucide-react';
import {useCallback, useState} from 'react';
import {useDropzone} from 'react-dropzone';
import {useForm} from 'react-hook-form';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useCreatePostMutation} from '@/src/mutations';
import {type CreatePostFormValues, createPostSchema} from '@/src/schemas';
import {setCreatePostOpen} from '@/src/store/slices/uiSlice';
import {PostMedia} from '@/src/types';

interface PreviewUpload {
  id: string;
  url: string;
  name: string;
  type: 'image' | 'video';
}

const SAMPLE_CURATED_IMAGES = [
  {
    label: 'Coastal Pavilion',
    url: '/images/feed_coastal_architecture_1797269531975.jpg',
  },
  {
    label: 'Tokyo Rain',
    url: '/images/feed_tokyo_rain_1797269532235.jpg',
  },
  {
    label: 'Cobalt Ceramics',
    url: '/images/feed_studio_ceramics_1797269532939.jpg',
  },
];

const createId = (prefix: string) => `${prefix}_${Date.now()}`;

export function CreatePostModal() {
  const open = useAppSelector((s) => s.ui.isCreatePostOpen);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const dispatch = useAppDispatch();
  const createMutation = useCreatePostMutation();
  const [previews, setPreviews] = useState<PreviewUpload[]>([]);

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

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const mapped = acceptedFiles.map((file, idx) => ({
      id: `${createId('up')}_${idx}`,
      url: URL.createObjectURL(file),
      name: file.name,
      type: file.type.startsWith('video/') ? ('video' as const) : ('image' as const),
    }));
    setPreviews((prev) => [...prev, ...mapped]);
  }, []);

  const {getRootProps, getInputProps, isDragActive} = useDropzone({
    onDrop,
    accept: {'image/*': [], 'video/*': []},
    maxFiles: 5,
  });

  const addSampleImage = (url: string, label: string) => {
    setPreviews((prev) => [
      ...prev,
      {id: createId('smp'), url, name: label, type: 'image'},
    ]);
  };

  const handleClose = () => {
    dispatch(setCreatePostOpen(false));
  };

  const onSubmit = async (values: CreatePostFormValues) => {
    const mediaList: PostMedia[] =
      previews.length > 0
        ? previews.map((p, idx) => ({
            id: `${createId('med')}_${idx}`,
            type: p.type,
            url: p.url,
            alt: values.caption.slice(0, 80),
            aspectRatio: '4:3',
          }))
        : [
            {
              id: createId('med_0'),
              type: 'image',
              url: '/images/feed_coastal_architecture_1797269531975.jpg',
              alt: values.caption.slice(0, 80),
              aspectRatio: '4:3',
            },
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
    setPreviews([]);
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create New Post"
      description="Upload photos or short clips with frontend preview before publishing."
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
            Drop images or video here, or click to browse
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Supports multi-image carousels (up to 5 files)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Quick add sample:
          </span>
          {SAMPLE_CURATED_IMAGES.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => addSampleImage(sample.url, sample.label)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-[#132038] cursor-pointer"
            >
              <ImagePlus className="h-3 w-3 text-blue-600 dark:text-cyan-400" />
              {sample.label}
            </button>
          ))}
        </div>

        {previews.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {previews.map((item) => (
              <div
                key={item.id}
                className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
              >
                {item.type === 'video' ? (
                  <video
                    src={item.url}
                    className="h-full w-full object-cover"
                    muted
                  />
                ) : (
                  <img
                    src={item.url}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() =>
                    setPreviews((prev) => prev.filter((p) => p.id !== item.id))
                  }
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
          <Button type="submit" disabled={isSubmitting}>
            Publish Post
          </Button>
        </div>
      </form>
    </Modal>
  );
}
