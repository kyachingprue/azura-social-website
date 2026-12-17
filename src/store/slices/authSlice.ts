import {createAsyncThunk, createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {AccountStatus, UserProfile, UserRole} from '@/src/types';

interface AuthState {
  isAuthenticated: boolean;
  hydrationStatus: 'idle' | 'loading' | 'ready' | 'error';
  currentRole: UserRole;
  currentUserId: string;
  users: UserProfile[];
  followingIds: string[];
  followingGraph: Record<string, string[]>;
  blockedUserIds: string[];
}

const initialState: AuthState = {
  isAuthenticated: false,
  hydrationStatus: 'idle',
  currentRole: UserRole.NORMAL_USER,
  currentUserId: '',
  users: [],
  followingIds: [],
  followingGraph: {},
  blockedUserIds: [],
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    startSessionHydration(state) {
      state.hydrationStatus = 'loading';
    },
    hydrateBasicSession(
      state,
      action: PayloadAction<{user: UserProfile; role: UserRole}>
    ) {
      state.isAuthenticated = true;
      state.currentRole = action.payload.role;
      state.currentUserId = action.payload.user.id;
      state.users = [action.payload.user];
    },
    hydrateSession(
      state,
      action: PayloadAction<{
        user: UserProfile;
        users?: UserProfile[];
        role: UserRole;
        followingIds?: string[];
      }>
    ) {
      state.isAuthenticated = true;
      state.hydrationStatus = 'ready';
      state.currentRole = action.payload.role;
      state.currentUserId = action.payload.user.id;
      state.users = action.payload.users ?? [action.payload.user];
      state.followingIds = action.payload.followingIds ?? [];
      state.followingGraph[state.currentUserId] = state.followingIds;
    },
    addUsers(state, action: PayloadAction<UserProfile[]>) {
      const existingIds = new Set(state.users.map((user) => user.id));
      state.users.push(
        ...action.payload.filter((user) => !existingIds.has(user.id))
      );
    },
    failSessionHydration(state) {
      state.hydrationStatus = 'error';
    },
    switchRole(state, action: PayloadAction<UserRole>) {
      state.currentRole = action.payload;
      state.isAuthenticated = true;
    },
    signInDemo(state, action: PayloadAction<{role: UserRole; email?: string}>) {
      state.isAuthenticated = true;
      state.currentRole = action.payload.role;
    },
    signOut(state) {
      state.isAuthenticated = false;
      state.hydrationStatus = 'idle';
      state.currentUserId = '';
      state.users = [];
    },
    toggleFollowUser(state, action: PayloadAction<string>) {
      const targetId = action.payload;
      if (targetId === state.currentUserId) return;

      const currentFollowing = state.followingGraph[state.currentUserId] ?? [];
      const exists = currentFollowing.includes(targetId);
      const targetUser = state.users.find((u) => u.id === targetId);
      const currentUser = state.users.find((u) => u.id === state.currentUserId);

      if (exists) {
        const nextList = currentFollowing.filter((id) => id !== targetId);
        state.followingGraph[state.currentUserId] = nextList;
        state.followingIds = nextList;
        if (targetUser) targetUser.followersCount = Math.max(0, targetUser.followersCount - 1);
        if (currentUser) currentUser.followingCount = Math.max(0, currentUser.followingCount - 1);
      } else {
        const nextList = [...currentFollowing, targetId];
        state.followingGraph[state.currentUserId] = nextList;
        state.followingIds = nextList;
        if (targetUser) targetUser.followersCount += 1;
        if (currentUser) currentUser.followingCount += 1;
      }
    },
    setFollowAccepted(state, action: PayloadAction<string>) {
      const targetId = action.payload;
      if (targetId === state.currentUserId) return;
      const currentFollowing = state.followingGraph[state.currentUserId] ?? [];
      if (currentFollowing.includes(targetId)) return;
      state.followingGraph[state.currentUserId] = [...currentFollowing, targetId];
      state.followingIds = [...currentFollowing, targetId];
      const targetUser = state.users.find((user) => user.id === targetId);
      const currentUser = state.users.find((user) => user.id === state.currentUserId);
      if (targetUser) targetUser.followersCount += 1;
      if (currentUser) currentUser.followingCount += 1;
    },
    blockUser(state, action: PayloadAction<string>) {
      const targetId = action.payload;
      if (!state.blockedUserIds.includes(targetId)) {
        state.blockedUserIds.push(targetId);
      }
      const currentFollowing = state.followingGraph[state.currentUserId] ?? [];
      if (currentFollowing.includes(targetId)) {
        const nextList = currentFollowing.filter((id) => id !== targetId);
        state.followingGraph[state.currentUserId] = nextList;
        state.followingIds = nextList;
        const targetUser = state.users.find((u) => u.id === targetId);
        const currentUser = state.users.find((u) => u.id === state.currentUserId);
        if (targetUser) targetUser.followersCount = Math.max(0, targetUser.followersCount - 1);
        if (currentUser) currentUser.followingCount = Math.max(0, currentUser.followingCount - 1);
      }
      if (state.followingGraph[targetId]?.includes(state.currentUserId)) {
        state.followingGraph[targetId] = state.followingGraph[targetId].filter(
          (id) => id !== state.currentUserId
        );
      }
    },
    unblockUser(state, action: PayloadAction<string>) {
      state.blockedUserIds = state.blockedUserIds.filter((id) => id !== action.payload);
    },
    updateCurrentProfile(
      state,
      action: PayloadAction<{
        displayName: string;
        username: string;
        bio: string;
        location?: string;
        address?: string;
        website?: string;
        work?: string;
        companyName?: string;
        school?: string;
        college?: string;
        university?: string;
        gender?: string;
        avatarUrl?: string;
        coverUrl?: string;
        isPrivate?: boolean;
      }>
    ) {
      const user = state.users.find((u) => u.id === state.currentUserId);
      if (user) {
        user.displayName = action.payload.displayName;
        user.username = action.payload.username;
        user.bio = action.payload.bio;
        user.location = action.payload.location;
        user.website = action.payload.website;
        if ('address' in action.payload) user.address = action.payload.address;
        if ('work' in action.payload) user.work = action.payload.work;
        if ('companyName' in action.payload) user.companyName = action.payload.companyName;
        if ('school' in action.payload) user.school = action.payload.school;
        if ('college' in action.payload) user.college = action.payload.college;
        if ('university' in action.payload) user.university = action.payload.university;
        if ('gender' in action.payload) user.gender = action.payload.gender;
        if ('avatarUrl' in action.payload) user.avatarUrl = action.payload.avatarUrl;
        if ('coverUrl' in action.payload) user.coverUrl = action.payload.coverUrl;
        if (typeof action.payload.isPrivate === 'boolean') {
          user.isPrivate = action.payload.isPrivate;
        }
      }
    },
    updateUserStatus(
      state,
      action: PayloadAction<{userId: string; status: AccountStatus}>
    ) {
      const user = state.users.find((u) => u.id === action.payload.userId);
      if (user) {
        user.status = action.payload.status;
      }
    },
    updateUserRole(
      state,
      action: PayloadAction<{userId: string; role: UserRole}>
    ) {
      const user = state.users.find((u) => u.id === action.payload.userId);
      if (user) {
        user.role = action.payload.role;
      }
    },
    toggleUserVerified(state, action: PayloadAction<string>) {
      const user = state.users.find((u) => u.id === action.payload);
      if (user) {
        user.isVerified = !user.isVerified;
      }
    },
  },
});

export const changeFollowStatus = createAsyncThunk(
  'auth/changeFollowStatus',
  async (
    {userId, shouldFollow}: {userId: string; shouldFollow: boolean},
    {dispatch}
  ) => {
    const response = await fetch(
      `/api/follows/${encodeURIComponent(userId)}`,
      {method: shouldFollow ? 'POST' : 'DELETE'}
    );
    const payload = (await response.json()) as {
      error?: string;
      following?: boolean;
      status?: 'PENDING' | 'ACCEPTED' | 'CANCELED' | 'UNFOLLOWED';
    };
    if (!response.ok) {
      throw new Error(payload.error ?? 'Unable to update follow status.');
    }
    if (payload.status === 'ACCEPTED') dispatch(toggleFollowUser(userId));
    if (payload.status === 'UNFOLLOWED') {
      dispatch(toggleFollowUser(userId));
    }
    return payload;
  }
);

export const {
  startSessionHydration,
  hydrateBasicSession,
  hydrateSession,
  addUsers,
  failSessionHydration,
  switchRole,
  signInDemo,
  signOut,
  toggleFollowUser,
  setFollowAccepted,
  blockUser,
  unblockUser,
  updateCurrentProfile,
  updateUserStatus,
  updateUserRole,
  toggleUserVerified,
} = authSlice.actions;

export default authSlice.reducer;
