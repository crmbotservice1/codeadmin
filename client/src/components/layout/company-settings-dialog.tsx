import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Upload } from "lucide-react";

interface CompanySettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentName: string;
  currentLogo: string;
  currentFavicon: string;
  onSave: (name: string, logo: string, favicon: string) => void;
}

export function CompanySettingsDialog({ 
  open, 
  onOpenChange, 
  currentName, 
  currentLogo,
  currentFavicon,
  onSave 
}: CompanySettingsDialogProps) {
  const [name, setName] = useState(currentName);
  const [logo, setLogo] = useState(currentLogo);
  const [previewLogo, setPreviewLogo] = useState(currentLogo);
  const [favicon, setFavicon] = useState(currentFavicon);
  const [previewFavicon, setPreviewFavicon] = useState(currentFavicon);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      setName(currentName);
      setLogo(currentLogo);
      setPreviewLogo(currentLogo);
      setFavicon(currentFavicon);
      setPreviewFavicon(currentFavicon);
    }
  }, [open, currentName, currentLogo, currentFavicon]);

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setLogo(result);
        setPreviewLogo(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFaviconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setFavicon(result);
        setPreviewFavicon(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(name, logo, favicon);
    onOpenChange(false);
    toast({ title: "Đã cập nhật thông tin công ty" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Cấu hình thông tin công ty</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="company-name">Tên công ty</Label>
            <Input 
              id="company-name" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="Nhập tên công ty..." 
              required
            />
          </div>
          
          <div className="space-y-2">
            <Label>Logo công ty</Label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-lg border border-slate-200 flex items-center justify-center bg-slate-50 overflow-hidden">
                {previewLogo ? (
                   previewLogo.startsWith('data:') || previewLogo.startsWith('http') ? (
                    <img src={previewLogo} alt="Logo preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-bold text-blue-600">{previewLogo}</span>
                  )
                ) : (
                  <span className="text-2xl font-bold text-blue-600">A</span>
                )}
              </div>
              <div className="flex-1">
                <Input 
                  id="logo-upload" 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleLogoChange}
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full"
                  onClick={() => document.getElementById('logo-upload')?.click()}
                >
                  <Upload className="w-4 h-4 mr-2" /> Tải lên logo mới
                </Button>
                <p className="text-xs text-slate-500 mt-1">Hỗ trợ JPG, PNG (Max 2MB)</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Favicon (Biểu tượng tab trình duyệt)</Label>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg border border-slate-200 flex items-center justify-center bg-slate-50 overflow-hidden">
                {previewFavicon ? (
                  <img src={previewFavicon} alt="Favicon preview" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-lg font-bold text-blue-600">F</span>
                )}
              </div>
              <div className="flex-1">
                <Input 
                  id="favicon-upload" 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={handleFaviconChange}
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full"
                  onClick={() => document.getElementById('favicon-upload')?.click()}
                >
                  <Upload className="w-4 h-4 mr-2" /> Tải lên favicon mới
                </Button>
                <p className="text-xs text-slate-500 mt-1">Khuyến nghị: ICO, PNG 32x32px</p>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Lưu thay đổi</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
