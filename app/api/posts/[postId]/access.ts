import {prisma} from '@/src/lib/prisma';

export async function getAccessiblePost(postId: string, userId: string) {
  const post = await prisma.post.findFirst({
    where: {id: postId, status: 'PUBLISHED'},
    select: {
      id: true,
      authorId: true,
      author: {select: {isPrivate: true}},
    },
  });

  if (!post) return null;
  if (!post.author.isPrivate || post.authorId === userId) {
    return {id: post.id, authorId: post.authorId};
  }

  const follow = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: userId,
        followingId: post.authorId,
      },
    },
    select: {status: true},
  });

  return follow?.status === 'ACCEPTED'
    ? {id: post.id, authorId: post.authorId}
    : null;
}
