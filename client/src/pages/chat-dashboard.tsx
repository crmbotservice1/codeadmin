import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ChevronLeft,
  MessageSquare,
  MoreVertical,
  Phone,
  Search,
  Send,
  Smile,
  Users as UsersIcon,
  Video,
  Check,
  CheckCheck,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { chatStore, Message } from "@/lib/chatStore";

type UIUser = { id: number; name: string; avatar?: string | null; department?: string; role?: string; username?: string; isOnline?: boolean; lastActive?: string; lastActiveTime?: number; unreadCount?: number; lastMessageTime?: number };

type EmojiEntry = { key: string; symbol: string };

const formatRelativeTime = (timestamp: number | string | undefined): string => {
  if (!timestamp) return "";
  const now = Date.now();
  const time = typeof timestamp === "string" ? new Date(timestamp).getTime() : timestamp;
  const diff = now - time;
  
  if (diff < 60000) return "Vừa xong";
  if (diff < 3600000) return `${Math.floor(diff / 60000)} phút`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} giờ`;
  return `${Math.floor(diff / 86400000)} ngày`;
};

const EMOJIS: EmojiEntry[] = [
  { key: "thumbs-up", symbol: "👍" },
  { key: "thumbs-down", symbol: "👎" },
  { key: "wave", symbol: "👋" },
  { key: "pray", symbol: "🙏" },
  { key: "handshake", symbol: "🤝" },
  { key: "ok", symbol: "👌" },
  { key: "victory", symbol: "✌️" },
  { key: "crossed-fingers", symbol: "🤞" },
  { key: "love", symbol: "❤️" },
  { key: "sparkles", symbol: "✨" },
  { key: "fire", symbol: "🔥" },
  { key: "rocket", symbol: "🚀" },
  { key: "check", symbol: "✅" },
  { key: "x", symbol: "❌" },
  { key: "question", symbol: "❓" },
  { key: "exclamation", symbol: "❗" },
  { key: "smile", symbol: "😀" },
  { key: "grin", symbol: "😁" },
  { key: "laugh", symbol: "😂" },
  { key: "wink", symbol: "😉" },
  { key: "heart-eyes", symbol: "😍" },
  { key: "party", symbol: "🥳" },
  { key: "cool", symbol: "😎" },
  { key: "thinking", symbol: "🤔" },
  { key: "neutral", symbol: "😐" },
  { key: "sad", symbol: "😢" },
  { key: "cry", symbol: "😭" },
  { key: "angry", symbol: "😡" },
  { key: "mind-blown", symbol: "🤯" },
  { key: "clap", symbol: "👏" },
];

export default function ChatPage() {
  const { user } = useAuth();
  const [selectedUser, setSelectedUser] = useState<UIUser | "group" | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [users, setUsers] = useState<UIUser[]>([]);
  
  const { data: apiUsers = [] } = useQuery<any[]>({
    queryKey: ["/api/users"],
    refetchInterval: 10000,
  });
  const [messages, setMessages] = useState<Message[]>([]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  // Use ref to track apiUsers for sync function
  const apiUsersRef = useRef<any[]>([]);
  useEffect(() => {
    apiUsersRef.current = apiUsers;
  }, [apiUsers]);

  useEffect(() => {
    const sync = () => {
      const all = chatStore.getMessages();

      const convId =
        selectedUser === "group"
          ? "group"
          : selectedUser && user
            ? chatStore.getConversationId(String(user.id), String(selectedUser.id))
            : null;

      const visible = convId ? all.filter((m) => m.conversationId === convId) : [];
      setMessages(visible);

      // Use ref to always get latest users
      const currentUsers = apiUsersRef.current;
      const presence = chatStore.getPresence();
      const now = Date.now();
      const myId = String(user?.id);
      
      const mappedUsers = currentUsers.map((u: any) => {
        const visitorId = String(u.id);
        return {
          ...u,
          isOnline: !!presence[visitorId] && now - presence[visitorId] < 60_000,
          lastActiveTime: presence[visitorId] || (u.lastActive ? new Date(u.lastActive).getTime() : 0),
          unreadCount: chatStore.getUnreadCountForUser(visitorId, myId),
          lastMessageTime: chatStore.getLatestMessageTime(visitorId, myId),
          lastMessage: chatStore.getLatestMessage(visitorId, myId)
        };
      }).sort((a: any, b: any) => {
        // First: users with unread messages come first
        if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
        if (b.unreadCount > 0 && a.unreadCount === 0) return 1;
        // Second: sort by latest message time (descending)
        if (a.lastMessageTime !== b.lastMessageTime) {
          return b.lastMessageTime - a.lastMessageTime;
        }
        // Third: online status
        if (a.isOnline !== b.isOnline) {
          return (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0);
        }
        // Finally: alphabetically by name
        return a.name.localeCompare(b.name);
      });
      
      setUsers(mappedUsers);
    };

    sync();
    window.addEventListener("storage", sync);

    const heartbeat = setInterval(() => {
      if (user) chatStore.updatePresence(String(user.id));
      sync();
    }, 5000);

    return () => {
      window.removeEventListener("storage", sync);
      clearInterval(heartbeat);
    };
  }, [selectedUser, user]);

  useEffect(() => {
    const isDesktop = window.innerWidth >= 768;
    if (!selectedUser && isDesktop) setSelectedUser("group");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Mark messages as read when conversation is selected
  useEffect(() => {
    if (!selectedUser || !user) return;
    
    const convId = selectedUser === "group" 
      ? "group" 
      : chatStore.getConversationId(String(user.id), String(selectedUser.id));
    
    chatStore.markAsRead(convId, String(user.id));
  }, [selectedUser, user]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedUser]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
        setShowEmojiPicker(false);
      }
    };

    if (showEmojiPicker) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showEmojiPicker]);

  const insertEmoji = (emoji: string) => {
    setInputValue((prev) => prev + emoji);
    setShowEmojiPicker(false);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !user || !selectedUser) return;

    const conversationId =
      selectedUser === "group" ? "group" : chatStore.getConversationId(String(user.id), String(selectedUser.id));

    const msg: Message = {
      id: `m-${Date.now()}`,
      senderId: String(user.id),
      content: inputValue,
      createdAt: new Date().toISOString(),
      isRead: false,
      conversationId,
      receiverId: selectedUser === "group" ? undefined : String(selectedUser.id),
    };

    chatStore.addMessage(msg);
    setInputValue("");
    chatStore.updatePresence(String(user.id));
  };

  const filteredUsers = users.filter(
    (u) =>
      u.id !== user?.id &&
      (u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.username || "").toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getUserDetails = (id: string) => {
    return (users || []).find((u) => String(u.id) === id) || { name: "Unknown", avatar: undefined };
  };

  return (
    <div className="h-[calc(100vh-100px)] flex flex-col md:flex-row md:gap-6 bg-slate-50 md:bg-transparent">
      <Card
        className={cn(
          "md:w-80 flex flex-col border-slate-200 shadow-sm overflow-hidden transition-all duration-300 h-full",
          selectedUser ? "hidden md:flex" : "flex w-full"
        )}
      >
        <CardHeader className="p-4 border-b border-slate-100 bg-slate-50/50">
          <CardTitle className="text-lg font-bold text-slate-800 flex items-center justify-between">
            <span data-testid="text-chat-title">Tin nhắn</span>
            <Badge
              variant="secondary"
              className="bg-blue-100 text-blue-700"
              data-testid="badge-online-count"
            >
              {users.filter((u) => !!u.isOnline).length} Online
            </Badge>
          </CardTitle>
          <div className="relative mt-2">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Tìm kiếm nhân sự..."
              className="pl-9 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              data-testid="input-chat-search"
            />
          </div>
        </CardHeader>

        <CardContent className="p-0 flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="flex flex-col">
              <div
                className={cn(
                  "flex items-center gap-3 p-3 cursor-pointer transition-colors border-b border-slate-50 hover:bg-slate-50 group",
                  selectedUser === "group" ? "bg-blue-50 border-blue-100" : ""
                )}
                onClick={() => setSelectedUser("group")}
                data-testid="row-conversation-group"
              >
                <div className="relative">
                  <Avatar className="h-12 w-12 border-2 border-white shadow-sm bg-indigo-100">
                    <AvatarFallback>
                      <UsersIcon className="w-6 h-6 text-indigo-600" />
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-0.5">
                    <span
                      className={cn(
                        "font-bold truncate text-base",
                        selectedUser === "group" ? "text-blue-700" : "text-slate-800"
                      )}
                    >
                      Bạn nói tôi nghe
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-500 truncate group-hover:text-slate-600">
                      Nhóm chung ({users.length} thành viên)
                    </span>
                  </div>
                </div>
              </div>

              {filteredUsers.map((u) => {
                const isSelected = selectedUser !== "group" && selectedUser?.id === u.id;

                return (
                  <div
                    key={u.id}
                    className={cn(
                      "flex items-center gap-3 p-3 cursor-pointer transition-colors border-b border-slate-50 hover:bg-slate-50",
                      isSelected ? "bg-blue-50 border-blue-100" : ""
                    )}
                    onClick={() => setSelectedUser(u)}
                    data-testid={`row-user-${u.id}`}
                  >
                    <div className="relative">
                      <Avatar className="h-12 w-12 border border-slate-100">
                        <AvatarImage src={u.avatar || undefined} />
                        <AvatarFallback>{u.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      {!!u.isOnline && (
                        <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full" />
                      )}
                      {(u.unreadCount ?? 0) > 0 && (
                        <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center bg-red-500 text-white rounded-full text-[10px] font-bold border-2 border-white">
                          {(u.unreadCount ?? 0) > 9 ? "9+" : u.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-0.5">
                        <span
                          className={cn(
                            "font-medium truncate text-base",
                            isSelected ? "text-blue-700" : "text-slate-700"
                          )}
                          data-testid={`text-username-${u.id}`}
                        >
                          {u.name}
                        </span>
                        {!!u.isOnline ? (
                          <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full font-medium shrink-0">
                            Đang online
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatRelativeTime(u.lastActiveTime)}
                          </span>
                        )}
                      </div>
                      <div className="flex justify-between items-center">
                        <p className="text-xs text-slate-500 truncate max-w-[160px]">
                          {u.lastMessage ? (
                            <>
                              {u.lastMessage.isMine && <span className="text-slate-400">Bạn: </span>}
                              {u.lastMessage.content}
                            </>
                          ) : (
                            <span className="capitalize">{u.role}</span>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      <Card
        className={cn(
          "flex-1 flex-col border-slate-200 shadow-sm overflow-hidden bg-white h-full",
          selectedUser ? "flex" : "hidden md:flex"
        )}
      >
        {selectedUser ? (
          <>
            <div className="p-3 md:p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
              <div className="flex items-center gap-2 md:gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden -ml-2 h-10 w-10"
                  onClick={() => setSelectedUser(null)}
                  data-testid="button-chat-back"
                >
                  <ChevronLeft className="w-6 h-6 text-slate-600" />
                </Button>

                <Avatar className="h-10 w-10 border border-slate-200">
                  {selectedUser === "group" ? (
                    <AvatarFallback className="bg-indigo-100 text-indigo-600">
                      <UsersIcon className="w-5 h-5" />
                    </AvatarFallback>
                  ) : (
                    <>
                      <AvatarImage src={selectedUser.avatar || undefined} />
                      <AvatarFallback>{selectedUser.name.charAt(0)}</AvatarFallback>
                    </>
                  )}
                </Avatar>

                <div>
                  <h3 className="font-bold text-slate-800 text-sm md:text-base" data-testid="text-chat-header-title">
                    {selectedUser === "group" ? "Bạn nói tôi nghe" : selectedUser.name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs">
                    {selectedUser === "group" ? (
                      <span className="text-slate-500" data-testid="text-chat-header-subtitle">
                        {users.length} thành viên • {users.filter((u) => !!u.isOnline).length} online
                      </span>
                    ) : (
                      !!selectedUser.isOnline ? (
                        <>
                          <span className="w-2 h-2 bg-green-500 rounded-full" />
                          <span className="text-green-600 font-medium">Đang online</span>
                        </>
                      ) : (
                        <span className="text-slate-500">
                          Offline • {formatRelativeTime(selectedUser.lastActiveTime)}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-slate-400 hover:text-blue-600 h-9 w-9 hidden md:flex"
                  data-testid="button-chat-call"
                >
                  <Phone className="w-5 h-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-slate-400 hover:text-blue-600 h-9 w-9 hidden md:flex"
                  data-testid="button-chat-video"
                >
                  <Video className="w-5 h-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-slate-400 hover:text-blue-600 h-9 w-9"
                  data-testid="button-chat-more"
                >
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <ScrollArea className="flex-1 p-3 md:p-4 bg-slate-50/50">
              <div className="space-y-4 max-w-3xl mx-auto pb-4">
                <div className="text-center text-xs text-slate-400 my-4">Hôm nay</div>
                {messages.map((msg, index) => {
                  const isMe = msg.senderId === String(user?.id);
                  const sender = getUserDetails(msg.senderId);
                  const showAvatar =
                    selectedUser === "group" &&
                    !isMe &&
                    (index === 0 || messages[index - 1].senderId !== msg.senderId);

                  return (
                    <div
                      key={`${msg.id}-${index}`}
                      className={cn("flex gap-2 md:gap-3", isMe ? "flex-row-reverse" : "")}
                      data-testid={`message-${msg.id}`}
                    >
                      {selectedUser === "group" && !isMe && (
                        <div
                          className={cn("w-8 h-8 shrink-0 flex items-end", !showAvatar && "invisible")}
                        >
                          <Avatar className="w-8 h-8 border border-white shadow-sm">
                            <AvatarImage src={sender.avatar || undefined} />
                            <AvatarFallback className="text-[10px] bg-slate-200">
                              {sender.name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                      )}

                      {!isMe && selectedUser !== "group" && (
                        <Avatar className="w-8 h-8 mt-1">
                          <AvatarImage src={selectedUser.avatar || undefined} />
                          <AvatarFallback>{selectedUser.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                      )}

                      <div
                        className={cn(
                          "flex flex-col max-w-[75%] md:max-w-[70%]",
                          isMe ? "items-end" : "items-start"
                        )}
                      >
                        {selectedUser === "group" && showAvatar && !isMe && (
                          <span className="text-[10px] text-slate-500 mb-1 ml-1">{sender.name}</span>
                        )}
                        <div
                          className={cn(
                            "px-4 py-2.5 rounded-2xl text-sm shadow-sm",
                            isMe
                              ? "bg-blue-600 text-white rounded-br-sm"
                              : "bg-white text-slate-800 border border-slate-100 rounded-bl-sm"
                          )}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-1 px-1 flex items-center gap-1">
                          {formatDistanceToNow(new Date(msg.createdAt || new Date()), {
                            addSuffix: true,
                            locale: vi,
                          })}
                          {isMe && (
                            <>
                              {msg.isRead ? (
                                <CheckCheck className="w-3 h-3 text-blue-500" />
                              ) : msg.status === "delivered" ? (
                                <CheckCheck className="w-3 h-3 text-slate-400" />
                              ) : (
                                <Check className="w-3 h-3 text-slate-400" />
                              )}
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={scrollRef} />
              </div>
            </ScrollArea>

            <div className="p-3 md:p-4 bg-white border-t border-slate-100 pb-safe relative">
              {showEmojiPicker && (
                <div
                  ref={emojiPickerRef}
                  className="absolute bottom-[84px] left-3 md:left-4 bg-white rounded-lg shadow-xl border border-slate-200 p-2 w-72 grid grid-cols-6 gap-1.5 z-50 animate-in fade-in zoom-in-95 duration-200 max-h-60 overflow-y-auto"
                  data-testid="panel-emoji-picker"
                >
                  {EMOJIS.map((e) => (
                    <button
                      key={e.key}
                      type="button"
                      className="text-xl hover:bg-slate-100 p-1 rounded transition-colors"
                      onClick={() => insertEmoji(e.symbol)}
                      data-testid={`button-emoji-${e.key}`}
                    >
                      {e.symbol}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleSendMessage}
                className="max-w-3xl mx-auto flex gap-2 md:gap-3 items-end"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "text-slate-400 hover:bg-slate-100 mb-0.5 shrink-0",
                    showEmojiPicker && "text-blue-600 bg-blue-50"
                  )}
                  onClick={() => setShowEmojiPicker((v) => !v)}
                  data-testid="button-emoji-toggle"
                >
                  <Smile className="w-6 h-6" />
                </Button>

                <div className="flex-1 relative">
                  <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Nhập tin nhắn..."
                    className="min-h-[44px] py-3 bg-slate-50 border-slate-200 focus-visible:ring-1 focus-visible:ring-blue-500 rounded-xl"
                    data-testid="input-chat-message"
                  />
                </div>

                <Button
                  type="submit"
                  className="h-11 w-11 rounded-xl bg-blue-600 hover:bg-blue-700 shadow-sm shrink-0"
                  disabled={!inputValue.trim()}
                  data-testid="button-chat-send"
                >
                  <Send className="w-5 h-5" />
                </Button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 bg-slate-50/30 p-4">
            <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-6 animate-pulse">
              <MessageSquare className="w-10 h-10 text-blue-300" />
            </div>
            <h3 className="text-xl font-bold text-slate-700 mb-2">Trò chuyện nội bộ</h3>
            <p className="max-w-md text-center text-slate-500 mb-8">
              Chọn một cuộc hội thoại từ danh sách để bắt đầu.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
