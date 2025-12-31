import { Lead, User } from "@shared/schema";

// Default users
const DEFAULT_USERS: User[] = [
  { id: 1, name: "Alex Agent", email: "alex@agency.com", role: "agent" },
  { id: 2, name: "Sarah Sales", email: "sarah@agency.com", role: "agent" },
  { id: 3, name: "Mike Manager", email: "mike@agency.com", role: "owner" },
];

// Default leads
const DEFAULT_LEADS: Lead[] = [
  {
    id: 1,
    name: "John Doe",
    phone: "555-0101",
    project: "Downtown Lofts",
    source: "Portal",
    status: "New",
    nextFollowUp: new Date().toISOString(),
    notes: "Interested in 2BHK. Call in afternoon.",
    agentId: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: 2,
    name: "Jane Smith",
    phone: "555-0102",
    project: "Riverside Towers",
    source: "WhatsApp",
    status: "Contacted",
    nextFollowUp: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Interested in 3BHK. Schedule site visit.",
    agentId: 2,
    createdAt: new Date().toISOString(),
  },
  {
    id: 3,
    name: "Bob Johnson",
    phone: "555-0103",
    project: "Green Valley",
    source: "Call",
    status: "Site Visit Done",
    nextFollowUp: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Visited property. Waiting for feedback.",
    agentId: 1,
    createdAt: new Date().toISOString(),
  },
  {
    id: 4,
    name: "Emily White",
    phone: "555-0104",
    project: "Riverside",
    source: "WhatsApp",
    status: "Negotiation",
    nextFollowUp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    notes: "Sent proposal. Follow up on feedback.",
    agentId: 2,
    createdAt: new Date().toISOString(),
  },
  {
    id: 5,
    name: "David Lee",
    phone: "555-0105",
    project: "Park Avenue",
    source: "Referral",
    status: "Closed",
    nextFollowUp: null,
    notes: "Deal closed successfully.",
    agentId: 1,
    createdAt: new Date().toISOString(),
  },
];

const LEADS_KEY = "real_estate_leads";
const USERS_KEY = "real_estate_users";
const NEXT_ID_KEY = "next_lead_id";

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
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    filtered = filtered.filter((l) => {
      if (!l.nextFollowUp) return false;
      const followUpDate = new Date(l.nextFollowUp);
      return followUpDate < tomorrow && followUpDate >= today;
    });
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
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return {
    totalLeads: leads.length,
    pendingFollowUps: leads.filter((l) => {
      if (!l.nextFollowUp) return false;
      const followUpDate = new Date(l.nextFollowUp);
      return followUpDate < tomorrow && followUpDate >= today && l.status !== "Closed" && l.status !== "Lost";
    }).length,
    siteVisits: leads.filter((l) => l.status === "Site Visit Done").length,
    closedDeals: leads.filter((l) => l.status === "Closed").length,
  };
}
