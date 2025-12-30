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
    return await db.select().from(users);
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getLeads(filters?: { status?: string; agentId?: number; dueToday?: boolean }): Promise<(Lead & { agent?: User | null })[]> {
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
      
      // Follow up is today or past due, AND not closed/lost
      conditions.push(and(
        gte(leads.nextFollowUp, new Date('1970-01-01')), // Valid date
        lt(leads.nextFollowUp, todayEnd), // Before end of today
        // Exclude closed/lost from "to call" usually? User said "Leads to call today".
        // Let's assume active leads.
        sql`${leads.status} NOT IN ('Closed', 'Lost')`
      ));
    }

    if (conditions.length > 0) {
      // @ts-ignore - drizzle type complexity
      return await query.where(and(...conditions));
    }

    return await query;
  }

  async getLead(id: number): Promise<(Lead & { agent?: User | null }) | undefined> {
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
    const [newLead] = await db.insert(leads).values(lead).returning();
    return newLead;
  }

  async updateLead(id: number, updates: UpdateLeadRequest): Promise<Lead> {
    const [updated] = await db.update(leads)
      .set(updates)
      .where(eq(leads.id, id))
      .returning();
    return updated;
  }

  async deleteLead(id: number): Promise<void> {
    await db.delete(leads).where(eq(leads.id, id));
  }

  async getDashboardStats(): Promise<DashboardStats> {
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

export const storage = new DatabaseStorage();
