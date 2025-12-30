import { db } from "./db";
import {
  users, leads,
  type User, type InsertUser,
  type Lead, type InsertLead,
  type UpdateLeadRequest,
  type DashboardStats
} from "@shared/schema";
import { eq, sql, and, gte, lt } from "drizzle-orm";

export interface IStorage {
  // Users (Agents)
  getUsers(): Promise<User[]>;
  getUser(id: number): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Leads
  getLeads(filters?: { status?: string; agentId?: number; dueToday?: boolean }): Promise<(Lead & { agent?: User | null })[]>;
  getLead(id: number): Promise<(Lead & { agent?: User | null }) | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: number, lead: UpdateLeadRequest): Promise<Lead>;
  deleteLead(id: number): Promise<void>;

  // Stats
  getDashboardStats(): Promise<DashboardStats>;
}

export class DatabaseStorage implements IStorage {
  async getUsers(): Promise<User[]> {
    if (!db) throw new Error("Database not initialized");
    return await db.select().from(users);
  }

  async getUser(id: number): Promise<User | undefined> {
    if (!db) throw new Error("Database not initialized");
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    if (!db) throw new Error("Database not initialized");
    const [result] = await db.insert(users).values(insertUser);
    const id = result.insertId;
    return (await this.getUser(id))!;
  }

  async getLeads(filters?: { status?: string; agentId?: number; dueToday?: boolean }): Promise<(Lead & { agent?: User | null })[]> {
    if (!db) throw new Error("Database not initialized");
    let query = db.select({
      id: leads.id,
      name: leads.name,
      phone: leads.phone,
      project: leads.project,
      source: leads.source,
      status: leads.status,
      nextFollowUp: leads.nextFollowUp,
      notes: leads.notes,
      agentId: leads.agentId,
      createdAt: leads.createdAt,
      agent: users
    })
    .from(leads)
    .leftJoin(users, eq(leads.agentId, users.id));

    const conditions = [];
    if (filters?.status) {
      conditions.push(eq(leads.status, filters.status));
    }
    if (filters?.agentId) {
      conditions.push(eq(leads.agentId, filters.agentId));
    }
    if (filters?.dueToday) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);
      
      conditions.push(and(
        gte(leads.nextFollowUp, new Date('1970-01-01')), 
        lt(leads.nextFollowUp, todayEnd), 
        sql`${leads.status} NOT IN ('Closed', 'Lost')`
      ));
    }

    if (conditions.length > 0) {
      // @ts-ignore
      return await query.where(and(...conditions));
    }

    return await query;
  }

  async getLead(id: number): Promise<(Lead & { agent?: User | null }) | undefined> {
    if (!db) throw new Error("Database not initialized");
    const [result] = await db.select({
      id: leads.id,
      name: leads.name,
      phone: leads.phone,
      project: leads.project,
      source: leads.source,
      status: leads.status,
      nextFollowUp: leads.nextFollowUp,
      notes: leads.notes,
      agentId: leads.agentId,
      createdAt: leads.createdAt,
      agent: users
    })
    .from(leads)
    .leftJoin(users, eq(leads.agentId, users.id))
    .where(eq(leads.id, id));
    
    return result;
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    if (!db) throw new Error("Database not initialized");
    const [result] = await db.insert(leads).values(lead);
    const id = result.insertId;
    const newLead = await this.getLead(id);
    return newLead!;
  }

  async updateLead(id: number, updates: UpdateLeadRequest): Promise<Lead> {
    if (!db) throw new Error("Database not initialized");
    await db.update(leads)
      .set(updates)
      .where(eq(leads.id, id));
    
    const updated = await this.getLead(id);
    return updated!;
  }

  async deleteLead(id: number): Promise<void> {
    if (!db) throw new Error("Database not initialized");
    await db.delete(leads).where(eq(leads.id, id));
  }

  async getDashboardStats(): Promise<DashboardStats> {
    if (!db) throw new Error("Database not initialized");
    const [total] = await db.select({ count: sql<number>`count(*)` }).from(leads);
    
    const [pending] = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(and(
        sql`${leads.nextFollowUp} IS NOT NULL`,
        sql`${leads.nextFollowUp} <= NOW()`,
        sql`${leads.status} NOT IN ('Closed', 'Lost')`
      ));

    const [siteVisits] = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.status, 'Site Visit Done'));

    const [closed] = await db.select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.status, 'Closed'));

    return {
      totalLeads: Number(total.count),
      pendingFollowUps: Number(pending.count),
      siteVisits: Number(siteVisits.count),
      closedDeals: Number(closed.count)
    };
  }
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private leads: Map<number, Lead>;
  private userIdCounter = 1;
  private leadIdCounter = 1;

  constructor() {
    this.users = new Map();
    this.leads = new Map();
  }

  async getUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const user: User = { ...insertUser, id, role: insertUser.role || "agent" };
    this.users.set(id, user);
    return user;
  }

  async getLeads(filters?: { status?: string; agentId?: number; dueToday?: boolean }): Promise<(Lead & { agent?: User | null })[]> {
    let leads = Array.from(this.leads.values()).map(lead => ({
      ...lead,
      agent: lead.agentId ? this.users.get(lead.agentId) || null : null
    }));

    if (filters?.status) {
      leads = leads.filter(l => l.status === filters.status);
    }
    if (filters?.agentId) {
      leads = leads.filter(l => l.agentId === filters.agentId);
    }
    if (filters?.dueToday) {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date();
      todayEnd.setHours(23, 59, 59, 999);
      
      leads = leads.filter(l => 
        l.nextFollowUp && 
        l.nextFollowUp >= new Date('1970-01-01') && 
        l.nextFollowUp < todayEnd &&
        !['Closed', 'Lost'].includes(l.status)
      );
    }
    return leads;
  }

  async getLead(id: number): Promise<(Lead & { agent?: User | null }) | undefined> {
    const lead = this.leads.get(id);
    if (!lead) return undefined;
    return {
      ...lead,
      agent: lead.agentId ? this.users.get(lead.agentId) || null : null
    };
  }

  async createLead(insertLead: InsertLead): Promise<Lead> {
    const id = this.leadIdCounter++;
    const lead: Lead = { 
      ...insertLead, 
      id, 
      createdAt: new Date(),
      status: insertLead.status || "New",
      agentId: insertLead.agentId || null,
      nextFollowUp: insertLead.nextFollowUp ? new Date(insertLead.nextFollowUp) : null,
      notes: insertLead.notes || null
    };
    this.leads.set(id, lead);
    return lead;
  }

  async updateLead(id: number, updates: UpdateLeadRequest): Promise<Lead> {
    const existing = this.leads.get(id);
    if (!existing) throw new Error("Lead not found");
    const updated = { 
      ...existing, 
      ...updates,
      nextFollowUp: updates.nextFollowUp ? new Date(updates.nextFollowUp) : existing.nextFollowUp
    };
    this.leads.set(id, updated);
    return updated;
  }

  async deleteLead(id: number): Promise<void> {
    this.leads.delete(id);
  }

  async getDashboardStats(): Promise<DashboardStats> {
    const leads = Array.from(this.leads.values());
    const now = new Date();
    
    return {
      totalLeads: leads.length,
      pendingFollowUps: leads.filter(l => 
        l.nextFollowUp && 
        l.nextFollowUp <= now &&
        !['Closed', 'Lost'].includes(l.status)
      ).length,
      siteVisits: leads.filter(l => l.status === 'Site Visit Done').length,
      closedDeals: leads.filter(l => l.status === 'Closed').length
    };
  }
}

// Fallback logic
let storage: IStorage;
if (db) {
  storage = new DatabaseStorage();
} else {
  storage = new MemStorage();
}

export { storage };
