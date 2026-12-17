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

const commentAuthorSelect = {
  id: true,
  name: true,
  username: true,
  image: true,
} as const;

interface LoadedComment {
  id: string;
  postId: string;
  authorId: string;
  parentId: string | null;
  body: string;
  createdAt: Date;
  author: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
  };
  likes: Array<{userId: string}>;
  _count: {likes: number};
}

interface LoadedCommentTreeItem extends LoadedComment {
  replies: LoadedCommentTreeItem[];
}

export async function GET(
  _request: Request,
  context: RouteContext
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  try {
    const {postId} = await context.params;
    const post = await getAccessiblePost(postId, session.user.id);
    if (!post) {
      return NextResponse.json({error: 'Post not found.'}, {status: 404});
    }

    const comments = await prisma.comment.findMany({
      where: {postId: post.id},
      orderBy: {createdAt: 'asc'},
      select: {
        id: true,
        postId: true,
        authorId: true,
        parentId: true,
        body: true,
        createdAt: true,
        author: {select: commentAuthorSelect},
        likes: {
          where: {userId: session.user.id},
          select: {userId: true},
        },
        _count: {select: {likes: true}},
      },
    });

    const mapComment = (comment: LoadedComment) => ({
      id: comment.id,
      postId: comment.postId,
      authorId: comment.authorId,
      parentId: comment.parentId ?? undefined,
      body: comment.body,
      createdAt: comment.createdAt,
      likesCount: comment._count.likes,
      isLiked: comment.likes.length > 0,
      author: {
        id: comment.author.id,
        displayName: comment.author.name?.trim() || comment.author.username || 'Azura member',
        username: comment.author.username || 'user',
        avatarUrl: comment.author.image ?? undefined,
      },
    });
    type CommentResponse = ReturnType<typeof mapComment> & {
      replies: CommentResponse[];
    };

    const commentItems = new Map(
      comments.map((comment) => [comment.id, mapComment(comment)])
    );
    const roots: LoadedCommentTreeItem[] = [];
    const commentMap = new Map<string, LoadedCommentTreeItem>();

    for (const comment of comments) {
      const item = {
        ...comment,
        replies: [],
      } as LoadedCommentTreeItem;
      commentMap.set(comment.id, item);
    }
    for (const comment of comments) {
      const item = commentMap.get(comment.id)!;
      if (comment.parentId) {
        commentMap.get(comment.parentId)?.replies.push(item);
      } else {
        roots.push(item);
      }
    }

    const mapTree = (comment: LoadedCommentTreeItem): CommentResponse => ({
      ...commentItems.get(comment.id)!,
      replies: comment.replies.map(mapTree),
    });

    return NextResponse.json({comments: roots.map(mapTree)});
  } catch (error) {
    console.error('Unable to load post comments.', error);
    return NextResponse.json(
      {error: 'Unable to load comments. Please try again.'},
      {status: 500}
    );
  }
}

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

    if (post.authorId !== session.user.id) {
      const follow = await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: session.user.id,
            followingId: post.authorId,
          },
        },
        select: {status: true},
      });
      if (follow?.status !== 'ACCEPTED') {
        return NextResponse.json(
          {error: 'Only followers can comment on this post.'},
          {status: 403}
        );
      }
    }

    let parentAuthorId: string | undefined;
    if (parsed.data.parentId) {
      const parent = await prisma.comment.findFirst({
        where: {id: parsed.data.parentId, postId: post.id},
        select: {authorId: true},
      });
      if (!parent) {
        return NextResponse.json({error: 'Parent comment not found.'}, {status: 404});
      }
      parentAuthorId = parent.authorId;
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
          author: {select: commentAuthorSelect},
        },
      });

      const recipientId = parentAuthorId ?? post.authorId;
      if (recipientId !== session.user.id) {
        const excerpt = parsed.data.body.slice(0, 360);
        const commenterName = session.user.name?.slice(0, 80) || 'Someone';
        await transaction.notification.create({
          data: {
            recipientId,
            actorId: session.user.id,
            type: 'COMMENT',
            title: parentAuthorId
              ? 'New reply to your comment'
              : 'New comment on your post',
            description: parentAuthorId
              ? `${commenterName} replied: "${excerpt}" (post ${post.id}).`
              : `${commenterName} commented: "${excerpt}" (post ${post.id}).`,
            targetPath: `/?postId=${encodeURIComponent(post.id)}`,
          },
        });
      }

      return createdComment;
    });

    revalidateTag('posts', {expire: 0});
    return NextResponse.json({
      comment: {
        ...comment,
        author: {
          id: comment.author.id,
          displayName:
            comment.author.name?.trim() || comment.author.username || 'Azura member',
          username: comment.author.username || 'user',
          avatarUrl: comment.author.image ?? undefined,
        },
      },
    }, {status: 201});
  } catch (error) {
    console.error('Unable to add post comment.', error);
    return NextResponse.json(
      {error: 'Unable to add comment. Please try again.'},
      {status: 500}
    );
  }
}
