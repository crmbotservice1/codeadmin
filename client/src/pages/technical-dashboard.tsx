import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Task, USERS, Lead } from "@/lib/mockData";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useSearch } from "wouter";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { addMonths, endOfMonth, format, startOfMonth, startOfYear, endOfYear } from "date-fns";
import { vi } from "date-fns/locale";
import { Calendar, ChevronLeft, ChevronRight, Clock, User as UserIcon, CheckCircle2, AlertTriangle, Loader2, PauseCircle, FileText, MessageSquarePlus, Trash2, Plus, Eye } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type StatusKey = "all" | "waiting" | "processing" | "completed" | "overdue";

function monthKey(d: Date) {
  return format(d, "yyyy-MM");
}

export default function TechnicalTasksDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const search = useSearch();
  const [activeTab, setActiveTab] = useState<StatusKey>("all");
  const [rangeMode, setRangeMode] = useState<"all" | "year" | "month">("month");
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [month, setMonth] = useState<Date>(() => startOfMonth(new Date()));

  const queryClient = useQueryClient();

  // Fetch tasks from API
  const { data: tasksData, isLoading: isLoadingTasks } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });
  const tasks = tasksData || [];

  // Handle URL query for highlight (from notification click)
  useEffect(() => {
    const query = new URLSearchParams(search);
    const highlightId = query.get("highlight");
    
    if (highlightId && tasks.length > 0) {
      const found = tasks.find(t => String(t.id) === highlightId);
      if (found) {
        setSelectedTask(found);
      }
    }
  }, [search, tasks]);

  // Fetch users from API
  const { data: usersData } = useQuery<any[]>({
    queryKey: ["/api/users"],
  });
  const users = usersData || [];

  // Fetch customer leads (status = "customer")
  const { data: leadsData } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
  });
  const allLeads = leadsData || [];

  const customerLeads = useMemo(() => {
    return allLeads.filter((lead) => lead.status === "customer");
  }, [allLeads]);

  const [selectedTask, setSelectedTask] = useState<(Task & { __isOverdue?: boolean }) | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<number>>(new Set());

  const [taskNotesById, setTaskNotesById] = useState<Record<string, { id: string; content: string; authorId: string; createdAt: string }[]>>({});
  const [noteDraft, setNoteDraft] = useState<string>("");

  const headTechId = useMemo(() => users.find((u) => u.role === "head" && u.department === "technical")?.id, [users]);
  
  const techTeamUsers = useMemo(() => {
    return users.filter((u) => u.department === "technical");
  }, [users]);

  const canSelectAssignee = useMemo(() => {
    if (!user) return false;
    if (user.role === "manager") return true;
    if (user.role === "head" && user.department === "technical") return true;
    return false;
  }, [user]);

  const assignableUsers = useMemo(() => {
    if (!user) return [];
    if (user.role === "manager") return techTeamUsers;
    if (user.role === "head" && user.department === "technical") {
      return techTeamUsers.filter((u) => u.role !== "manager");
    }
    return [];
  }, [user, techTeamUsers]);

  const canCreateTechnicalTask = useMemo(() => {
    if (!user) return false;
    if (user.role === "manager") return true;
    if (user.role === "head" && (user.department === "sales" || user.department === "technical")) return true;
    if (user.role === "employee" && user.department === "sales") return true;
    return false;
  }, [user]);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [createDeadline, setCreateDeadline] = useState(() => {
    const now = new Date();
    return now.toISOString().split('T')[0];
  });
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [demoLink, setDemoLink] = useState("");
  const [accountUsername, setAccountUsername] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [selectedAssignee, setSelectedAssignee] = useState<string>("");

  // Create task mutation
  const createTaskMutation = useMutation({
    mutationFn: async (taskData: any) => {
      const res = await apiRequest("POST", "/api/tasks", taskData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Đã tạo task Kỹ thuật",
        description: "Đã gửi thông báo đến người được giao.",
        duration: 5000,
      });
      setIsCreateOpen(false);
      setCreateTitle("");
      setCreateDesc("");
      setCreateDeadline(new Date().toISOString().split('T')[0]);
      setSelectedCustomerId("");
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setCustomerSearch("");
      setCustomerDropdownOpen(false);
      setDemoLink("");
      setAccountUsername("");
      setAccountPassword("");
      setSelectedAssignee("");
    },
    onError: (error) => {
      toast({
        title: "Lỗi tạo task",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async (data: { id: number; [key: string]: any }) => {
      const { id, ...updateData } = data;
      const res = await apiRequest("PATCH", `/api/tasks/${id}`, updateData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Đã cập nhật task",
        duration: 3000,
      });
    },
    onError: (error) => {
      toast({
        title: "Lỗi cập nhật task",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/tasks/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
    },
  });

  const handleDeleteSelected = async () => {
    if (selectedTaskIds.size === 0) return;
    
    const confirmed = window.confirm(`Bạn có chắc muốn xóa ${selectedTaskIds.size} công việc đã chọn?`);
    if (!confirmed) return;
    
    const idsToDelete = Array.from(selectedTaskIds);
    for (let i = 0; i < idsToDelete.length; i++) {
      await deleteTaskMutation.mutateAsync(idsToDelete[i]);
    }
    setSelectedTaskIds(new Set<number>());
    toast({
      title: `Đã xóa ${idsToDelete.length} công việc`,
      duration: 3000,
    });
  };

  const toggleSelectTask = (id: number) => {
    setSelectedTaskIds(prev => {
      const next = new Set<number>(Array.from(prev));
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedTaskIds.size === visibleTasks.length) {
      setSelectedTaskIds(new Set<number>());
    } else {
      setSelectedTaskIds(new Set<number>(visibleTasks.map(t => Number(t.id))));
    }
  };

  const visibleTasks = useMemo(() => {
    const start = rangeMode === "year" ? startOfYear(new Date(year, 0, 1)) : rangeMode === "all" ? new Date(0) : startOfMonth(month);
    const end = rangeMode === "year" ? endOfYear(new Date(year, 0, 1)) : rangeMode === "all" ? new Date(8640000000000000) : endOfMonth(month);

    const base = tasks.filter((t) => {
      // Only technical department tasks for this dashboard
      if (t.department !== "technical") return false;
      
      // Admin sees all technical tasks
      if (user?.role === "manager") return true;
      if (user?.department === "board") return true;

      // Sales and Technical department users can see all technical tasks
      if (user?.department === "sales" || user?.department === "technical") return true;
      
      return false;
    });

    const inMonth = base.filter((t) => {
      const date = t.deadline ? new Date(t.deadline) : new Date(t.createdAt);
      return date >= start && date <= end;
    });

    const computed = inMonth.map((t) => {
      const isOverdue = !!t.deadline && new Date(t.deadline) < new Date() && t.status !== "completed";
      return { ...t, __isOverdue: isOverdue } as Task & { __isOverdue: boolean };
    });

    if (activeTab === "all") return computed;

    if (activeTab === "overdue") return computed.filter((t) => t.__isOverdue || t.status === "overdue");

    return computed.filter((t) => t.status === activeTab);
  }, [month, year, rangeMode, user, activeTab, tasks]);

  const counts = useMemo(() => {
    const start = rangeMode === "year" ? startOfYear(new Date(year, 0, 1)) : rangeMode === "all" ? new Date(0) : startOfMonth(month);
    const end = rangeMode === "year" ? endOfYear(new Date(year, 0, 1)) : rangeMode === "all" ? new Date(8640000000000000) : endOfMonth(month);

    const base = tasks.filter((t) => {
      // Only technical department tasks for this dashboard
      if (t.department !== "technical") return false;
      
      // Admin sees all technical tasks
      if (user?.role === "manager") return true;
      if (user?.department === "board") return true;
      
      // Sales and Technical department users can see all technical tasks
      if (user?.department === "sales" || user?.department === "technical") return true;
      
      return false;
    });

    const inMonth = base.filter((t) => {
      const date = t.deadline ? new Date(t.deadline) : new Date(t.createdAt);
      return date >= start && date <= end;
    });

    const overdue = inMonth.filter((t) => !!t.deadline && new Date(t.deadline) < new Date() && t.status !== "completed").length;

    return {
      all: inMonth.length,
      waiting: inMonth.filter((t) => t.status === "waiting").length,
      processing: inMonth.filter((t) => t.status === "processing").length,
      completed: inMonth.filter((t) => t.status === "completed").length,
      overdue,
    };
  }, [month, year, rangeMode, user, tasks]);

  const getStatusVisual = (status: Task["status"], isOverdue: boolean) => {
    if (isOverdue || status === "overdue") {
      return {
        label: "Chậm",
        icon: AlertTriangle,
        badge: "bg-red-50 text-red-700 border-red-200",
        ring: "ring-1 ring-red-200",
        stripe: "bg-red-500",
      };
    }

    switch (status) {
      case "completed":
        return {
          label: "Hoàn thành",
          icon: CheckCircle2,
          badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
          ring: "ring-1 ring-emerald-200",
          stripe: "bg-emerald-500",
        };
      case "processing":
        return {
          label: "Đang xử lý",
          icon: Loader2,
          badge: "bg-blue-50 text-blue-700 border-blue-200",
          ring: "ring-1 ring-blue-200",
          stripe: "bg-blue-500",
        };
      case "waiting":
        return {
          label: "Chờ xử lý",
          icon: PauseCircle,
          badge: "bg-amber-50 text-amber-800 border-amber-200",
          ring: "ring-1 ring-amber-200",
          stripe: "bg-amber-500",
        };
      case "pending_approval":
        return {
          label: "Chờ duyệt",
          icon: Clock,
          badge: "bg-purple-50 text-purple-700 border-purple-200",
          ring: "ring-1 ring-purple-200",
          stripe: "bg-purple-500",
        };
      default:
        return {
          label: "All",
          icon: Clock,
          badge: "bg-slate-50 text-slate-700 border-slate-200",
          ring: "ring-1 ring-slate-200",
          stripe: "bg-slate-400",
        };
    }
  };

  const getStatusLabel = (status: StatusKey) => {
    switch (status) {
      case "all":
        return "All";
      case "waiting":
        return "Task chờ xử lý";
      case "processing":
        return "Task đang xử lý";
      case "completed":
        return "Task đã hoàn thành";
      case "overdue":
        return "Task chậm";
    }
  };

  const monthLabel = format(month, "MMMM yyyy", { locale: vi });
  const yearLabel = String(year);

  useEffect(() => {
    setActiveTab("all");
  }, [monthKey(month), year, rangeMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800" data-testid="text-technical-title">
            Kỹ thuật
          </h1>
          <p className="text-slate-500" data-testid="text-technical-subtitle">
            Theo dõi công việc theo tháng / năm
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2" data-testid="group-month-controls">
          {canCreateTechnicalTask && (
            <Button
              className="h-10 bg-slate-900 hover:bg-slate-800 text-white"
              onClick={() => setIsCreateOpen(true)}
              data-testid="button-technical-add-task"
            >
              <Plus className="h-4 w-4 mr-2" />
              Thêm task
            </Button>
          )}

          <Select value={rangeMode} onValueChange={(v) => setRangeMode(v as any)}>
            <SelectTrigger className="h-10 w-[140px]" data-testid="select-technical-range">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month" data-testid="option-technical-range-month">Theo tháng</SelectItem>
              <SelectItem value="year" data-testid="option-technical-range-year">Theo năm</SelectItem>
              <SelectItem value="all" data-testid="option-technical-range-all">Tất cả</SelectItem>
            </SelectContent>
          </Select>
          {rangeMode === "month" && (
            <>
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10"
                onClick={() => setMonth((m) => startOfMonth(addMonths(m, -1)))}
                data-testid="button-month-prev"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              <div className="min-w-[170px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 flex items-center gap-2 justify-center" data-testid="text-month-label">
                <Calendar className="h-4 w-4 text-slate-500" />
                <span className="capitalize">{monthLabel}</span>
              </div>

              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10"
                onClick={() => setMonth((m) => startOfMonth(addMonths(m, 1)))}
                data-testid="button-month-next"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}

          {rangeMode === "year" && (
            <div className="flex items-center gap-2" data-testid="group-year-controls">
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10"
                onClick={() => setYear((y) => y - 1)}
                data-testid="button-year-prev"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              <div className="min-w-[120px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 flex items-center gap-2 justify-center" data-testid="text-year-label">
                <Calendar className="h-4 w-4 text-slate-500" />
                <span>{yearLabel}</span>
              </div>

              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10"
                onClick={() => setYear((y) => y + 1)}
                data-testid="button-year-next"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {rangeMode === "all" && (
            <div className="min-w-[170px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 flex items-center gap-2 justify-center" data-testid="text-all-label">
              <Calendar className="h-4 w-4 text-slate-500" />
              <span>Tất cả</span>
            </div>
          )}
        </div>
      </div>

      <Card className="border-slate-200 bg-white">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-slate-800" data-testid="text-technical-overview">
            Tổng quan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3" data-testid="card-count-all">
              <div className="text-xs text-slate-500">All</div>
              <div className="text-2xl font-bold text-slate-900">{counts.all}</div>
            </div>
            <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-3" data-testid="card-count-waiting">
              <div className="text-xs text-yellow-700">Chờ xử lý</div>
              <div className="text-2xl font-bold text-yellow-900">{counts.waiting}</div>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3" data-testid="card-count-processing">
              <div className="text-xs text-blue-700">Đang xử lý</div>
              <div className="text-2xl font-bold text-blue-900">{counts.processing}</div>
            </div>
            <div className="rounded-xl border border-green-200 bg-green-50 p-3" data-testid="card-count-completed">
              <div className="text-xs text-green-700">Hoàn thành</div>
              <div className="text-2xl font-bold text-green-900">{counts.completed}</div>
            </div>
            <div className="rounded-xl border border-red-200 bg-red-50 p-3" data-testid="card-count-overdue">
              <div className="text-xs text-red-700">Chậm</div>
              <div className="text-2xl font-bold text-red-900">{counts.overdue}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as StatusKey)} className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5" data-testid="tabs-technical-status">
          <TabsTrigger value="all" data-testid="tab-technical-all">
            All
          </TabsTrigger>
          <TabsTrigger value="waiting" data-testid="tab-technical-waiting" className="gap-2">
            <PauseCircle className="h-4 w-4" /> Chờ xử lý
          </TabsTrigger>
          <TabsTrigger value="processing" data-testid="tab-technical-processing" className="gap-2">
            <Loader2 className="h-4 w-4" /> Đang xử lý
          </TabsTrigger>
          <TabsTrigger value="completed" data-testid="tab-technical-completed" className="gap-2">
            <CheckCircle2 className="h-4 w-4" /> Hoàn thành
          </TabsTrigger>
          <TabsTrigger value="overdue" data-testid="tab-technical-overdue" className="gap-2">
            <AlertTriangle className="h-4 w-4" /> Chậm
          </TabsTrigger>
        </TabsList>

        {(["all", "waiting", "processing", "completed", "overdue"] as StatusKey[]).map((k) => (
          <TabsContent key={k} value={k} className="mt-4">
            {visibleTasks.length === 0 ? (
              <div
                className="text-center py-12 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-300"
                data-testid={`empty-technical-${k}`}
              >
                Không có công việc nào trong tháng này.
              </div>
            ) : (
              <>
              {/* Delete button for selected tasks - Admin only */}
              {user?.role === "manager" && selectedTaskIds.size > 0 && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between">
                  <span className="text-sm text-red-700">
                    Đã chọn <strong>{selectedTaskIds.size}</strong> công việc
                  </span>
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={handleDeleteSelected}
                    disabled={deleteTaskMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Xóa đã chọn
                  </Button>
                </div>
              )}
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-white" data-testid={`table-technical-${k}`}>
                <div className="overflow-x-auto">
                <Table className="min-w-[800px]">
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      {user?.role === "manager" && (
                        <TableHead className="w-[40px] text-center">
                          <input 
                            type="checkbox"
                            checked={selectedTaskIds.size === visibleTasks.length && visibleTasks.length > 0}
                            onChange={toggleSelectAll}
                            className="w-4 h-4 rounded border-slate-300"
                          />
                        </TableHead>
                      )}
                      <TableHead className="w-[50px] text-center font-semibold">STT</TableHead>
                      <TableHead className="w-[180px] font-semibold">Khách hàng</TableHead>
                      <TableHead className="font-semibold">Công việc</TableHead>
                      <TableHead className="w-[120px] font-semibold">Trạng thái</TableHead>
                      <TableHead className="w-[100px] text-center font-semibold">Deadline</TableHead>
                      <TableHead className="w-[140px] font-semibold">Người thực hiện</TableHead>
                      <TableHead className="w-[120px] font-semibold">Người giao</TableHead>
                      <TableHead className="w-[60px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleTasks.map((t, index) => {
                      const assignee = users.find((u) => String(u.id) === String(t.assignedTo));
                      const createdBy = users.find((u) => String(u.id) === String(t.createdBy));
                      const isOverdue = !!t.deadline && new Date(t.deadline) < new Date() && t.status !== "completed";
                      const visual = getStatusVisual(t.status, isOverdue);
                      const Icon = visual.icon;

                      return (
                        <TableRow 
                          key={t.id} 
                          className={cn(
                            "hover:bg-slate-50 transition-colors cursor-pointer",
                            isOverdue && "bg-red-50/50",
                            selectedTaskIds.has(Number(t.id)) && "bg-blue-50"
                          )}
                          onClick={() => setSelectedTask(t)}
                          data-testid={`row-technical-task-${t.id}`}
                        >
                          {user?.role === "manager" && (
                            <TableCell className="text-center">
                              <input 
                                type="checkbox"
                                checked={selectedTaskIds.has(Number(t.id))}
                                onChange={() => toggleSelectTask(Number(t.id))}
                                onClick={(e) => e.stopPropagation()}
                                className="w-4 h-4 rounded border-slate-300"
                              />
                            </TableCell>
                          )}
                          <TableCell className="text-center font-medium text-slate-500" data-testid={`text-technical-stt-${t.id}`}>
                            {index + 1}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-0.5 text-xs" data-testid={`text-technical-customer-${t.id}`}>
                              {t.customerName && (
                                <div className="font-medium text-slate-900">{t.customerName}</div>
                              )}
                              {t.customerPhone && (
                                <div className="text-slate-600">{t.customerPhone}</div>
                              )}
                              {t.customerEmail && (
                                <div className="text-slate-500">{t.customerEmail}</div>
                              )}
                              {!t.customerName && !t.customerPhone && (
                                <span className="text-slate-400">-</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-slate-900" data-testid={`text-technical-task-title-${t.id}`}>
                                  {t.title}
                                </span>
                                {t.createdAt && (new Date().getTime() - new Date(t.createdAt).getTime()) < 24 * 60 * 60 * 1000 && (
                                  <Badge className="bg-green-500 hover:bg-green-500 text-white text-[10px] px-1.5 py-0 h-4 font-bold">
                                    NEW
                                  </Badge>
                                )}
                              </div>
                              <div className="text-xs text-slate-500 line-clamp-1" data-testid={`text-technical-task-desc-${t.id}`}>
                                {t.description}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={cn("font-medium gap-1", visual.badge)}
                              data-testid={`badge-technical-status-${t.id}`}
                            >
                              <Icon className={cn("h-3 w-3", t.status === "processing" && !isOverdue ? "animate-spin" : "")} />
                              {visual.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            {t.deadline ? (
                              <div
                                className={cn(
                                  "inline-flex items-center gap-1 text-xs font-medium",
                                  isOverdue ? "text-red-600" : "text-slate-600"
                                )}
                                data-testid={`text-technical-deadline-${t.id}`}
                              >
                                <Clock className="h-3 w-3" />
                                {format(new Date(t.deadline), "dd/MM/yyyy")}
                              </div>
                            ) : (
                              <span className="text-slate-400 text-xs">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-slate-700" data-testid={`text-technical-assignee-${t.id}`}>
                              {assignee?.name || "Chưa giao"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-slate-600" data-testid={`text-technical-createdby-${t.id}`}>
                              {createdBy?.name || "N/A"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => setSelectedTask(t)}
                              data-testid={`button-technical-view-${t.id}`}
                            >
                              <Eye className="h-4 w-4 text-slate-500" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                </div>
              </div>
              </>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle className="text-xl" data-testid="text-technical-create-title">Tạo task Kỹ thuật</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm" data-testid="label-technical-create-title">Tiêu đề</Label>
              <Input
                value={createTitle}
                onChange={(e) => setCreateTitle(e.target.value)}
                placeholder="VD: Setup hosting / fix bug giao diện..."
                className="h-10"
                data-testid="input-technical-create-title"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm" data-testid="label-technical-create-desc">Mô tả</Label>
              <Textarea
                value={createDesc}
                onChange={(e) => setCreateDesc(e.target.value)}
                placeholder="Mô tả yêu cầu, link tham chiếu, deadline mong muốn..."
                className="min-h-[120px]"
                data-testid="textarea-technical-create-desc"
              />
            </div>

            {customerLeads.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm" data-testid="label-technical-create-customer">Chọn khách hàng đã chốt (tùy chọn)</Label>
                  {selectedCustomerId && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => {
                        setSelectedCustomerId("");
                        setCustomerName("");
                        setCustomerPhone("");
                        setCustomerEmail("");
                        setCustomerSearch("");
                      }}
                      className="h-6 text-xs text-slate-500 hover:text-slate-700"
                    >
                      Xóa
                    </Button>
                  )}
                </div>
                <div className="relative">
                  <Input
                    placeholder="Tìm theo tên hoặc SĐT..."
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      setCustomerDropdownOpen(true);
                    }}
                    onFocus={() => setCustomerDropdownOpen(true)}
                    onBlur={() => setTimeout(() => setCustomerDropdownOpen(false), 200)}
                    className="h-10"
                    data-testid="input-technical-customer-search"
                  />
                  {customerDropdownOpen && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                      {customerLeads
                        .filter(lead => {
                          const search = customerSearch.toLowerCase();
                          const name = (lead.name || "").toLowerCase();
                          const phone = (lead.phone || "").toLowerCase();
                          return name.includes(search) || phone.includes(search);
                        })
                        .map((lead) => (
                          <div
                            key={lead.id}
                            className={cn(
                              "px-3 py-2 cursor-pointer hover:bg-slate-100 text-sm",
                              selectedCustomerId === String(lead.id) && "bg-blue-50"
                            )}
                            onClick={() => {
                              setSelectedCustomerId(String(lead.id));
                              setCustomerName(lead.name || "");
                              setCustomerPhone(lead.phone || "");
                              setCustomerEmail(lead.email || "");
                              setCustomerSearch(`${lead.name || lead.phone} - ${lead.phone}`);
                              setCustomerDropdownOpen(false);
                            }}
                            data-testid={`option-customer-${lead.id}`}
                          >
                            {lead.name || lead.phone} - {lead.phone}
                          </div>
                        ))}
                      {customerLeads.filter(lead => {
                        const search = customerSearch.toLowerCase();
                        const name = (lead.name || "").toLowerCase();
                        const phone = (lead.phone || "").toLowerCase();
                        return name.includes(search) || phone.includes(search);
                      }).length === 0 && (
                        <div className="px-3 py-2 text-sm text-slate-500">Không tìm thấy khách hàng</div>
                      )}
                    </div>
                  )}
                </div>
                {selectedCustomerId && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 mt-2">
                    <div className="text-xs text-blue-600 font-medium mb-1">Thông tin khách hàng:</div>
                    <div className="text-sm text-slate-900">
                      <div><strong>Tên:</strong> {customerName || "(Chưa có)"}</div>
                      <div><strong>SĐT:</strong> {customerPhone}</div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-sm" data-testid="label-technical-create-demolink">Link Demo (tùy chọn)</Label>
              <Input
                value={demoLink}
                onChange={(e) => setDemoLink(e.target.value)}
                placeholder="VD: https://example.com/demo"
                className="h-10"
                data-testid="input-technical-create-demolink"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm" data-testid="label-technical-create-account-username">Tài khoản (tùy chọn)</Label>
                <Input
                  value={accountUsername}
                  onChange={(e) => setAccountUsername(e.target.value)}
                  placeholder="Username"
                  className="h-10"
                  data-testid="input-technical-create-account-username"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm" data-testid="label-technical-create-account-password">Mật khẩu (tùy chọn)</Label>
                <Input
                  value={accountPassword}
                  onChange={(e) => setAccountPassword(e.target.value)}
                  placeholder="Password"
                  className="h-10"
                  data-testid="input-technical-create-account-password"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm" data-testid="label-technical-create-deadline">Deadline</Label>
                <Input
                  type="date"
                  value={createDeadline}
                  onChange={(e) => setCreateDeadline(e.target.value)}
                  className="h-10"
                  data-testid="input-technical-create-deadline"
                />
              </div>

              {canSelectAssignee ? (
                <div className="space-y-2">
                  <Label className="text-sm" data-testid="label-technical-create-assignee">Giao cho</Label>
                  <Select value={selectedAssignee} onValueChange={setSelectedAssignee}>
                    <SelectTrigger className="h-10" data-testid="select-technical-create-assignee">
                      <SelectValue placeholder="Chọn người thực hiện" />
                    </SelectTrigger>
                    <SelectContent>
                      {assignableUsers.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)} data-testid={`option-assignee-${u.id}`}>
                          {u.name} ({u.role === "head" ? "TP" : "NV"})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3" data-testid="card-technical-create-assignee">
                  <div className="text-xs text-slate-500">Mặc định giao cho</div>
                  <div className="mt-1 font-semibold text-slate-900" data-testid="text-technical-create-default-assignee">
                    {users.find((u) => u.id === headTechId)?.name || "Trưởng phòng Kỹ thuật"}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">Trưởng phòng + Quản lý sẽ phân bổ người xử lý.</div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                setIsCreateOpen(false);
                setCreateTitle("");
                setCreateDesc("");
                setCreateDeadline(new Date().toISOString().split('T')[0]);
                setSelectedCustomerId("");
                setCustomerName("");
                setCustomerPhone("");
                setCustomerEmail("");
                setDemoLink("");
                setAccountUsername("");
                setAccountPassword("");
                setSelectedAssignee("");
              }}
              data-testid="button-technical-create-cancel"
            >
              Huỷ
            </Button>
            <Button
              onClick={() => {
                if (!user) return;
                const title = createTitle.trim();
                const description = createDesc.trim();
                if (!title) {
                  toast({ title: "Thiếu tiêu đề", description: "Vui lòng nhập tiêu đề task" , variant: "destructive"});
                  return;
                }

                const finalAssignee = canSelectAssignee && selectedAssignee 
                  ? parseInt(selectedAssignee) 
                  : headTechId;

                const taskData: any = {
                  title,
                  description: description || "(Không có mô tả)",
                  status: "waiting",
                  assignedTo: finalAssignee,
                  deadline: createDeadline || undefined,
                  department: "technical",
                  priority: "medium",
                  demoLink: demoLink.trim() || undefined,
                  accountUsername: accountUsername.trim() || undefined,
                  accountPassword: accountPassword.trim() || undefined,
                };

                // Add customer data if selected
                if (selectedCustomerId) {
                  taskData.leadId = parseInt(selectedCustomerId);
                  taskData.customerName = customerName;
                  taskData.customerPhone = customerPhone;
                  taskData.customerEmail = customerEmail;
                }

                createTaskMutation.mutate(taskData);
              }}
              disabled={createTaskMutation.isPending}
              data-testid="button-technical-create-submit"
            >
              {createTaskMutation.isPending ? "Đang tạo..." : "Tạo task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!selectedTask}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTask(null);
            setNoteDraft("");
          }
        }}
      >
        <DialogContent className="sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle className="text-xl" data-testid="text-technical-detail-title">
              {selectedTask?.title}
            </DialogTitle>
          </DialogHeader>

          {selectedTask && (() => {
            const notes = taskNotesById[selectedTask.id] || [];
            const isOverdue = !!selectedTask.deadline && new Date(selectedTask.deadline) < new Date() && selectedTask.status !== "completed";
            const visual = getStatusVisual(selectedTask.status, isOverdue);
            const assignee = users.find((u) => u.id === selectedTask.assignedTo);
            const creator = users.find((u) => u.id === selectedTask.createdBy);
            const Icon = visual.icon;

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2" data-testid="group-technical-detail-meta">
                  <Badge variant="outline" className={cn("font-semibold gap-1.5", visual.badge)} data-testid="badge-technical-detail-status">
                    <Icon className={cn("h-3.5 w-3.5", selectedTask.status === "processing" && !isOverdue ? "animate-spin" : "")} />
                    {visual.label}
                  </Badge>
                </div>

                {selectedTask.description && (
                  <p className="text-sm text-slate-700 bg-slate-50 rounded-md p-3 border" data-testid="text-technical-detail-description">
                    {selectedTask.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 text-sm">
                  {(selectedTask as any).customerName && (
                    <>
                      <div className="text-slate-500">Khách hàng:</div>
                      <div className="font-medium text-right" data-testid="text-technical-detail-customer-name">{(selectedTask as any).customerName}</div>
                      <div className="text-slate-500">SĐT:</div>
                      <div className="font-medium text-right" data-testid="text-technical-detail-customer-phone">{(selectedTask as any).customerPhone}</div>
                    </>
                  )}
                  {(selectedTask as any).demoLink && (
                    <>
                      <div className="text-slate-500">Demo:</div>
                      <div className="text-right">
                        <a href={(selectedTask as any).demoLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-xs break-all" data-testid="link-technical-detail-demo">
                          {(selectedTask as any).demoLink.length > 30 ? (selectedTask as any).demoLink.slice(0, 30) + "..." : (selectedTask as any).demoLink}
                        </a>
                      </div>
                    </>
                  )}
                  {(selectedTask as any).accountUsername && (
                    <>
                      <div className="text-slate-500">Tài khoản:</div>
                      <div className="font-mono font-medium text-right" data-testid="text-technical-detail-account-username">{(selectedTask as any).accountUsername}</div>
                    </>
                  )}
                  {(selectedTask as any).accountPassword && (
                    <>
                      <div className="text-slate-500">Mật khẩu:</div>
                      <div className="font-mono font-medium text-right" data-testid="text-technical-detail-account-password">{(selectedTask as any).accountPassword}</div>
                    </>
                  )}
                  <div className="text-slate-500">Người giao:</div>
                  <div className="font-medium text-right" data-testid="text-technical-detail-creator">{creator?.name || "N/A"}</div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div data-testid="card-technical-detail-assignee">
                    <Label className="text-xs text-slate-500 mb-1 block">Người thực hiện</Label>
                    {(user?.role === "manager" || (user?.role === "head" && user?.department === "technical")) ? (
                      <Select
                        value={selectedTask.assignedTo?.toString() || ""}
                        onValueChange={(val) => {
                          const newAssigneeId = parseInt(val);
                          updateTaskMutation.mutate({ id: selectedTask.id, assignedTo: newAssigneeId });
                          setSelectedTask((prev) => (prev ? { ...prev, assignedTo: newAssigneeId } : prev));
                        }}
                        data-testid="select-technical-detail-assignee"
                      >
                        <SelectTrigger className="h-9" data-testid="select-trigger-technical-detail-assignee">
                          <SelectValue placeholder="Chọn" />
                        </SelectTrigger>
                        <SelectContent>
                          {users
                            .filter(u => u.department === "technical")
                            .filter(u => user?.role === "manager" || u.role !== "manager")
                            .map(u => (
                              <SelectItem key={u.id} value={u.id.toString()} data-testid={`option-assignee-${u.id}`}>
                                {u.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="font-medium text-slate-900 h-9 flex items-center" data-testid="text-technical-detail-assignee">
                        {assignee?.name || "Chưa giao"}
                      </div>
                    )}
                  </div>

                  <div data-testid="card-technical-detail-deadline">
                    <Label className="text-xs text-slate-500 mb-1 block">Deadline</Label>
                    <Input
                      type="date"
                      className="h-9"
                      value={(() => {
                        if (!selectedTask.deadline) return "";
                        try {
                          const d = new Date(selectedTask.deadline);
                          if (isNaN(d.getTime())) return "";
                          return format(d, "yyyy-MM-dd");
                        } catch { return ""; }
                      })()}
                      onChange={(e) => {
                        const newDeadline = e.target.value;
                        if (newDeadline) {
                          updateTaskMutation.mutate({ id: selectedTask.id, deadline: newDeadline });
                          setSelectedTask((prev) => (prev ? { ...prev, deadline: new Date(newDeadline) } : prev));
                        }
                      }}
                      disabled={user?.role !== "manager"}
                      data-testid="input-technical-detail-deadline"
                    />
                    {user?.role !== "manager" && (
                      <p className="text-xs text-slate-400 mt-1">Chỉ quản trị viên mới có thể thay đổi deadline</p>
                    )}
                  </div>

                  <div data-testid="card-technical-detail-status-update">
                    <Label className="text-xs text-slate-500 mb-1 block">Trạng thái</Label>
                    {user?.department === "sales" ? (
                      <div className="h-9 px-3 py-2 rounded-md border border-slate-200 bg-slate-50 text-sm text-slate-700">
                        {selectedTask.status === "waiting" && "Chờ xử lý"}
                        {selectedTask.status === "processing" && "Đang xử lý"}
                        {selectedTask.status === "pending_approval" && "Chờ duyệt"}
                        {selectedTask.status === "completed" && "Hoàn thành"}
                        {selectedTask.status === "overdue" && "Chậm"}
                      </div>
                    ) : (
                      <Select
                        value={selectedTask.status}
                        onValueChange={(val) => {
                          updateTaskMutation.mutate({ id: selectedTask.id, status: val });
                          setSelectedTask((prev) => (prev ? { ...prev, status: val as any } : prev));
                        }}
                        data-testid="select-technical-detail-status"
                      >
                        <SelectTrigger className="h-9" data-testid="select-trigger-technical-detail-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="waiting" data-testid="option-technical-detail-waiting">Chờ xử lý</SelectItem>
                          <SelectItem value="processing" data-testid="option-technical-detail-processing">Đang xử lý</SelectItem>
                          <SelectItem value="pending_approval" data-testid="option-technical-detail-pending-approval">Chờ duyệt</SelectItem>
                          <SelectItem value="completed" data-testid="option-technical-detail-completed">Hoàn thành</SelectItem>
                          <SelectItem value="overdue" data-testid="option-technical-detail-overdue">Chậm</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-4" data-testid="card-technical-detail-notes">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <Label className="text-xs uppercase tracking-wide text-slate-500">Ghi chú</Label>
                      <div className="text-xs text-slate-500 mt-1" data-testid="text-technical-notes-count">
                        {notes.length} ghi chú
                      </div>
                    </div>
                    <MessageSquarePlus className="h-5 w-5 text-slate-400" />
                  </div>

                  <div className="mt-3 space-y-3">
                    {notes.length === 0 ? (
                      <div className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-md p-3" data-testid="empty-technical-notes">
                        Chưa có ghi chú nào.
                      </div>
                    ) : (
                      <div className="space-y-2" data-testid="list-technical-notes">
                        {notes
                          .slice()
                          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                          .map((n) => {
                            const authorName = users.find((u) => u.id === n.authorId)?.name || "N/A";
                            return (
                              <div
                                key={n.id}
                                className="rounded-md border border-slate-200 bg-slate-50 p-3"
                                data-testid={`note-technical-${n.id}`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="text-sm font-semibold text-slate-800" data-testid={`text-technical-note-author-${n.id}`}>
                                      {authorName}
                                    </div>
                                    <div className="text-xs text-slate-500" data-testid={`text-technical-note-time-${n.id}`}>
                                      {format(new Date(n.createdAt), "dd/MM/yyyy HH:mm")}
                                    </div>
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-slate-400 hover:text-red-600"
                                    onClick={() => {
                                      setTaskNotesById((prev) => ({
                                        ...prev,
                                        [selectedTask.id]: (prev[selectedTask.id] || []).filter((x) => x.id !== n.id),
                                      }));
                                    }}
                                    data-testid={`button-technical-note-delete-${n.id}`}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                                <div className="mt-2 text-sm text-slate-700 whitespace-pre-wrap" data-testid={`text-technical-note-content-${n.id}`}>
                                  {n.content}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}

                    <div className="pt-2" data-testid="form-technical-note">
                      <Label className="text-xs uppercase tracking-wide text-slate-500">Thêm ghi chú</Label>
                      <div className="mt-2 space-y-2">
                        <Textarea
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder="Nhập ghi chú..."
                          className="min-h-[90px]"
                          data-testid="textarea-technical-note"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            onClick={() => setNoteDraft("")}
                            data-testid="button-technical-note-clear"
                          >
                            Xoá nháp
                          </Button>
                          <Button
                            onClick={() => {
                              const content = noteDraft.trim();
                              if (!content) return;
                              const note = {
                                id: `tn-${Date.now()}`,
                                content,
                                authorId: user?.id || "1",
                                createdAt: new Date().toISOString(),
                              };
                              setTaskNotesById((prev) => ({
                                ...prev,
                                [selectedTask.id]: [note, ...(prev[selectedTask.id] || [])],
                              }));
                              setNoteDraft("");
                            }}
                            data-testid="button-technical-note-add"
                          >
                            Thêm ghi chú
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setSelectedTask(null)} data-testid="button-technical-detail-close">
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
