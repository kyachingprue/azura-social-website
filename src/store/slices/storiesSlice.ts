import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {MOCK_STORIES} from '@/src/mock-data/social';
import {StorySlide} from '@/src/types';

interface StoriesState {
  stories: StorySlide[];
  viewedStoryIds: string[];
  activeStoryIndex: number | null;
}

const initialState: StoriesState = {
  stories: MOCK_STORIES,
  viewedStoryIds: [],
  activeStoryIndex: null,
};

export const storiesSlice = createSlice({
  name: 'stories',
  initialState,
  reducers: {
    openStoryViewer(state, action: PayloadAction<number>) {
      state.activeStoryIndex = action.payload;
      const story = state.stories[action.payload];
      if (story && !state.viewedStoryIds.includes(story.id)) {
        state.viewedStoryIds.push(story.id);
      }
    },
    closeStoryViewer(state) {
      state.activeStoryIndex = null;
    },
    markStoryViewed(state, action: PayloadAction<string>) {
      if (!state.viewedStoryIds.includes(action.payload)) {
        state.viewedStoryIds.push(action.payload);
      }
    },
    addStoryReaction(
      state,
      action: PayloadAction<{storyId: string; emoji: string}>
    ) {
      const story = state.stories.find((s) => s.id === action.payload.storyId);
      if (story) {
        story.reactions.push(action.payload.emoji);
      }
    },
    createStory(state, action: PayloadAction<StorySlide>) {
      state.stories.unshift(action.payload);
    },
  },
});

export const {
  openStoryViewer,
  closeStoryViewer,
  markStoryViewed,
  addStoryReaction,
  createStory,
} = storiesSlice.actions;

export default storiesSlice.reducer;
