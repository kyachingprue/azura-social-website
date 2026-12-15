import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {ROLE_METADATA} from '@/src/constants';
import {MOCK_USERS} from '@/src/mock-data/users';
import {AccountStatus, UserProfile, UserRole} from '@/src/types';

interface AuthState {
  isAuthenticated: boolean;
  currentRole: UserRole;
  currentUserId: string;
  users: UserProfile[];
  followingIds: string[];
  followingGraph: Record<string, string[]>;
  blockedUserIds: string[];
}

const INITIAL_FOLLOWING_GRAPH: Record<string, string[]> = {
  usr_elena: ['usr_kenji', 'usr_studio_kestrel', 'usr_marcus'],
  usr_studio_kestrel: ['usr_elena', 'usr_nordic_atelier', 'usr_kenji'],
  usr_kenji: ['usr_elena', 'usr_marcus', 'usr_nordic_atelier'],
  usr_marcus: ['usr_elena', 'usr_kenji'],
  usr_nordic_atelier: ['usr_elena', 'usr_studio_kestrel', 'usr_admin_claire'],
  usr_mod_david: ['usr_admin_claire', 'usr_elena'],
  usr_admin_claire: [
    'usr_mod_david',
    'usr_studio_kestrel',
    'usr_nordic_atelier',
    'usr_elena',
  ],
  usr_spam_bot99: [],
};

const defaultUserId = ROLE_METADATA[UserRole.NORMAL_USER].defaultUserId;

const initialState: AuthState = {
  isAuthenticated: true,
  currentRole: UserRole.NORMAL_USER,
  currentUserId: defaultUserId,
  users: MOCK_USERS,
  followingIds: INITIAL_FOLLOWING_GRAPH[defaultUserId] ?? [],
  followingGraph: INITIAL_FOLLOWING_GRAPH,
  blockedUserIds: [],
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    hydrateSession(
      state,
      action: PayloadAction<{role: UserRole; userId: string}>
    ) {
      const nextUserId = ROLE_METADATA[action.payload.role].defaultUserId;
      state.isAuthenticated = true;
      state.currentRole = action.payload.role;
      state.currentUserId = nextUserId;
      state.followingIds = state.followingGraph[nextUserId] ?? [];
    },
    switchRole(state, action: PayloadAction<UserRole>) {
      const nextUserId = ROLE_METADATA[action.payload].defaultUserId;
      state.currentRole = action.payload;
      state.currentUserId = nextUserId;
      state.followingIds = state.followingGraph[nextUserId] ?? [];
      state.isAuthenticated = true;
    },
    signInDemo(state, action: PayloadAction<{role: UserRole; email?: string}>) {
      const nextUserId = ROLE_METADATA[action.payload.role].defaultUserId;
      state.isAuthenticated = true;
      state.currentRole = action.payload.role;
      state.currentUserId = nextUserId;
      state.followingIds = state.followingGraph[nextUserId] ?? [];
    },
    signOut(state) {
      state.isAuthenticated = false;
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

export const {
  hydrateSession,
  switchRole,
  signInDemo,
  signOut,
  toggleFollowUser,
  blockUser,
  unblockUser,
  updateCurrentProfile,
  updateUserStatus,
  updateUserRole,
  toggleUserVerified,
} = authSlice.actions;

export default authSlice.reducer;
