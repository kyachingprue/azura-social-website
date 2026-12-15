import {createSlice, type PayloadAction} from '@reduxjs/toolkit';
import {MOCK_CONVERSATIONS, MOCK_MESSAGES} from '@/src/mock-data/social';
import {ChatMessage, Conversation, MessageAttachment} from '@/src/types';

interface MessagingState {
  conversations: Conversation[];
  messagesByConversation: Record<string, ChatMessage[]>;
  activeConversationId: string;
}

const initialState: MessagingState = {
  conversations: MOCK_CONVERSATIONS,
  messagesByConversation: MOCK_MESSAGES,
  activeConversationId: MOCK_CONVERSATIONS[0].id,
};

export const messagingSlice = createSlice({
  name: 'messaging',
  initialState,
  reducers: {
    setActiveConversation(state, action: PayloadAction<string>) {
      state.activeConversationId = action.payload;
      const conv = state.conversations.find((c) => c.id === action.payload);
      if (conv) {
        conv.unreadCount = 0;
      }
      const msgs = state.messagesByConversation[action.payload];
      if (msgs) {
        msgs.forEach((m) => {
          m.isRead = true;
        });
      }
    },
    sendMessage(
      state,
      action: PayloadAction<{
        conversationId: string;
        senderId: string;
        body: string;
        attachment?: MessageAttachment;
      }>
    ) {
      const {conversationId, senderId, body, attachment} = action.payload;
      const now = new Date().toISOString();
      const message: ChatMessage = {
        id: `msg_${Date.now()}`,
        conversationId,
        senderId,
        body,
        createdAt: now,
        isRead: true,
        reactions: [],
        attachment,
      };
      if (!state.messagesByConversation[conversationId]) {
        state.messagesByConversation[conversationId] = [];
      }
      state.messagesByConversation[conversationId].push(message);
      const conv = state.conversations.find((c) => c.id === conversationId);
      if (conv) {
        conv.lastMessagePreview = body || (attachment ? `Sent attachment: ${attachment.name}` : '');
        conv.lastMessageAt = now;
      }
    },
    toggleMessageReaction(
      state,
      action: PayloadAction<{conversationId: string; messageId: string; emoji: string}>
    ) {
      const msgs = state.messagesByConversation[action.payload.conversationId];
      const msg = msgs?.find((m) => m.id === action.payload.messageId);
      if (!msg) return;
      if (msg.reactions.includes(action.payload.emoji)) {
        msg.reactions = msg.reactions.filter((r) => r !== action.payload.emoji);
      } else {
        msg.reactions.push(action.payload.emoji);
      }
    },
    createGroupConversation(
      state,
      action: PayloadAction<{title: string; participantIds: string[]; creatorId: string}>
    ) {
      const id = `conv_${Date.now()}`;
      const now = new Date().toISOString();
      state.conversations.unshift({
        id,
        isGroup: true,
        title: action.payload.title,
        participantIds: [action.payload.creatorId, ...action.payload.participantIds],
        lastMessagePreview: 'Group conversation created',
        lastMessageAt: now,
        unreadCount: 0,
      });
      state.messagesByConversation[id] = [
        {
          id: `msg_${Date.now()}`,
          conversationId: id,
          senderId: action.payload.creatorId,
          body: `Started group "${action.payload.title}".`,
          createdAt: now,
          isRead: true,
          reactions: [],
        },
      ];
      state.activeConversationId = id;
    },
    openOrCreateDirectConversation(
      state,
      action: PayloadAction<{currentUserId: string; targetUserId: string}>
    ) {
      const {currentUserId, targetUserId} = action.payload;
      const existing = state.conversations.find(
        (c) =>
          !c.isGroup &&
          c.participantIds.includes(currentUserId) &&
          c.participantIds.includes(targetUserId)
      );
      if (existing) {
        state.activeConversationId = existing.id;
        existing.unreadCount = 0;
        return;
      }
      const id = `conv_${Date.now()}`;
      const now = new Date().toISOString();
      state.conversations.unshift({
        id,
        isGroup: false,
        participantIds: [currentUserId, targetUserId],
        lastMessagePreview: 'Started a new direct message thread',
        lastMessageAt: now,
        unreadCount: 0,
      });
      state.messagesByConversation[id] = [];
      state.activeConversationId = id;
    },
  },
});

export const {
  setActiveConversation,
  sendMessage,
  toggleMessageReaction,
  createGroupConversation,
  openOrCreateDirectConversation,
} = messagingSlice.actions;

export default messagingSlice.reducer;
