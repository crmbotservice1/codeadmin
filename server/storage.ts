import { 
  users, leads, leadNotes, tasks, messages, notifications,
  type User, type InsertUser, type Lead, type InsertLead, 
  type LeadNote, type InsertLeadNote, type Task, type InsertTask, 
  type Message, type InsertMessage, type Notification, type InsertNotification 
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, or, and, ne } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  updateUserStatus(id: number, isOnline: boolean): Promise<void>;
  updateUser(id: number, updates: Partial<User>): Promise<User | undefined>;
  deleteUser(id: number): Promise<void>;

  // Leads
  getLeads(userId?: number, role?: string): Promise<Lead[]>;
  getLead(id: number): Promise<Lead | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: number, lead: Partial<InsertLead>): Promise<Lead>;
  deleteLead(id: number): Promise<void>;

  // Notes
  getLeadNotes(leadId: number): Promise<LeadNote[]>;
  createLeadNote(note: InsertLeadNote): Promise<LeadNote>;

  // Tasks
  getTasks(userId?: number, role?: string, department?: string): Promise<Task[]>;
  getTask(id: number): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: number, task: Partial<InsertTask>): Promise<Task>;
  deleteTask(id: number): Promise<void>;

  // Messages
  getMessages(userId: number, contactId: number | 'group'): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  getConversations(userId: number): Promise<any[]>; // Custom return type for simplicity

  // Notifications
  getNotifications(userId: number): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: number): Promise<void>;
  markAllNotificationsRead(userId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async updateUserStatus(id: number, isOnline: boolean): Promise<void> {
    await db.update(users)
      .set({ 
        isOnline, 
        lastActive: new Date() 
      })
      .where(eq(users.id, id));
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    const [updated] = await db.update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // Leads
  async getLeads(userId?: number, role?: string): Promise<Lead[]> {
    if (role === 'manager' || role === 'board') {
      return await db.select().from(leads).orderBy(desc(leads.createdAt));
    } else if (role === 'head') {
      // Head of sales sees all leads
      return await db.select().from(leads).orderBy(desc(leads.createdAt));
    } else if (userId) {
      // Employees see only assigned leads
      return await db.select().from(leads)
        .where(eq(leads.assignedTo, userId))
        .orderBy(desc(leads.createdAt));
    }
    return [];
  }

  async getLead(id: number): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    return lead;
  }

  async createLead(insertLead: InsertLead): Promise<Lead> {
    const [lead] = await db.insert(leads).values(insertLead).returning();
    return lead;
  }

  async updateLead(id: number, leadData: Partial<InsertLead>): Promise<Lead> {
    const [lead] = await db.update(leads)
      .set({ ...leadData, updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();
    return lead;
  }

  async deleteLead(id: number): Promise<void> {
    await db.delete(leads).where(eq(leads.id, id));
  }

  // Notes
  async getLeadNotes(leadId: number): Promise<LeadNote[]> {
    return await db.select().from(leadNotes)
      .where(eq(leadNotes.leadId, leadId))
      .orderBy(desc(leadNotes.createdAt));
  }

  async createLeadNote(note: InsertLeadNote): Promise<LeadNote> {
    const [newNote] = await db.insert(leadNotes).values(note).returning();
    return newNote;
  }

  // Tasks
  async getTasks(userId?: number, role?: string, department?: string): Promise<Task[]> {
    if (role === 'manager' || department === 'board') {
      return await db.select().from(tasks).orderBy(desc(tasks.createdAt));
    }
    
    // Sales department users can see their tasks + all technical tasks
    if (department === 'sales') {
      return await db.select().from(tasks)
        .where(
          or(
            eq(tasks.department, 'sales' as any),
            eq(tasks.department, 'technical' as any),
            eq(tasks.assignedTo, userId!),
            eq(tasks.createdBy, userId!)
          )
        )
        .orderBy(desc(tasks.createdAt));
    }
    
    // Heads see tasks in their department + assigned to them
    if (role === 'head' && department) {
      return await db.select().from(tasks)
        .where(
          or(
            eq(tasks.department, department as any),
            eq(tasks.assignedTo, userId!),
            eq(tasks.createdBy, userId!)
          )
        )
        .orderBy(desc(tasks.createdAt));
    }

    // Employees see assigned tasks
    if (userId) {
      return await db.select().from(tasks)
        .where(or(eq(tasks.assignedTo, userId), eq(tasks.createdBy, userId)))
        .orderBy(desc(tasks.createdAt));
    }
    
    return [];
  }

  async getTask(id: number): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task;
  }

  async createTask(insertTask: InsertTask): Promise<Task> {
    const [task] = await db.insert(tasks).values(insertTask).returning();
    return task;
  }

  async updateTask(id: number, taskData: Partial<InsertTask>): Promise<Task> {
    const [task] = await db.update(tasks)
      .set(taskData)
      .where(eq(tasks.id, id))
      .returning();
    return task;
  }

  async deleteTask(id: number): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  // Messages
  async getMessages(userId: number, contactId: number | 'group'): Promise<Message[]> {
    if (contactId === 'group') {
      return await db.select().from(messages)
        .where(eq(messages.conversationId, 'group'))
        .orderBy(messages.createdAt);
    }

    // Private chat: conversationId is usually "minId-maxId" or we just query by sender/receiver
    return await db.select().from(messages)
      .where(
        or(
          and(eq(messages.senderId, userId), eq(messages.receiverId, contactId)),
          and(eq(messages.senderId, contactId), eq(messages.receiverId, userId))
        )
      )
      .orderBy(messages.createdAt);
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(insertMessage).returning();
    return message;
  }

  async getConversations(userId: number): Promise<any[]> {
    // This is a bit complex in SQL to get "latest message per conversation".
    // For now, we'll just fetch users and rely on frontend to stitch it together 
    // or return a simple list of users who have chatted.
    // Simplified: Return all users except self (since it's a small team app)
    const allUsers = await db.select().from(users).where(ne(users.id, userId));
    return allUsers;
  }

  // Notifications
  async getNotifications(userId: number): Promise<Notification[]> {
    return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt));
  }

  async createNotification(insertNotification: InsertNotification): Promise<Notification> {
    const [notification] = await db.insert(notifications).values(insertNotification).returning();
    return notification;
  }

  async markNotificationRead(id: number): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  }

  async markAllNotificationsRead(userId: number): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, userId));
  }
}

export const storage = new DatabaseStorage();
