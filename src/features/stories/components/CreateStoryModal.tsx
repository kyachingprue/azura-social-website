'use client';

import {UploadCloud} from 'lucide-react';
import {useCallback, useState} from 'react';
import {useDropzone} from 'react-dropzone';
import {toast} from 'sonner';
import {Button} from '@/src/components/ui/Button';
import {Modal} from '@/src/components/ui/Modal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {createStory} from '@/src/store/slices/storiesSlice';
import {setCreateStoryOpen} from '@/src/store/slices/uiSlice';

export function CreateStoryModal() {
  const open = useAppSelector((s) => s.ui.isCreateStoryOpen);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const dispatch = useAppDispatch();
  const [caption, setCaption] = useState('');
  const [previewUrl, setPreviewUrl] = useState(
    '/images/feed_alpine_ridge_1797269532952.jpg'
  );

  const onDrop = useCallback((files: File[]) => {
    const file = files[0];
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    }
  }, []);

  const {getRootProps, getInputProps} = useDropzone({
    onDrop,
    accept: {'image/*': []},
    maxFiles: 1,
  });

  const handleClose = () => dispatch(setCreateStoryOpen(false));

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(
      createStory({
        id: `str_${Date.now()}`,
        authorId: currentUserId,
        mediaUrl: previewUrl,
        visualTheme: 'ocean',
        caption: caption.trim() || 'Shared a new studio moment',
        createdAt: new Date().toISOString(),
        durationMs: 5000,
        reactions: [],
      })
    );
    toast.success('Story published for 24 hours');
    setCaption('');
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create Story"
      description="Share a 24-hour visual update with your followers."
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handlePublish} className="space-y-4">
        <div
          {...getRootProps()}
          className="relative aspect-[9/12] max-h-64 w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer group"
        >
          <input {...getInputProps()} />
          <img
            src={previewUrl}
            alt="Story preview"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 text-white opacity-0 group-hover:opacity-100 transition-opacity">
            <UploadCloud className="h-6 w-6" />
            <span className="mt-1 text-xs font-medium">Click to replace image</span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Overlay Caption
          </label>
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Morning studio light..."
            className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit">Share Story</Button>
        </div>
      </form>
    </Modal>
  );
}
