import { mysqlTable, text, timestamp, int, boolean } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// === TABLE DEFINITIONS ===

export const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  name: text("name").notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  role: text("role").notNull().default("agent"), // 'owner' or 'agent'
});

export const leads = mysqlTable("leads", {
  id: int("id").primaryKey().autoincrement(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  project: text("project").notNull(), // Project / Location
  source: text("source").notNull(), // Call, WhatsApp, Portal, Walk-in
  status: text("status").notNull().default("New"), // New, Contacted, Site Visit Done, Negotiation, Closed, Lost
  nextFollowUp: timestamp("next_follow_up"),
  notes: text("notes"),
  agentId: int("agent_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===

export const leadsRelations = relations(leads, ({ one }) => ({
  agent: one(users, {
    fields: [leads.agentId],
    references: [users.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  leads: many(leads),
}));

// === BASE SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true, createdAt: true });

// === EXPLICIT API CONTRACT TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;

// Request types
export type CreateLeadRequest = InsertLead;
export type UpdateLeadRequest = Partial<InsertLead>;

// Response types
export type LeadResponse = Lead & { agent?: User | null };
export type DashboardStats = {
  totalLeads: number;
  pendingFollowUps: number;
  siteVisits: number;
  closedDeals: number;
};

// Helper for varchar since it wasn't imported initially
import { varchar } from "drizzle-orm/mysql-core";
