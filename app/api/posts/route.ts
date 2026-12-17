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
  const authorIds = [...new Set(posts.map((post) => post.author.id))];
  const [visibleAuthors, acceptedFollows] = await Promise.all([
    prisma.user.findMany({
    where: {
      id: {in: authorIds},
      OR: [
        {isPrivate: false},
        {id: session.user.id},
        {
          followers: {
            some: {followerId: session.user.id, status: 'ACCEPTED'},
          },
        },
      ],
    },
    select: {
      id: true,
      isPrivate: true,
    },
    }),
    prisma.follow.findMany({
      where: {
        followerId: session.user.id,
        followingId: {in: authorIds},
        status: 'ACCEPTED',
      },
      select: {followingId: true},
    }),
  ]);
  const visibleAuthorsById = new Map(
    visibleAuthors.map((author) => [author.id, author])
  );
  const acceptedFollowIds = new Set(
    acceptedFollows.map((follow) => follow.followingId)
  );
  const visiblePosts = posts.flatMap((post) => {
    const author = visibleAuthorsById.get(post.author.id);
    if (!author) return [];
    return [{
      ...post,
      author: {...post.author, isPrivate: author.isPrivate},
      canComment:
        post.author.id === session.user.id ||
        acceptedFollowIds.has(post.author.id),
    }];
  });
  const likedPosts = await prisma.postLike.findMany({
    where: {
      userId: session.user.id,
      postId: {in: visiblePosts.map((post) => post.id)},
    },
    select: {postId: true},
  });

  return NextResponse.json({
    posts: visiblePosts,
    likedPostIds: likedPosts.map((like) => like.postId),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {error: 'Request body must contain valid JSON.'},
      {status: 400}
    );
  }

  const result = createPostSchema.safeParse(body);
  if (!result.success) {
    return NextResponse.json(
      {error: 'Invalid post data.', issues: result.error.flatten()},
      {status: 400}
    );
  }

  let post;
  try {
    post = await prisma.post.create({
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
  } catch (error) {
    console.error('Unable to create post.', error);
    const details =
      process.env.NODE_ENV === 'development'
        ? error instanceof Error
          ? error.message
          : String(error)
        : undefined;
    return NextResponse.json(
      {
        error: 'Unable to publish post. Please try again.',
        ...(details ? {details} : {}),
      },
      {status: 500}
    );
  }

  revalidateTag('posts', {expire: 0});
  return NextResponse.json({post}, {status: 201});
}
