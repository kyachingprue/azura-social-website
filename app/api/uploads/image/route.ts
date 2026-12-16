import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const apiKey = process.env.IMGBB_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {error: 'Image uploads are not configured.'},
      {status: 503}
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {error: 'Image upload request is invalid.'},
      {status: 400}
    );
  }
  const file = formData.get('image');

  if (!(file instanceof File)) {
    return NextResponse.json({error: 'Choose an image to upload.'}, {status: 400});
  }
  if (!file.type.startsWith('image/')) {
    return NextResponse.json({error: 'Only image files are supported.'}, {status: 400});
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return NextResponse.json(
      {error: 'Image size must be 10 MB or less.'},
      {status: 413}
    );
  }

  const uploadData = new FormData();
  uploadData.set('image', file);

  let response: Response;
  let payload: {
    success?: boolean;
    data?: {url?: string; display_url?: string};
    error?: {message?: string};
  };

  try {
    response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        body: uploadData,
      }
    );
    payload = (await response.json()) as typeof payload;
  } catch {
    return NextResponse.json(
      {error: 'ImgBB is unavailable. Please try again.'},
      {status: 502}
    );
  }

  if (!response.ok || !payload.success || !payload.data?.url) {
    return NextResponse.json(
      {error: payload.error?.message ?? 'Image upload failed.'},
      {status: response.status >= 400 ? response.status : 502}
    );
  }

  return NextResponse.json({
    url: payload.data.url,
    displayUrl: payload.data.display_url ?? payload.data.url,
  });
}
