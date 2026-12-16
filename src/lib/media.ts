import {readJsonResponse} from '@/src/lib/http';

export async function uploadImage(file: File) {
  const formData = new FormData();
  formData.set('image', file);

  const response = await fetch('/api/uploads/image', {
    method: 'POST',
    body: formData,
  });
  const payload = await readJsonResponse<{
    url?: string;
    error?: string;
  }>(response, 'Image upload');

  if (!response.ok || !payload.url) {
    throw new Error(payload.error ?? 'Image upload failed.');
  }

  return payload.url;
}

export function toGoogleDriveVideoUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.hostname !== 'drive.google.com') return null;

  const fileMatch = url.pathname.match(/^\/file\/d\/([^/]+)/);
  const id = fileMatch?.[1] ?? url.searchParams.get('id');
  if (!id) return null;

  return `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`;
}

export function isGoogleDriveVideoUrl(value: string) {
  return value.startsWith('https://drive.google.com/file/d/') &&
    value.endsWith('/preview');
}
