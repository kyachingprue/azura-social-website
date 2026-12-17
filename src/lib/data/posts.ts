import {cacheLife, cacheTag} from 'next/cache';
import {prisma} from '@/src/lib/prisma';

export async function getCachedPosts() {
  'use cache';
  cacheLife('minutes');
  cacheTag('posts');

  return prisma.post.findMany({
    where: {status: 'PUBLISHED'},
    orderBy: {createdAt: 'desc'},
    take: 40,
    include: {
      author: {
        select: {
          id: true,
          name: true,
          username: true,
          image: true,
          coverImage: true,
          isVerified: true,
        },
      },
      media: {
        orderBy: {sortOrder: 'asc'},
        select: {
          id: true,
          type: true,
          url: true,
          alt: true,
          aspectRatio: true,
        },
      },
      _count: {
        select: {
          comments: true,
          likes: true,
        },
      },
    },
  });
}
