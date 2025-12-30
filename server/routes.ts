import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

async function seedDatabase() {
  const users = await storage.getUsers();
  if (users.length === 0) {
    console.log("Seeding database...");
    const agent1 = await storage.createUser({ name: "Alex Agent", email: "alex@agency.com", role: "agent" });
    const agent2 = await storage.createUser({ name: "Sarah Sales", email: "sarah@agency.com", role: "agent" });
    
    // Seed Leads
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    await storage.createLead({
      name: "John Doe",
      phone: "555-0101",
      project: "Downtown Lofts",
      source: "Portal",
      status: "New",
      nextFollowUp: today,
      notes: "Interested in 2BHK. Call in afternoon.",
      agentId: agent1.id
    });

    await storage.createLead({
      name: "Jane Smith",
      phone: "555-0102",
      project: "Green Valley",
      source: "Walk-in",
      status: "Site Visit Done",
      nextFollowUp: tomorrow,
      notes: "Liked the view. Price negotiation pending.",
      agentId: agent2.id
    });

    await storage.createLead({
      name: "Mike Brown",
      phone: "555-0103",
      project: "Downtown Lofts",
      source: "Call",
      status: "Closed",
      nextFollowUp: null,
      notes: "Deal closed successfully.",
      agentId: agent1.id
    });

    await storage.createLead({
      name: "Emily White",
      phone: "555-0104",
      project: "Riverside",
      source: "WhatsApp",
      status: "Negotiation",
      nextFollowUp: yesterday, // Overdue
      notes: "Sent proposal. Follow up on feedback.",
      agentId: agent2.id
    });

    console.log("Database seeded!");
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Stats
  app.get(api.dashboard.stats.path, async (req, res) => {
    const stats = await storage.getDashboardStats();
    res.json(stats);
  });

  // Leads
  app.get(api.leads.list.path, async (req, res) => {
    const status = req.query.status as string | undefined;
    const agentId = req.query.agentId ? Number(req.query.agentId) : undefined;
    const dueToday = req.query.dueToday === 'true';
    
    const leads = await storage.getLeads({ status, agentId, dueToday });
    res.json(leads);
  });

  app.get(api.leads.get.path, async (req, res) => {
    const lead = await storage.getLead(Number(req.params.id));
    if (!lead) return res.status(404).json({ message: "Lead not found" });
    res.json(lead);
  });

  app.post(api.leads.create.path, async (req, res) => {
    try {
      const input = api.leads.create.input.parse(req.body);
      const lead = await storage.createLead(input);
      res.status(201).json(lead);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.put(api.leads.update.path, async (req, res) => {
    try {
      const input = api.leads.update.input.parse(req.body);
      const lead = await storage.updateLead(Number(req.params.id), input);
      if (!lead) return res.status(404).json({ message: "Lead not found" });
      res.json(lead);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.delete(api.leads.delete.path, async (req, res) => {
    await storage.deleteLead(Number(req.params.id));
    res.status(204).send();
  });

  // Users
  app.get(api.users.list.path, async (req, res) => {
    const users = await storage.getUsers();
    res.json(users);
  });

  // Seed on startup
  seedDatabase().catch(console.error);

  return httpServer;
}
