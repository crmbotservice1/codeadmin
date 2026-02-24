import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Task, Lead } from "@shared/schema";
import { BarChart3, Users, TrendingUp, CheckCircle2, Clock, AlertTriangle } from "lucide-react";

export default function ReportsDashboard() {
  const { user } = useAuth();

  const { data: tasksData } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });
  const tasks = tasksData || [];

  const { data: leadsData } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
  });
  const leads = leadsData || [];

  const { data: usersData } = useQuery<any[]>({
    queryKey: ["/api/users"],
  });
  const users = usersData || [];

  const now = new Date();
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Task statistics
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === "completed").length;
  const processingTasks = tasks.filter(t => t.status === "processing" || t.status === "waiting").length;
  const overdueTasks = tasks.filter(t => {
    if (!t.deadline || t.status === "completed") return false;
    return new Date(t.deadline) < now;
  }).length;

  // Lead statistics
  const totalLeads = leads.length;
  const newLeadsThisMonth = leads.filter(l => {
    if (!l.createdAt) return false;
    return new Date(l.createdAt) >= thisMonth;
  }).length;
  const convertedLeads = leads.filter(l => l.status === "customer").length;
  const conversionRate = totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0;

  // Department statistics
  const salesTasks = tasks.filter(t => t.department === "sales").length;
  const technicalTasks = tasks.filter(t => t.department === "technical").length;
  const contentTasks = tasks.filter(t => t.department === "content").length;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
        <BarChart3 className="w-8 h-8 text-blue-600" />
        Báo cáo tổng hợp
      </h1>

      {/* Task Overview */}
      <div>
        <h2 className="text-xl font-semibold text-slate-700 mb-4">Tổng quan Công việc</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
                <BarChart3 className="w-4 h-4" /> Tổng số công việc
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-slate-800">{totalTasks}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-500" /> Hoàn thành
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">{completedTasks}</p>
              <p className="text-xs text-slate-400">{totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}%</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-500" /> Đang xử lý
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{processingTasks}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" /> Quá hạn
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-red-600">{overdueTasks}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Lead Overview */}
      <div>
        <h2 className="text-xl font-semibold text-slate-700 mb-4">Tổng quan Khách hàng</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
                <Users className="w-4 h-4" /> Tổng số leads
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-slate-800">{totalLeads}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-500" /> Leads tháng này
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">{newLeadsThisMonth}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-500" /> Đã chuyển đổi
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{convertedLeads}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-500" /> Tỷ lệ chuyển đổi
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">{conversionRate}%</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Department Overview */}
      <div>
        <h2 className="text-xl font-semibold text-slate-700 mb-4">Công việc theo phòng ban</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Kinh doanh (Sales)</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-green-600">{salesTasks}</p>
              <p className="text-xs text-slate-400">công việc</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Kỹ thuật</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{technicalTasks}</p>
              <p className="text-xs text-slate-400">công việc</p>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-purple-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-500">Content Marketing</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-600">{contentTasks}</p>
              <p className="text-xs text-slate-400">công việc</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Team Overview */}
      <div>
        <h2 className="text-xl font-semibold text-slate-700 mb-4">Nhân sự</h2>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-center gap-8">
              <div className="text-center">
                <p className="text-4xl font-bold text-slate-800">{users.length}</p>
                <p className="text-sm text-slate-500">Tổng nhân viên</p>
              </div>
              <div className="h-16 w-px bg-slate-200" />
              <div className="text-center">
                <p className="text-4xl font-bold text-green-600">{users.filter(u => u.isOnline).length}</p>
                <p className="text-sm text-slate-500">Đang online</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
