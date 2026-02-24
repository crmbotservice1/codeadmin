import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { TASKS, Task } from "@/lib/mockData";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear, addMonths } from "date-fns";
import { vi } from "date-fns/locale";
import { Plus, Search, Calendar as CalendarIcon, Clock, AlertCircle, User as UserIcon, Phone, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useLocation, useSearch } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Lead, User as UserType } from "@shared/schema";

export default function TaskDashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [departmentTab, setDepartmentTab] = useState<string>("all");
  const [rangeMode, setRangeMode] = useState<"all" | "year" | "month">("month");
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [month, setMonth] = useState<Date>(() => startOfMonth(new Date()));
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const search = useSearch();

  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  
  const isAdmin = user?.role === "manager";
  const isHead = user?.role === "head";

  // Mutation for updating task
  const updateTaskMutation = useMutation({
    mutationFn: async (data: { id: string | number; status?: string; deadline?: string }) => {
      return apiRequest(`/api/tasks/${data.id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({ title: "Đã cập nhật công việc" });
    },
    onError: () => {
      toast({ title: "Lỗi cập nhật", variant: "destructive" });
    },
  });

  // Fetch tasks from API
  const { data: tasksData } = useQuery<Task[]>({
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

  // Fetch leads from API
  const { data: leadsData } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
  });
  const leads = leadsData || [];

  // Fetch users from API
  const { data: usersData } = useQuery<UserType[]>({
    queryKey: ["/api/users"],
  });
  const apiUsers = usersData || [];

  // Convert follow-ups to tasks
  const followUpTasks = useMemo(() => {
    if (!user) return [];
    
    // Only for sales dept and admin
    if (user.department !== 'sales' && user.role !== 'manager') {
      return [];
    }
    
    return leads
      .filter(lead => {
         if (!lead.nextFollowUp) return false;
         // Filter by permission
         if (user.role === 'manager') return true;
         if (user.role === 'head' && user.department === 'sales') return true;
         return lead.assignedTo === Number(user.id);
      })
      .map(lead => ({
        id: `fu-${lead.id}`,
        title: `📞 Chăm sóc khách: ${lead.name || lead.phone}`,
        description: `Lịch hẹn gọi lại cho khách hàng ${lead.name} (${lead.phone}).`,
        status: "waiting" as const,
        assignedTo: lead.assignedTo ? String(lead.assignedTo) : undefined,
        createdBy: (lead as any).createdBy ? String((lead as any).createdBy) : "",
        createdAt: lead.createdAt ? new Date(lead.createdAt).toISOString() : new Date().toISOString(),
        deadline: lead.nextFollowUp ? new Date(lead.nextFollowUp).toISOString() : undefined,
        department: "sales" as const,
        isFollowUp: true,
        leadId: lead.id
      }));
  }, [user, leads]);

  // Filter tasks based on search and user role
  const allTasks = [...tasks, ...followUpTasks];

  const filteredTasks = useMemo(() => {
    const start = rangeMode === "year" ? startOfYear(new Date(year, 0, 1)) : rangeMode === "all" ? new Date(0) : startOfMonth(month);
    const end = rangeMode === "year" ? endOfYear(new Date(year, 0, 1)) : rangeMode === "all" ? new Date(8640000000000000) : endOfMonth(month);

    return allTasks
      .filter((task) => {
        const matchesSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase());
        
        // Date range filter
        const taskDate = task.deadline ? new Date(task.deadline) : new Date(task.createdAt);
        const matchesDate = taskDate >= start && taskDate <= end;
        
        // Permission filter based on role
        let matchesPermission = false;
        
        if (user?.role === "manager") {
          // Admin sees all tasks, can filter by department tab
          matchesPermission = true;
          if (departmentTab !== "all") {
            if (departmentTab === "sales" && task.department !== "sales") return false;
            if (departmentTab === "technical" && task.department !== "technical") return false;
            if (departmentTab === "content" && task.department !== "content") return false;
          }
        } else if (user?.role === "head") {
          // Head sees all tasks in their department
          matchesPermission = task.department === user.department;
        } else {
          // Employee sees tasks assigned to them in their department
          const isAssignedToMe = String(task.assignedTo) === String(user?.id);
          const isInMyDept = task.department === user?.department;
          matchesPermission = isAssignedToMe && isInMyDept;
        }
        
        return matchesSearch && matchesPermission && matchesDate;
      })
      .sort((a, b) => {
        // Sort by deadline ascending (nearest first)
        if (!a.deadline && !b.deadline) return 0;
        if (!a.deadline) return 1; // No deadline at the bottom
        if (!b.deadline) return -1;
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      });
  }, [allTasks, searchTerm, departmentTab, user, rangeMode, year, month]);

  const getStatusColor = (status: Task["status"]) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-700 border-green-200";
      case "processing": return "bg-blue-100 text-blue-700 border-blue-200";
      case "waiting": return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "overdue": return "bg-red-100 text-red-700 border-red-200";
      case "not_processed": return "bg-orange-100 text-orange-700 border-orange-200";
      default: return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const getStatusLabel = (status: Task["status"]) => {
    switch (status) {
      case "completed": return "Đã hoàn thành";
      case "processing": return "Đang xử lý";
      case "waiting": return "Chờ nhận việc";
      case "not_processed": return "Chưa xử lý";
      case "overdue": return "Chậm deadline";
      default: return status;
    }
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    const newTask: Task = {
      id: `t${Date.now()}`,
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      assignedTo: formData.get("assignedTo") as string,
      status: "waiting",
      createdBy: user?.id ? String(user.id) : "1",
      createdAt: new Date().toISOString(),
      deadline: formData.get("deadline") ? new Date(formData.get("deadline") as string).toISOString() : undefined,
      department: user?.department || "sales", // Default to user dept
    };

    setTasks([newTask, ...tasks]);
    setIsCreateOpen(false);
    toast({ title: "Tạo công việc thành công" });
  };

  const canCreateTask = user?.role === "manager" || user?.role === "head";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Quản lý công việc</h1>
          <p className="text-slate-500">
            {isAdmin ? "Theo dõi tiến độ công việc toàn công ty" : 
             user?.role === "head" ? `Theo dõi tiến độ công việc của phòng ${user.department === 'sales' ? 'Kinh doanh' : user.department === 'technical' ? 'Kỹ thuật' : 'Content'}` :
             "Công việc của bạn"}
          </p>
        </div>
        {canCreateTask && (
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 shadow-md">
                <Plus className="mr-2 h-4 w-4" /> Tạo công việc mới
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Tạo công việc mới</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateTask} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Tiêu đề công việc</Label>
                  <Input id="title" name="title" required placeholder="VD: Thiết kế banner tết..." />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Mô tả chi tiết</Label>
                  <Textarea id="description" name="description" placeholder="Mô tả yêu cầu..." rows={3} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="assignedTo">Giao cho nhân viên</Label>
                    <Select name="assignedTo" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn nhân viên" />
                      </SelectTrigger>
                      <SelectContent>
                        {apiUsers.filter(u => u.role !== "manager" && (user?.role === "manager" || u.department === user?.department)).map(u => (
                          <SelectItem key={u.id} value={String(u.id)}>{u.name} ({u.role === 'head' ? 'TP' : 'NV'})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="deadline">Hạn chót (Deadline)</Label>
                    <Input id="deadline" name="deadline" type="date" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit">Tạo công việc</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 flex-wrap">
        <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200 shadow-sm max-w-md flex-1">
          <Search className="w-5 h-5 text-slate-400 ml-2" />
          <Input 
            className="border-none shadow-none focus-visible:ring-0 h-9" 
            placeholder="Tìm kiếm công việc..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Month/Year Filter */}
        <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
          <Select value={rangeMode} onValueChange={(v) => setRangeMode(v as "all" | "year" | "month")}>
            <SelectTrigger className="w-[120px] border-none shadow-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả</SelectItem>
              <SelectItem value="year">Theo năm</SelectItem>
              <SelectItem value="month">Theo tháng</SelectItem>
            </SelectContent>
          </Select>

          {rangeMode === "year" && (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => setYear(y => y - 1)}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="font-medium min-w-[60px] text-center">{year}</span>
              <Button variant="ghost" size="icon" onClick={() => setYear(y => y + 1)}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}

          {rangeMode === "month" && (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={() => setMonth(m => addMonths(m, -1))}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="font-medium min-w-[100px] text-center">
                {format(month, "MMMM yyyy", { locale: vi })}
              </span>
              <Button variant="ghost" size="icon" onClick={() => setMonth(m => addMonths(m, 1))}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Department tabs for admin */}
      {isAdmin && (
        <Tabs value={departmentTab} onValueChange={setDepartmentTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-white border border-slate-200 h-11">
            <TabsTrigger value="all" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700">
              Tất cả ({allTasks.length})
            </TabsTrigger>
            <TabsTrigger value="sales" className="data-[state=active]:bg-purple-100 data-[state=active]:text-purple-700">
              Kinh doanh ({allTasks.filter(t => t.department === 'sales').length})
            </TabsTrigger>
            <TabsTrigger value="technical" className="data-[state=active]:bg-green-100 data-[state=active]:text-green-700">
              Kỹ thuật ({allTasks.filter(t => t.department === 'technical').length})
            </TabsTrigger>
            <TabsTrigger value="content" className="data-[state=active]:bg-orange-100 data-[state=active]:text-orange-700">
              Content Marketing ({allTasks.filter(t => t.department === 'content').length})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      )}

      {/* Task count for non-admin */}
      {!isAdmin && (
        <div className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
          <span className="text-sm text-slate-600">
            Công việc của {user?.role === "head" ? "phòng" : "bạn"}: <strong className="text-blue-600">{filteredTasks.length}</strong> công việc
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTasks.map((task) => {
          const assignee = apiUsers.find(u => String(u.id) === task.assignedTo);
          const isOverdue = task.deadline && new Date(task.deadline) < new Date() && task.status !== "completed";

          return (
            <div key={task.id} onClick={() => setSelectedTask(task)} className="cursor-pointer">
            <Card className="hover:shadow-md transition-shadow border-slate-200 h-full flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start gap-2">
                  <Badge variant="outline" className={cn("font-medium", getStatusColor(task.status))}>
                    {getStatusLabel(task.status)}
                  </Badge>
                  {isOverdue && (
                    <Badge variant="destructive" className="flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Overdue
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg leading-tight pt-2">{task.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 flex-1 flex flex-col">
                <p className="text-sm text-slate-500 line-clamp-2 flex-1">{task.description}</p>
                
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <UserIcon className="w-4 h-4" /> Người thực hiện:
                    </span>
                    <span className="font-medium text-slate-700">{assignee?.name || "Chưa giao"}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-4 h-4" /> Deadline:
                    </span>
                    <span className={cn("font-medium", isOverdue ? "text-red-600" : "text-slate-700")}>
                      {task.deadline ? format(new Date(task.deadline), "dd/MM/yyyy") : "Không có"}
                    </span>
                  </div>
                </div>

                  {/* Quick Actions based on role and overdue status */}
                {(() => {
                  const isOwnTask = String(user?.id) === String(task.assignedTo);
                  const isSameDept = user?.department === task.department;
                  
                  // Permission logic:
                  // Admin: can edit all tasks (status + deadline), even if overdue
                  // Head: can edit status of tasks in their dept, but NOT if overdue
                  // Employee: can edit status of their own tasks, but NOT if overdue
                  
                  const canEditStatus = isAdmin || 
                    (isHead && isSameDept && !isOverdue) || 
                    (isOwnTask && !isOverdue);
                  
                  if ((task as any).isFollowUp) {
                    return (
                      <div className="pt-2" onClick={(e) => e.stopPropagation()}>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="w-full text-blue-600 border-blue-200 hover:bg-blue-50 h-8 text-xs"
                          onClick={() => setLocation(`/dashboard/sales?leadId=${(task as any).leadId}`)}
                        >
                          <Phone className="w-3 h-3 mr-2" /> Gọi ngay
                        </Button>
                      </div>
                    );
                  }
                  
                  if (canEditStatus && task.status !== "completed") {
                    return (
                      <div className="pt-2" onClick={(e) => e.stopPropagation()}>
                        <Select 
                          value={task.status}
                          onValueChange={(val) => {
                            updateTaskMutation.mutate({ id: task.id, status: val });
                          }}
                        >
                          <SelectTrigger className="w-full h-8 text-xs">
                            <SelectValue placeholder="Cập nhật tiến độ" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="waiting">Chờ xử lý</SelectItem>
                            <SelectItem value="processing">Đang xử lý</SelectItem>
                            <SelectItem value="completed">Đã hoàn thành</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    );
                  }
                  
                  if (isOverdue && !isAdmin) {
                    return (
                      <div className="pt-2 text-xs text-red-500 text-center">
                        Quá hạn - Không thể cập nhật
                      </div>
                    );
                  }
                  
                  return null;
                })()}
              </CardContent>
            </Card>
            </div>
          );
        })}

        {/* Task Detail Dialog */}
        <Dialog open={!!selectedTask} onOpenChange={(open) => !open && setSelectedTask(null)}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <div className="flex justify-between items-start mr-6">
                <div>
                  <DialogTitle className="text-xl mb-1">{selectedTask?.title}</DialogTitle>
                  <div className="flex gap-2 mt-2">
                    {selectedTask && (
                      <Badge variant="outline" className={cn("font-medium", getStatusColor(selectedTask.status))}>
                        {getStatusLabel(selectedTask.status)}
                      </Badge>
                    )}
                    {(selectedTask as any)?.isFollowUp && (
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                        <Phone className="w-3 h-3 mr-1" /> Call
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </DialogHeader>
            
            <div className="py-4 space-y-6">
              {/* Extra Lead Info for Follow Up Tasks */}
              {(selectedTask as any)?.isFollowUp && (() => {
                const lead = leads.find(l => l.id === (selectedTask as any).leadId);
                if (lead) {
                   return (
                    <div className="space-y-4 mb-4">
                      <div className="grid grid-cols-2 gap-4 bg-blue-50 p-4 rounded-lg border border-blue-100">
                         <div>
                            <Label className="text-blue-600 mb-1 block text-xs uppercase tracking-wide">Số điện thoại</Label>
                            <div className="font-bold text-slate-800 flex items-center gap-2">
                               <Phone className="w-4 h-4" /> {lead.phone}
                            </div>
                         </div>
                         <div>
                            <Label className="text-blue-600 mb-1 block text-xs uppercase tracking-wide">Phân loại khách</Label>
                            <Badge variant="outline" className="bg-white">
                               {lead.status === 'new' ? 'Khách mới' : 
                                lead.status === 'interested' ? 'Quan tâm' : 
                                lead.status === 'customer' ? 'Đã chốt' : 
                                lead.status === 'no_response' ? 'K nghe máy' : 'Spam'}
                            </Badge>
                         </div>
                         <div>
                            <Label className="text-blue-600 mb-1 block text-xs uppercase tracking-wide">Loại dịch vụ</Label>
                            <Badge variant="outline" className="bg-white">
                               {lead.dataType === "website_design" ? "Thiết kế web" :
                                lead.dataType === "scan_number" ? "Quét Số" :
                                lead.dataType === "google_map" ? "Seeding" : 
                                lead.dataType === "ads_campaign" ? "Quảng Cáo" :
                                lead.dataType === "other" ? "Khác" : lead.dataType}
                            </Badge>
                         </div>
                      </div>
                      {(lead as any).notes && (lead as any).notes.length > 0 && (
                        <div className="bg-amber-50 p-4 rounded-lg border border-amber-100">
                          <Label className="text-amber-700 mb-2 block text-xs uppercase tracking-wide">Ghi chú</Label>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {(lead as any).notes.map((note: any, idx: number) => (
                              <div key={idx} className="text-sm text-slate-700 bg-white p-2 rounded border border-amber-100">
                                <span className="font-medium">{note.author}:</span> {note.content}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                   );
                }
                return null;
              })()}

              <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
                <Label className="text-slate-500 mb-1.5 block text-xs uppercase tracking-wide">Mô tả công việc</Label>
                <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{selectedTask?.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label className="text-slate-500 mb-1.5 block text-xs uppercase tracking-wide">Người thực hiện</Label>
                  <div className="flex items-center gap-2 font-medium text-slate-800">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                      <UserIcon className="w-4 h-4 text-slate-500" />
                    </div>
                    {apiUsers.find(u => String(u.id) === selectedTask?.assignedTo)?.name || "Chưa giao"}
                  </div>
                </div>
                
                <div>
                  <Label className="text-slate-500 mb-1.5 block text-xs uppercase tracking-wide">Người giao việc</Label>
                  <div className="flex items-center gap-2 font-medium text-slate-800">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200">
                      <UserIcon className="w-4 h-4 text-slate-500" />
                    </div>
                    {apiUsers.find(u => String(u.id) === selectedTask?.createdBy)?.name || "N/A"}
                  </div>
                </div>

                <div>
                  <Label className="text-slate-500 mb-1.5 block text-xs uppercase tracking-wide">Thời hạn</Label>
                  {isAdmin ? (
                    <Input
                      type="date"
                      value={selectedTask?.deadline ? new Date(selectedTask.deadline).toISOString().split('T')[0] : ''}
                      onChange={(e) => {
                        if (selectedTask && e.target.value) {
                          updateTaskMutation.mutate({ id: selectedTask.id, deadline: e.target.value });
                          setSelectedTask({ ...selectedTask, deadline: e.target.value });
                        }
                      }}
                      className="h-9"
                    />
                  ) : (
                    <div className="flex items-center gap-2 font-medium text-slate-800">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {selectedTask?.deadline ? format(new Date(selectedTask.deadline), "dd/MM/yyyy") : "Không có"}
                    </div>
                  )}
                </div>

                <div>
                  <Label className="text-slate-500 mb-1.5 block text-xs uppercase tracking-wide">Ngày tạo</Label>
                  <div className="flex items-center gap-2 font-medium text-slate-800">
                    <CalendarIcon className="w-4 h-4 text-slate-400" />
                    {selectedTask?.createdAt ? format(new Date(selectedTask.createdAt), "dd/MM/yyyy") : "N/A"}
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="sm:justify-between gap-2 border-t pt-4">
              <Button variant="ghost" onClick={() => setSelectedTask(null)}>Đóng</Button>
              
              {(selectedTask as any)?.isFollowUp ? (
                 <Button onClick={() => setLocation(`/dashboard/sales?leadId=${(selectedTask as any).leadId}`)} className="bg-blue-600 hover:bg-blue-700">
                   Xem chi tiết
                 </Button>
              ) : (() => {
                if (!selectedTask) return null;
                const isOwnTask = String(user?.id) === String(selectedTask.assignedTo);
                const isSameDept = user?.department === selectedTask.department;
                const selectedIsOverdue = selectedTask.deadline && new Date(selectedTask.deadline) < new Date() && selectedTask.status !== "completed";
                
                // Admin can always edit, Head/Employee cannot edit if overdue
                const canMarkComplete = isAdmin || 
                  (isHead && isSameDept && !selectedIsOverdue) || 
                  (isOwnTask && !selectedIsOverdue);
                
                if (selectedTask.status === "completed") return null;
                
                if (canMarkComplete) {
                  return (
                    <div className="flex gap-2">
                      <Select 
                        value={selectedTask.status}
                        onValueChange={(val) => {
                          updateTaskMutation.mutate({ id: selectedTask.id, status: val });
                          setSelectedTask({ ...selectedTask, status: val as any });
                        }}
                      >
                        <SelectTrigger className="w-[140px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="waiting">Chờ xử lý</SelectItem>
                          <SelectItem value="processing">Đang xử lý</SelectItem>
                          <SelectItem value="completed">Hoàn thành</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button onClick={() => {
                        updateTaskMutation.mutate({ id: selectedTask.id, status: "completed" });
                        setSelectedTask(null);
                      }} className="bg-green-600 hover:bg-green-700">
                        Hoàn thành
                      </Button>
                    </div>
                  );
                } else if (selectedIsOverdue) {
                  return (
                    <span className="text-sm text-red-500">Quá hạn - Không thể cập nhật</span>
                  );
                }
                return null;
              })()}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {filteredTasks.length === 0 && (
          <div className="col-span-full text-center py-12 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-300">
            <UserIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Không tìm thấy công việc nào</p>
          </div>
        )}
      </div>
    </div>
  );
}
