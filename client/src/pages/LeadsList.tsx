import { useLeads, useCreateLead, useUpdateLead, useDeleteLead } from "@/hooks/use-leads";
import { Layout } from "@/components/Layout";
import { LeadCard } from "@/components/LeadCard";
import { LeadForm } from "@/components/LeadForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Search, Loader2, FilterX } from "lucide-react";
import { useState, useMemo } from "react";
import { LeadResponse } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export default function LeadsList() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [agentFilter, setAgentFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const { data: leads, isLoading } = useLeads({ status: statusFilter });
  const { data: users } = useUsers();
  
  const createLead = useCreateLead();
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();
  const { toast } = useToast();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadResponse | null>(null);

  const filteredLeads = useMemo(() => {
    if (!leads) return [];
    let result = leads;
    
    if (agentFilter !== "all") {
      const agentId = parseInt(agentFilter);
      result = result.filter(lead => lead.agentId === (agentId === 0 ? null : agentId));
    }

    if (searchQuery) {
      result = result.filter(lead => 
        lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lead.phone.includes(searchQuery) ||
        lead.project.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return result;
  }, [leads, searchQuery, agentFilter]);

  const handleCreate = async (data: any) => {
    try {
      await createLead.mutateAsync(data);
      setIsCreateOpen(false);
      toast({ title: "Success", description: "Lead created successfully" });
    } catch (error) {
      toast({ title: "Error", description: (error as Error).message, variant: "destructive" });
    }
  };

  const handleUpdate = async (data: any) => {
    if (!editingLead) return;
    try {
      await updateLead.mutateAsync({ id: editingLead.id, ...data });
      setEditingLead(null);
      toast({ title: "Success", description: "Lead updated successfully" });
    } catch (error) {
      toast({ title: "Error", description: (error as Error).message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this lead?")) {
      try {
        await deleteLead.mutateAsync(id);
        toast({ title: "Success", description: "Lead deleted successfully" });
      } catch (error) {
        toast({ title: "Error", description: (error as Error).message, variant: "destructive" });
      }
    }
  };

  return (
    <Layout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">All Leads</h1>
          <p className="text-muted-foreground mt-1">Manage and track your potential clients.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/25 rounded-xl h-12 px-6">
              <Plus className="mr-2 h-5 w-5" />
              Add New Lead
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-display">Add New Lead</DialogTitle>
            </DialogHeader>
            <LeadForm 
              onSubmit={handleCreate} 
              isPending={createLead.isPending}
              onCancel={() => setIsCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters & Search */}
      <div className="bg-card p-4 rounded-xl border border-border shadow-sm mb-6 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name, phone or project..." 
            className="pl-9 bg-background"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="w-full md:w-48">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="New">New</SelectItem>
              <SelectItem value="Contacted">Contacted</SelectItem>
              <SelectItem value="Site Visit Done">Site Visit Done</SelectItem>
              <SelectItem value="Negotiation">Negotiation</SelectItem>
              <SelectItem value="Closed">Closed</SelectItem>
              <SelectItem value="Lost">Lost</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-full md:w-48">
          <Select 
            value={agentFilter} 
            onValueChange={setAgentFilter}
          >
            <SelectTrigger>
              <SelectValue placeholder="Agent" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Agents</SelectItem>
              <SelectItem value="0">Unassigned</SelectItem>
              {users?.map((user) => (
                <SelectItem key={user.id} value={user.id.toString()}>
                  {user.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {(statusFilter !== "all" || agentFilter !== "all" || searchQuery) && (
          <Button 
            variant="ghost" 
            onClick={() => {
              setStatusFilter("all");
              setAgentFilter("all");
              setSearchQuery("");
            }}
            className="text-muted-foreground"
          >
            <FilterX className="h-4 w-4 mr-2" />
            Clear
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
      ) : filteredLeads.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLeads.map((lead) => (
            <div 
              key={lead.id} 
              className="cursor-pointer transition-transform hover:scale-[1.02]"
              onClick={() => setEditingLead(lead)}
            >
              <LeadCard 
                lead={lead} 
                onEdit={setEditingLead} 
                onDelete={handleDelete}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-muted/30 border border-dashed border-muted-foreground/20 rounded-2xl p-16 text-center">
          <h3 className="text-xl font-display font-medium text-foreground">No leads found</h3>
          <p className="text-muted-foreground mt-2">
            {searchQuery || statusFilter !== "all" 
              ? "Try adjusting your filters or search terms."
              : "Get started by adding your first lead."}
          </p>
          {!searchQuery && statusFilter === "all" && (
            <Button className="mt-6" onClick={() => setIsCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Lead
            </Button>
          )}
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog open={!!editingLead} onOpenChange={(open) => !open && setEditingLead(null)}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display">Edit Lead</DialogTitle>
          </DialogHeader>
          {editingLead && (
            <LeadForm 
              defaultValues={{
                ...editingLead,
                nextFollowUp: editingLead.nextFollowUp ? new Date(editingLead.nextFollowUp) : null,
              }}
              onSubmit={handleUpdate} 
              isPending={updateLead.isPending}
              onCancel={() => setEditingLead(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
