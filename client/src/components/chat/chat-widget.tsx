import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageCircle, X, Send, Paperclip, Minimize2, Smile, Users, Search, Check, CheckCheck, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { chatStore, Message } from "@/lib/chatStore";

// Helper to format relative time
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

export function ChatWidget() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [privateMessages, setPrivateMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [privateInputValue, setPrivateInputValue] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showPrivateEmojiPicker, setShowPrivateEmojiPicker] = useState(false);
  const [activeTab, setActiveTab] = useState("private"); 
  const [selectedPrivateUser, setSelectedPrivateUser] = useState<any | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const privateScrollRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const privateEmojiPickerRef = useRef<HTMLDivElement>(null);
  const [onlineUsers, setOnlineUsers] = useState<any[]>([]);

  // Fetch users from API
  const { data: apiUsers = [] } = useQuery<any[]>({
    queryKey: ["/api/users"],
    refetchInterval: 10000, // Refresh every 10 seconds
  });
  
  // Use ref to track apiUsers for sync function
  const apiUsersRef = useRef<any[]>([]);
  useEffect(() => {
    apiUsersRef.current = apiUsers;
  }, [apiUsers]);

  const emojis = [
    "👍", "👎", "👋", "🙏", "🤝", "👌", "✌️", "🤞", "🤟", "👏", 
    "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "💔", "❣️", "💕",
    "😀", "😃", "😄", "😁", "😆", "😅", "😂", "🤣", "🙂", "🙃", 
    "😉", "😊", "😇", "😍", "🤩", "😘", "😗", "😋", "😛", "😜", 
    "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔", "🤐", "🤨", "😐", 
    "😑", "😶", "😏", "😒", "🙄", "😬", "🤥", "😌", "😔", "😪", 
    "🤤", "😴", "😷", "🤒", "🤕", "🤢", "🤮", "🤧", "🥵", "🥶", 
    "🥴", "😵", "🤯", "🤠", "🥳", "😎", "🤓", "🧐", "😕", "😟", 
    "🙁", "😮", "😯", "😲", "😳", "🥺", "😦", "😧", "😨", "😰", 
    "😥", "😢", "😭", "😱", "😖", "😣", "😣", "😓", "😩", "😫", 
    "🥱", "😤", "😡", "😠", "🤬", "🎉", "🔥", "✨", "🚀", "💯", 
    "✅", "❌", "💡", "❓", "❗"
  ];

  const insertEmoji = (emoji: string) => {
    setInputValue(prev => prev + emoji);
    setShowEmojiPicker(false);
  };

  // Close emoji picker when clicking outside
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

  // Initialize audio
  useEffect(() => {
    audioRef.current = new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg");
  }, []);

  // Sync Messages from Store
  useEffect(() => {
    const sync = () => {
      const allMsgs = chatStore.getMessages();
      // Filter for group chat messages only in this widget tab
      const groupMsgs = allMsgs.filter(m => m.conversationId === "group");
      setMessages(groupMsgs);
      
      // Update Presence - use ref to always get latest users
      const currentUsers = apiUsersRef.current;
      const presence = chatStore.getPresence();
      const now = Date.now();
      
      const updatedUsers = currentUsers.filter(u => String(u.id) !== String(user?.id)).map(u => {
        const visitorId = String(u.id);
        const myId = String(user?.id);
        return {
          ...u,
          isOnline: presence[visitorId] && (now - presence[visitorId] < 60000),
          lastActiveTime: presence[visitorId] || (u.lastActive ? new Date(u.lastActive).getTime() : 0),
          unreadCount: chatStore.getUnreadCountForUser(visitorId, myId),
          lastMessageTime: chatStore.getLatestMessageTime(visitorId, myId),
          lastMessage: chatStore.getLatestMessage(visitorId, myId)
        };
      }).sort((a, b) => {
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
      
      setOnlineUsers(updatedUsers);
    };

    sync(); // Initial load
    window.addEventListener("storage", sync);
    
    // Heartbeat to update my presence
    const heartbeat = setInterval(() => {
        if(user) chatStore.updatePresence(String(user.id));
        sync(); // Re-check other users status
    }, 5000); // every 5s

    return () => {
        window.removeEventListener("storage", sync);
        clearInterval(heartbeat);
    };
  }, [user]);

  // Function to recalculate unread count
  const recalculateUnread = useCallback(() => {
    if (!user) return;
    const allMessages = chatStore.getMessages();
    const myId = String(user.id);
    const count = allMessages.filter(m => !m.isRead && m.senderId !== myId).length;
    setUnreadCount(count);
  }, [user]);

  // Calculate total unread messages (group + private)
  useEffect(() => {
    if (!user) return;
    
    recalculateUnread();
    const interval = setInterval(recalculateUnread, 1000);
    
    return () => clearInterval(interval);
  }, [user, recalculateUnread]);
  
  // Mark ALL messages as read when chat widget is opened
  useEffect(() => {
    if (isOpen && user) {
      chatStore.markAllAsRead(String(user.id));
      setTimeout(recalculateUnread, 50);
    }
  }, [isOpen, user, recalculateUnread]);

  // Auto-scroll to bottom for group chat
  useEffect(() => {
    if (isOpen && activeTab === "group" && scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, activeTab]);

  // Auto-scroll for private chat
  useEffect(() => {
    if (isOpen && selectedPrivateUser && privateScrollRef.current) {
      privateScrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [privateMessages, isOpen, selectedPrivateUser]);

  // Sync private messages when user selected
  useEffect(() => {
    if (!selectedPrivateUser || !user) return;
    
    const convId = chatStore.getConversationId(String(user.id), String(selectedPrivateUser.id));
    
    const syncPrivate = () => {
      const all = chatStore.getMessages();
      const convMessages = all.filter(m => m.conversationId === convId);
      setPrivateMessages(convMessages);
    };
    
    syncPrivate();
    
    // Mark as read after initial sync and recalculate unread count
    const markTimeout = setTimeout(() => {
      chatStore.markAsRead(convId, String(user.id));
      recalculateUnread();
    }, 100);
    
    const interval = setInterval(syncPrivate, 3000);
    
    return () => {
      clearTimeout(markTimeout);
      clearInterval(interval);
    };
  }, [selectedPrivateUser, user, recalculateUnread]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !user) return;

    const newMessage: Message = {
      id: `m-${Date.now()}`,
      senderId: String(user.id),
      content: inputValue,
      createdAt: new Date().toISOString(),
      isRead: false,
      conversationId: "group"
    };

    chatStore.addMessage(newMessage);
    setInputValue("");
    chatStore.updatePresence(String(user.id));
    // Trigger sync immediately
    window.dispatchEvent(new Event("storage"));
  };

  const handleSendPrivateMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!privateInputValue.trim() || !user || !selectedPrivateUser) return;

    const convId = chatStore.getConversationId(String(user.id), String(selectedPrivateUser.id));
    const newMessage: Message = {
      id: `m-${Date.now()}`,
      senderId: String(user.id),
      content: privateInputValue,
      createdAt: new Date().toISOString(),
      isRead: false,
      conversationId: convId
    };

    chatStore.addMessage(newMessage);
    setPrivateInputValue("");
    chatStore.updatePresence(String(user.id));
    // Trigger sync immediately
    window.dispatchEvent(new Event("storage"));
  };

  const insertPrivateEmoji = (emoji: string) => {
    setPrivateInputValue(prev => prev + emoji);
    setShowPrivateEmojiPicker(false);
  };

  const getUserDetails = (id: string) => {
    return (apiUsers || []).find(u => String(u.id) === id) || { name: "Unknown", avatar: undefined };
  };

  const getInitials = (name: string) => {
    return name.split(" ").map((n) => n[0]).slice(-2).join("");
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {/* Chat Window */}
      <div 
        className={cn(
          "mb-4 w-[350px] transition-all duration-300 origin-bottom-right shadow-2xl rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col",
          isOpen ? "opacity-100 scale-100 h-[500px]" : "opacity-0 scale-90 h-0 pointer-events-none"
        )}
      >
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col h-full">
          {/* Header */}
          <div className="bg-blue-600 px-4 pt-4 pb-0 flex flex-col text-white shrink-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <MessageCircle className="w-5 h-5" />
                  <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full border border-blue-600"></span>
                </div>
                <div>
                  <h3 className="font-bold text-sm">Tin nhắn nội bộ</h3>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-100 hover:text-white hover:bg-blue-700" onClick={() => setIsOpen(false)}>
                <Minimize2 className="w-4 h-4" />
              </Button>
            </div>
            
            <TabsList className="w-full bg-blue-700/50 border-none text-blue-100 rounded-b-none rounded-t-lg h-10 p-1 grid grid-cols-2">
              <TabsTrigger 
                value="private" 
                className="data-[state=active]:bg-white data-[state=active]:text-blue-700 rounded-t-md rounded-b-none h-full"
              >
                Trò chuyện
              </TabsTrigger>
              <TabsTrigger 
                value="group" 
                className="data-[state=active]:bg-white data-[state=active]:text-blue-700 rounded-t-md rounded-b-none h-full"
              >
                Bạn nói tôi nghe
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Private Chat Tab */}
          <TabsContent value="private" className="flex-1 flex flex-col m-0 p-0 overflow-hidden bg-slate-50">
            {selectedPrivateUser ? (
              <>
                {/* Chat Header */}
                <div className="p-3 bg-white border-b border-slate-100 flex items-center gap-3">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8"
                    onClick={() => setSelectedPrivateUser(null)}
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <div className="relative">
                    <Avatar className="h-8 w-8 border border-slate-100">
                      <AvatarImage src={selectedPrivateUser.avatar} />
                      <AvatarFallback className="text-xs">{getInitials(selectedPrivateUser.name)}</AvatarFallback>
                    </Avatar>
                    {selectedPrivateUser.isOnline && (
                      <span className="absolute bottom-0 right-0 w-2 h-2 bg-green-500 border border-white rounded-full"></span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-slate-800 truncate">{selectedPrivateUser.name}</p>
                    <p className="text-xs text-slate-500">{selectedPrivateUser.isOnline ? "Đang online" : "Offline"}</p>
                  </div>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-3 bg-slate-50">
                  <div className="space-y-3">
                    {privateMessages.length === 0 ? (
                      <div className="text-center text-slate-400 text-xs py-8">
                        Bắt đầu cuộc trò chuyện với {selectedPrivateUser.name}
                      </div>
                    ) : (
                      privateMessages.map((msg, index) => {
                        const isMe = msg.senderId === String(user?.id);
                        return (
                          <div key={msg.id} className={cn("flex", isMe ? "justify-end" : "justify-start")}>
                            <div className={cn(
                              "max-w-[80%] rounded-lg px-3 py-2 text-sm",
                              isMe 
                                ? "bg-blue-600 text-white rounded-br-sm" 
                                : "bg-white text-slate-800 rounded-bl-sm shadow-sm"
                            )}>
                              <p className="break-words">{msg.content}</p>
                              <div className={cn("flex items-center gap-1 mt-1", isMe ? "justify-end" : "justify-start")}>
                                <span className={cn("text-[10px]", isMe ? "text-blue-100" : "text-slate-400")}>
                                  {formatRelativeTime(msg.createdAt)}
                                </span>
                                {isMe && (
                                  msg.isRead 
                                    ? <CheckCheck className="w-3 h-3 text-blue-200" />
                                    : <Check className="w-3 h-3 text-blue-200" />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={privateScrollRef} />
                  </div>
                </ScrollArea>

                {/* Input */}
                <form onSubmit={handleSendPrivateMessage} className="p-2 bg-white border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-slate-400 hover:text-slate-600"
                        onClick={() => setShowPrivateEmojiPicker(!showPrivateEmojiPicker)}
                      >
                        <Smile className="w-4 h-4" />
                      </Button>
                      {showPrivateEmojiPicker && (
                        <div 
                          ref={privateEmojiPickerRef}
                          className="absolute bottom-full left-0 mb-2 bg-white rounded-lg shadow-lg border border-slate-200 p-2 w-[280px] max-h-[200px] overflow-y-auto z-50"
                        >
                          <div className="grid grid-cols-8 gap-1">
                            {emojis.map((emoji, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => insertPrivateEmoji(emoji)}
                                className="w-7 h-7 flex items-center justify-center hover:bg-slate-100 rounded text-lg"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <Input
                      value={privateInputValue}
                      onChange={(e) => setPrivateInputValue(e.target.value)}
                      placeholder="Nhập tin nhắn..."
                      className="flex-1 h-8 text-sm border-slate-200"
                    />
                    <Button type="submit" size="icon" className="h-8 w-8 bg-blue-600 hover:bg-blue-700">
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <div className="p-3 bg-white border-b border-slate-100 sticky top-0 z-10">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                    <Input placeholder="Tìm đồng nghiệp..." className="pl-8 h-8 text-xs bg-slate-50 border-slate-200" />
                  </div>
                </div>
                <ScrollArea className="flex-1">
                  <div className="divide-y divide-slate-100 bg-white">
                    {onlineUsers.map(u => (
                      <div 
                        key={u.id}
                        onClick={() => setSelectedPrivateUser(u)}
                        className="p-3 flex items-center gap-3 hover:bg-slate-50 cursor-pointer transition-colors group"
                      >
                        <div className="relative">
                          <Avatar className="h-9 w-9 border border-slate-100">
                            <AvatarImage src={u.avatar} />
                            <AvatarFallback className="text-xs">{getInitials(u.name)}</AvatarFallback>
                          </Avatar>
                          {u.isOnline && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></span>
                          )}
                          {u.unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center bg-red-500 text-white rounded-full text-[10px] font-bold border-2 border-white">
                              {u.unreadCount > 9 ? "9+" : u.unreadCount}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center mb-0.5">
                            <span className="font-medium text-sm text-slate-800 truncate">{u.name}</span>
                            <span className="text-[10px] text-slate-400">
                              {u.isOnline ? "Đang online" : formatRelativeTime(u.lastActiveTime)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <p className="text-xs text-slate-500 truncate max-w-[140px]">
                              {u.lastMessage ? (
                                <>
                                  {u.lastMessage.isMine && <span className="text-slate-400">Bạn: </span>}
                                  {u.lastMessage.content}
                                </>
                              ) : (
                                u.isOnline ? "Đang trực tuyến" : "Offline"
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
                <div className="p-3 bg-slate-50 text-center border-t border-slate-200">
                  <Link href="/dashboard/chat">
                    <Button variant="link" size="sm" className="text-blue-600 text-xs h-auto p-0">
                      Xem tất cả trong Dashboard
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </TabsContent>

          {/* Group Chat Tab (Existing "Bạn nói tôi nghe") */}
          <TabsContent value="group" className="flex-1 flex flex-col m-0 p-0 overflow-hidden">
             <div className="bg-blue-50/50 p-2 text-center border-b border-blue-100">
               <p className="text-xs text-blue-600 flex items-center justify-center gap-1.5">
                 <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                 {apiUsers?.length || 0} thành viên trong nhóm
               </p>
             </div>
             
             {/* Messages */}
            <ScrollArea className="flex-1 p-4 bg-slate-50">
              <div className="space-y-4">
                {messages.map((msg, index) => {
                  const isMe = msg.senderId === String(user?.id);
                  const sender = getUserDetails(msg.senderId);
                  const showAvatar = index === 0 || messages[index - 1].senderId !== msg.senderId;

                  return (
                    <div key={msg.id} className={cn("flex gap-2 max-w-[85%]", isMe ? "ml-auto flex-row-reverse" : "")}>
                      {/* Avatar */}
                      <div className={cn("w-8 h-8 shrink-0 flex items-end", !showAvatar && "invisible")}>
                        <Avatar className="w-8 h-8 border border-white shadow-sm">
                          <AvatarImage src={sender.avatar} />
                          <AvatarFallback className="text-[10px] bg-slate-200">{sender.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                      </div>

                      {/* Bubble */}
                      <div className={cn("flex flex-col", isMe ? "items-end" : "items-start")}>
                        {showAvatar && !isMe && (
                          <span className="text-[10px] text-slate-500 mb-1 ml-1">{sender.name}</span>
                        )}
                        <div 
                          className={cn(
                            "px-3 py-2 rounded-2xl text-sm shadow-sm",
                            isMe 
                              ? "bg-blue-600 text-white rounded-br-none" 
                              : "bg-white text-slate-800 border border-slate-100 rounded-bl-none"
                          )}
                        >
                          {msg.content}
                        </div>
                        {/* Message status for sent messages */}
                        {isMe && (
                          <div className="flex items-center gap-1 mt-0.5 mr-1">
                            <span className="text-[9px] text-slate-400">
                              {new Date(msg.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                            </span>
                            {msg.isRead ? (
                              <CheckCheck className="w-3 h-3 text-blue-500" />
                            ) : msg.status === "delivered" ? (
                              <CheckCheck className="w-3 h-3 text-slate-400" />
                            ) : (
                              <Check className="w-3 h-3 text-slate-400" />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={scrollRef} />
              </div>
            </ScrollArea>

            {/* Input */}
            <div className="p-3 bg-white border-t border-slate-100 shrink-0 relative">
              {showEmojiPicker && (
                <div 
                  ref={emojiPickerRef}
                  className="absolute bottom-16 left-2 bg-white rounded-lg shadow-xl border border-slate-200 p-2 w-64 grid grid-cols-5 gap-2 z-50 animate-in fade-in zoom-in-95 duration-200 max-h-60 overflow-y-auto"
                >
                  {emojis.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="text-xl hover:bg-slate-100 p-1 rounded transition-colors"
                      onClick={() => insertEmoji(emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex gap-2">
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="icon" 
                  className={cn("h-9 w-9 shrink-0", showEmojiPicker ? "text-blue-600 bg-blue-50" : "text-slate-400")}
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                >
                  <Smile className="w-5 h-5" />
                </Button>
                
                <Input 
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Nhập tin nhắn..." 
                  className="h-9 border-slate-200 bg-slate-50 focus-visible:ring-1 focus-visible:ring-blue-500"
                />
                <Button type="submit" size="icon" className="h-9 w-9 bg-blue-600 hover:bg-blue-700 shrink-0" disabled={!inputValue.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Toggle Button */}
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "h-14 w-14 rounded-full shadow-lg transition-all duration-300 hover:scale-110 relative",
          isOpen ? "bg-slate-200 text-slate-600 hover:bg-slate-300" : "bg-blue-600 hover:bg-blue-700 text-white"
        )}
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <MessageCircle className="w-6 h-6" />
        )}
        
        {/* Notification Badge */}
        {!isOpen && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm animate-bounce border-2 border-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>
    </div>
  );
}
