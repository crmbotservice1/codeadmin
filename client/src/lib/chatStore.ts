export type MessageStatus = "sending" | "sent" | "delivered" | "read";

export interface Message {
  id: string;
  senderId: string;
  content: string;
  createdAt: string;
  isRead: boolean;
  status?: MessageStatus; // Message delivery status
  receiverId?: string; // If null/undefined, it's a group message
  conversationId: string; // "group" or private conversation ID (sorted user IDs)
}

export interface Presence {
  [userId: string]: number; // timestamp
}

const STORAGE_KEY_MESSAGES = "agency_chat_messages";
const STORAGE_KEY_PRESENCE = "agency_chat_presence";

export const chatStore = {
  getMessages: (): Message[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_MESSAGES);
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      return [];
    }
  },

  addMessage: (msg: Message) => {
    const messages = chatStore.getMessages();
    const newMessages = [...messages, msg];
    localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(newMessages));
    // Trigger storage event for other tabs
    window.dispatchEvent(new Event("storage")); 
  },

  getPresence: (): Presence => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_PRESENCE);
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      return {};
    }
  },

  updatePresence: (userId: string) => {
    const presence = chatStore.getPresence();
    presence[userId] = Date.now();
    localStorage.setItem(STORAGE_KEY_PRESENCE, JSON.stringify(presence));
  },

  // Helper to get conversation ID for private chats
  getConversationId: (user1: string, user2: string) => {
    return [user1, user2].sort().join("-");
  },

  // Mark messages as read for a conversation
  markAsRead: (conversationId: string, currentUserId: string) => {
    const messages = chatStore.getMessages();
    const updated = messages.map(msg => {
      if (msg.conversationId === conversationId && msg.senderId !== currentUserId && !msg.isRead) {
        return { ...msg, isRead: true };
      }
      return msg;
    });
    localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(updated));
  },

  // Mark ALL messages as read for current user (when opening chat widget)
  markAllAsRead: (currentUserId: string) => {
    const messages = chatStore.getMessages();
    const updated = messages.map(msg => {
      if (msg.senderId !== currentUserId && !msg.isRead) {
        return { ...msg, isRead: true };
      }
      return msg;
    });
    localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(updated));
  },

  // Get unread count for a specific user (for private chat)
  getUnreadCountForUser: (userId: string, currentUserId: string): number => {
    const messages = chatStore.getMessages();
    const convId = chatStore.getConversationId(userId, currentUserId);
    return messages.filter(m => 
      m.conversationId === convId && 
      m.senderId === userId && 
      !m.isRead
    ).length;
  },

  // Get latest message timestamp for a conversation
  getLatestMessageTime: (userId: string, currentUserId: string): number => {
    const messages = chatStore.getMessages();
    const convId = chatStore.getConversationId(userId, currentUserId);
    const convMessages = messages.filter(m => m.conversationId === convId);
    if (convMessages.length === 0) return 0;
    const latest = convMessages[convMessages.length - 1];
    return new Date(latest.createdAt).getTime();
  },

  // Get latest message content for display
  getLatestMessage: (userId: string, currentUserId: string): { content: string; isMine: boolean } | null => {
    const messages = chatStore.getMessages();
    const convId = chatStore.getConversationId(userId, currentUserId);
    const convMessages = messages.filter(m => m.conversationId === convId);
    if (convMessages.length === 0) return null;
    const latest = convMessages[convMessages.length - 1];
    return {
      content: latest.content,
      isMine: latest.senderId === currentUserId
    };
  }
};
