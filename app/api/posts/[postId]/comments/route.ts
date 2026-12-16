import {revalidateTag} from 'next/cache';
import {NextResponse} from 'next/server';
import {z} from 'zod';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';
import {getAccessiblePost} from '../access';

type RouteContext = {params: Promise<{postId: string}>};

const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(1000),
  parentId: z.string().cuid().optional(),
});

export async function POST(request: Request, context: RouteContext) {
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

  const parsed = createCommentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {error: 'Invalid comment data.', issues: parsed.error.flatten()},
      {status: 400}
    );
  }

  try {
    const {postId} = await context.params;
    const post = await getAccessiblePost(postId, session.user.id);
    if (!post) {
      return NextResponse.json({error: 'Post not found.'}, {status: 404});
    }

    if (parsed.data.parentId) {
      const parent = await prisma.comment.findFirst({
        where: {id: parsed.data.parentId, postId: post.id},
        select: {id: true},
      });
      if (!parent) {
        return NextResponse.json({error: 'Parent comment not found.'}, {status: 404});
      }
    }

    const comment = await prisma.$transaction(async (transaction) => {
      const createdComment = await transaction.comment.create({
        data: {
          postId: post.id,
          authorId: session.user.id,
          body: parsed.data.body,
          parentId: parsed.data.parentId,
        },
        select: {
          id: true,
          postId: true,
          authorId: true,
          parentId: true,
          body: true,
          createdAt: true,
        },
      });

      if (post.authorId !== session.user.id) {
        const excerpt = parsed.data.body.slice(0, 360);
        const commenterName = session.user.name?.slice(0, 80) || 'Someone';
        await transaction.notification.create({
          data: {
            recipientId: post.authorId,
            actorId: session.user.id,
            type: 'COMMENT',
            title: 'New comment on your post',
            description: `${commenterName} commented: "${excerpt}" (post ${post.id}).`,
            targetPath: `/?postId=${encodeURIComponent(post.id)}`,
          },
        });
      }

      return createdComment;
    });

    revalidateTag('posts', {expire: 0});
    return NextResponse.json({comment}, {status: 201});
  } catch (error) {
    console.error('Unable to add post comment.', error);
    return NextResponse.json(
      {error: 'Unable to add comment. Please try again.'},
      {status: 500}
    );
  }
}
