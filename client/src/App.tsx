import { Switch, Route, Redirect, Router as WouterRouter } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { AuthProvider, useAuth } from "./lib/auth";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import DashboardLayout from "@/pages/dashboard-layout";
import AuthPage from "@/pages/auth-page";
import NotFound from "@/pages/not-found";
import TaskDashboard from "@/pages/task-dashboard";
import SalesDashboard from "@/pages/sales-dashboard";
import AdminUsersPage from "@/pages/admin-users";
import ChatDashboard from "@/pages/chat-dashboard";
import TechnicalTasksDashboard from "./pages/technical-dashboard";
import ContentTasksDashboard from "./pages/content-dashboard";
import ReportsDashboard from "./pages/reports-dashboard";
import { Lead, Task } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Phone, Clock, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";

function PrivateRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;

  if (!user) {
    return <Redirect to="/login" />;
  }

  return (
    <DashboardLayout>
      <Component {...rest} />
    </DashboardLayout>
  );
}

function OverviewDashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const isSalesDepartment = user?.department === "sales" || (user?.department as string) === "board" || user?.role === "manager";
  const isTechnicalDepartment = user?.department === "technical";
  const isContentDepartment = user?.department === "content";

  const { data: leadsData } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
    enabled: isSalesDepartment,
  });
  const leads = leadsData || [];

  const { data: tasksData } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });
  const tasks = tasksData || [];

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Leads are already filtered by user permissions from API
  const upcomingFollowUps = leads.filter((lead) => {
    if (!lead.nextFollowUp) return false;
    const followUpTime = new Date(lead.nextFollowUp);
    return followUpTime < new Date(now.getTime() + 24 * 60 * 60 * 1000);
  }).sort((a, b) => new Date(a.nextFollowUp!).getTime() - new Date(b.nextFollowUp!).getTime());

  // Count actual tasks being processed (status: processing or waiting)
  const processingTasks = tasks.filter(t => t.status === "processing" || t.status === "waiting").length;
  
  // Count leads created today
  const newLeadsToday = leads.filter(l => {
    if (!l.createdAt) return false;
    const createdDate = new Date(l.createdAt);
    return createdDate >= todayStart;
  }).length;
  
  // Count leads with overdue follow-ups (follow-up time has passed)
  const overdueFollowUps = leads.filter(l => {
    if (!l.nextFollowUp) return false;
    const followUpTime = new Date(l.nextFollowUp);
    return followUpTime < now;
  }).length;

  // Tasks with upcoming deadline (next 24 hours) for Technical/Content departments
  const upcomingDeadlineTasks = tasks.filter(t => {
    if (!t.deadline) return false;
    if (t.status === "completed") return false;
    const deadlineTime = new Date(t.deadline);
    return deadlineTime < new Date(now.getTime() + 24 * 60 * 60 * 1000) && deadlineTime >= now;
  }).sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime());

  // Overdue tasks
  const overdueTasks = tasks.filter(t => {
    if (!t.deadline) return false;
    if (t.status === "completed") return false;
    return new Date(t.deadline) < now;
  }).length;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-slate-800">Tổng quan</h1>
      
      {/* Follow-up schedule - Only for Sales department */}
      {isSalesDepartment && upcomingFollowUps.length > 0 && (
        <Card className="border-blue-200 bg-blue-50/50 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center text-blue-800">
              <Clock className="w-5 h-5 mr-2" /> Lịch hẹn chăm sóc sắp tới ({upcomingFollowUps.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingFollowUps.slice(0, 6).map(lead => (
                <div key={lead.id} className="bg-white p-4 rounded-lg border border-blue-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-slate-800">{lead.name || "Khách hàng"}</h4>
                      <span className="text-xs font-medium text-red-500 bg-red-50 px-2 py-1 rounded-full">
                        {formatDistanceToNow(new Date(lead.nextFollowUp!), { addSuffix: true, locale: vi })}
                      </span>
                    </div>
                    <div className="flex items-center text-sm text-slate-600 mb-3">
                      <Phone className="w-3 h-3 mr-1" /> {lead.phone}
                    </div>
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="w-full text-blue-600 border-blue-200 hover:bg-blue-50"
                    onClick={() => setLocation(`/dashboard/sales?leadId=${lead.id}`)}
                  >
                    Gọi ngay <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upcoming deadline tasks - Only for Technical/Content department */}
      {(isTechnicalDepartment || isContentDepartment) && upcomingDeadlineTasks.length > 0 && (
        <Card className="border-orange-200 bg-orange-50/50 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center text-orange-800">
              <Clock className="w-5 h-5 mr-2" /> Công việc sắp đến hạn ({upcomingDeadlineTasks.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {upcomingDeadlineTasks.slice(0, 6).map(task => (
                <div key={task.id} className="bg-white p-4 rounded-lg border border-orange-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-slate-800 line-clamp-1">{task.title}</h4>
                      <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-1 rounded-full whitespace-nowrap">
                        {formatDistanceToNow(new Date(task.deadline!), { addSuffix: true, locale: vi })}
                      </span>
                    </div>
                    {task.customerName && (
                      <div className="text-sm text-slate-600 mb-3">
                        Khách: {task.customerName}
                      </div>
                    )}
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="w-full text-orange-600 border-orange-200 hover:bg-orange-50"
                    onClick={() => setLocation(`/dashboard/tasks?highlight=${task.id}`)}
                  >
                    Xem chi tiết <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-medium text-slate-500 mb-1">Công việc đang xử lý</h3>
          <p className="text-3xl font-bold text-blue-600">{processingTasks}</p>
        </div>
        {isSalesDepartment ? (
          <>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h3 className="text-sm font-medium text-slate-500 mb-1">Khách hàng mới (Hôm nay)</h3>
              <p className="text-3xl font-bold text-green-600">{newLeadsToday}</p>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h3 className="text-sm font-medium text-slate-500 mb-1">Quá hạn chăm sóc</h3>
              <p className="text-3xl font-bold text-red-600">{overdueFollowUps}</p>
            </div>
          </>
        ) : (
          <>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h3 className="text-sm font-medium text-slate-500 mb-1">Công việc hoàn thành</h3>
              <p className="text-3xl font-bold text-green-600">{tasks.filter(t => t.status === "completed").length}</p>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
              <h3 className="text-sm font-medium text-slate-500 mb-1">Công việc quá hạn</h3>
              <p className="text-3xl font-bold text-red-600">{overdueTasks}</p>
            </div>
          </>
        )}
      </div>
      
      <div className="bg-white p-8 rounded-xl border border-dashed border-slate-300 text-center text-slate-400">
        <p>Biểu đồ thống kê sẽ hiển thị ở đây</p>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={AuthPage} />
      
      {/* Dashboard Routes */}
      <Route path="/dashboard">
        <PrivateRoute component={OverviewDashboard} />
      </Route>

      <Route path="/dashboard/tasks">
        <PrivateRoute component={TaskDashboard} />
      </Route>
      
      <Route path="/dashboard/sales/:tab?">
         <PrivateRoute component={SalesDashboard} />
      </Route>

      <Route path="/dashboard/users">
        <PrivateRoute component={AdminUsersPage} />
      </Route>

      <Route path="/dashboard/chat">
        <PrivateRoute component={ChatDashboard} />
      </Route>

      <Route path="/dashboard/technical">
        <PrivateRoute component={TechnicalTasksDashboard} />
      </Route>

      <Route path="/dashboard/content">
        <PrivateRoute component={ContentTasksDashboard} />
      </Route>

      <Route path="/dashboard/reports">
        <PrivateRoute component={ReportsDashboard} />
      </Route>

      <Route path="/">
        <Redirect to="/dashboard" />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter hook={useHashLocation}>
        <AuthProvider>
          <Router />
          <Toaster />
        </AuthProvider>
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
