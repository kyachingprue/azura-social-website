import {revalidateTag} from 'next/cache';
import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';
import {getAccessiblePost} from '../access';

type RouteContext = {params: Promise<{postId: string}>};

async function getLikeContext(context: RouteContext) {
  const session = await auth();
  if (!session?.user) {
    return {response: NextResponse.json({error: 'Unauthorized.'}, {status: 401})};
  }

  const {postId} = await context.params;
  const post = await getAccessiblePost(postId, session.user.id);
  if (!post) {
    return {response: NextResponse.json({error: 'Post not found.'}, {status: 404})};
  }

  return {
    post,
    userId: session.user.id,
    userName: session.user.name?.slice(0, 80) || 'Someone',
  };
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const result = await getLikeContext(context);
    if ('response' in result) return result.response;

    await prisma.$transaction(async (transaction) => {
      const created = await transaction.postLike.createMany({
        data: {postId: result.post.id, userId: result.userId},
        skipDuplicates: true,
      });

      if (created.count > 0 && result.post.authorId !== result.userId) {
        await transaction.notification.create({
          data: {
            recipientId: result.post.authorId,
            actorId: result.userId,
            type: 'LIKE',
            title: 'New like on your post',
            description: `${result.userName} liked post ${result.post.id}.`,
            targetPath: `/?postId=${encodeURIComponent(result.post.id)}`,
          },
        });
      }
    });

    revalidateTag('posts', {expire: 0});
    return NextResponse.json({liked: true});
  } catch (error) {
    console.error('Unable to like post.', error);
    return NextResponse.json(
      {error: 'Unable to update post like status.'},
      {status: 500}
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const result = await getLikeContext(context);
    if ('response' in result) return result.response;

    const deleted = await prisma.postLike.deleteMany({
      where: {postId: result.post.id, userId: result.userId},
    });
    if (deleted.count > 0) revalidateTag('posts', {expire: 0});

    return NextResponse.json({liked: false});
  } catch (error) {
    console.error('Unable to unlike post.', error);
    return NextResponse.json(
      {error: 'Unable to update post like status.'},
      {status: 500}
    );
  }
}
