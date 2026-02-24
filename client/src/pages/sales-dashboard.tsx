import { useState, useRef, useEffect } from "react";
import * as XLSX from "xlsx";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Upload, FileSpreadsheet, Plus, Phone, Mail, Calendar, User, Search, Save, Filter, Trash2, CheckSquare, List, Monitor, ScanLine, Map, Megaphone, Star, Clock } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useParams, useLocation, useSearch } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Lead, InsertLead, User as UserType, LeadNote } from "@shared/schema";

export default function SalesDashboard() {
  const { user } = useAuth();
  const params = useParams();
  const search = useSearch();
  const activeTab = params.tab || "all";
  const [, setLocation] = useLocation();

  const { toast } = useToast();
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 20;

  // Fetch Leads
  const { data: leadsData, isLoading: isLoadingLeads } = useQuery<Lead[]>({
    queryKey: ["/api/leads"],
  });
  const leads = leadsData || [];

  // Fetch Users for assignment
  const { data: usersData } = useQuery<UserType[]>({
    queryKey: ["/api/users"],
  });
  const users = usersData || [];

  // Fetch Notes for selected lead
  const { data: notesData, refetch: refetchNotes } = useQuery<LeadNote[]>({
    queryKey: ["/api/leads", selectedLead?.id, "notes"],
    queryFn: async () => {
      if (!selectedLead?.id) return [];
      const res = await fetch(`/api/leads/${selectedLead.id}/notes`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!selectedLead?.id,
  });
  const notes = notesData || [];

  // Handle URL query for leadId or highlight
  useEffect(() => {
    const query = new URLSearchParams(search);
    const leadId = query.get("leadId") || query.get("highlight");
    
    if (leadId && leads.length > 0) {
      const found = leads.find(l => String(l.id) === leadId);
      if (found) {
        setSelectedLead(found);
      }
    }
  }, [search, leads]);

  // Bulk Selection State
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<number | string>>(new Set());

  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isAddLeadDialogOpen, setIsAddLeadDialogOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [uploadDataType, setUploadDataType] = useState("scan_number");
  const [uploadAssignTo, setUploadAssignTo] = useState<string>("unassigned");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mutations
  const createLeadMutation = useMutation({
    mutationFn: async (lead: InsertLead) => {
      const res = await apiRequest("POST", "/api/leads", lead);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Đã thêm khách hàng mới" });
      setIsAddLeadDialogOpen(false);
    },
    onError: (err: Error) => {
      toast({ title: "Lỗi thêm khách hàng", description: err.message, variant: "destructive" });
    }
  });

  const updateLeadMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: number, updates: Partial<InsertLead> }) => {
      const res = await apiRequest("PATCH", `/api/leads/${id}`, updates);
      return await res.json();
    },
    onSuccess: (updatedLead) => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      if (selectedLead && selectedLead.id === updatedLead.id) {
        setSelectedLead(updatedLead);
      }
      toast({ title: "Đã cập nhật thông tin khách hàng" });
    },
    onError: (err: Error) => {
      toast({ title: "Lỗi cập nhật", description: err.message, variant: "destructive" });
    }
  });

  const deleteLeadMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/leads/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      toast({ title: "Đã xóa khách hàng" });
    }
  });

  const addNoteMutation = useMutation({
    mutationFn: async ({ leadId, content }: { leadId: number, content: string }) => {
      const res = await apiRequest("POST", `/api/leads/${leadId}/notes`, { content });
      return await res.json();
    },
    onSuccess: () => {
      toast({ title: "Đã thêm ghi chú" });
      refetchNotes();
    }
  });


  // Handle file selection (open dialog)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    setIsUploadDialogOpen(true);
    e.target.value = "";
  };

  // Helper to find value case-insensitively
  const findValue = (row: any, keys: string[]) => {
    const rowKeys = Object.keys(row);
    for (const key of keys) {
      if (row[key] !== undefined) return row[key];
      const foundKey = rowKeys.find(k => k.toLowerCase().includes(key.toLowerCase()));
      if (foundKey) return row[foundKey];
    }
    return null;
  };

  // Confirm Upload Processing
  const processUpload = () => {
    if (!pendingFile) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: "binary" });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws) as any[];

      let successCount = 0;

      for (const row of data) {
        let phone = findValue(row, ["phone", "sđt", "số điện thoại", "tel", "mobile", "di động", "hotline"]);
        
        if (!phone) {
           const keys = Object.keys(row);
           if (keys.length > 0) {
             phone = row[keys[0]];
           }
        }
        
        phone = phone || "0000000000";
        const name = findValue(row, ["name", "họ tên", "tên", "khách hàng", "customer"]) || "Khách hàng mới";
        const email = findValue(row, ["email", "mail", "thư điện tử"]);
        const zalo = findValue(row, ["zalo", "zalo number", "số zalo"]);

        let cleanPhone = String(phone).replace(/[^0-9]/g, "");
        if (cleanPhone.startsWith("84") && cleanPhone.length > 9) {
            cleanPhone = cleanPhone.substring(2);
        }
        if (cleanPhone.length === 9) cleanPhone = "0" + cleanPhone;
        if (cleanPhone.length > 0 && !cleanPhone.startsWith("0")) cleanPhone = "0" + cleanPhone;
        if (cleanPhone.length > 10) cleanPhone = cleanPhone.slice(0, 10);

        const newLead: InsertLead = {
          phone: cleanPhone,
          name: name,
          email: email,
          zalo: zalo ? String(zalo).replace(/[^0-9]/g, "") : undefined,
          source: "unknown",
          dataType: uploadDataType === "interested" ? "scan_number" : uploadDataType,
          status: uploadDataType === "interested" ? "interested" : "new",
          assignedTo: uploadAssignTo === "unassigned" ? undefined : parseInt(uploadAssignTo),
        };

        try {
           await createLeadMutation.mutateAsync(newLead);
           successCount++;
        } catch (e) {
           console.error("Failed to import lead", e);
        }
      }

      toast({ title: `Đã nhập ${successCount} khách hàng từ file Excel` });
      setIsUploadDialogOpen(false);
      setPendingFile(null);
    };
    reader.readAsBinaryString(pendingFile);
  };

  const handleAddLead = (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);
    
    let cleanPhone = (formData.get("phone") as string).replace(/[^0-9]/g, "");
    if (cleanPhone.length > 10) cleanPhone = cleanPhone.slice(0, 10);

    const noteContent = (formData.get("note") as string || "").trim();
    
    const assignedToValue = formData.get("assignedTo") as string;
    const newLead: InsertLead = {
      name: formData.get("name") as string,
      phone: cleanPhone,
      email: formData.get("email") as string,
      zalo: formData.get("zalo") as string,
      source: formData.get("source") as any,
      dataType: formData.get("dataType") as string,
      status: formData.get("status") as any || "new",
      assignedTo: assignedToValue ? Number(assignedToValue) : (user?.id ? Number(user.id) : null),
      createdBy: user?.id ? Number(user.id) : null,
    };

    createLeadMutation.mutate(newLead, {
      onSuccess: async (createdLead) => {
        if (noteContent && createdLead?.id) {
          try {
            await apiRequest("POST", `/api/leads/${createdLead.id}/notes`, { content: noteContent });
          } catch (e) {
            console.error("Failed to add note:", e);
          }
        }
      }
    });
  };

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = 
      lead.phone.includes(searchTerm) || 
      (lead.name && lead.name.toLowerCase().includes(searchTerm.toLowerCase()));

    let matchesTab = true;
    if (activeTab === "website_design") {
      matchesTab = lead.dataType === "website_design";
    } else if (activeTab === "scan_number") {
      matchesTab = lead.dataType === "scan_number";
    } else if (activeTab === "google_map") {
      matchesTab = lead.dataType === "google_map";
    } else if (activeTab === "ads_campaign") {
      matchesTab = lead.dataType === "ads_campaign";
    } else if (activeTab === "other") {
      matchesTab = lead.dataType === "other";
    }

    const matchesStatus = statusFilter === "all" || lead.status === statusFilter;

    if (user?.role === "employee") {
      return matchesSearch && matchesTab && matchesStatus && lead.assignedTo === Number(user.id);
    }
    return matchesSearch && matchesTab && matchesStatus;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeTab, statusFilter]);

  const sortedLeads = [...filteredLeads].sort((a, b) => {
    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return dateB - dateA;
  });

  const totalPages = Math.ceil(sortedLeads.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedLeads = sortedLeads.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const updateLead = (leadId: number, updates: Partial<InsertLead>) => {
    updateLeadMutation.mutate({ id: leadId, updates });
  };
  
  const setActiveTab = (tab: string) => {
    setLocation(`/dashboard/sales/${tab}`);
  };

  const addNote = (leadId: number, content: string) => {
    addNoteMutation.mutate({ leadId, content });
  };

  const toggleSelectAll = () => {
    if (selectedLeadIds.size === sortedLeads.length && sortedLeads.length > 0) {
      setSelectedLeadIds(new Set());
    } else {
      setSelectedLeadIds(new Set(sortedLeads.map(l => l.id)));
    }
  };

  const toggleSelectLead = (id: number | string) => {
    const newSelected = new Set(selectedLeadIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedLeadIds(newSelected);
  };

  const handleBulkDelete = () => {
    if (user?.role !== "manager") {
      toast({ title: "Bạn không có quyền thực hiện thao tác này", variant: "destructive" });
      return;
    }

    if (confirm(`Bạn có chắc chắn muốn xóa ${selectedLeadIds.size} khách hàng đã chọn?`)) {
      selectedLeadIds.forEach(id => {
         deleteLeadMutation.mutate(Number(id));
      });
      setSelectedLeadIds(new Set());
      if (selectedLead && selectedLeadIds.has(selectedLead.id)) {
        setSelectedLead(null);
      }
    }
  };

  const isAllSelected = sortedLeads.length > 0 && selectedLeadIds.size === sortedLeads.length;

  const handleSetFollowUp = () => {
    if (!selectedLead) return;
    const input = document.getElementById(`followup-input-${selectedLead.id}`) as HTMLInputElement;
    if (input && input.value) {
      updateLead(selectedLead.id, { nextFollowUp: new Date(input.value) });
      toast({ title: "Đã đặt lịch hẹn chăm sóc" });
    }
  };

  const getDefaultDateTime = () => {
    const now = new Date();
    now.setDate(now.getDate() + 1);
    return now.toISOString().slice(0, 16);
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Quản lý kinh doanh</h1>
          <p className="text-slate-500">Tiếp nhận và xử lý data khách hàng</p>
        </div>
        
        {(user?.role === "manager" || user?.role === "head" || (user?.role === "employee" && user?.department === "sales")) && (
          <div className="flex gap-2 flex-wrap items-center">
            {user?.role === "manager" && (
            <div className="relative">
              <input 
                ref={fileInputRef}
                type="file" 
                accept=".xlsx, .xls" 
                className="absolute inset-0 opacity-0 cursor-pointer hidden" 
                onChange={handleFileChange}
              />
              <Button 
                variant="outline" 
                className="gap-2 border-green-200 text-green-700 hover:bg-green-50"
                onClick={() => fileInputRef.current?.click()}
              >
                <FileSpreadsheet className="w-4 h-4" /> Upload Excel Data
              </Button>
            </div>
            )}
            <Dialog open={isAddLeadDialogOpen} onOpenChange={setIsAddLeadDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2 bg-blue-600">
                  <Plus className="w-4 h-4" /> Thêm Lead Mới
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Thêm Khách Hàng Mới</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddLead} className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label htmlFor="lead-name">Họ và tên</Label>
                    <Input id="lead-name" name="name" placeholder="Nhập tên khách hàng" required />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="lead-phone">Số điện thoại</Label>
                      <Input 
                        id="lead-phone" 
                        name="phone" 
                        placeholder="09xxx" 
                        required 
                        maxLength={10}
                        onChange={(e) => {
                          e.target.value = e.target.value.replace(/[^0-9]/g, "");
                        }}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lead-zalo">Số Zalo</Label>
                      <Input id="lead-zalo" name="zalo" placeholder="Số Zalo" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lead-email">Email (Tùy chọn)</Label>
                    <Input id="lead-email" name="email" type="email" placeholder="example@gmail.com" />
                  </div>
                   <div className="space-y-2">
                     <Label>Loại Data</Label>
                     <Select name="dataType" defaultValue="website_design">
                       <SelectTrigger>
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="website_design">Lead Thiết kế web</SelectItem>
                         <SelectItem value="scan_number">Lead Quét Số</SelectItem>
                         <SelectItem value="google_map">Lead Seeding (Google, Trip)</SelectItem>
                         <SelectItem value="ads_campaign">Lead Quảng Cáo</SelectItem>
                         <SelectItem value="other">Khác</SelectItem>
                       </SelectContent>
                     </Select>
                  </div>
                   <div className="space-y-2">
                     <Label>Nguồn khách</Label>
                     <Select name="source" defaultValue="sale">
                       <SelectTrigger>
                         <SelectValue />
                       </SelectTrigger>
                       <SelectContent>
                         <SelectItem value="sale">Sale tự kiếm</SelectItem>
                         <SelectItem value="ads">Quảng cáo (Ads)</SelectItem>
                         <SelectItem value="intro">Giới thiệu (GT)</SelectItem>
                         <SelectItem value="old">Khách cũ</SelectItem>
                         <SelectItem value="unknown">Không rõ</SelectItem>
                       </SelectContent>
                     </Select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Trạng thái</Label>
                      <Select name="status" defaultValue="new">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new">Mới</SelectItem>
                          <SelectItem value="interested">Quan tâm</SelectItem>
                          <SelectItem value="quoted">Đã báo giá</SelectItem>
                          <SelectItem value="customer">Đã chốt</SelectItem>
                          <SelectItem value="rejected">Từ chối</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Người phụ trách</Label>
                      {(user?.role === "manager" || user?.role === "head") ? (
                        <Select name="assignedTo" defaultValue={String(user?.id)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Chọn người phụ trách" />
                          </SelectTrigger>
                          <SelectContent>
                            {users.filter(u => {
                              if (u.department !== "sales") return false;
                              if (user?.role === "head" && u.role === "manager") return false;
                              return true;
                            }).map(u => (
                              <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input value={user?.name || ""} disabled className="bg-gray-100" />
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lead-note">Ghi chú (Tùy chọn)</Label>
                    <textarea
                      id="lead-note"
                      name="note"
                      className="w-full min-h-[80px] px-3 py-2 text-sm border rounded-md border-input bg-background"
                      placeholder="Nhập ghi chú về khách hàng..."
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit">Lưu thông tin</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-1 overflow-x-auto hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
           <TabsList className="bg-transparent h-14 w-full justify-start space-x-2 p-2 overflow-x-auto no-scrollbar">
             <TabsTrigger value="all" className="data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700 h-10 px-4 gap-2">
               <List className="w-4 h-4" />
               Tất cả
             </TabsTrigger>
             <TabsTrigger value="website_design" className="data-[state=active]:bg-purple-100 data-[state=active]:text-purple-700 h-10 px-4 gap-2">
               <Monitor className="w-4 h-4" />
               Lead Thiết Kế Web
             </TabsTrigger>
             <TabsTrigger value="scan_number" className="data-[state=active]:bg-orange-100 data-[state=active]:text-orange-700 h-10 px-4 gap-2">
               <ScanLine className="w-4 h-4" />
               Lead Quét Số
             </TabsTrigger>
             <TabsTrigger value="google_map" className="data-[state=active]:bg-green-100 data-[state=active]:text-green-700 h-10 px-4 gap-2">
               <Map className="w-4 h-4" />
               Lead Seeding (Google, Trip)
             </TabsTrigger>
             <TabsTrigger value="ads_campaign" className="data-[state=active]:bg-red-100 data-[state=active]:text-red-700 h-10 px-4 gap-2">
               <Megaphone className="w-4 h-4" />
               Lead Quảng Cáo
             </TabsTrigger>
             <TabsTrigger value="other" className="data-[state=active]:bg-gray-100 data-[state=active]:text-gray-700 h-10 px-4 gap-2">
               <Star className="w-4 h-4" />
               Khác
             </TabsTrigger>
           </TabsList>
        </Tabs>
      </div>

      {/* Upload Confirmation Dialog */}
      <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cấu hình Upload Data</DialogTitle>
            <DialogDescription>
              Thiết lập thông tin cho file: <strong>{pendingFile?.name}</strong>
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Loại Data</Label>
              <Select value={uploadDataType} onValueChange={setUploadDataType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="website_design">Lead Thiết kế web</SelectItem>
                  <SelectItem value="scan_number">Lead Quét Số</SelectItem>
                  <SelectItem value="google_map">Lead Map</SelectItem>
                  <SelectItem value="ads_campaign">Lead Quảng Cáo</SelectItem>
                  <SelectItem value="other">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Phân công cho nhân viên (Sale)</Label>
              <Select value={uploadAssignTo} onValueChange={setUploadAssignTo}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn nhân viên tiếp nhận" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">-- Chưa phân công --</SelectItem>
                  {users.filter(u => {
                    if (u.department !== "sales") return false;
                    if (user?.role === "head" && u.role === "manager") return false;
                    return true;
                  }).map(u => (
                    <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUploadDialogOpen(false)}>Hủy bỏ</Button>
            <Button onClick={processUpload} className="bg-green-600 hover:bg-green-700">Xác nhận Upload</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 overflow-hidden">
        {/* Left: Lead List */}
        <div className="lg:col-span-2 flex flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col gap-3">
             <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input 
                    placeholder="Tìm số điện thoại, tên khách hàng..." 
                    className="pl-9 bg-slate-50 border-slate-200"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Button variant="outline" size="icon"><Filter className="h-4 w-4 text-slate-500" /></Button>
             </div>
             
             {/* Status Filter Tabs */}
             <div className="flex flex-wrap gap-1.5">
               {[
                 { value: "all", label: "Tất cả", color: "bg-slate-100 text-slate-700 border-slate-300" },
                 { value: "new", label: "Mới tiếp nhận", color: "bg-blue-100 text-blue-700 border-blue-300" },
                 { value: "interested", label: "Quan tâm", color: "bg-yellow-100 text-yellow-700 border-yellow-300" },
                 { value: "customer", label: "Đã chốt", color: "bg-green-100 text-green-700 border-green-300" },
                 { value: "no_response", label: "Không nghe máy", color: "bg-slate-100 text-slate-600 border-slate-300" },
                 { value: "not_interested", label: "Không quan tâm", color: "bg-red-100 text-red-700 border-red-300" },
               ].map((s) => (
                 <button
                   key={s.value}
                   onClick={() => setStatusFilter(s.value)}
                   className={cn(
                     "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                     statusFilter === s.value 
                       ? `${s.color} ring-2 ring-offset-1 ring-slate-400` 
                       : "bg-white text-slate-400 border-slate-200 hover:border-slate-300"
                   )}
                 >
                   {s.label}
                 </button>
               ))}
             </div>

             {/* Bulk Action Bar */}
             {selectedLeadIds.size > 0 && (
               <div className="flex items-center justify-between bg-blue-50 p-2 rounded-lg border border-blue-100 animate-in fade-in slide-in-from-top-2">
                  <div className="text-sm text-blue-700 font-medium px-2">
                    Đã chọn {selectedLeadIds.size} khách hàng
                  </div>
                  <div className="flex gap-2">
                    {user?.role === "manager" && (
                      <Button variant="destructive" size="sm" onClick={handleBulkDelete} className="h-8 text-xs">
                        <Trash2 className="w-3 h-3 mr-1" /> Xóa tất cả
                      </Button>
                    )}
                  </div>
               </div>
             )}
          </div>
          
          <div className="flex-1 overflow-x-auto">
            <Table className="min-w-[500px]">
              <TableHeader className="bg-slate-50 sticky top-0 z-10">
                <TableRow>
                  <TableHead className="w-[40px]">
                    <Checkbox 
                      checked={isAllSelected}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead className="hidden md:table-cell">Loại</TableHead>
                  <TableHead className="hidden md:table-cell">Trạng thái</TableHead>
                  <TableHead>Ngày nhận</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedLeads.map((lead) => (
                  <TableRow 
                    key={lead.id} 
                    className={cn(
                      "cursor-pointer hover:bg-slate-50", 
                      selectedLead?.id === lead.id ? "bg-blue-50 border-l-4 border-l-blue-600" : ""
                    )}
                    onClick={() => {
                        setSelectedLead(lead);
                        // Update URL
                        const query = new URLSearchParams(search);
                        query.set("leadId", String(lead.id));
                        setLocation(`/dashboard/sales/${activeTab}?${query.toString()}`);
                    }}
                  >
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <Checkbox 
                        checked={selectedLeadIds.has(lead.id)}
                        onCheckedChange={() => toggleSelectLead(lead.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-slate-900">{lead.name || "Khách hàng mới"}</div>
                      <div className="text-xs text-slate-500 flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {lead.phone}
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant="outline" className="bg-slate-50 font-normal">
                        {lead.dataType === "website_design" ? "Thiết kế web" :
                         lead.dataType === "scan_number" ? "Quét Số" :
                         lead.dataType === "google_map" ? "Seeding" : 
                         lead.dataType === "ads_campaign" ? "Quảng Cáo" :
                         lead.dataType === "other" ? "Khác" : lead.dataType}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge className={cn(
                        "font-normal",
                        lead.status === "new" ? "bg-blue-100 text-blue-700" :
                        lead.status === "interested" ? "bg-yellow-100 text-yellow-700" :
                        lead.status === "customer" ? "bg-green-100 text-green-700" :
                        lead.status === "no_response" ? "bg-slate-100 text-slate-700" :
                        "bg-red-100 text-red-700"
                      )}>
                        {lead.status === "new" ? "Mới tiếp nhận" :
                         lead.status === "interested" ? "Quan tâm" :
                         lead.status === "customer" ? "Đã chốt" :
                         lead.status === "no_response" ? "Không nghe máy" :
                         lead.status === "junk" ? "Sai số/Spam" :
                         "Không quan tâm"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-xs space-y-1">
                        <span className="text-slate-500 block">
                           {format(new Date(lead.createdAt || new Date()), "dd/MM HH:mm")}
                        </span>
                        {lead.nextFollowUp && (
                          <span className={cn(
                            "flex items-center gap-1 font-medium",
                            new Date(lead.nextFollowUp) < new Date() ? "text-red-600" : "text-orange-600"
                          )}>
                            <Clock className="w-3 h-3" /> 
                            {format(new Date(lead.nextFollowUp), "dd/MM")}
                          </span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                
                {paginatedLeads.length === 0 && (
                   <TableRow>
                     <TableCell colSpan={5} className="text-center py-8 text-slate-500">
                        Chưa có dữ liệu khách hàng
                     </TableCell>
                   </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-3 border-t border-slate-100 flex justify-center items-center gap-1">
               <Button 
                 variant="outline" 
                 size="sm" 
                 disabled={currentPage === 1}
                 onClick={() => setCurrentPage(prev => prev - 1)}
               >
                 Trước
               </Button>
               {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                 if (
                   page === 1 || 
                   page === totalPages || 
                   (page >= currentPage - 1 && page <= currentPage + 1)
                 ) {
                   return (
                     <Button
                       key={page}
                       variant={currentPage === page ? "default" : "outline"}
                       size="sm"
                       className="w-8 h-8 p-0"
                       onClick={() => setCurrentPage(page)}
                     >
                       {page}
                     </Button>
                   );
                 } else if (page === currentPage - 2 || page === currentPage + 2) {
                   return <span key={page} className="px-1 text-slate-400">...</span>;
                 }
                 return null;
               })}
               <Button 
                 variant="outline" 
                 size="sm" 
                 disabled={currentPage === totalPages}
                 onClick={() => setCurrentPage(prev => prev + 1)}
               >
                 Sau
               </Button>
            </div>
          )}
        </div>

        {/* Right: Lead Detail (only visible if selected) */}
        {selectedLead ? (
           <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-full overflow-hidden animate-in slide-in-from-right-4">
              <div className="p-4 border-b border-slate-100 flex justify-between items-start">
                 <div>
                   <h2 className="text-lg font-bold text-slate-800">{selectedLead.name}</h2>
                   <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                      <a href={`tel:${selectedLead.phone}`} className="flex items-center gap-1 hover:text-blue-600">
                        <Phone className="w-3 h-3" /> {selectedLead.phone}
                      </a>
                      {selectedLead.email && (
                         <span className="flex items-center gap-1">
                           <Mail className="w-3 h-3" /> {selectedLead.email}
                         </span>
                      )}
                   </div>
                 </div>
                 <Button variant="ghost" size="icon" onClick={() => setSelectedLead(null)}>
                   <Monitor className="w-4 h-4 text-slate-400" />
                 </Button>
              </div>

              <ScrollArea className="flex-1 p-4">
                 <div className="space-y-6">
                    {/* Edit Customer Info - All sales users can edit */}
                    <div className="space-y-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <Label className="text-xs text-blue-700 font-medium">Chỉnh sửa thông tin khách hàng</Label>
                        <div className="space-y-2">
                          <div>
                            <Label className="text-xs text-slate-500">Tên khách hàng</Label>
                            <Input 
                              defaultValue={selectedLead.name || ""}
                              placeholder="Nhập tên khách hàng"
                              onBlur={(e) => {
                                if (e.target.value !== selectedLead.name) {
                                  updateLead(selectedLead.id, { name: e.target.value });
                                }
                              }}
                              className="h-9 bg-white"
                              data-testid="input-edit-lead-name"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-slate-500">Số điện thoại</Label>
                            <Input 
                              defaultValue={selectedLead.phone || ""}
                              placeholder="Nhập số điện thoại"
                              onBlur={(e) => {
                                if (e.target.value !== selectedLead.phone) {
                                  updateLead(selectedLead.id, { phone: e.target.value });
                                }
                              }}
                              className="h-9 bg-white"
                              data-testid="input-edit-lead-phone"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-slate-500">Email</Label>
                            <Input 
                              type="email"
                              defaultValue={selectedLead.email || ""}
                              placeholder="Nhập email"
                              onBlur={(e) => {
                                if (e.target.value !== (selectedLead.email || "")) {
                                  updateLead(selectedLead.id, { email: e.target.value || null });
                                }
                              }}
                              className="h-9 bg-white"
                              data-testid="input-edit-lead-email"
                            />
                          </div>
                        </div>
                    </div>

                    {/* Status & Assignment */}
                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-2">
                         <Label className="text-xs text-slate-500">Trạng thái</Label>
                         <Select 
                           value={selectedLead.status} 
                           onValueChange={(val) => updateLead(selectedLead.id, { status: val as any })}
                         >
                           <SelectTrigger>
                             <SelectValue />
                           </SelectTrigger>
                           <SelectContent>
                             <SelectItem value="new">Mới tiếp nhận</SelectItem>
                             <SelectItem value="interested">Quan tâm</SelectItem>
                             <SelectItem value="customer">Đã chốt HĐ</SelectItem>
                             <SelectItem value="no_response">Không nghe máy</SelectItem>
                             <SelectItem value="not_interested">Không quan tâm</SelectItem>
                             <SelectItem value="junk">Sai số / Spam</SelectItem>
                           </SelectContent>
                         </Select>
                       </div>
                       
                       <div className="space-y-2">
                         <Label className="text-xs text-slate-500">Người phụ trách</Label>
                         <Select 
                           value={selectedLead.assignedTo ? String(selectedLead.assignedTo) : "unassigned"}
                           onValueChange={(val) => updateLead(selectedLead.id, { assignedTo: val === "unassigned" ? null : parseInt(val) })}
                           disabled={user?.role === "employee"}
                         >
                           <SelectTrigger>
                             <SelectValue placeholder="Chưa phân công" />
                           </SelectTrigger>
                           <SelectContent>
                             <SelectItem value="unassigned">-- Chưa phân công --</SelectItem>
                             {users.filter(u => {
                               if (u.department !== "sales") return false;
                               if (user?.role === "head" && u.role === "manager") return false;
                               return true;
                             }).map(u => (
                               <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                             ))}
                           </SelectContent>
                         </Select>
                       </div>
                    </div>

                    {/* Data Type - Editable */}
                    <div className="space-y-2">
                       <Label className="text-xs text-slate-500">Loại dịch vụ</Label>
                       <Select 
                         value={selectedLead.dataType} 
                         onValueChange={(value) => updateLead(selectedLead.id, { dataType: value })}
                       >
                         <SelectTrigger className="h-9">
                           <SelectValue />
                         </SelectTrigger>
                         <SelectContent>
                           <SelectItem value="website_design">Thiết kế web</SelectItem>
                           <SelectItem value="scan_number">Quét Số</SelectItem>
                           <SelectItem value="google_map">Seeding</SelectItem>
                           <SelectItem value="ads_campaign">Quảng Cáo</SelectItem>
                           <SelectItem value="other">Khác</SelectItem>
                         </SelectContent>
                       </Select>
                    </div>

                    {/* Schedule Follow-up */}
                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 space-y-3">
                       <div className="flex items-center gap-2 text-blue-800 font-medium text-sm">
                         <Calendar className="w-4 h-4" /> Lịch hẹn chăm sóc
                       </div>
                       {selectedLead.nextFollowUp && (
                         <div className="bg-white p-2 rounded border border-blue-200 text-sm">
                           <div className="flex items-center gap-2">
                             <Clock className="w-4 h-4 text-blue-600" />
                             <span className="text-slate-700">Lịch hẹn hiện tại:</span>
                             <span className="font-medium text-blue-700">
                               {format(new Date(selectedLead.nextFollowUp), "dd/MM/yyyy HH:mm")}
                             </span>
                           </div>
                         </div>
                       )}
                       <div className="flex gap-2">
                         <input 
                           type="datetime-local" 
                           id={`followup-input-${selectedLead.id}`}
                           className="flex-1 text-sm p-2 border border-slate-200 rounded-md bg-white"
                           defaultValue={selectedLead.nextFollowUp ? new Date(selectedLead.nextFollowUp).toISOString().slice(0, 16) : ""}
                           min={new Date().toISOString().slice(0, 16)}
                         />
                         <Button size="sm" onClick={handleSetFollowUp}>Lưu</Button>
                       </div>
                    </div>

                    {/* Notes Section */}
                    <div className="bg-amber-50 p-3 rounded-lg border border-amber-100">
                      <h3 className="font-bold text-amber-800 mb-3 text-sm flex items-center gap-2">
                        <List className="w-4 h-4" /> Ghi chú
                      </h3>
                      <div className="space-y-3 mb-4 max-h-[200px] overflow-y-auto">
                        {notes.length === 0 ? (
                          <div className="text-center text-xs text-slate-400 italic">
                            Chưa có ghi chú nào
                          </div>
                        ) : (
                          notes.map((note) => {
                            const author = users.find(u => u.id === note.authorId);
                            return (
                              <div key={note.id} className="bg-white rounded-lg p-3 text-sm border border-amber-100">
                                <div className="flex justify-between items-start mb-1">
                                  <span className="font-medium text-slate-700">{author?.name || "Nhân viên"}</span>
                                  <span className="text-xs text-slate-400">
                                    {note.createdAt ? format(new Date(note.createdAt), "dd/MM/yyyy HH:mm") : ""}
                                  </span>
                                </div>
                                <p className="text-slate-600">{note.content}</p>
                              </div>
                            );
                          })
                        )}
                      </div>
                      
                      <div className="flex gap-2">
                         <Textarea 
                           id={`note-input-${selectedLead.id}`}
                           placeholder="Nhập ghi chú mới..." 
                           className="min-h-[60px] text-sm bg-white"
                         />
                      </div>
                      <div className="flex justify-end mt-2">
                         <Button size="sm" onClick={() => {
                            const el = document.getElementById(`note-input-${selectedLead.id}`) as HTMLTextAreaElement;
                            if (el && el.value.trim()) {
                               addNote(selectedLead.id, el.value);
                               el.value = "";
                            }
                         }}>
                           Thêm ghi chú
                         </Button>
                      </div>
                    </div>
                 </div>
              </ScrollArea>
           </div>
        ) : (
           <div className="hidden lg:flex bg-slate-50 rounded-xl border border-slate-200 border-dashed items-center justify-center text-slate-400 flex-col gap-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm">
                <User className="w-8 h-8 text-slate-300" />
              </div>
              <p>Chọn một khách hàng để xem chi tiết</p>
           </div>
        )}
      </div>
    </div>
  );
}