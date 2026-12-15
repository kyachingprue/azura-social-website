import {revalidateTag} from 'next/cache';
import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {getCachedPosts} from '@/src/lib/data/posts';
import {prisma} from '@/src/lib/prisma';
import {createPostSchema} from '@/src/lib/post-schemas';

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const posts = await getCachedPosts();
  return NextResponse.json({posts});
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const result = createPostSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      {error: 'Invalid post data.', issues: result.error.flatten()},
      {status: 400}
    );
  }

  const post = await prisma.post.create({
    data: {
      authorId: session.user.id,
      caption: result.data.caption,
      category: result.data.category,
      location: result.data.location,
      hashtags: result.data.hashtags,
      media: {
        create: result.data.media.map((media, sortOrder) => ({
          ...media,
          sortOrder,
        })),
      },
    },
    include: {
      author: {
        select: {id: true, name: true, username: true, image: true},
      },
      media: true,
    },
  });

  revalidateTag('posts', 'max');
  return NextResponse.json({post}, {status: 201});
}
