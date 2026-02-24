import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Upload, User, Phone, Save, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface UserProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UserProfileDialog({ open, onOpenChange }: UserProfileDialogProps) {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Reset state when dialog opens
  useEffect(() => {
    if (open && user) {
      setName(user.name || "");
      setPhone(user.phone || "");
      setPreviewAvatar(null);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  }, [open, user]);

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
          
          // Max dimensions for avatar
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

  const handleSave = () => {
    try {
      // Validate password change
      if (currentPassword || newPassword || confirmPassword) {
        if (!currentPassword) {
           toast({ title: "Lỗi", description: "Vui lòng nhập mật khẩu hiện tại", variant: "destructive" });
           return;
        }
        if (newPassword !== confirmPassword) {
           toast({ title: "Lỗi", description: "Mật khẩu mới không khớp", variant: "destructive" });
           return;
        }
        if (newPassword.length < 6) {
           toast({ title: "Lỗi", description: "Mật khẩu mới phải có ít nhất 6 ký tự", variant: "destructive" });
           return;
        }
        // In real app, we would verify current password here
        if (user && user.password && user.password !== currentPassword) {
           toast({ title: "Lỗi", description: "Mật khẩu hiện tại không đúng", variant: "destructive" });
           return;
        }

        toast({ title: "Thành công", description: "Đã cập nhật mật khẩu" });
      }

      updateProfile({
        name: name,
        phone: phone,
        avatar: previewAvatar || user?.avatar || undefined,
        // Update password if changed
        ...(newPassword ? { password: newPassword } : {})
      });
      onOpenChange(false);
    } catch (error) {
       toast({ 
        title: "Lỗi lưu trữ", 
        description: "Không thể lưu thay đổi. Vui lòng thử lại.", 
        variant: "destructive" 
      });
    }
  };

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Hồ sơ tài khoản</DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col items-center gap-6 py-4">
          <div className="flex flex-col items-center gap-3">
            <Avatar className="w-24 h-24 border-2 border-slate-200">
              <AvatarImage src={previewAvatar || user.avatar || undefined} />
              <AvatarFallback className="bg-slate-100 text-slate-400 text-2xl">
                {user.name.charAt(0)}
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

          <div className="w-full space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Họ và tên</Label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input 
                  id="name" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập họ và tên"
                  className="pl-9" 
                />
              </div>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="username">Tên đăng nhập</Label>
              <Input id="username" value={user.username} disabled className="bg-slate-50" />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="phone">Số điện thoại liên hệ</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input 
                  id="phone" 
                  value={phone} 
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Nhập số điện thoại của bạn"
                  className="pl-9" 
                />
              </div>
            </div>
            
            <div className="grid gap-2">
              <Label>Vai trò</Label>
              <div className="flex gap-2">
                <div className="px-3 py-1 bg-slate-100 rounded text-sm font-medium capitalize text-slate-600 border border-slate-200">
                  {user.role === 'head' ? 'Trưởng phòng' : user.role === 'manager' ? 'Giám đốc' : 'Nhân viên'}
                </div>
                <div className="px-3 py-1 bg-slate-100 rounded text-sm font-medium text-slate-600 border border-slate-200">
                  Phòng: {user.department === 'sales' ? 'Kinh doanh' : user.department === 'technical' ? 'Kỹ thuật' : user.department === 'content' ? 'Content' : user.department === 'board' ? 'Ban giám đốc' : user.department}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
               <h4 className="text-sm font-medium text-slate-900 mb-3 flex items-center">
                 <Lock className="w-4 h-4 mr-2" /> Đổi mật khẩu
               </h4>
               <div className="space-y-3">
                  <div className="grid gap-2">
                    <Label htmlFor="current-password">Mật khẩu hiện tại</Label>
                    <Input 
                      id="current-password" 
                      type="password" 
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••" 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="grid gap-2">
                      <Label htmlFor="new-password">Mật khẩu mới</Label>
                      <Input 
                        id="new-password" 
                        type="password" 
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••" 
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="confirm-password">Xác nhận</Label>
                      <Input 
                        id="confirm-password" 
                        type="password" 
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••" 
                      />
                    </div>
                  </div>
               </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleSave} className="w-full bg-blue-600 hover:bg-blue-700">
            <Save className="w-4 h-4 mr-2" /> Lưu thay đổi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
