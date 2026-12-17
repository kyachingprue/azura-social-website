import {NextResponse} from 'next/server';
import {z} from 'zod';
import {auth} from '@/src/lib/auth';
import {prisma} from '@/src/lib/prisma';

const updateSchema = z
  .object({
    notificationId: z.string().cuid().optional(),
    markAllRead: z.boolean().optional(),
  })
  .refine((value) => Boolean(value.notificationId) !== Boolean(value.markAllRead), {
    message: 'Choose one notification or mark all notifications as read.',
  });

const createActivitySchema = z.object({
  type: z.literal('FOLLOW'),
  targetName: z.string().trim().min(1).max(80),
  targetPath: z.string().trim().startsWith('/').max(240),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const notifications = await prisma.notification.findMany({
    where: {recipientId: session.user.id},
    orderBy: {createdAt: 'desc'},
    take: 100,
    include: {
      actor: {
        select: {id: true, name: true, username: true, image: true},
      },
      relatedFollow: {
        select: {id: true, status: true},
      },
    },
  });
  return NextResponse.json({
    notifications: notifications.map((notification) => ({
      ...notification,
      type: notification.type.toLowerCase(),
    })),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const result = createActivitySchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      {error: 'Invalid activity details.', issues: result.error.flatten()},
      {status: 400}
    );
  }

  const notification = await prisma.notification.create({
    data: {
      recipientId: session.user.id,
      actorId: session.user.id,
      type: result.data.type,
      title: `You started following ${result.data.targetName}`,
      description: 'Their latest visual posts will appear in your Following feed.',
      targetPath: result.data.targetPath,
      isRead: true,
    },
  });

  return NextResponse.json({notification}, {status: 201});
}

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const result = updateSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json(
      {error: 'Invalid notification update.', issues: result.error.flatten()},
      {status: 400}
    );
  }

  if (result.data.markAllRead) {
    await prisma.notification.updateMany({
      where: {recipientId: session.user.id, isRead: false},
      data: {isRead: true},
    });
  } else if (result.data.notificationId) {
    const updated = await prisma.notification.updateMany({
      where: {
        id: result.data.notificationId,
        recipientId: session.user.id,
      },
      data: {isRead: true},
    });
    if (updated.count === 0) {
      return NextResponse.json({error: 'Notification not found.'}, {status: 404});
    }
  }

  return NextResponse.json({success: true});
}
