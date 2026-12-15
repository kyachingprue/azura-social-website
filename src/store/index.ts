import {configureStore} from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import dashboardReducer from './slices/dashboardSlice';
import feedReducer from './slices/feedSlice';
import messagingReducer from './slices/messagingSlice';
import notificationsReducer from './slices/notificationsSlice';
import storiesReducer from './slices/storiesSlice';
import themeReducer from './slices/themeSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    theme: themeReducer,
    auth: authReducer,
    ui: uiReducer,
    feed: feedReducer,
    stories: storiesReducer,
    messaging: messagingReducer,
    notifications: notificationsReducer,
    dashboard: dashboardReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
