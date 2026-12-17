import {NextResponse} from 'next/server';
import {revalidateTag} from 'next/cache';
import {z} from 'zod';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_.]+$/)
    .optional(),
  image: z.url().nullable().optional(),
  coverImage: z.url().nullable().optional(),
  bio: z.string().trim().max(300).optional(),
  location: z.string().trim().max(80).optional(),
  website: z.string().trim().max(120).optional(),
  isPrivate: z.boolean().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const user = await prisma.user.findUnique({
    where: {id: session.user.id},
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      image: true,
      coverImage: true,
      role: true,
      status: true,
      bio: true,
      location: true,
      website: true,
      isVerified: true,
      isPrivate: true,
      createdAt: true,
      following: {
        where: {status: 'ACCEPTED'},
        select: {followingId: true},
      },
      _count: {
        select: {
          followers: {where: {status: 'ACCEPTED'}},
          following: {where: {status: 'ACCEPTED'}},
          posts: true,
        },
      },
    },
  });

  if (!user) {
    return NextResponse.json({error: 'User not found.'}, {status: 404});
  }

  return NextResponse.json({user});
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const result = profileUpdateSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      {error: 'Invalid profile data.', issues: result.error.flatten()},
      {status: 400}
    );
  }

  try {
    const user = await prisma.user.update({
      where: {id: session.user.id},
      data: result.data,
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        image: true,
        coverImage: true,
        role: true,
        status: true,
        bio: true,
        location: true,
        website: true,
        isVerified: true,
        isPrivate: true,
        createdAt: true,
        _count: {
          select: {
            followers: true,
            following: true,
            posts: true,
          },
        },
      },
    });

    revalidateTag('posts', {expire: 0});
    return NextResponse.json({user});
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      return NextResponse.json(
        {error: 'That username is already in use.'},
        {status: 409}
      );
    }
    console.error('Unable to update user profile.', error);
    return NextResponse.json(
      {error: 'Unable to save your profile right now.'},
      {status: 500}
    );
  }
}
