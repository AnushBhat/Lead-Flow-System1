import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("agent"),
});

export const leadStatusEnum = ["New", "Contacted", "Site Visit Done", "Negotiation", "Closed", "Lost"] as const;

export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  project: text("project").notNull(),
  source: text("source").notNull(),
  status: text("status").notNull().default("New"),
  nextFollowUp: text("next_follow_up").notNull(),
  notes: text("notes"),
  agentId: integer("agent_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertLeadSchema = createInsertSchema(leads, {
  nextFollowUp: z.string().min(1, "Follow-up date is mandatory"),
  phone: z.string().min(10, "Phone number is required"),
}).omit({ id: true, createdAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type LeadResponse = Lead & { agent?: User | null };

export const dashboardStatsSchema = z.object({
  totalLeads: z.number(),
  pendingFollowUps: z.number(),
  siteVisits: z.number(),
  closedDeals: z.number(),
});

export type DashboardStats = z.infer<typeof dashboardStatsSchema>;

export const updateLeadSchema = insertLeadSchema.partial();
export type UpdateLeadRequest = z.infer<typeof updateLeadSchema>;
