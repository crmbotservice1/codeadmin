import { useState, useEffect } from "react";
import { useAuth, Department, Role } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Building2, User, Lock, Briefcase, Key, RefreshCw } from "lucide-react";
import { useLocation } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

export default function AuthPage() {
  const { login, register, isLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("login");
  const { toast } = useToast();
  
  // Company Info State
  const [companyName, setCompanyName] = useState("AgencyFlow");
  const [companyLogo, setCompanyLogo] = useState("A");
  
  // Login State
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  // Register State
  const [regName, setRegName] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regRole, setRegRole] = useState<Role>("employee");
  const [regDept, setRegDept] = useState<Department>("sales");

  // CAPTCHA State
  const [captchaNum1, setCaptchaNum1] = useState(0);
  const [captchaNum2, setCaptchaNum2] = useState(0);
  const [captchaInput, setCaptchaInput] = useState("");

  const generateCaptcha = () => {
    setCaptchaNum1(Math.floor(Math.random() * 10));
    setCaptchaNum2(Math.floor(Math.random() * 10));
    setCaptchaInput("");
  };

  useEffect(() => {
    generateCaptcha();
  }, [activeTab]); // Reset CAPTCHA when switching tabs

  // Load company info from localStorage
  useEffect(() => {
    const storedName = localStorage.getItem("agency_name");
    const storedLogo = localStorage.getItem("agency_logo");
    if (storedName) setCompanyName(storedName);
    if (storedLogo) setCompanyLogo(storedLogo);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(captchaInput) !== captchaNum1 + captchaNum2) {
      toast({
        variant: "destructive",
        title: "Xác thực thất bại",
        description: "Mã xác thực không chính xác",
      });
      generateCaptcha();
      return;
    }
    await login(loginUsername, loginPassword);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(captchaInput) !== captchaNum1 + captchaNum2) {
      toast({
        variant: "destructive",
        title: "Xác thực thất bại",
        description: "Mã xác thực không chính xác",
      });
      generateCaptcha();
      return;
    }
    const newUser = {
      name: regName,
      username: regUsername,
      email: regEmail,
      phone: regPhone,
      role: regRole,
      department: regDept,
    };
    await register(newUser, regPassword);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
        <div className="absolute -top-1/2 -left-1/4 w-[800px] h-[800px] bg-blue-100/50 rounded-full blur-3xl" />
        <div className="absolute -bottom-1/2 -right-1/4 w-[600px] h-[600px] bg-indigo-100/50 rounded-full blur-3xl" />
      </div>

      <Card className="w-full max-w-md mx-4 shadow-xl z-10 border-blue-100/50 bg-white/80 backdrop-blur-sm my-8">
        <CardHeader className="text-center pb-6">
          <div className="mx-auto w-14 h-14 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center shadow-lg mb-4 overflow-hidden">
             {companyLogo.startsWith('data:') || companyLogo.startsWith('http') ? (
               <img src={companyLogo} alt="Logo" className="w-full h-full object-cover" />
             ) : (
               <span className="text-white text-2xl font-bold">{companyLogo}</span>
             )}
          </div>
          <CardTitle className="text-2xl font-bold text-slate-800">{companyName}</CardTitle>
          <CardDescription className="text-slate-500">
            Hệ thống quản lý nội bộ
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="login">Đăng nhập</TabsTrigger>
              <TabsTrigger value="register">Đăng ký</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              <div className="hidden rounded-xl border border-blue-100/70 bg-white/70 backdrop-blur-sm overflow-hidden mb-4">
                <div className="px-3 py-2 border-b border-blue-100/60 bg-gradient-to-r from-blue-50/70 to-indigo-50/40">
                  <div className="text-sm font-semibold text-slate-800" data-testid="text-test-accounts-title">Tài khoản test</div>
                  <div className="text-xs text-slate-500" data-testid="text-test-accounts-hint">Bấm “Dùng” để tự điền nhanh</div>
                </div>

                <div className="divide-y divide-blue-100/60">
                  <div className="px-3 py-2 flex items-center justify-between gap-3" data-testid="row-test-account-head-sales">
                    <div className="min-w-0">
                      <div className="text-sm text-slate-700" data-testid="text-test-account-username-head-sales">
                        <span className="font-semibold text-slate-900">head_sales</span>
                        <span className="text-slate-500"> / </span>
                        <span className="font-semibold text-slate-900">123</span>
                      </div>
                      <div className="text-xs text-slate-500" data-testid="text-test-account-role-head-sales">Sales</div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      data-testid="button-fill-head-sales"
                      onClick={() => {
                        setLoginUsername("head_sales");
                        setLoginPassword("123");
                      }}
                    >
                      Dùng
                    </Button>
                  </div>

                  <div className="px-3 py-2 flex items-center justify-between gap-3" data-testid="row-test-account-staff-sales">
                    <div className="min-w-0">
                      <div className="text-sm text-slate-700" data-testid="text-test-account-username-staff-sales">
                        <span className="font-semibold text-slate-900">staff_sales</span>
                        <span className="text-slate-500"> / </span>
                        <span className="font-semibold text-slate-900">123</span>
                      </div>
                      <div className="text-xs text-slate-500" data-testid="text-test-account-role-staff-sales">Sales</div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      data-testid="button-fill-staff-sales"
                      onClick={() => {
                        setLoginUsername("staff_sales");
                        setLoginPassword("123");
                      }}
                    >
                      Dùng
                    </Button>
                  </div>

                  <div className="px-3 py-2 flex items-center justify-between gap-3" data-testid="row-test-account-head-tech">
                    <div className="min-w-0">
                      <div className="text-sm text-slate-700" data-testid="text-test-account-username-head-tech">
                        <span className="font-semibold text-slate-900">head_tech</span>
                        <span className="text-slate-500"> / </span>
                        <span className="font-semibold text-slate-900">123</span>
                      </div>
                      <div className="text-xs text-slate-500" data-testid="text-test-account-role-head-tech">Kỹ thuật</div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      data-testid="button-fill-head-tech"
                      onClick={() => {
                        setLoginUsername("head_tech");
                        setLoginPassword("123");
                      }}
                    >
                      Dùng
                    </Button>
                  </div>

                  <div className="px-3 py-2 flex items-center justify-between gap-3" data-testid="row-test-account-staff-tech">
                    <div className="min-w-0">
                      <div className="text-sm text-slate-700" data-testid="text-test-account-username-staff-tech">
                        <span className="font-semibold text-slate-900">staff_tech</span>
                        <span className="text-slate-500"> / </span>
                        <span className="font-semibold text-slate-900">123</span>
                      </div>
                      <div className="text-xs text-slate-500" data-testid="text-test-account-role-staff-tech">Kỹ thuật</div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      data-testid="button-fill-staff-tech"
                      onClick={() => {
                        setLoginUsername("staff_tech");
                        setLoginPassword("123");
                      }}
                    >
                      Dùng
                    </Button>
                  </div>

                  <div className="px-3 py-2 flex items-center justify-between gap-3" data-testid="row-test-account-head-content">
                    <div className="min-w-0">
                      <div className="text-sm text-slate-700" data-testid="text-test-account-username-head-content">
                        <span className="font-semibold text-slate-900">head_content</span>
                        <span className="text-slate-500"> / </span>
                        <span className="font-semibold text-slate-900">123</span>
                      </div>
                      <div className="text-xs text-slate-500" data-testid="text-test-account-role-head-content">Content</div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      data-testid="button-fill-head-content"
                      onClick={() => {
                        setLoginUsername("head_content");
                        setLoginPassword("123");
                      }}
                    >
                      Dùng
                    </Button>
                  </div>

                  <div className="px-3 py-2 flex items-center justify-between gap-3" data-testid="row-test-account-content-employee">
                    <div className="min-w-0">
                      <div className="text-sm text-slate-700" data-testid="text-test-account-username-content-employee">
                        <span className="font-semibold text-slate-900">content_employee</span>
                        <span className="text-slate-500"> / </span>
                        <span className="font-semibold text-slate-900">123</span>
                      </div>
                      <div className="text-xs text-slate-500" data-testid="text-test-account-role-content-employee">Content</div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      data-testid="button-fill-content-employee"
                      onClick={() => {
                        setLoginUsername("content_employee");
                        setLoginPassword("123");
                      }}
                    >
                      Dùng
                    </Button>
                  </div>

                  <div className="px-3 py-2 flex items-center justify-between gap-3" data-testid="row-test-account-staff-sales2">
                    <div className="min-w-0">
                      <div className="text-sm text-slate-700" data-testid="text-test-account-username-staff-sales2">
                        <span className="font-semibold text-slate-900">staff_sales2</span>
                        <span className="text-slate-500"> / </span>
                        <span className="font-semibold text-slate-900">123</span>
                      </div>
                      <div className="text-xs text-slate-500" data-testid="text-test-account-role-staff-sales2">Sales</div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      data-testid="button-fill-staff-sales2"
                      onClick={() => {
                        setLoginUsername("staff_sales2");
                        setLoginPassword("123");
                      }}
                    >
                      Dùng
                    </Button>
                  </div>
                </div>
              </div>
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Tên đăng nhập</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                    <Input
                      id="username"
                      placeholder="Nhập tên đăng nhập..."
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      className="pl-10 h-11"
                      required
                      data-testid="input-login-username"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">Mật khẩu</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                    <Input
                      id="password"
                      type="password"
                      placeholder="Nhập mật khẩu..."
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="pl-10 h-11"
                      required
                      data-testid="input-login-password"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="captcha">Mã xác thực: {captchaNum1} + {captchaNum2} = ?</Label>
                  <div className="flex gap-2">
                    <Input
                      id="captcha"
                      placeholder="Nhập kết quả..."
                      value={captchaInput}
                      onChange={(e) => setCaptchaInput(e.target.value)}
                      className="h-11"
                      required
                      type="number"
                    />
                    <Button type="button" variant="outline" size="icon" onClick={generateCaptcha} className="shrink-0 h-11 w-11">
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                
                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 h-11 mt-2"
                  disabled={isLoading}
                  data-testid="button-login-submit"
                >
                  {isLoading ? "Đang xử lý..." : "Đăng nhập"}
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="register">
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="reg-name">Họ và tên</Label>
                  <Input
                    id="reg-name"
                    placeholder="Nguyễn Văn A"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="reg-username">Tên đăng nhập</Label>
                    <Input
                      id="reg-username"
                      placeholder="username"
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Mật khẩu</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      placeholder="******"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      placeholder="email@company.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-phone">Số điện thoại</Label>
                    <Input
                      id="reg-phone"
                      placeholder="09xxxxxxxx"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-2">
                    <Label>Phòng ban</Label>
                    <Select value={regDept} onValueChange={(val: Department) => setRegDept(val)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sales">Kinh doanh (Sales)</SelectItem>
                        <SelectItem value="technical">Kỹ thuật (Tech)</SelectItem>
                        <SelectItem value="content">Marketing (Content)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Chức vụ</Label>
                    <Select value={regRole} onValueChange={(val: Role) => setRegRole(val)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="employee">Nhân viên</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reg-captcha">Mã xác thực: {captchaNum1} + {captchaNum2} = ?</Label>
                  <div className="flex gap-2">
                    <Input
                      id="reg-captcha"
                      placeholder="Nhập kết quả..."
                      value={captchaInput}
                      onChange={(e) => setCaptchaInput(e.target.value)}
                      className="h-11"
                      required
                      type="number"
                    />
                    <Button type="button" variant="outline" size="icon" onClick={generateCaptcha} className="shrink-0 h-11 w-11">
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <Button type="submit" className="w-full bg-red-600 hover:bg-red-700 h-11 mt-2" disabled={isLoading}>
                  {isLoading ? "Đang đăng ký..." : "Đăng ký tài khoản"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
