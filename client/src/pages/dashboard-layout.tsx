import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useEffect, useRef, useState } from "react";
import { 
  LayoutGrid, 
  Users, 
  ClipboardList, 
  LogOut, 
  Menu,
  BarChart3,
  Settings,
  Bell,
  List, 
  Globe, 
  ScanLine, 
  Leaf, 
  Megaphone, 
  MoreHorizontal,
  MessageCircle,
  Wrench,
  TrendingUp,
  ChevronUp,
  PenTool
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { LEADS } from "@/lib/mockData";

import { UserProfileDialog } from "@/components/layout/user-profile-dialog";
import { CompanySettingsDialog } from "@/components/layout/company-settings-dialog";
import { ChatWidget } from "@/components/chat/chat-widget";
import { NotificationBell } from "@/components/layout/notification-bell";

interface SidebarProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: SidebarProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  // We use a ref to track which leads have been notified to avoid spamming
  const notifiedLeadsRef = useRef<Set<string>>(new Set());
  
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCompanySettingsOpen, setIsCompanySettingsOpen] = useState(false);
  
  const [companyName, setCompanyName] = useState("AgencyFlow");
  const [companyLogo, setCompanyLogo] = useState("A");
  const [companyFavicon, setCompanyFavicon] = useState("");
  const [salesExpanded, setSalesExpanded] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const storedName = localStorage.getItem("agency_name");
    const storedLogo = localStorage.getItem("agency_logo");
    const storedFavicon = localStorage.getItem("agency_favicon");
    if (storedName) setCompanyName(storedName);
    if (storedLogo) setCompanyLogo(storedLogo);
    if (storedFavicon) {
      setCompanyFavicon(storedFavicon);
      updateFavicon(storedFavicon);
    }
  }, []);

  const updateFavicon = (faviconUrl: string) => {
    if (!faviconUrl) return;
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.getElementsByTagName('head')[0].appendChild(link);
    }
    link.href = faviconUrl;
  };

  const handleUpdateCompany = (name: string, logo: string, favicon: string) => {
    setCompanyName(name);
    setCompanyLogo(logo);
    setCompanyFavicon(favicon);
    localStorage.setItem("agency_name", name);
    localStorage.setItem("agency_logo", logo);
    localStorage.setItem("agency_favicon", favicon);
    if (favicon) {
      updateFavicon(favicon);
    }
  };


  // Check for follow-ups every 30 seconds
  useEffect(() => {
    if (!user) return;

    const checkFollowUps = () => {
      const storedLeads = localStorage.getItem("agency_leads_db");
      const leads = storedLeads ? JSON.parse(storedLeads) : LEADS;
      const now = new Date();

      leads.forEach((lead: any) => {
        if (!lead.nextFollowUp) return;
        
        // Only check leads assigned to this user (or if manager)
        if (user.role !== "manager" && lead.assignedTo !== user.id) return;

        const followUpTime = new Date(lead.nextFollowUp);
        const timeDiff = followUpTime.getTime() - now.getTime();

        // Notify if time is arrived (within last 1 minute) or is coming up in 5 mins
        // Logic: If time is passed by less than 1 minute OR is in future less than 5 minutes
        // AND hasn't been notified yet
        if (timeDiff <= 5 * 60 * 1000 && timeDiff > -60 * 1000) {
          if (!notifiedLeadsRef.current.has(lead.id)) {
            // Play sound
            const audio = new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg");
            audio.play().catch(e => console.error("Audio play failed", e));

            // Show toast
            toast({
              title: "🔔 Nhắc nhở chăm sóc khách hàng",
              description: `Đến giờ gọi lại cho khách: ${lead.name} (${lead.phone})`,
              duration: 10000, // Show for 10 seconds
            });

            notifiedLeadsRef.current.add(lead.id);
          }
        }
      });
    };

    const intervalId = setInterval(checkFollowUps, 30000); // Check every 30s
    checkFollowUps(); // Check immediately on mount

    return () => clearInterval(intervalId);
  }, [user, toast]);

  if (!user) return null;

  const getInitials = (name: string | undefined) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(-2)
      .join("");
  };

  const navItems = [
    {
      label: "Tổng quan",
      href: "/dashboard",
      icon: LayoutGrid,
      roles: ["manager", "head", "employee"],
    },
    {
      label: "Công việc",
      href: "/dashboard/tasks",
      icon: ClipboardList,
      roles: ["manager", "head", "employee"],
    },
    {
      label: "Trò chuyện",
      href: "/dashboard/chat",
      icon: MessageCircle,
      roles: ["manager", "head", "employee"],
    },
    {
      label: "Kinh doanh (Sales)",
      href: "/dashboard/sales/all",
      icon: TrendingUp,
      roles: ["manager", "head", "employee"],
      dept: ["sales", "board"],
      subItems: [
        { label: "Tất cả", href: "/dashboard/sales/all", icon: List },
        { label: "Thiết kế web", href: "/dashboard/sales/website_design", icon: Globe },
        { label: "Quét Số", href: "/dashboard/sales/scan_number", icon: ScanLine },
        { label: "Seeding", href: "/dashboard/sales/google_map", icon: Leaf },
        { label: "Quảng Cáo", href: "/dashboard/sales/ads_campaign", icon: Megaphone },
        { label: "Khác", href: "/dashboard/sales/other", icon: MoreHorizontal },
      ]
    },
    {
      label: "Kỹ thuật",
      href: "/dashboard/technical",
      icon: Wrench,
      roles: ["manager", "head", "employee"],
      dept: ["technical", "board", "sales"],
    },
    {
      label: "Content Marketing",
      href: "/dashboard/content",
      icon: PenTool,
      roles: ["manager", "head", "employee"],
      dept: ["content", "board"],
    },
    {
      label: "Nhân sự",
      href: "/dashboard/users",
      icon: Users,
      roles: ["manager"],
    },
    {
      label: "Báo cáo",
      href: "/dashboard/reports",
      icon: BarChart3,
      roles: ["manager", "head"],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex-col fixed inset-y-0 left-0 z-50 hidden md:flex border-r border-slate-800 shadow-2xl">
        <div className="h-16 flex items-center px-6 border-b border-slate-800 bg-slate-950/50 backdrop-blur-sm">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3 shadow-blue-500/20 shadow-lg overflow-hidden">
            {companyLogo.startsWith('data:') || companyLogo.startsWith('http') ? (
               <img src={companyLogo} alt="Logo" className="w-full h-full object-cover" />
            ) : (
               <span className="font-bold text-white text-lg">{companyLogo}</span>
            )}
          </div>
          <span className="font-bold text-white tracking-wide truncate">{companyName}</span>
        </div>

        <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            // Check Role Access
            if (!item.roles.includes(user.role)) return null;
            // Check Dept Access (if specified)
            if (item.dept && !item.dept.includes(user.department) && user.role !== "manager") return null;

            const isActive = location === item.href || (item.subItems && location.startsWith("/dashboard/sales"));
            const hasSubItems = !!item.subItems;
            
            return (
              <div key={item.href}>
                {hasSubItems ? (
                  <div
                    onClick={() => setSalesExpanded(!salesExpanded)}
                    className={cn(
                      "flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group cursor-pointer",
                      isActive
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20"
                        : "hover:bg-slate-800 hover:text-white"
                    )}
                  >
                    <div className="flex items-center">
                      <item.icon className={cn("w-5 h-5 mr-3", isActive ? "text-white" : "text-slate-400 group-hover:text-white")} />
                      {item.label}
                    </div>
                    <ChevronUp className={cn(
                      "w-4 h-4 transition-transform",
                      isActive ? "text-white" : "text-slate-400",
                      !salesExpanded && "rotate-180"
                    )} />
                  </div>
                ) : (
                  <Link href={item.href}>
                    <div
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group cursor-pointer",
                        isActive
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20"
                          : "hover:bg-slate-800 hover:text-white"
                      )}
                    >
                      <div className="flex items-center">
                        <item.icon className={cn("w-5 h-5 mr-3", isActive ? "text-white" : "text-slate-400 group-hover:text-white")} />
                        {item.label}
                      </div>
                    </div>
                  </Link>
                )}
                
                {/* Sub Items */}
                {item.subItems && salesExpanded && (
                  <div className="mt-1 ml-6 pl-3 border-l border-slate-700 space-y-0.5">
                    {item.subItems.map((sub: any) => (
                      <Link key={sub.href} href={sub.href}>
                        <div className={cn(
                          "px-2.5 py-1.5 rounded-md text-[13px] transition-colors cursor-pointer flex items-center",
                          location === sub.href ? "text-white bg-slate-800 font-medium" : "text-slate-400 hover:text-slate-200"
                        )}>
                          {sub.icon && <sub.icon className="w-3.5 h-3.5 mr-2" />}
                          {sub.label}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950/30">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9 border-2 border-slate-700">
              <AvatarImage src={user.avatar || undefined} />
              <AvatarFallback className="bg-slate-700 text-white text-xs">{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-500 truncate capitalize">{user.role}</p>
            </div>
            <div className="flex items-center gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-800">
                    <Settings className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 bg-slate-900 border-slate-800 text-slate-300">
                <DropdownMenuLabel>Tài khoản</DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-slate-800" />
                
                {user.role === "manager" && (
                  <DropdownMenuItem className="focus:bg-slate-800 focus:text-white cursor-pointer" onClick={() => setIsCompanySettingsOpen(true)}>
                    <Settings className="mr-2 h-4 w-4" />
                    Cấu hình công ty
                  </DropdownMenuItem>
                )}
                
                <DropdownMenuItem className="focus:bg-slate-800 focus:text-white cursor-pointer" onClick={() => setIsProfileOpen(true)}>
                  <div className="flex items-center">
                    <Avatar className="h-5 w-5 mr-2 border border-slate-600">
                      <AvatarImage src={user.avatar || undefined} />
                      <AvatarFallback className="text-[10px] bg-slate-700 text-white">{getInitials(user.name)}</AvatarFallback>
                    </Avatar>
                    Hồ sơ tài khoản
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem className="focus:bg-slate-800 focus:text-white cursor-pointer" onClick={logout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden" 
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      
      {/* Mobile Sidebar */}
      <aside className={cn(
        "w-64 bg-slate-900 text-slate-300 flex-col fixed inset-y-0 left-0 z-50 md:hidden border-r border-slate-800 shadow-2xl transition-transform duration-300",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-16 flex items-center px-6 border-b border-slate-800 bg-slate-950/50 backdrop-blur-sm">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center mr-3 shadow-blue-500/20 shadow-lg overflow-hidden">
            {companyLogo.startsWith('data:') || companyLogo.startsWith('http') ? (
               <img src={companyLogo} alt="Logo" className="w-full h-full object-cover" />
            ) : (
               <span className="font-bold text-white text-lg">{companyLogo}</span>
            )}
          </div>
          <span className="font-bold text-white tracking-wide truncate">{companyName}</span>
        </div>

        <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            if (!item.roles.includes(user.role)) return null;
            if (item.dept && !item.dept.includes(user.department)) return null;
            
            const isActive = location === item.href || location.startsWith(item.href + "/");
            const Icon = item.icon;
            
            return (
              <Link key={item.href} href={item.href} onClick={() => setIsMobileMenuOpen(false)}>
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-200",
                    isActive
                      ? "bg-blue-600/10 text-blue-400 border-l-2 border-blue-500"
                      : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                  )}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium text-sm">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950/30">
          <div className="flex items-center gap-3">
            <Avatar className="h-9 w-9 border-2 border-slate-700">
              <AvatarImage src={user.avatar || undefined} />
              <AvatarFallback className="bg-slate-700 text-white text-xs">{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-500 truncate capitalize">{user.role}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            className="w-full mt-3 text-slate-400 hover:text-white hover:bg-slate-800"
            onClick={() => { logout(); setIsMobileMenuOpen(false); }}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Đăng xuất
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 min-h-screen flex flex-col">
        {/* Mobile Header (Hidden on Desktop) */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center px-4 md:hidden sticky top-0 z-40">
           <Button variant="ghost" size="icon" className="-ml-2 mr-2" onClick={() => setIsMobileMenuOpen(true)}>
             <Menu className="h-6 w-6" />
           </Button>
           <span className="font-bold text-slate-800 truncate max-w-[200px]">{companyName}</span>
           <div className="ml-auto flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setIsProfileOpen(true)}>
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.avatar || undefined} />
                  <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                </Avatar>
              </Button>
           </div>
        </header>

        <div className="p-4 md:p-8 flex-1 overflow-auto">
          {children}
        </div>
      </main>

      <UserProfileDialog open={isProfileOpen} onOpenChange={setIsProfileOpen} />
      
      <CompanySettingsDialog 
        open={isCompanySettingsOpen} 
        onOpenChange={setIsCompanySettingsOpen}
        currentName={companyName}
        currentLogo={companyLogo}
        currentFavicon={companyFavicon}
        onSave={handleUpdateCompany}
      />
      
      <ChatWidget />
      <NotificationBell />
    </div>
  );
}
