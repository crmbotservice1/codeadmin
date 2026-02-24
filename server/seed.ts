import { storage } from "./storage";
import { db } from "./db";
import { users, leads, tasks, leadNotes, messages } from "@shared/schema";

async function seed() {
  console.log("Seeding database...");
  
  // Clear existing data for fresh seed
  await db.delete(messages);
  await db.delete(leadNotes);
  await db.delete(tasks);
  await db.delete(leads);
  await db.delete(users);

  console.log("Cleared existing data.");

  // Create Users
  const admin = await storage.createUser({ name: "Nguyễn Văn Quản Lý", username: "admin", password: "admin", role: "manager", department: "board", avatar: "/assets/avatar-admin.png" });
  const headSales = await storage.createUser({ name: "Trần Trưởng Phòng Sales", username: "head_sales", password: "123", role: "head", department: "sales", avatar: "/assets/avatar-sales.png" });
  const staffSales = await storage.createUser({ name: "Lê Nhân Viên Sales", username: "staff_sales", password: "123", role: "employee", department: "sales", avatar: "/assets/avatar-staff-sales.png" });
  const headTech = await storage.createUser({ name: "Phạm Trưởng Phòng Tech", username: "head_tech", password: "123", role: "head", department: "technical", avatar: "/assets/avatar-tech.png" });
  const staffTech = await storage.createUser({ name: "Hoàng Nhân Viên Tech", username: "staff_tech", password: "123", role: "employee", department: "technical", avatar: "/assets/avatar-staff-tech.png" });
  const headContent = await storage.createUser({ name: "Vũ Trưởng Phòng Content", username: "head_content", password: "123", role: "head", department: "content", avatar: "/assets/avatar-content.png" });
  const staffSales2 = await storage.createUser({ name: "Đào Nhân Viên Sales 2", username: "staff_sales2", password: "123", role: "employee", department: "sales", avatar: "/assets/avatar-staff-sales-2.png" });

  console.log("Users seeded.");

  // Create Leads - 15 leads per data type, evenly distributed across statuses (3 per status)
  const dataTypes = ["website_design", "scan_number", "google_map", "ads_campaign", "other"] as const;
  const statuses = ["new", "interested", "customer", "no_response", "not_interested"] as const;
  const sources = ["ads", "sale", "intro"] as const;
  const salesUsers = [staffSales.id, staffSales2.id, headSales.id];
  
  const firstNames = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý", "Võ", "Phan"];
  const lastNames = ["Văn An", "Thị Bình", "Minh Cường", "Đức", "Hải", "Khánh", "Long", "Mai", "Nam", "Phong", "Quân", "Sơn", "Tâm", "Tuấn", "Vinh"];
  const companyTypes = ["Công Ty", "Doanh Nghiệp", "TNHH", "Cửa Hàng", "Shop"];
  const companyNames = ["ABC", "XYZ", "DEF", "GHI", "JKL", "MNO", "PQR", "STU", "VWX", "YZA", "BCD", "EFG", "HIJ", "KLM", "NOP"];

  let phoneCounter = 900000000;
  let leadIndex = 0;
  const leadCreators = [admin.id, headSales.id]; // Leads are created by managers or heads

  for (const dataType of dataTypes) {
    for (const status of statuses) {
      for (let i = 0; i < 3; i++) {
        const isCompany = Math.random() > 0.5;
        const name = isCompany 
          ? `${companyTypes[leadIndex % companyTypes.length]} ${companyNames[leadIndex % companyNames.length]}`
          : `${firstNames[leadIndex % firstNames.length]} ${lastNames[leadIndex % lastNames.length]}`;
        
        const phone = `0${phoneCounter++}`;
        const source = sources[leadIndex % sources.length];
        const assignedTo = salesUsers[leadIndex % salesUsers.length];
        const createdBy = leadCreators[leadIndex % leadCreators.length]; // Manager or Head assigns the lead
        
        await storage.createLead({
          phone,
          name,
          source,
          dataType,
          status,
          assignedTo,
          createdBy,
          email: isCompany ? `${companyNames[leadIndex % companyNames.length].toLowerCase()}@company.vn` : undefined,
          zalo: Math.random() > 0.5 ? phone : undefined
        });
        
        leadIndex++;
      }
    }
  }

  console.log(`Seeded ${leadIndex} leads (15 per data type x 5 data types).`);

  // Create Tasks
  await storage.createTask({
    title: "Thiết kế giao diện website Agency",
    description: "Hoàn thiện bản design figma cho khách hàng X",
    status: "processing",
    assignedTo: staffTech.id,
    createdBy: headTech.id,
    department: "technical",
    priority: "high"
  });

  await storage.createTask({
    title: "Viết bài SEO tháng 5",
    description: "Bộ 10 bài từ khóa chính",
    status: "waiting",
    assignedTo: headContent.id,
    createdBy: admin.id,
    department: "content",
    priority: "medium"
  });

  console.log("Tasks seeded.");

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
