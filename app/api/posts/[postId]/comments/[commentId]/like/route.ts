import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

type RouteContext = {
  params: Promise<{postId: string; commentId: string}>;
};

export async function POST(
  _request: Request,
  context: RouteContext
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const {postId, commentId} = await context.params;
  const comment = await prisma.comment.findFirst({
    where: {id: commentId, postId},
    select: {id: true, post: {select: {authorId: true}}},
  });
  if (!comment) {
    return NextResponse.json({error: 'Comment not found.'}, {status: 404});
  }
  if (comment.post.authorId !== session.user.id) {
    const follow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: session.user.id,
          followingId: comment.post.authorId,
        },
      },
      select: {status: true},
    });
    if (follow?.status !== 'ACCEPTED') {
      return NextResponse.json(
        {error: 'Only followers can like comments.'},
        {status: 403}
      );
    }
  }

  await prisma.commentLike.upsert({
    where: {
      userId_commentId: {userId: session.user.id, commentId},
    },
    create: {userId: session.user.id, commentId},
    update: {},
  });
  const likesCount = await prisma.commentLike.count({where: {commentId}});
  return NextResponse.json({liked: true, likesCount});
}

export async function DELETE(
  _request: Request,
  context: RouteContext
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }
  const {postId, commentId} = await context.params;
  const comment = await prisma.comment.findFirst({
    where: {id: commentId, postId},
    select: {id: true},
  });
  if (!comment) {
    return NextResponse.json({error: 'Comment not found.'}, {status: 404});
  }
  await prisma.commentLike.deleteMany({
    where: {userId: session.user.id, commentId},
  });
  const likesCount = await prisma.commentLike.count({where: {commentId}});
  return NextResponse.json({liked: false, likesCount});
}
