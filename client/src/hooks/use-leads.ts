import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Lead, User } from "@shared/schema";
import { getLeads, getLead, createLead, updateLead, deleteLead, getDashboardStats } from "@/lib/storage";

export type LeadsFilters = {
  status?: string;
  agentId?: number;
  dueToday?: string; // "true" or undefined
};

export type LeadResponse = Lead & { agent?: User | null };

export type DashboardStats = {
  totalLeads: number;
  pendingFollowUps: number;
  siteVisits: number;
  closedDeals: number;
};

export function useLeads(filters?: LeadsFilters) {
  const queryKey = ["leads", filters];
  return useQuery({
    queryKey,
    queryFn: () => {
      return getLeads({
        status: filters?.status,
        agentId: filters?.agentId ? parseInt(filters.agentId.toString()) : undefined,
        dueToday: filters?.dueToday === "true",
      });
    },
    staleTime: 0,
  });
}

export function useLead(id: number) {
  return useQuery({
    queryKey: ["lead", id],
    queryFn: () => getLead(id),
    enabled: !!id,
    staleTime: 0,
  });
}

export function useCreateLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      return createLead({
        name: data.name,
        phone: data.phone,
        project: data.project,
        source: data.source,
        status: data.status || "New",
        nextFollowUp: data.nextFollowUp,
        notes: data.notes || null,
        agentId: data.agentId || null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });
}

export function useUpdateLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & any) => {
      return updateLead(id, {
        name: updates.name,
        phone: updates.phone,
        project: updates.project,
        source: updates.source,
        status: updates.status,
        nextFollowUp: updates.nextFollowUp,
        notes: updates.notes,
        agentId: updates.agentId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });
}

export function useDeleteLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      deleteLead(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
    },
  });
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => getDashboardStats(),
    staleTime: 0,
  });
}
