import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import { insertLeadSchema, insertTaskSchema, insertMessageSchema, insertNoteSchema, type User } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Authentication
  setupAuth(app);

  // --- Users ---
  app.get("/api/users", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const users = await storage.getAllUsers();
    res.json(users);
  });

  app.post("/api/users/:id/status", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    await storage.updateUserStatus(id, req.body.isOnline);
    res.sendStatus(200);
  });

  app.patch("/api/users/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const currentUser = req.user as any;
    if (currentUser.id !== id && currentUser.role !== "manager") {
      return res.sendStatus(403);
    }
    const updated = await storage.updateUser(id, req.body);
    if (!updated) return res.sendStatus(404);
    res.json(updated);
  });

  // Admin approval for new users
  app.post("/api/users/:id/approve", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const currentUser = req.user as any;
    if (currentUser.role !== "manager") {
      return res.status(403).json({ message: "Chỉ quản trị viên mới có quyền duyệt người dùng" });
    }
    const id = parseInt(req.params.id);
    const updated = await storage.updateUser(id, { approvalStatus: "approved" });
    if (!updated) return res.sendStatus(404);
    res.json(updated);
  });

  app.post("/api/users/:id/reject", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const currentUser = req.user as any;
    if (currentUser.role !== "manager") {
      return res.status(403).json({ message: "Chỉ quản trị viên mới có quyền từ chối người dùng" });
    }
    const id = parseInt(req.params.id);
    const updated = await storage.updateUser(id, { approvalStatus: "rejected" });
    if (!updated) return res.sendStatus(404);
    res.json(updated);
  });

  app.delete("/api/users/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const currentUser = req.user as any;
    if (currentUser.role !== "manager") {
      return res.status(403).json({ message: "Chỉ quản trị viên mới có quyền xóa người dùng" });
    }
    const id = parseInt(req.params.id);
    await storage.deleteUser(id);
    res.sendStatus(200);
  });

  // --- Leads ---
  app.get("/api/leads", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const leads = await storage.getLeads(user.id, user.role);
    res.json(leads);
  });

  app.get("/api/leads/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const lead = await storage.getLead(id);
    if (!lead) return res.sendStatus(404);
    res.json(lead);
  });

  app.post("/api/leads", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const parsed = insertLeadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(parsed.error);
    }
    const lead = await storage.createLead(parsed.data);
    res.json(lead);
  });

  app.patch("/api/leads/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const user = req.user as any;
    
    // Get old lead data to compare
    const oldLead = await storage.getLead(id);
    
    // Convert date strings to Date objects
    const body = { ...req.body };
    if (body.nextFollowUp && typeof body.nextFollowUp === 'string') {
      body.nextFollowUp = new Date(body.nextFollowUp);
    }
    
    const parsed = insertLeadSchema.partial().safeParse(body);
    if (!parsed.success) {
      return res.status(400).json(parsed.error);
    }
    const lead = await storage.updateLead(id, parsed.data);
    
    // Get all managers to notify them
    const allUsers = await storage.getAllUsers();
    const managers = allUsers.filter(u => u.role === 'manager');
    
    // Create notification if lead is assigned to someone new
    if (lead.assignedTo && lead.assignedTo !== oldLead?.assignedTo) {
      // Notify the assigned user
      await storage.createNotification({
        userId: lead.assignedTo,
        type: "lead_assigned",
        title: "Bạn có khách hàng mới",
        content: `${user.name} đã giao cho bạn khách hàng: ${lead.name || lead.phone}`,
        relatedId: lead.id
      });
      // Notify all managers (if not the one making the change)
      for (const manager of managers) {
        if (manager.id !== user.id) {
          await storage.createNotification({
            userId: manager.id,
            type: "lead_assigned",
            title: "Khách hàng được giao",
            content: `${user.name} đã giao khách hàng ${lead.name || lead.phone} cho nhân viên`,
            relatedId: lead.id
          });
        }
      }
    }
    
    // Create notification if follow-up is set or changed
    const oldFollowUp = oldLead?.nextFollowUp ? new Date(oldLead.nextFollowUp).getTime() : null;
    const newFollowUp = lead.nextFollowUp ? new Date(lead.nextFollowUp).getTime() : null;
    const followUpChanged = newFollowUp && newFollowUp !== oldFollowUp;
    
    if (followUpChanged && lead.assignedTo) {
      // Notify the assigned user (including themselves)
      await storage.createNotification({
        userId: lead.assignedTo,
        type: "lead_assigned",
        title: "Lịch hẹn chăm sóc mới",
        content: `Lịch hẹn chăm sóc khách hàng: ${lead.name || lead.phone}`,
        relatedId: lead.id
      });
      // Always notify all managers about follow-up changes
      for (const manager of managers) {
        if (manager.id !== lead.assignedTo) {
          await storage.createNotification({
            userId: manager.id,
            type: "lead_assigned",
            title: "Lịch hẹn chăm sóc mới",
            content: `${user.name} đặt lịch hẹn cho ${lead.name || lead.phone}`,
            relatedId: lead.id
          });
        }
      }
    }
    
    res.json(lead);
  });

  app.delete("/api/leads/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    await storage.deleteLead(id);
    res.sendStatus(200);
  });

  // --- Lead Notes ---
  app.get("/api/leads/:id/notes", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const notes = await storage.getLeadNotes(id);
    res.json(notes);
  });

  app.post("/api/leads/:id/notes", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const leadId = parseInt(req.params.id);
    const user = req.user as any;
    
    const parsed = insertNoteSchema.omit({ leadId: true, authorId: true }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json(parsed.error);
    }

    const note = await storage.createLeadNote({
      ...parsed.data,
      leadId,
      authorId: user.id
    });
    res.json(note);
  });

  // --- Tasks ---
  app.get("/api/tasks", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const tasks = await storage.getTasks(user.id, user.role, user.department);
    res.json(tasks);
  });

  app.post("/api/tasks", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const body = { ...req.body };
    if (body.deadline && typeof body.deadline === "string") {
      body.deadline = new Date(body.deadline);
    }
    const parsed = insertTaskSchema.omit({ createdBy: true }).safeParse(body);
    if (!parsed.success) {
      return res.status(400).json(parsed.error);
    }

    let finalAssignedTo = parsed.data.assignedTo;
    
    if (parsed.data.department === "technical") {
      const allUsers = await storage.getAllUsers();
      const headTechId = allUsers.find(u => u.role === "head" && u.department === "technical")?.id;
      const techTeamUserIds = allUsers.filter(u => u.department === "technical").map(u => u.id);

      if (!headTechId && !finalAssignedTo) {
        return res.status(400).json({ error: "No head of technical department found to assign task" });
      }

      if (user.role === "manager") {
        if (finalAssignedTo && !techTeamUserIds.includes(finalAssignedTo)) {
          return res.status(400).json({ error: "Invalid assignee for technical task" });
        }
        if (!finalAssignedTo) finalAssignedTo = headTechId;
      } else if (user.role === "head" && user.department === "technical") {
        const techNonManagerIds = allUsers.filter(u => u.department === "technical" && u.role !== "manager").map(u => u.id);
        if (finalAssignedTo && !techNonManagerIds.includes(finalAssignedTo)) {
          return res.status(400).json({ error: "Invalid assignee for technical task" });
        }
        if (!finalAssignedTo) finalAssignedTo = headTechId;
      } else {
        finalAssignedTo = headTechId;
      }
    }

    const task = await storage.createTask({
      ...parsed.data,
      assignedTo: finalAssignedTo,
      createdBy: user.id
    });

    // Notify assigned user (including self)
    if (task.assignedTo) {
      await storage.createNotification({
        userId: task.assignedTo,
        type: "task_assigned",
        title: "Bạn có task mới",
        content: `Task: "${task.title}"`,
        relatedId: task.id
      });
    }
    
    // Notify all managers
    const allUsers = await storage.getAllUsers();
    const managers = allUsers.filter(u => u.role === 'manager');
    for (const manager of managers) {
      if (manager.id !== user.id && manager.id !== task.assignedTo) {
        await storage.createNotification({
          userId: manager.id,
          type: "task_assigned",
          title: "Task mới được tạo",
          content: `${user.name} tạo task: "${task.title}"`,
          relatedId: task.id
        });
      }
    }

    res.json(task);
  });

  app.patch("/api/tasks/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const currentUser = req.user as User;
    const body = { ...req.body };
    if (body.deadline && typeof body.deadline === "string") {
      body.deadline = new Date(body.deadline);
    }
    const parsed = insertTaskSchema.partial().safeParse(body);
    if (!parsed.success) {
      return res.status(400).json(parsed.error);
    }
    
    // Get original task to compare status change
    const originalTask = await storage.getTask(id);
    const task = await storage.updateTask(id, parsed.data);

    // Notify admin and department head on any status change
    if (parsed.data.status && originalTask && parsed.data.status !== originalTask.status) {
      const allUsers = await storage.getAllUsers();
      const statusLabels: Record<string, string> = {
        waiting: "Chờ xử lý",
        in_progress: "Đang thực hiện", 
        pending_approval: "Chờ duyệt",
        completed: "Hoàn thành"
      };
      const newStatusLabel = statusLabels[parsed.data.status] || parsed.data.status;
      
      // Get admin and department head to notify (exclude current user)
      const admins = allUsers.filter(u => u.role === "manager" && u.id !== currentUser.id);
      const deptHeads = allUsers.filter(u => u.role === "head" && u.department === task.department && u.id !== currentUser.id);
      const usersToNotify = [...admins, ...deptHeads];
      
      for (const user of usersToNotify) {
        await storage.createNotification({
          userId: user.id,
          type: "task_assigned",
          title: "Cập nhật trạng thái công việc",
          content: `Task "${task.title}" đã chuyển sang "${newStatusLabel}"`,
          relatedId: task.id
        });
      }
    }

    res.json(task);
  });

  app.delete("/api/tasks/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    await storage.deleteTask(id);
    res.sendStatus(204);
  });

  // --- Messages ---
  app.get("/api/messages", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const contactId = req.query.contactId === 'group' ? 'group' : parseInt(req.query.contactId as string);
    
    if (!contactId) return res.status(400).send("contactId required");
    
    const messages = await storage.getMessages(user.id, contactId);
    res.json(messages);
  });

  app.post("/api/messages", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const parsed = insertMessageSchema.omit({ senderId: true }).safeParse(req.body);
    
    if (!parsed.success) {
      return res.status(400).json(parsed.error);
    }

    const message = await storage.createMessage({
      ...parsed.data,
      senderId: user.id
    });
    res.json(message);
  });
  
  app.get("/api/conversations", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const users = await storage.getConversations(user.id);
    res.json(users);
  });

  // --- Notifications ---
  app.get("/api/notifications", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const notifications = await storage.getNotifications(user.id);
    res.json(notifications);
  });

  app.patch("/api/notifications/:id/read", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    const id = parseInt(req.params.id);
    const notifications = await storage.getNotifications(user.id);
    const notification = notifications.find(n => n.id === id);
    if (!notification) return res.sendStatus(403);
    await storage.markNotificationRead(id);
    res.sendStatus(200);
  });

  app.patch("/api/notifications/read-all", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const user = req.user as any;
    await storage.markAllNotificationsRead(user.id);
    res.sendStatus(200);
  });

  return httpServer;
}
