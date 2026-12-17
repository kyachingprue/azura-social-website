'use client';

import {zodResolver} from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  Camera,
  Check,
  Film,
  GraduationCap,
  Grid,
  Link as LinkIcon,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Settings,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Tag,
  Trash2,
  UploadCloud,
  User as UserIcon,
  UserCheck,
  UserMinus,
  UserPlus,
  Play,
} from 'lucide-react';
import {type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useDropzone} from 'react-dropzone';
import {useForm, useWatch} from 'react-hook-form';
import {useSession} from 'next-auth/react';
import {Link, useNavigate, useParams} from 'react-router-dom';
import {toast} from 'sonner';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {Button} from '@/src/components/ui/Button';
import {EmptyState} from '@/src/components/ui/EmptyState';
import {ImageViewer, type ViewableImage} from '@/src/components/ui/ImageViewer';
import {Modal} from '@/src/components/ui/Modal';
import {PostCard} from '@/src/features/feed/components/PostCard';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useFollowUser} from '@/src/hooks/useFollowUser';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {cn} from '@/src/lib/cn';
import {isGoogleDriveVideoUrl, uploadImage} from '@/src/lib/media';
import {type EditProfileFormValues, editProfileSchema} from '@/src/schemas';
import {
  addUsers,
  blockUser,
  unblockUser,
  updateCurrentProfile,
} from '@/src/store/slices/authSlice';
import {
  type AccountStatus,
  type UserProfile,
  UserRole,
} from '@/src/types';
import {formatCompactNumber} from '@/src/utils/format';

type ProfileTab = 'posts' | 'photos' | 'reels' | 'tagged' | 'saved';

interface ConnectionPerson {
  id: string;
  displayName: string;
  username: string;
  avatarUrl?: string;
  role: UserRole;
  isVerified: boolean;
}

interface ConnectionResponsePerson {
  id: string;
  name: string | null;
  username: string | null;
  image: string | null;
  role: string;
  isVerified: boolean;
}

interface ProfileResponseUser {
  id: string;
  name: string | null;
  username: string | null;
  email: string | null;
  image: string | null;
  coverImage: string | null;
  role: string;
  status: string;
  bio: string | null;
  location: string | null;
  website: string | null;
  isVerified: boolean;
  isPrivate: boolean;
  createdAt: string;
  _count: {
    followers: number;
    following: number;
    posts: number;
  };
}

const GENDER_OPTIONS = [
  'Prefer not to say',
  'Female',
  'Male',
  'Non-binary',
  'Other',
];

function toConnectionPerson(person: ConnectionResponsePerson): ConnectionPerson {
  const roleMap: Record<string, UserRole> = {
    NORMAL_USER: UserRole.NORMAL_USER,
    BUSINESS_ACCOUNT: UserRole.BUSINESS_ACCOUNT,
    MODERATOR: UserRole.MODERATOR,
    ADMIN: UserRole.ADMIN,
  };
  return {
    id: person.id,
    displayName: person.name?.trim() || person.username || 'Azura member',
    username: person.username || 'user',
    avatarUrl: person.image ?? undefined,
    role: roleMap[person.role] ?? UserRole.NORMAL_USER,
    isVerified: person.isVerified,
  };
}

function toProfileUser(user: ProfileResponseUser): UserProfile {
  const roleMap: Record<string, UserRole> = {
    NORMAL_USER: UserRole.NORMAL_USER,
    BUSINESS_ACCOUNT: UserRole.BUSINESS_ACCOUNT,
    MODERATOR: UserRole.MODERATOR,
    ADMIN: UserRole.ADMIN,
  };
  const statusMap: Record<string, AccountStatus> = {
    ACTIVE: 'active',
    PENDING: 'pending',
    SUSPENDED: 'suspended',
    BANNED: 'banned',
  };
  return {
    id: user.id,
    username: user.username || 'user',
    displayName: user.name?.trim() || user.username || 'Azura member',
    email: user.email || '',
    role: roleMap[user.role] ?? UserRole.NORMAL_USER,
    avatarUrl: user.image ?? undefined,
    coverUrl: user.coverImage ?? undefined,
    bio: user.bio || '',
    location: user.location ?? undefined,
    website: user.website ?? undefined,
    isVerified: user.isVerified,
    isPrivate: user.isPrivate,
    status: statusMap[user.status] ?? 'active',
    followersCount: user._count.followers,
    followingCount: user._count.following,
    postsCount: user._count.posts,
    joinedAt: user.createdAt,
  };
}

function validateProfileImage(file: File) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select an image file (JPG, PNG, WEBP).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image size must be 10 MB or less.');
  }
}

function normalizeWebsiteHref(url: string): string {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function ProfilePage() {
  const {status: sessionStatus} = useSession();
  const {userId: routeUserId} = useParams<{userId?: string}>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const followUser = useFollowUser();

  const users = useAppSelector((s) => s.auth.users);
  const hydrationStatus = useAppSelector((s) => s.auth.hydrationStatus);
  const currentUserId = useAppSelector((s) => s.auth.currentUserId);
  const followingIds = useAppSelector((s) => s.auth.followingIds);
  const followingGraph = useAppSelector((s) => s.auth.followingGraph);
  const blockedUserIds = useAppSelector((s) => s.auth.blockedUserIds);
  const posts = useAppSelector((s) => s.feed.posts);
  const savedPostIds = useAppSelector((s) => s.feed.savedPostIds);

  const resolvedUser = routeUserId
    ? users.find((u) => u.id === routeUserId || u.username === routeUserId)
    : users.find((u) => u.id === currentUserId) || users[0];

  const user = resolvedUser;
  const profileUserId = user?.id;
  const isOwnProfile = Boolean(user && user.id === currentUserId);

  useDocumentMeta(
    user ? `${user.displayName} (@${user.username})` : 'Profile Not Found',
    user?.bio || 'Explore user profile, connections, and published visual stories.'
  );

  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');
  const [editOpen, setEditOpen] = useState(false);
  const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null);
  const [imageViewer, setImageViewer] = useState<{
    images: ViewableImage[];
    activeIndex: number;
  } | null>(null);
  const [selectedProfileVideo, setSelectedProfileVideo] = useState<{
    url: string;
    alt: string;
  } | null>(null);
  const [hoverFollowBtn, setHoverFollowBtn] = useState(false);
  const [pendingFollowIds, setPendingFollowIds] = useState<string[]>([]);
  const [profileConnections, setProfileConnections] = useState<{
    userId: string;
    followers: ConnectionPerson[];
    following: ConnectionPerson[];
  }>({userId: '', followers: [], following: []});
  const [profileLoadStatus, setProfileLoadStatus] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >('idle');

  useEffect(() => {
    if (!routeUserId) return;
    const cachedUser = users.find(
      (candidate) =>
        candidate.id === routeUserId || candidate.username === routeUserId
    );
    if (cachedUser) return;

    let cancelled = false;
    const loadProfile = async () => {
      setProfileLoadStatus('loading');
      try {
        const response = await fetch(
          `/api/users/${encodeURIComponent(routeUserId)}`,
          {cache: 'no-store'}
        );
        if (!response.ok) {
          throw new Error('Unable to load this profile.');
        }
        const data = (await response.json()) as {user: ProfileResponseUser};
        if (cancelled) return;
        dispatch(addUsers([toProfileUser(data.user)]));
        setProfileLoadStatus('ready');
      } catch (error) {
        console.error('Unable to load profile.', error);
        if (!cancelled) {
          setProfileLoadStatus('error');
          toast.error('Unable to load this profile.');
        }
      }
    };
    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [dispatch, routeUserId, users]);

  useEffect(() => {
    void fetch('/api/follows/requests/sent', {cache: 'no-store'})
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as {
          requests: Array<{followingId: string}>;
        };
        setPendingFollowIds(data.requests.map((request) => request.followingId));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!profileUserId) return;
    let cancelled = false;
    const loadConnections = async () => {
      const [followersResponse, followingResponse] = await Promise.all([
        fetch(
          `/api/follows/followers?userId=${encodeURIComponent(profileUserId)}&pageSize=50`,
          {cache: 'no-store'}
        ),
        fetch(
          `/api/follows/following?userId=${encodeURIComponent(profileUserId)}&pageSize=50`,
          {cache: 'no-store'}
        ),
      ]);
      if (!followersResponse.ok || !followingResponse.ok) {
        throw new Error('Unable to load profile connections.');
      }
      const followersData = (await followersResponse.json()) as {
        items: ConnectionResponsePerson[];
      };
      const followingData = (await followingResponse.json()) as {
        accepted: ConnectionResponsePerson[];
      };
      if (cancelled) return;
      setProfileConnections({
        userId: profileUserId,
        followers: followersData.items.map(toConnectionPerson),
        following: followingData.accepted.map(toConnectionPerson),
      });
    };
    void loadConnections().catch((error) => {
      console.error('Unable to load profile connections.', error);
      if (!cancelled) {
        toast.error('Unable to load profile followers and following.');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [profileUserId]);

  const [draftAvatarUrl, setDraftAvatarUrl] = useState<string | undefined>(user?.avatarUrl);
  const [draftCoverUrl, setDraftCoverUrl] = useState<string | undefined>(user?.coverUrl);
  const [uploadingImage, setUploadingImage] = useState(false);

  const quickCoverInputRef = useRef<HTMLInputElement>(null);
  const quickAvatarInputRef = useRef<HTMLInputElement>(null);
  const modalAvatarInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: {errors, isSubmitting},
  } = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      displayName: user?.displayName || '',
      username: user?.username || '',
      bio: user?.bio || '',
      work: user?.work || '',
      companyName: user?.companyName || '',
      address: user?.address || '',
      location: user?.location || '',
      school: user?.school || '',
      college: user?.college || '',
      university: user?.university || '',
      gender: user?.gender || 'Prefer not to say',
      website: user?.website || '',
    },
  });

  const openEditModal = () => {
    if (!user) return;
    reset({
      displayName: user.displayName,
      username: user.username,
      bio: user.bio,
      work: user.work || '',
      companyName: user.companyName || '',
      address: user.address || '',
      location: user.location || '',
      school: user.school || '',
      college: user.college || '',
      university: user.university || '',
      gender: user.gender || 'Prefer not to say',
      website: user.website || '',
    });
    setDraftAvatarUrl(user.avatarUrl);
    setDraftCoverUrl(user.coverUrl);
    setEditOpen(true);
  };

  const bioValue = useWatch({control, name: 'bio'}) || '';

  const onDropCover = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    try {
      validateProfileImage(file);
      setUploadingImage(true);
      setDraftCoverUrl(await uploadImage(file));
      toast.success('Cover photo uploaded');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid cover image');
    } finally {
      setUploadingImage(false);
    }
  }, []);

  const {
    getRootProps: getCoverRootProps,
    getInputProps: getCoverInputProps,
    isDragActive: isCoverDragActive,
  } = useDropzone({
    onDrop: onDropCover,
    accept: {'image/*': []},
    maxFiles: 1,
    multiple: false,
  });

  const userFollowersList = useMemo(
    () =>
      profileConnections.userId === profileUserId
        ? profileConnections.followers
        : [],
    [profileConnections, profileUserId]
  );
  const userFollowingList = useMemo(
    () =>
      profileConnections.userId === profileUserId
        ? profileConnections.following
        : [],
    [profileConnections, profileUserId]
  );

  const mutualConnections = useMemo(() => {
    if (!user || isOwnProfile) return [];
    return userFollowersList.filter(
      (person) => person.id !== currentUserId && followingIds.includes(person.id)
    );
  }, [user, isOwnProfile, userFollowersList, currentUserId, followingIds]);

  if (
    sessionStatus === 'loading' ||
    hydrationStatus === 'idle' ||
    hydrationStatus === 'loading' ||
    (!user && profileLoadStatus !== 'error')
  ) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="animate-pulse space-y-4">
          <div className="h-56 rounded-2xl bg-slate-200 dark:bg-slate-800" />
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (hydrationStatus === 'error' || profileLoadStatus === 'error') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          icon={UserIcon}
          title="Unable to load profile"
          description="Your account data could not be loaded. Refresh the page and try again."
          action={
            <Button onClick={() => window.location.reload()}>
              Reload page
            </Button>
          }
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          icon={UserIcon}
          title="User profile not found"
          description="This account ID or handle does not exist or may have been removed."
          action={
            <Button onClick={() => navigate('/')}>
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>
          }
        />
      </div>
    );
  }

  const isFollowing = followingIds.includes(user.id);
  const isFollowPending = pendingFollowIds.includes(user.id);
  const followsYou =
    !isOwnProfile &&
    userFollowingList.some((person) => person.id === currentUserId);
  const isMutual = isFollowing && followsYou;
  const isBlocked = !isOwnProfile && blockedUserIds.includes(user.id);
  const isPrivateLocked = user.isPrivate && !isOwnProfile && !isFollowing;

  const userPosts = posts.filter((p) => p.authorId === user.id && p.status === 'published');
  const userVideoPosts = userPosts.filter((post) =>
    post.media.some((media) => media.type === 'video' && media.url)
  );
  const profileVideos = userVideoPosts.flatMap((post) =>
    post.media.flatMap((media) =>
      media.type === 'video' && media.url
        ? [{id: `${post.id}:${media.id}`, url: media.url, alt: media.alt}]
        : []
    )
  );
  const profilePhotos = userPosts.flatMap((post) =>
    post.media.flatMap((media) =>
      media.type === 'image' && media.url
        ? [{id: `${post.id}:${media.id}`, url: media.url, alt: media.alt}]
        : []
    )
  );
  const savedPosts = isOwnProfile ? posts.filter((p) => savedPostIds.includes(p.id)) : [];
  const taggedPosts = posts
    .filter((p) => p.authorId !== user.id && p.status === 'published')
    .slice(0, 2);

  const handleToggleFollow = async (targetId: string, targetName: string) => {
    const currentlyFollowing = followingIds.includes(targetId);
    const isPending = pendingFollowIds.includes(targetId);
    const shouldFollow = !currentlyFollowing && !isPending;
    if (!(await followUser(targetId, shouldFollow, targetName))) return;
    if (isPending) {
      setPendingFollowIds((current) => current.filter((id) => id !== targetId));
    } else if (shouldFollow) {
      setPendingFollowIds((current) => [...current, targetId]);
    }
  };

  const handleMessageUser = async () => {
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({participantIds: [user.id]}),
      });
      const data = (await response.json()) as {
        conversationId?: string;
        error?: string;
      };
      if (!response.ok || !data.conversationId) {
        throw new Error(data.error || 'Unable to start a conversation.');
      }
      navigate(`/messages?conversationId=${encodeURIComponent(data.conversationId)}`);
    } catch (error) {
      console.error('Unable to start a direct conversation.', error);
      toast.error(
        error instanceof Error ? error.message : 'Unable to start a conversation.'
      );
    }
  };

  const handleToggleBlock = () => {
    if (isBlocked) {
      dispatch(unblockUser(user.id));
      toast.success(`Unblocked @${user.username}`);
    } else {
      dispatch(blockUser(user.id));
      toast.info(`Blocked @${user.username}`);
    }
  };

  const handleQuickCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateProfileImage(file);
      setUploadingImage(true);
      const url = await uploadImage(file);
      const response = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({coverImage: url}),
      });
      const payload = (await response.json()) as {error?: string};
      if (!response.ok) {
        throw new Error(payload.error ?? 'Unable to save cover photo.');
      }
      dispatch(
        updateCurrentProfile({
          displayName: user.displayName,
          username: user.username,
          bio: user.bio,
          location: user.location,
          website: user.website,
          coverUrl: url,
        })
      );
      toast.success('Cover photo updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload cover photo');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleQuickAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateProfileImage(file);
      setUploadingImage(true);
      const url = await uploadImage(file);
      const response = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({image: url}),
      });
      const payload = (await response.json()) as {error?: string};
      if (!response.ok) {
        throw new Error(payload.error ?? 'Unable to save profile photo.');
      }
      dispatch(
        updateCurrentProfile({
          displayName: user.displayName,
          username: user.username,
          bio: user.bio,
          location: user.location,
          website: user.website,
          avatarUrl: url,
        })
      );
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload profile photo');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleModalAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateProfileImage(file);
      setUploadingImage(true);
      setDraftAvatarUrl(await uploadImage(file));
      toast.success('Profile photo uploaded');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load profile photo');
    } finally {
      setUploadingImage(false);
    }
  };

  const onSaveProfile = async (values: EditProfileFormValues) => {
    setUploadingImage(true);
    try {
      const response = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: values.displayName.trim(),
          username: values.username.trim(),
          bio: values.bio.trim(),
          location: values.location?.trim() || undefined,
          website: values.website?.trim() || undefined,
          image: draftAvatarUrl ?? null,
          coverImage: draftCoverUrl ?? null,
        }),
      });
      const payload = (await response.json()) as {error?: string};
      if (!response.ok) throw new Error(payload.error ?? 'Unable to save profile.');

      dispatch(
        updateCurrentProfile({
          displayName: values.displayName.trim(),
          username: values.username.trim(),
          bio: values.bio.trim(),
          work: values.work?.trim() || undefined,
          companyName: values.companyName?.trim() || undefined,
          address: values.address?.trim() || undefined,
          location: values.location?.trim() || undefined,
          school: values.school?.trim() || undefined,
          college: values.college?.trim() || undefined,
          university: values.university?.trim() || undefined,
          gender: values.gender?.trim() || undefined,
          website: values.website?.trim() || undefined,
          avatarUrl: draftAvatarUrl,
          coverUrl: draftCoverUrl,
        })
      );
      setEditOpen(false);
      toast.success('Profile details updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to save profile.');
    } finally {
      setUploadingImage(false);
    }
  };

  const tabContent =
    activeTab === 'posts'
      ? userPosts
      : activeTab === 'reels'
      ? userVideoPosts
      : activeTab === 'saved'
      ? savedPosts
      : activeTab === 'tagged'
      ? taggedPosts
      : [];

  const profileTabs = isOwnProfile
    ? ([
        {id: 'posts' as const, label: 'Posts', icon: Grid},
        {id: 'photos' as const, label: 'Photos', icon: Camera},
        {id: 'reels' as const, label: 'Reels', icon: Film},
        {id: 'tagged' as const, label: 'Tagged', icon: Tag},
        {id: 'saved' as const, label: 'Saved (Private)', icon: Bookmark},
      ] as const)
    : ([
        {id: 'posts' as const, label: 'Posts', icon: Grid},
        {id: 'photos' as const, label: 'Photos', icon: Camera},
        {id: 'reels' as const, label: 'Reels', icon: Film},
        {id: 'tagged' as const, label: 'Tagged', icon: Tag},
      ] as const);

  const hasAboutDetails = Boolean(
    user.work ||
      user.companyName ||
      user.address ||
      user.location ||
      user.university ||
      user.college ||
      user.school ||
      (user.gender && user.gender !== 'Prefer not to say') ||
      user.website
  );

  const inputClass =
    'mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100 dark:placeholder:text-slate-500';

  const modalUsersList =
    followModal === 'followers' ? userFollowersList : userFollowingList;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 space-y-6">
      {/* Navigation strip when visiting another creator's profile */}
      {!isOwnProfile && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-200 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
            @{user.username} · ID: {user.id}
          </span>
        </div>
      )}

      {/* Hidden quick-upload inputs for own profile */}
      {isOwnProfile && (
        <>
          <input
            ref={quickCoverInputRef}
            type="file"
            accept="image/*"
            onChange={handleQuickCoverUpload}
            className="hidden"
          />
          <input
            ref={quickAvatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleQuickAvatarUpload}
            className="hidden"
          />
        </>
      )}

      {/* Cover + Profile Summary */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
        <div className="group relative h-44 sm:h-72 bg-gradient-to-r from-blue-700 to-cyan-600">
          {user.coverUrl && (
            isPrivateLocked ? (
              <img
                src={user.coverUrl}
                alt={`${user.displayName} cover`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <button
                type="button"
                onClick={() =>
                  setImageViewer({
                    images: [{url: user.coverUrl!, alt: `${user.displayName} cover`}],
                    activeIndex: 0,
                  })
                }
                aria-label={`View ${user.displayName}'s cover photo`}
                className="absolute inset-0 h-full w-full cursor-zoom-in"
              >
                <img
                  src={user.coverUrl}
                  alt={`${user.displayName} cover`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </button>
            )
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent" />
          {isOwnProfile && (
            <button
              type="button"
              onClick={() => quickCoverInputRef.current?.click()}
              disabled={uploadingImage}
              className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-slate-950/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm hover:bg-slate-950/90 transition-colors cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5 text-cyan-300" />
              <span>Change Cover</span>
            </button>
          )}
        </div>

        <div className="px-5 pb-6">
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-4 sm:-mt-20">
            <div className="relative">
              {user.avatarUrl && !isPrivateLocked ? (
                <button
                  type="button"
                  onClick={() =>
                    setImageViewer({
                      images: [{url: user.avatarUrl!, alt: `${user.displayName} profile photo`}],
                      activeIndex: 0,
                    })
                  }
                  aria-label={`View ${user.displayName}'s profile photo`}
                  className="rounded-full cursor-zoom-in"
                >
                  <Avatar
                    name={user.displayName}
                    src={user.avatarUrl}
                    size="2xl"
                    mobileSize="xl"
                    className="rounded-full ring-4 ring-white shadow-lg dark:ring-[#0B1426]"
                  />
                </button>
              ) : (
                <Avatar
                  name={user.displayName}
                  src={user.avatarUrl}
                  size="2xl"
                  mobileSize="xl"
                  className="rounded-full ring-4 ring-white shadow-lg dark:ring-[#0B1426]"
                />
              )}
              {isOwnProfile && (
                <button
                  type="button"
                  onClick={() => quickAvatarInputRef.current?.click()}
                  disabled={uploadingImage}
                  aria-label="Upload profile photo"
                  title="Change profile photo"
                  className="absolute right-1 bottom-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-sm hover:bg-blue-700 dark:border-[#0B1426] cursor-pointer transition-colors sm:h-10 sm:w-10"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3">
              {isOwnProfile ? (
                <>
                  {user.role === UserRole.BUSINESS_ACCOUNT && (
                    <Link to="/business">
                      <Button size="sm">
                        <Briefcase className="h-4 w-4" />
                        Business Suite
                      </Button>
                    </Link>
                  )}
                  {user.role === UserRole.MODERATOR && (
                    <Link to="/moderator">
                      <Button size="sm">
                        <ShieldAlert className="h-4 w-4" />
                        Moderator Console
                      </Button>
                    </Link>
                  )}
                  {user.role === UserRole.ADMIN && (
                    <Link to="/admin">
                      <Button size="sm">
                        <ShieldCheck className="h-4 w-4" />
                        Admin Console
                      </Button>
                    </Link>
                  )}
                  <Button variant="outline" size="sm" onClick={openEditModal}>
                    Edit Profile
                  </Button>
                  <Link to="/settings">
                    <Button variant="secondary" size="sm">
                      <Settings className="h-4 w-4" />
                      Settings
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Button
                    size="sm"
                    variant={isFollowing ? 'secondary' : 'primary'}
                    onMouseEnter={() => setHoverFollowBtn(true)}
                    onMouseLeave={() => setHoverFollowBtn(false)}
                    onClick={() => handleToggleFollow(user.id, user.displayName)}
                    disabled={isBlocked}
                    className={cn(
                      'min-w-[116px]',
                      isFollowing &&
                        hoverFollowBtn &&
                        'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                    )}
                  >
                    {isFollowPending ? (
                      <>
                        <UserCheck className="h-4 w-4" />
                        Requested
                      </>
                    ) : isFollowing ? (
                      hoverFollowBtn ? (
                        <>
                          <UserMinus className="h-4 w-4" />
                          Unfollow
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-4 w-4" />
                          Following
                        </>
                      )
                    ) : followsYou ? (
                      <>
                        <UserPlus className="h-4 w-4" />
                        Follow Back
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4" />
                        Follow
                      </>
                    )}
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleMessageUser}
                    disabled={!followsYou}
                    title={
                      followsYou
                        ? 'Message this follower'
                        : 'Only followers can start a conversation'
                    }
                  >
                    <MessageCircle className="h-4 w-4" />
                    Message
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleToggleBlock}
                    title={isBlocked ? 'Unblock user' : 'Block user'}
                    className={cn(
                      isBlocked && 'text-rose-600 dark:text-rose-400'
                    )}
                  >
                    <ShieldBan className="h-4 w-4" />
                    {isBlocked ? 'Unblock' : 'Block'}
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                {user.displayName}
              </h1>
              {user.isPrivate && (
                <LockKeyhole
                  className="h-4 w-4 text-slate-500 dark:text-slate-400"
                  aria-label="Private account"
                />
              )}
              <VerifiedBadge role={user.role} isVerified={user.isVerified} size="md" />
              {!isOwnProfile && isMutual && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Check className="h-3 w-3" />
                  Mutual · Follows you
                </span>
              )}
              {!isOwnProfile && !isMutual && followsYou && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Follows you
                </span>
              )}
              {!isOwnProfile && isBlocked && (
                <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  Blocked
                </span>
              )}
            </div>

            <p className="text-sm text-slate-500 dark:text-slate-400">@{user.username}</p>
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {user.bio}
            </p>

            {/* Mutual Connections Line on Visited Profiles */}
            {!isOwnProfile && mutualConnections.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Followed by</span>
                {mutualConnections.slice(0, 2).map((person, index) => (
                  <span key={person.id} className="inline-flex items-center gap-1">
                    {index > 0 && <span>,</span>}
                    <Link
                      to={`/profile/${person.id}`}
                      className="font-semibold text-slate-800 hover:text-blue-600 hover:underline dark:text-slate-200 dark:hover:text-cyan-400"
                    >
                      {person.displayName}
                    </Link>
                  </span>
                ))}
                {mutualConnections.length > 2 && (
                  <span>and {mutualConnections.length - 2} other you follow</span>
                )}
              </div>
            )}

            {/* Structured Professional & Education Details */}
            {hasAboutDetails && (
              <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-xs text-slate-600 sm:grid-cols-2 dark:border-slate-800 dark:bg-[#060D1B]/70 dark:text-slate-300">
                {(user.work || user.companyName) && (
                  <div className="flex items-start gap-2">
                    <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                    <span>
                      <strong className="font-medium text-slate-900 dark:text-slate-100">
                        {user.work || 'Team Member'}
                      </strong>
                      {user.companyName && (
                        <span className="text-slate-500 dark:text-slate-400">
                          {' '}
                          at {user.companyName}
                        </span>
                      )}
                    </span>
                  </div>
                )}

                {(user.address || user.location) && (
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                    <span>
                      {user.address ? (
                        <>
                          {user.address}
                          {user.location && !user.address.includes(user.location) && (
                            <span className="text-slate-500 dark:text-slate-400">
                              {' '}
                              · {user.location}
                            </span>
                          )}
                        </>
                      ) : (
                        user.location
                      )}
                    </span>
                  </div>
                )}

                {user.university && (
                  <div className="flex items-start gap-2">
                    <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                    <span>
                      <span className="text-slate-500 dark:text-slate-400">University: </span>
                      <strong className="font-medium text-slate-900 dark:text-slate-100">
                        {user.university}
                      </strong>
                    </span>
                  </div>
                )}

                {user.college && (
                  <div className="flex items-start gap-2">
                    <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                    <span>
                      <span className="text-slate-500 dark:text-slate-400">College: </span>
                      <strong className="font-medium text-slate-900 dark:text-slate-100">
                        {user.college}
                      </strong>
                    </span>
                  </div>
                )}

                {user.school && (
                  <div className="flex items-start gap-2">
                    <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                    <span>
                      <span className="text-slate-500 dark:text-slate-400">School: </span>
                      <strong className="font-medium text-slate-900 dark:text-slate-100">
                        {user.school}
                      </strong>
                    </span>
                  </div>
                )}

                {user.gender && user.gender !== 'Prefer not to say' && (
                  <div className="flex items-start gap-2">
                    <UserIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                    <span>
                      <span className="text-slate-500 dark:text-slate-400">Gender: </span>
                      <strong className="font-medium text-slate-900 dark:text-slate-100">
                        {user.gender}
                      </strong>
                    </span>
                  </div>
                )}

                {user.website && (
                  <div className="flex items-start gap-2">
                    <LinkIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-cyan-400" />
                    <a
                      href={normalizeWebsiteHref(user.website)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-blue-600 hover:underline dark:text-cyan-400 truncate"
                    >
                      {user.website}
                    </a>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-6 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
              <span className="tabular-nums">
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  {userPosts.length}
                </strong>{' '}
                <span className="text-slate-500 dark:text-slate-400">Posts</span>
              </span>
              <button
                type="button"
                onClick={() => setFollowModal('followers')}
                className="tabular-nums hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
              >
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatCompactNumber(user.followersCount)}
                </strong>{' '}
                <span className="text-slate-500 dark:text-slate-400">Followers</span>
              </button>
              <button
                type="button"
                onClick={() => setFollowModal('following')}
                className="tabular-nums hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer"
              >
                <strong className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatCompactNumber(user.followingCount)}
                </strong>{' '}
                <span className="text-slate-500 dark:text-slate-400">Following</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Profile Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 overflow-x-auto scroll-x-thin pb-1">
        {profileTabs.map(({id, label, icon: Icon}) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={cn(
              'inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer',
              activeTab === id
                ? 'border-blue-600 text-blue-600 dark:border-cyan-400 dark:text-cyan-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-cyan-300'
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Profile Content */}
      {isBlocked ? (
        <EmptyState
          icon={ShieldBan}
          title={`You blocked @${user.username}`}
          description="Unblock this account to view their posts, stories, and public gallery."
          action={
            <Button variant="outline" onClick={handleToggleBlock}>
              Unblock @{user.username}
            </Button>
          }
        />
      ) : isPrivateLocked ? (
        <EmptyState
          icon={LockKeyhole}
          title={`@${user.username} has a private account`}
          description="Follow this account to see its posts and profile gallery."
          action={
            <Button onClick={() => void handleToggleFollow(user.id, user.displayName)}>
              <UserPlus className="h-4 w-4" />
              Follow to view posts
            </Button>
          }
        />
      ) : activeTab === 'photos' && profilePhotos.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {profilePhotos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              onClick={() =>
                setImageViewer({
                  images: profilePhotos.map(({url, alt}) => ({url, alt})),
                  activeIndex: index,
                })
              }
              aria-label={`View photo: ${photo.alt}`}
              className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left dark:border-slate-800 dark:bg-slate-900 cursor-zoom-in"
            >
              <img
                src={photo.url}
                alt={photo.alt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>
          ))}
        </div>
      ) : activeTab === 'reels' && profileVideos.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {profileVideos.map((video) => (
            <button
              key={video.id}
              type="button"
              onClick={() =>
                setSelectedProfileVideo({url: video.url, alt: video.alt})
              }
              aria-label="Play video"
              className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-800"
            >
              {isGoogleDriveVideoUrl(video.url) ? (
                <iframe
                  src={video.url}
                  title="Video preview"
                  tabIndex={-1}
                  aria-hidden="true"
                  className="pointer-events-none h-full w-full"
                />
              ) : (
                <video
                  src={video.url}
                  muted
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-slate-950/15 transition-colors group-hover:bg-slate-950/35">
                <Play className="h-10 w-10 fill-white text-white drop-shadow" />
              </span>
            </button>
          ))}
        </div>
      ) : tabContent.length === 0 ? (
        <EmptyState
          icon={
            activeTab === 'saved'
              ? Bookmark
              : activeTab === 'photos'
              ? Camera
              : activeTab === 'reels'
              ? Film
              : Grid
          }
          title={`No ${activeTab} items yet`}
          description={
            activeTab === 'saved'
              ? 'Posts you bookmark from your feed appear privately here.'
              : activeTab === 'reels'
              ? 'Video posts you publish will appear in this section.'
              : activeTab === 'photos'
              ? 'Photos from your posts will appear in this gallery.'
              : 'Published posts in this section will appear here.'
          }
        />
      ) : (
        <div className={cn('space-y-4', activeTab === 'reels' && 'mx-auto max-w-3xl')}>
          {tabContent.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}

      {imageViewer && (
        <ImageViewer
          images={imageViewer.images}
          activeIndex={imageViewer.activeIndex}
          onClose={() => setImageViewer(null)}
          onChange={(activeIndex) =>
            setImageViewer((current) =>
              current ? {...current, activeIndex} : current
            )
          }
        />
      )}
      <Modal
        open={Boolean(selectedProfileVideo)}
        onClose={() => setSelectedProfileVideo(null)}
        title="Video"
        maxWidthClass="max-w-4xl"
      >
        {selectedProfileVideo &&
          (isGoogleDriveVideoUrl(selectedProfileVideo.url) ? (
            <div className="aspect-video overflow-hidden rounded-xl bg-black">
              <iframe
                src={selectedProfileVideo.url}
                title={selectedProfileVideo.alt || 'Video player'}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          ) : (
            <video
              src={selectedProfileVideo.url}
              title={selectedProfileVideo.alt}
              controls
              autoPlay
              playsInline
              className="max-h-[75vh] w-full rounded-xl bg-black object-contain"
            />
          ))}
      </Modal>

      {/* Upgraded Edit Profile Modal (Own Profile Only) */}
      {isOwnProfile && (
        <Modal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          title="Edit Professional Profile"
          description="Update your cover photo, profile picture, work, education, and personal details."
          maxWidthClass="max-w-2xl"
        >
          <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-6">
            {/* Cover & Avatar Photo Upload Section */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Cover Photo
                  </label>
                  {draftCoverUrl && (
                    <button
                      type="button"
                      onClick={() => setDraftCoverUrl(undefined)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove cover
                    </button>
                  )}
                </div>

                <div
                  {...getCoverRootProps()}
                  className={cn(
                    'relative h-32 w-full overflow-hidden rounded-xl border-2 border-dashed transition-colors cursor-pointer',
                    isCoverDragActive
                      ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                      : 'border-slate-200 hover:border-blue-500 dark:border-slate-700 dark:hover:border-cyan-500'
                  )}
                >
                  <input {...getCoverInputProps()} />
                  {draftCoverUrl ? (
                    <>
                      <img
                        src={draftCoverUrl}
                        alt="Cover preview"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45 opacity-0 hover:opacity-100 transition-opacity">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-white">
                          <UploadCloud className="h-4 w-4 text-cyan-400" />
                          Drop or click to replace cover photo
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center text-center px-4">
                      <UploadCloud className="h-6 w-6 text-blue-600 dark:text-cyan-400" />
                      <p className="mt-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                        Drag & drop a cover photo here, or click to upload
                      </p>
                      <p className="text-[11px] text-slate-400">Recommended 1600×500 · Max 8 MB</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#060D1B]">
                <div className="flex items-center gap-3">
                  <Avatar name={user.displayName} src={draftAvatarUrl} size="lg" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Profile Photo
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      JPG, PNG, or WEBP up to 8 MB
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={modalAvatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleModalAvatarUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => modalAvatarInputRef.current?.click()}
                    disabled={uploadingImage}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Upload Photo
                  </Button>
                  {draftAvatarUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setDraftAvatarUrl(undefined)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Identity & Bio */}
            <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Identity & Bio
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Display Name
                  </label>
                  <input type="text" {...register('displayName')} className={inputClass} />
                  {errors.displayName && (
                    <p className="mt-1 text-xs text-red-600">{errors.displayName.message}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Username
                  </label>
                  <input type="text" {...register('username')} className={inputClass} />
                  {errors.username && (
                    <p className="mt-1 text-xs text-red-600">{errors.username.message}</p>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Bio
                  </label>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {bioValue.length}/300
                  </span>
                </div>
                <textarea
                  rows={3}
                  {...register('bio')}
                  placeholder="Share your creative focus, role, or studio story..."
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-[#060D1B] dark:text-slate-100 dark:placeholder:text-slate-500"
                />
                {errors.bio && <p className="mt-1 text-xs text-red-600">{errors.bio.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Gender
                  </label>
                  <select {...register('gender')} className={inputClass}>
                    {GENDER_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Website / Portfolio
                  </label>
                  <input
                    type="text"
                    {...register('website')}
                    placeholder="https://yourportfolio.com"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Work & Address */}
            <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Work & Location
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Work / Job Title
                  </label>
                  <input
                    type="text"
                    {...register('work')}
                    placeholder="e.g. Senior Product Designer"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Company / Organization
                  </label>
                  <input
                    type="text"
                    {...register('companyName')}
                    placeholder="e.g. Studio North"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    City / Region
                  </label>
                  <input
                    type="text"
                    {...register('location')}
                    placeholder="e.g. Lisbon, Portugal"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Address
                  </label>
                  <input
                    type="text"
                    {...register('address')}
                    placeholder="Street, suite, postal code"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* Education */}
            <div className="space-y-4 border-t border-slate-100 pt-5 dark:border-slate-800">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Education
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    School
                  </label>
                  <input
                    type="text"
                    {...register('school')}
                    placeholder="High school"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    College
                  </label>
                  <input
                    type="text"
                    {...register('college')}
                    placeholder="College name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    University
                  </label>
                  <input
                    type="text"
                    {...register('university')}
                    placeholder="University name"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || uploadingImage}>
                {uploadingImage ? 'Uploading...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Followers / Following Modal for the viewed profile */}
      <Modal
        open={Boolean(followModal)}
        onClose={() => setFollowModal(null)}
        title={
          followModal === 'followers'
            ? `${user.displayName}'s Followers`
            : `${user.displayName} is Following`
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3">
          {modalUsersList.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
              {followModal === 'followers'
                ? 'No followers recorded yet.'
                : 'Not following any accounts yet.'}
            </p>
          ) : (
            modalUsersList.map((person) => {
              const personFollowsCurrent = (followingGraph[person.id] ?? []).includes(
                currentUserId
              );
              const isSelf = person.id === currentUserId;
              return (
                <div key={person.id} className="flex items-center justify-between gap-3">
                  <Link
                    to={`/profile/${person.id}`}
                    onClick={() => setFollowModal(null)}
                    className="flex items-center gap-2.5 min-w-0 group"
                  >
                    <Avatar name={person.displayName} src={person.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="truncate text-sm font-medium text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-cyan-300">
                          {person.displayName}
                        </p>
                        <VerifiedBadge role={person.role} isVerified={person.isVerified} />
                      </div>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        @{person.username}
                        {!isSelf && personFollowsCurrent && ' · Follows you'}
                      </p>
                    </div>
                  </Link>
                </div>
              );
            })
          )}
        </div>
      </Modal>
    </div>
  );
}
