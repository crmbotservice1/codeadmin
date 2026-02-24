import { useState, useEffect, useRef } from "react";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

interface Notification {
  id: number;
  userId: number;
  type: "task_assigned" | "task_completed" | "new_message" | "lead_assigned";
  title: string;
  content: string | null;
  relatedId: number | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationBell() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastNotificationCountRef = useRef<number>(0);

  useEffect(() => {
    audioRef.current = new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg");
  }, []);

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    refetchInterval: 5000, // Check every 5 seconds for real-time feel
  });

  const unreadCount = (notifications || []).filter(n => !n.isRead).length;

  useEffect(() => {
    const notificationList = notifications || [];
    if (notificationList.length > lastNotificationCountRef.current && lastNotificationCountRef.current > 0) {
      const newNotifications = notificationList.slice(0, notificationList.length - lastNotificationCountRef.current);
      if (newNotifications.length > 0 && !newNotifications[0].isRead) {
        if (audioRef.current) {
          audioRef.current.play().catch(e => console.error("Audio play failed", e));
        }
        if (navigator.vibrate) {
          navigator.vibrate([200, 100, 200]);
        }
        
        const latest = newNotifications[0];
        toast({
          title: `🔔 ${latest.title}`,
          description: latest.content || "",
          duration: 5000,
          className: "bg-white border-l-4 border-l-yellow-500 shadow-lg text-sm",
        });
      }
    }
    lastNotificationCountRef.current = notificationList.length;
  }, [notifications, toast]);

  const markReadMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("PATCH", `/api/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    }
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", "/api/notifications/read-all");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    }
  });

  const handleNotificationClick = (notification: Notification) => {
    markReadMutation.mutate(notification.id);
    setIsOpen(false);
    
    // Navigate based on notification type
    if (notification.relatedId) {
      if (notification.type === "task_assigned" || notification.type === "task_completed") {
        setLocation(`/dashboard/tasks?highlight=${notification.relatedId}`);
      } else if (notification.type === "lead_assigned") {
        setLocation(`/dashboard/sales?highlight=${notification.relatedId}`);
      }
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case "task_assigned": return "bg-blue-500";
      case "task_completed": return "bg-green-500";
      case "new_message": return "bg-purple-500";
      case "lead_assigned": return "bg-orange-500";
      default: return "bg-slate-500";
    }
  };

  if (!user) return null;

  return (
    <div className="fixed top-2 right-16 md:right-6 z-50">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <div 
            className={cn(
              "cursor-pointer transition-transform duration-300 hover:scale-110 relative p-2",
              unreadCount > 0 ? "animate-pulse" : ""
            )}
            onClick={() => setIsOpen(true)}
            data-testid="button-notification-bell"
          >
            <Bell 
              className={cn(
                "h-5 w-5 text-yellow-500 drop-shadow-xl filter", 
                unreadCount > 0 ? "fill-yellow-400 animate-bell-ring" : "fill-yellow-500/80"
              )} 
              strokeWidth={1.5}
            />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-bold text-white shadow-md border-[1.5px] border-white animate-bounce" data-testid="badge-notification-count">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </div>
        </PopoverTrigger>
        <PopoverContent className="w-96 p-0 mr-4 mt-4 shadow-2xl border-slate-200" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b bg-slate-50 rounded-t-lg">
          <h3 className="font-semibold text-sm">Thông báo</h3>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-xs h-7 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              onClick={() => markAllReadMutation.mutate()}
              data-testid="button-mark-all-read"
            >
              Đánh dấu đã đọc
            </Button>
          )}
        </div>
        <ScrollArea className="h-[300px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-4 text-slate-500">
              <Bell className="h-8 w-8 mb-2 opacity-20" />
              <p className="text-sm">Không có thông báo mới</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((notification) => (
                <div 
                  key={notification.id}
                  className={cn(
                    "p-4 hover:bg-slate-50 transition-colors cursor-pointer relative",
                    !notification.isRead ? "bg-blue-50 border-l-4 border-l-blue-500" : "opacity-60"
                  )}
                  onClick={() => handleNotificationClick(notification)}
                  data-testid={`notification-item-${notification.id}`}
                >
                  <div className="flex gap-3">
                    <div className={cn(
                      "w-2 h-2 mt-1.5 rounded-full shrink-0",
                      getNotificationColor(notification.type)
                    )} />
                    <div className="flex-1 space-y-1">
                      <p className={cn(
                        "text-sm leading-none",
                        !notification.isRead ? "font-bold text-blue-800" : "font-normal text-slate-600"
                      )}>
                        {notification.title}
                      </p>
                      <p className={cn(
                        "text-xs line-clamp-2",
                        !notification.isRead ? "text-slate-700 font-medium" : "text-slate-400"
                      )}>
                        {notification.content}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true, locale: vi })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
    </div>
  );
}
