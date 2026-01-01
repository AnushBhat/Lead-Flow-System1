import { Lead, User } from "@shared/schema";
import config from "@/config";

const LEADS_KEY = config.storage.storageKeys.leads;
const USERS_KEY = config.storage.storageKeys.users;
const NEXT_ID_KEY = config.storage.storageKeys.nextId;

const DEFAULT_USERS: User[] = [
  { id: 1, name: "Alex Agent", email: "alex@agency.com", role: "agent" },
  { id: 2, name: "Sarah Sales", email: "sarah@agency.com", role: "agent" },
  { id: 3, name: "Mike Manager", email: "mike@agency.com", role: "owner" },
];

const DEFAULT_LEADS: Lead[] = [
  {
    id: 1,
    name: "John Doe",
    phone: "9876543210",
    project: "Downtown Lofts",
    source: "Portal",
    status: "New",
    nextFollowUp: new Date().toISOString().split('T')[0],
    notes: "Interested in 3BHK",
    agentId: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    name: "Jane Smith",
    phone: "9123456789",
    project: "Riverside Towers",
    source: "WhatsApp",
    status: "Contacted",
    nextFollowUp: new Date().toISOString().split('T')[0],
    notes: "Wants a site visit this weekend",
    agentId: 2,
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    name: "Robert Brown",
    phone: "9988776655",
    project: "Green Valley",
    source: "Call",
    status: "Site Visit Done",
    nextFollowUp: new Date().toISOString().split('T')[0],
    notes: "Liked the sample flat",
    agentId: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: 4,
    name: "Emily Davis",
    phone: "9876501234",
    project: "Riverside",
    source: "WhatsApp",
    status: "Negotiation",
    nextFollowUp: new Date().toISOString().split('T')[0],
    notes: "Asking for discount",
    agentId: 2,
    createdAt: new Date().toISOString(),
  },
  {
    id: 5,
    name: "Michael Wilson",
    phone: "9555666777",
    project: "Park Avenue",
    source: "Referral",
    status: "New",
    nextFollowUp: new Date().toISOString().split('T')[0],
    notes: "Lead from portal",
    agentId: 3,
    createdAt: new Date().toISOString(),
  }
];

function initializeStorage() {
  if (!localStorage.getItem(LEADS_KEY)) {
    localStorage.setItem(LEADS_KEY, JSON.stringify(DEFAULT_LEADS));
    localStorage.setItem(NEXT_ID_KEY, "6");
  }
  if (!localStorage.getItem(USERS_KEY)) {
    localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_USERS));
  }
}

export function getLeads(filters?: {
  status?: string;
  agentId?: number;
  dueToday?: boolean;
}): (Lead & { agent?: User | null })[] {
  initializeStorage();
  const leads: Lead[] = JSON.parse(localStorage.getItem(LEADS_KEY) || "[]");
  const users: User[] = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");

  let filtered = leads;

  if (filters?.status && filters.status !== "all") {
    filtered = filtered.filter((l) => l.status === filters.status);
  }

  if (filters?.agentId) {
    filtered = filtered.filter((l) => l.agentId === filters.agentId);
  }

  if (filters?.dueToday) {
    const today = new Date().toISOString().split('T')[0];
    filtered = filtered.filter((l) => l.nextFollowUp === today);
  }

  return filtered.map((lead) => ({
    ...lead,
    agent: lead.agentId ? users.find((u) => u.id === lead.agentId) : null,
  }));
}

export function getLead(id: number): (Lead & { agent?: User | null }) | null {
  initializeStorage();
  const leads: Lead[] = JSON.parse(localStorage.getItem(LEADS_KEY) || "[]");
  const users: User[] = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");

  const lead = leads.find((l) => l.id === id);
  if (!lead) return null;

  return {
    ...lead,
    agent: lead.agentId ? users.find((u) => u.id === lead.agentId) : null,
  };
}

export function createLead(data: Omit<Lead, "id" | "createdAt">): Lead {
  initializeStorage();
  const leads: Lead[] = JSON.parse(localStorage.getItem(LEADS_KEY) || "[]");
  const nextId = parseInt(localStorage.getItem(NEXT_ID_KEY) || "6");

  const newLead: Lead = {
    ...data,
    id: nextId,
    createdAt: new Date().toISOString(),
  };

  leads.push(newLead);
  localStorage.setItem(LEADS_KEY, JSON.stringify(leads));
  localStorage.setItem(NEXT_ID_KEY, (nextId + 1).toString());

  return newLead;
}

export function updateLead(id: number, data: Partial<Omit<Lead, "id" | "createdAt">>): Lead {
  initializeStorage();
  const leads: Lead[] = JSON.parse(localStorage.getItem(LEADS_KEY) || "[]");

  const index = leads.findIndex((l) => l.id === id);
  if (index === -1) throw new Error("Lead not found");

  leads[index] = { ...leads[index], ...data };
  localStorage.setItem(LEADS_KEY, JSON.stringify(leads));

  return leads[index];
}

export function deleteLead(id: number): void {
  initializeStorage();
  const leads: Lead[] = JSON.parse(localStorage.getItem(LEADS_KEY) || "[]");

  const index = leads.findIndex((l) => l.id === id);
  if (index === -1) throw new Error("Lead not found");

  leads.splice(index, 1);
  localStorage.setItem(LEADS_KEY, JSON.stringify(leads));
}

export function getUsers(): User[] {
  initializeStorage();
  return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
}

export function getDashboardStats() {
  const leads = getLeads();
  const today = new Date().toISOString().split('T')[0];

  return {
    totalLeads: leads.length,
    pendingFollowUps: leads.filter((l) => l.nextFollowUp === today && l.status !== "Closed" && l.status !== "Lost").length,
    siteVisits: leads.filter((l) => l.status === "Site Visit Done").length,
    closedDeals: leads.filter((l) => l.status === "Closed").length,
  };
}
