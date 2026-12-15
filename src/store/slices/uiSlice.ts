import {createSlice, type PayloadAction} from '@reduxjs/toolkit';

interface UiState {
  isSidebarCollapsed: boolean;
  isCreatePostOpen: boolean;
  isCreateStoryOpen: boolean;
  activeSearchQuery: string;
  reportModalTarget: {
    targetType: 'post' | 'comment' | 'user';
    targetId: string;
    targetAuthorId: string;
    excerpt: string;
  } | null;
}

const initialState: UiState = {
  isSidebarCollapsed: false,
  isCreatePostOpen: false,
  isCreateStoryOpen: false,
  activeSearchQuery: '',
  reportModalTarget: null,
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebarCollapsed(state) {
      state.isSidebarCollapsed = !state.isSidebarCollapsed;
    },
    setCreatePostOpen(state, action: PayloadAction<boolean>) {
      state.isCreatePostOpen = action.payload;
    },
    setCreateStoryOpen(state, action: PayloadAction<boolean>) {
      state.isCreateStoryOpen = action.payload;
    },
    setActiveSearchQuery(state, action: PayloadAction<string>) {
      state.activeSearchQuery = action.payload;
    },
    openReportModal(
      state,
      action: PayloadAction<UiState['reportModalTarget']>
    ) {
      state.reportModalTarget = action.payload;
    },
  },
});

export const {
  toggleSidebarCollapsed,
  setCreatePostOpen,
  setCreateStoryOpen,
  setActiveSearchQuery,
  openReportModal,
} = uiSlice.actions;

export default uiSlice.reducer;
