'use client';

import {useSession} from 'next-auth/react';
import {useEffect} from 'react';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {
  addUsers,
  failSessionHydration,
  hydrateBasicSession,
  hydrateSession,
  startSessionHydration,
} from '@/src/store/slices/authSlice';
import {hydratePosts, setLikedPostIds} from '@/src/store/slices/feedSlice';
import {
  AccountStatus,
  type PostItem,
  UserRole,
  type UserProfile,
} from '@/src/types';

interface DatabaseUser {
  id: string;
  name: string | null;
  username: string | null;
  email: string | null;
  image: string | null;
  coverImage: string | null;
  role: 'NORMAL_USER' | 'BUSINESS_ACCOUNT' | 'MODERATOR' | 'ADMIN';
  status: 'ACTIVE' | 'PENDING' | 'SUSPENDED' | 'BANNED';
  bio: string | null;
  location: string | null;
  website: string | null;
  isVerified: boolean;
  isPrivate: boolean;
  createdAt: string;
  following: Array<{followingId: string}>;
  _count: {
    followers: number;
    following: number;
    posts: number;
  };
}

interface DatabasePost {
  id: string;
  authorId: string;
  caption: string;
  category: string;
  hashtags: string[];
  location: string | null;
  status: 'PUBLISHED' | 'SCHEDULED' | 'DRAFT' | 'REMOVED';
  scheduledFor: string | null;
  createdAt: string;
  canComment?: boolean;
  author: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
    coverImage: string | null;
    isVerified: boolean;
    isPrivate: boolean;
  };
  media: Array<{
    id: string;
    type: string;
    url: string;
    alt: string;
    aspectRatio: string | null;
  }>;
  _count: {
    comments: number;
    likes: number;
  };
}

const roleMap: Record<DatabaseUser['role'], UserRole> = {
  NORMAL_USER: UserRole.NORMAL_USER,
  BUSINESS_ACCOUNT: UserRole.BUSINESS_ACCOUNT,
  MODERATOR: UserRole.MODERATOR,
  ADMIN: UserRole.ADMIN,
};

const statusMap: Record<DatabaseUser['status'], AccountStatus> = {
  ACTIVE: 'active',
  PENDING: 'pending',
  SUSPENDED: 'suspended',
  BANNED: 'banned',
};

function toUserProfile(user: DatabaseUser): UserProfile {
  return {
    id: user.id,
    username: user.username ?? 'user',
    displayName: user.name ?? user.username ?? 'User',
    email: user.email ?? '',
    role: roleMap[user.role],
    avatarUrl: user.image ?? undefined,
    coverUrl: user.coverImage ?? undefined,
    bio: user.bio ?? '',
    location: user.location ?? undefined,
    website: user.website ?? undefined,
    isVerified: user.isVerified,
    isPrivate: user.isPrivate,
    status: statusMap[user.status],
    followersCount: user._count.followers,
    followingCount: user._count.following,
    postsCount: user._count.posts,
    joinedAt: user.createdAt,
  };
}

function toPostItem(post: DatabasePost): PostItem {
  return {
    id: post.id,
    authorId: post.authorId,
    caption: post.caption,
    category: post.category as PostItem['category'],
    hashtags: post.hashtags,
    location: post.location ?? undefined,
    media: post.media.map((media) => ({
      id: media.id,
      type: media.type === 'video' ? 'video' : 'image',
      url: media.url,
      alt: media.alt,
      aspectRatio: media.aspectRatio as PostItem['media'][number]['aspectRatio'],
    })),
    likesCount: post._count.likes,
    commentsCount: post._count.comments,
    sharesCount: 0,
    impressionsCount: 0,
    createdAt: post.createdAt,
    status: post.status.toLowerCase() as PostItem['status'],
    scheduledFor: post.scheduledFor ?? undefined,
    canComment: post.canComment ?? false,
  };
}

function toAuthorProfile(user: DatabasePost['author']): UserProfile {
  return {
    id: user.id,
    username: user.username ?? 'user',
    displayName: user.name ?? user.username ?? 'User',
    email: '',
    role: UserRole.NORMAL_USER,
    avatarUrl: user.image ?? undefined,
    coverUrl: user.coverImage ?? undefined,
    bio: '',
    isVerified: user.isVerified,
    isPrivate: user.isPrivate,
    status: 'active',
    followersCount: 0,
    followingCount: 0,
    postsCount: 0,
    joinedAt: '',
  };
}

function toBasicProfile(
  sessionUser: {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    role: UserRole;
  }
): UserProfile {
  const username =
    sessionUser.email?.split('@')[0]?.replace(/[^a-z0-9_.]/gi, '') ||
    sessionUser.name?.toLowerCase().replace(/[^a-z0-9_.]/gi, '') ||
    'user';

  return {
    id: sessionUser.id,
    username,
    displayName: sessionUser.name ?? username,
    email: sessionUser.email ?? '',
    role: sessionUser.role,
    avatarUrl: sessionUser.image ?? undefined,
    bio: '',
    isVerified: false,
    isPrivate: false,
    status: 'active',
    followersCount: 0,
    followingCount: 0,
    postsCount: 0,
    joinedAt: '',
  };
}

export function SessionSync() {
  const {data: session, status} = useSession();
  const dispatch = useAppDispatch();
  const followingIds = useAppSelector((state) => state.auth.followingIds);

  useEffect(() => {
    if (status !== 'authenticated' || !session?.user) return;

    const basicProfile = toBasicProfile(session.user);
    dispatch(startSessionHydration());
    dispatch(
      hydrateBasicSession({
        user: basicProfile,
        role: basicProfile.role,
      })
    );

    const loadUser = async () => {
      const response = await fetch('/api/users/me');
      if (!response.ok) throw new Error('Unable to load your profile.');
      const {user} = (await response.json()) as {user: DatabaseUser};
      const profile = toUserProfile(user);

      dispatch(
        hydrateSession({
          user: profile,
          users: [profile],
          role: profile.role,
          followingIds: user.following.map((follow) => follow.followingId),
        })
      );
    };

    void loadUser().catch((error) => {
      console.error('Unable to load authenticated user data.', error);
      dispatch(failSessionHydration());
    });
  }, [dispatch, session, status]);

  useEffect(() => {
    if (status !== 'authenticated' || !session?.user) return;

    const loadPosts = async () => {
      const response = await fetch('/api/posts');
      if (!response.ok) throw new Error('Unable to load posts.');
      const {posts, likedPostIds} = (await response.json()) as {
        posts: DatabasePost[];
        likedPostIds: string[];
      };

      const authors = posts
        .map((post) => post.author)
        .filter(
          (author, index, allAuthors) =>
            allAuthors.findIndex((item) => item.id === author.id) === index
        )
        .map(toAuthorProfile);

      dispatch(addUsers(authors));
      dispatch(hydratePosts(posts.map(toPostItem)));
      dispatch(setLikedPostIds(likedPostIds));
    };

    void loadPosts().catch((error) => {
      console.error('Unable to load authenticated posts.', error);
    });
  }, [dispatch, followingIds, session, status]);

  return null;
}
