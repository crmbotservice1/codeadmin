export type Role = "manager" | "head" | "employee";
export type Department = "sales" | "technical" | "content" | "board";

export interface User {
  id: string | number;
  name: string;
  username: string;
  password?: string;
  phone?: string | null;
  role: Role;
  department: Department;
  avatar?: string | null;
  isOnline?: boolean;
  lastActive?: string;
}

export interface Lead {
  id: string;
  phone: string;
  name?: string;
  email?: string;
  zalo?: string;
  source: "sale" | "ads" | "intro" | "old" | "unknown";
  dataType: "scan_number" | "website_design" | "google_map" | string;
  status: "new" | "interested" | "customer" | "no_response" | "junk" | "not_interested";
  assignedTo?: string; // User ID
  notes: Note[];
  createdAt: string;
  updatedAt: string;
  nextFollowUp?: string;
}

export interface Note {
  id: string;
  content: string;
  authorId: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: "waiting" | "processing" | "completed" | "not_processed" | "overdue";
  assignedTo?: string; // User ID
  createdBy: string; // User ID
  deadline?: string;
  createdAt: string;
  department?: Department;
}

// Initial Mock Data
export const USERS: User[] = [
  { id: "1", name: "Nguyễn Văn Quản Lý", username: "admin", password: "admin", role: "manager", department: "board" },
  { id: "2", name: "Trần Trưởng Phòng Sales", username: "head_sales", password: "123", role: "head", department: "sales" },
  { id: "3", name: "Lê Nhân Viên Sales", username: "staff_sales", password: "123", role: "employee", department: "sales" },
  { id: "4", name: "Phạm Trưởng Phòng Tech", username: "head_tech", password: "123", role: "head", department: "technical" },
  { id: "5", name: "Hoàng Nhân Viên Tech", username: "staff_tech", password: "123", role: "employee", department: "technical" },
  { id: "6", name: "Vũ Trưởng Phòng Content", username: "head_content", password: "123", role: "head", department: "content" },
  { id: "7", name: "Đào Nhân Viên Sales 2", username: "staff_sales2", password: "123", role: "employee", department: "sales" },
];

export const LEADS: Lead[] = [
  {
    id: "l1",
    phone: "0901234567",
    name: "Khách Hàng A",
    source: "ads",
    dataType: "website_design",
    status: "new",
    assignedTo: "3",
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "l2",
    phone: "0912345678",
    source: "unknown",
    dataType: "scan_number",
    status: "new",
    notes: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
   {
    id: "l3",
    phone: "0987654321",
    name: "Công Ty ABC",
    source: "sale",
    dataType: "google_map",
    status: "interested",
    assignedTo: "3",
    notes: [
      { id: "n1", content: "Khách quan tâm gói SEO map 12 tháng", authorId: "3", createdAt: new Date().toISOString() }
    ],
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
    nextFollowUp: new Date(Date.now() + 86400000).toISOString(),
  },
];

export const TASKS: Task[] = [
  {
    id: "t1",
    title: "Thiết kế giao diện website Agency",
    description: "Hoàn thiện bản design figma cho khách hàng X",
    status: "processing",
    assignedTo: "5",
    createdBy: "4",
    deadline: new Date(Date.now() + 172800000).toISOString(),
    createdAt: new Date().toISOString(),
    department: "technical",
  },
  {
    id: "t2",
    title: "Viết bài SEO tháng 5",
    description: "Bộ 10 bài từ khóa chính",
    status: "waiting",
    assignedTo: "6",
    createdBy: "1",
    deadline: new Date(Date.now() + 432000000).toISOString(),
    createdAt: new Date().toISOString(),
    department: "content",
  },
  {
    id: "t3",
    title: "Gọi điện danh sách khách hàng mới",
    description: "Data ngày 24/01",
    status: "overdue",
    assignedTo: "3",
    createdBy: "2",
    deadline: new Date(Date.now() - 86400000).toISOString(),
    createdAt: new Date(Date.now() - 172800000).toISOString(),
    department: "sales",
  },
];
