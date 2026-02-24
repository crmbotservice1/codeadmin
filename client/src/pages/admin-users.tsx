import { useState, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { User, Role, Department } from "@/lib/mockData";
import { Button } from "@/components/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, Edit2, Trash2, Shield, ShieldAlert, User as UserIcon, Upload, Phone } from "lucide-react";
import { Redirect } from "wouter";

export default function AdminUsersPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch users from API
  const { data: apiUsers, refetch: refetchUsers } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });
  const users = apiUsers || [];
  
  const [searchTerm, setSearchTerm] = useState("");
  
  // Dialog states
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);

  // Mutation for creating user
  const createUserMutation = useMutation({
    mutationFn: async (userData: Partial<User>) => {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(userData),
      });
      if (!res.ok) throw new Error("Failed to create user");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Thành công", description: "Đã thêm nhân viên mới" });
    },
  });

  // Mutation for updating user
  const updateUserMutation = useMutation({
    mutationFn: async ({ id, ...userData }: Partial<User> & { id: number }) => {
      const res = await fetch(`/api/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(userData),
      });
      if (!res.ok) throw new Error("Failed to update user");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Thành công", description: "Đã cập nhật thông tin" });
    },
  });

  // Mutation for deleting user
  const deleteUserMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/users/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete user");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Thành công", description: "Đã xóa nhân viên" });
    },
  });

  // Mutation for approving user
  const approveUserMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/users/${id}/approve`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to approve user");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Thành công", description: "Đã duyệt tài khoản" });
    },
  });

  // Mutation for rejecting user
  const rejectUserMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/api/users/${id}/reject`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to reject user");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: "Đã từ chối", description: "Đã từ chối tài khoản" });
    },
  });

  // Protect route
  if (user?.role !== "manager") {
    return <Redirect to="/dashboard" />;
  }

  // Separate pending users and approved users
  const pendingUsers = users.filter(u => u.approvalStatus === "pending");
  const approvedUsers = users.filter(u => !u.approvalStatus || u.approvalStatus === "approved");

  // Filter and sort users by role priority (manager > head > employee) then alphabetically
  const roleOrder = { manager: 1, head: 2, employee: 3 };
  const filteredUsers = approvedUsers
    .filter(u => 
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.phone && u.phone.includes(searchTerm))
    )
    .sort((a, b) => {
      const roleDiff = roleOrder[a.role] - roleOrder[b.role];
      if (roleDiff !== 0) return roleDiff;
      return a.name.localeCompare(b.name, 'vi');
    });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          
          // Max dimensions
          const MAX_WIDTH = 150;
          const MAX_HEIGHT = 150;
          
          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          
          const resizedDataUrl = canvas.toDataURL("image/jpeg", 0.7);
          setPreviewAvatar(resizedDataUrl);
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    const newUser = {
      name: formData.get("name") as string,
      username: formData.get("username") as string,
      password: formData.get("password") as string || "123",
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      role: formData.get("role") as Role,
      department: formData.get("department") as Department,
      avatar: previewAvatar || undefined,
    };

    createUserMutation.mutate(newUser);
    setIsAddUserOpen(false);
    setPreviewAvatar(null);
  };

  const handleEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    const updatedUser = {
      id: Number(editingUser.id),
      name: formData.get("name") as string,
      username: formData.get("username") as string,
      ...(formData.get("password") ? { password: formData.get("password") as string } : {}),
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      role: formData.get("role") as Role,
      department: formData.get("department") as Department,
      avatar: previewAvatar || editingUser.avatar || undefined,
    };

    updateUserMutation.mutate(updatedUser as any);
    setIsEditUserOpen(false);
    setEditingUser(null);
    setPreviewAvatar(null);
  };

  const handleDeleteUser = (userId: string | number) => {
    if (confirm("Bạn có chắc chắn muốn xóa tài khoản này?")) {
      deleteUserMutation.mutate(Number(userId));
    }
  };

  const getRoleBadge = (role: Role) => {
    switch (role) {
      case "manager": return <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100">Giám đốc</Badge>;
      case "head": return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">Trưởng phòng</Badge>;
      case "employee": return <Badge variant="outline" className="text-slate-600">Nhân viên</Badge>;
      default: return null;
    }
  };

  const getDepartmentLabel = (dept: Department) => {
    switch (dept) {
      case "sales": return "Kinh doanh (Sales)";
      case "technical": return "Kỹ thuật (Tech)";
      case "content": return "Nội dung (Content)";
      case "board": return "Ban giám đốc";
      default: return dept;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Quản lý nhân sự</h1>
          <p className="text-slate-500">Quản lý tài khoản và phân quyền nhân viên</p>
        </div>
        
        <Dialog open={isAddUserOpen} onOpenChange={(open) => {
          setIsAddUserOpen(open);
          if(!open) setPreviewAvatar(null);
        }}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700 shadow-sm">
              <Plus className="w-4 h-4 mr-2" /> Thêm nhân viên
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Thêm nhân viên mới</DialogTitle>
              <DialogDescription>Tạo tài khoản mới cho nhân viên trong hệ thống.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddUser} className="space-y-4 pt-4">
              
              <div className="flex flex-col items-center gap-4 mb-4">
                <Avatar className="w-24 h-24 border-2 border-slate-200">
                  <AvatarImage src={previewAvatar || ""} />
                  <AvatarFallback className="bg-slate-100 text-slate-400">
                    <UserIcon className="w-10 h-10" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex items-center gap-2">
                   <input 
                      type="file" 
                      accept="image/*" 
                      ref={fileInputRef} 
                      className="hidden"
                      onChange={handleAvatarChange}
                   />
                   <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                     <Upload className="w-3 h-3 mr-2" /> Tải ảnh lên
                   </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Họ và tên</Label>
                <Input id="name" name="name" required placeholder="Nguyễn Văn A" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                   <Label htmlFor="username">Tên đăng nhập</Label>
                   <Input id="username" name="username" required placeholder="nguyenvana" />
                 </div>
                 <div className="space-y-2">
                   <Label htmlFor="password">Mật khẩu</Label>
                   <Input id="password" name="password" type="password" required placeholder="••••••••" />
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" required placeholder="email@company.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Số điện thoại</Label>
                  <Input id="phone" name="phone" required placeholder="09xxxxxxxx" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="department">Phòng ban</Label>
                  <Select name="department" required defaultValue="sales">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sales">Kinh doanh</SelectItem>
                      <SelectItem value="technical">Kỹ thuật</SelectItem>
                      <SelectItem value="content">Content</SelectItem>
                      <SelectItem value="board">Ban giám đốc</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="role">Chức vụ</Label>
                  <Select name="role" required defaultValue="employee">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="employee">Nhân viên</SelectItem>
                      <SelectItem value="head">Trưởng phòng</SelectItem>
                      <SelectItem value="manager">Giám đốc</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Tạo tài khoản</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Pending Users Section */}
      {pendingUsers.length > 0 && (
        <div className="bg-yellow-50 rounded-xl border border-yellow-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-yellow-200 bg-yellow-100/50">
            <h2 className="text-lg font-semibold text-yellow-800">
              Tài khoản chờ duyệt ({pendingUsers.length})
            </h2>
            <p className="text-sm text-yellow-700">Các tài khoản đăng ký mới đang chờ bạn duyệt</p>
          </div>
          <Table>
            <TableHeader className="bg-yellow-50">
              <TableRow>
                <TableHead>Họ và tên</TableHead>
                <TableHead>Tên đăng nhập</TableHead>
                <TableHead>Phòng ban</TableHead>
                <TableHead>Chức vụ</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pendingUsers.map((u) => (
                <TableRow key={u.id} className="bg-white hover:bg-yellow-50/50">
                  <TableCell className="font-medium text-slate-800">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 border border-slate-200">
                        <AvatarImage src={u.avatar || ""} />
                        <AvatarFallback className="bg-slate-100 text-slate-500 text-xs">
                          {u.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span>{u.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-600">{u.username}</TableCell>
                  <TableCell className="text-slate-600">{getDepartmentLabel(u.department)}</TableCell>
                  <TableCell>{getRoleBadge(u.role)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button 
                        size="sm" 
                        className="bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => approveUserMutation.mutate(Number(u.id))}
                        disabled={approveUserMutation.isPending}
                      >
                        Duyệt
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => {
                          if (confirm("Bạn có chắc muốn xóa tài khoản này?")) {
                            deleteUserMutation.mutate(Number(u.id));
                          }
                        }}
                        disabled={deleteUserMutation.isPending}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Tìm kiếm nhân viên (Tên, SĐT)..." 
              className="pl-9 bg-slate-50 border-slate-200"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead>Họ và tên</TableHead>
              <TableHead>Liên hệ</TableHead>
              <TableHead>Phòng ban</TableHead>
              <TableHead>Chức vụ</TableHead>
              <TableHead className="text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium text-slate-800">
                  <div className="flex items-center gap-3">
                    <Avatar className="w-9 h-9 border border-slate-200">
                      <AvatarImage src={u.avatar} />
                      <AvatarFallback className="bg-slate-100 text-slate-500">
                        {u.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium">{u.name}</div>
                      <div className="text-xs text-slate-500 font-mono">@{u.username}</div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {u.phone ? (
                    <div className="flex items-center text-sm text-slate-600">
                      <Phone className="w-3 h-3 mr-1" /> {u.phone}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 italic">Chưa cập nhật</span>
                  )}
                </TableCell>
                <TableCell>{getDepartmentLabel(u.department)}</TableCell>
                <TableCell>{getRoleBadge(u.role)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                      onClick={() => {
                        setEditingUser(u);
                        setPreviewAvatar(u.avatar || null);
                        setIsEditUserOpen(true);
                      }}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                      onClick={() => handleDeleteUser(u.id)}
                      disabled={u.id === user?.id} // Cannot delete yourself
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditUserOpen} onOpenChange={(open) => {
        setIsEditUserOpen(open);
        if (!open) {
          setEditingUser(null);
          setPreviewAvatar(null);
        }
      }}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Chỉnh sửa thông tin</DialogTitle>
          </DialogHeader>
          {editingUser && (
            <form onSubmit={handleEditUser} className="space-y-4 pt-4">
              
              <div className="flex flex-col items-center gap-4 mb-4">
                <Avatar className="w-24 h-24 border-2 border-slate-200">
                  <AvatarImage src={previewAvatar || editingUser.avatar} />
                  <AvatarFallback className="bg-slate-100 text-slate-400">
                    <UserIcon className="w-10 h-10" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex items-center gap-2">
                   <input 
                      type="file" 
                      accept="image/*" 
                      ref={fileInputRef} 
                      className="hidden"
                      onChange={handleAvatarChange}
                   />
                   <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                     <Upload className="w-3 h-3 mr-2" /> Thay đổi ảnh
                   </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-name">Họ và tên</Label>
                <Input id="edit-name" name="name" required defaultValue={editingUser.name} />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-username">Tên đăng nhập</Label>
                  <Input id="edit-username" name="username" required defaultValue={editingUser.username} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-password">Mật khẩu mới</Label>
                  <Input id="edit-password" name="password" type="password" placeholder="Để trống nếu không đổi" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email</Label>
                  <Input id="edit-email" name="email" type="email" required defaultValue={editingUser.email} placeholder="email@company.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-phone">Số điện thoại</Label>
                  <Input id="edit-phone" name="phone" required defaultValue={editingUser.phone} placeholder="09xxxxxxxx" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-department">Phòng ban</Label>
                  <Select name="department" required defaultValue={editingUser.department}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sales">Kinh doanh</SelectItem>
                      <SelectItem value="technical">Kỹ thuật</SelectItem>
                      <SelectItem value="content">Content</SelectItem>
                      <SelectItem value="board">Ban giám đốc</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-role">Chức vụ</Label>
                  <Select name="role" required defaultValue={editingUser.role}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="employee">Nhân viên</SelectItem>
                      <SelectItem value="head">Trưởng phòng</SelectItem>
                      <SelectItem value="manager">Giám đốc</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit">Lưu thay đổi</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
