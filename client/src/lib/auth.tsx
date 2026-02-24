import { createContext, useContext, ReactNode, useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "./queryClient";

export type Role = "manager" | "head" | "employee";
export type Department = "sales" | "technical" | "content" | "board";

export type User = {
  id: number;
  username: string;
  password?: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  role: Role;
  department: Department;
  avatar?: string | null;
  isOnline?: boolean;
  lastActive?: string;
  approvalStatus?: string;
};

type AuthContextType = {
  user: User | null;
  login: (username: string, password?: string) => Promise<void>;
  register: (user: Partial<User>, password?: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<User>) => void;
  isLoading: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch("/api/user", { credentials: "include" });
        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
        }
      } catch {
      } finally {
        setIsLoading(false);
      }
    };
    checkSession();
  }, []);

  const login = async (username: string, password?: string) => {
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/login", { username, password: password || "" });
      const userData = await res.json();
      setUser(userData);

      toast({
        title: "Đăng nhập thành công",
        description: `Xin chào ${userData.name}`,
      });

      setLocation("/dashboard");
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Lỗi đăng nhập",
        description: "Tên đăng nhập hoặc mật khẩu không đúng",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (newUser: Partial<User>, password?: string) => {
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/register", {
        ...newUser,
        password: password || "",
      });
      const userData = await res.json();
      
      // Check if user needs approval
      if (userData.approvalStatus === "pending") {
        toast({
          title: "Đăng ký thành công!",
          description: "Tài khoản của bạn đang chờ quản trị viên duyệt. Vui lòng đợi thông báo.",
        });
        // Don't redirect to dashboard, stay on login page
        return;
      }
      
      setUser(userData);
      toast({
        title: "Đăng ký thành công",
        description: "Chào mừng bạn gia nhập hệ thống!",
      });

      setLocation("/dashboard");
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Đăng ký thất bại",
        description: err?.message || "Không thể đăng ký",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await apiRequest("POST", "/api/logout");
    } catch {
    }
    setUser(null);
    setLocation("/login");
  };

  const updateProfile = async (updates: Partial<User>) => {
    if (!user) return;
    try {
      const res = await apiRequest("PATCH", `/api/users/${user.id}`, updates);
      const updatedUser = await res.json();
      setUser(updatedUser);
      toast({
        title: "Cập nhật thành công",
        description: "Thông tin đã được lưu",
      });
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: "Lỗi cập nhật",
        description: err?.message || "Không thể lưu thay đổi",
      });
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateProfile, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
