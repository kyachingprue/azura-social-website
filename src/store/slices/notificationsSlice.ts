import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {MOCK_NOTIFICATIONS} from '@/src/mock-data/social';
import {NotificationItem} from '@/src/types';

interface NotificationsState {
  items: NotificationItem[];
}

const initialState: NotificationsState = {
  items: MOCK_NOTIFICATIONS,
};

export const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    markNotificationRead(state, action: PayloadAction<string>) {
      const item = state.items.find((n) => n.id === action.payload);
      if (item) item.isRead = true;
    },
    markAllNotificationsRead(state) {
      state.items.forEach((n) => {
        n.isRead = true;
      });
    },
    pushNotification(state, action: PayloadAction<NotificationItem>) {
      state.items.unshift(action.payload);
    },
  },
});

export const {
  markNotificationRead,
  markAllNotificationsRead,
  pushNotification,
} = notificationsSlice.actions;

export default notificationsSlice.reducer;
