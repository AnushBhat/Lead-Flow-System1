import { useDashboardStats, useLeads, useCreateLead, useUpdateLead, useDeleteLead } from "@/hooks/use-leads";
import { useUsers } from "@/hooks/use-users";
import { Layout } from "@/components/Layout";
import { StatsCard } from "@/components/StatsCard";
import { LeadCard } from "@/components/LeadCard";
import { LeadForm } from "@/components/LeadForm";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Users, PhoneCall, Home, Trophy, Plus, ArrowRight, Loader2, Bell } from "lucide-react";
import { useState, useEffect } from "react";
import { LeadResponse } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { format } from "date-fns";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

const COLORS = {
  totalLeads: "#3b82f6",
  pendingFollowUps: "#f97316",
  siteVisits: "#a855f7",
  closedDeals: "#22c55e"
};

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: todayLeads, isLoading: leadsLoading } = useLeads({ dueToday: "true" });
  
  const createLead = useCreateLead();
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();
  const { toast } = useToast();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadResponse | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default");

  // Request notification permission and show notification for pending follow-ups
  useEffect(() => {
    if ("Notification" in window) {
      setNotificationPermission(Notification.permission);
      
      // Request permission if not already asked
      if (Notification.permission === "default") {
        Notification.requestPermission().then((permission) => {
          setNotificationPermission(permission);
          if (permission === "granted" && todayLeads && todayLeads.length > 0) {
            new Notification("Leads to Follow Up!", {
              body: `You have ${todayLeads.length} lead(s) to call today.`,
              icon: "/favicon.png",
              tag: "leads-notification",
            });
          }
        });
      } else if (Notification.permission === "granted" && todayLeads && todayLeads.length > 0) {
        // Show notification if permission already granted and there are pending follow-ups
        new Notification("Leads to Follow Up!", {
          body: `You have ${todayLeads.length} lead(s) to call today.`,
          icon: "/favicon.png",
          tag: "leads-notification",
        });
      }
    }
  }, [todayLeads]);

  const chartData = stats ? [
    { name: "Total Leads", value: stats.totalLeads, color: COLORS.totalLeads },
    { name: "Pending Follow-ups", value: stats.pendingFollowUps, color: COLORS.pendingFollowUps },
    { name: "Site Visits Done", value: stats.siteVisits, color: COLORS.siteVisits },
    { name: "Deals Closed", value: stats.closedDeals, color: COLORS.closedDeals }
  ].filter(item => item.value > 0) : [];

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

  if (statsLoading) {
    return (
      <Layout>
        <div className="h-[80vh] flex items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Here's what's happening with your leads today.</p>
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

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatsCard 
          title="Total Leads" 
          value={stats?.totalLeads || 0} 
          icon={<Users className="text-blue-500 h-6 w-6" />}
          className="bg-blue-50 border-blue-100"
        />
        <StatsCard 
          title="Pending Follow-ups" 
          value={stats?.pendingFollowUps || 0} 
          icon={<PhoneCall className="text-orange-500 h-6 w-6" />}
          className="bg-orange-50 border-orange-100"
        />
        <StatsCard 
          title="Site Visits Done" 
          value={stats?.siteVisits || 0} 
          icon={<Home className="text-purple-500 h-6 w-6" />}
          className="bg-purple-50 border-purple-100"
        />
        <StatsCard 
          title="Deals Closed" 
          value={stats?.closedDeals || 0} 
          icon={<Trophy className="text-green-500 h-6 w-6" />}
          className="bg-green-50 border-green-100"
        />
      </div>

      {/* Chart Section */}
      {chartData.length > 0 && (
        <div className="mb-10">
          <Card className="p-8">
            <h2 className="text-lg font-bold mb-6 flex items-center gap-2">
              <div className="h-1 w-4 bg-primary rounded-full"></div>
              Lead Distribution
            </h2>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => value.toString()} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Today's Calls Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-8 w-1 bg-primary rounded-full"></div>
            <h2 className="text-xl font-display font-bold">Leads to Call Today</h2>
            <span className="bg-primary/10 text-primary px-2.5 py-0.5 rounded-full text-xs font-semibold">
              {todayLeads?.length || 0}
            </span>
            {todayLeads && todayLeads.length > 0 && (
              <div className="ml-4 flex items-center gap-2 text-orange-600 text-sm font-medium">
                <Bell className="h-4 w-4" />
                Notifications enabled
              </div>
            )}
          </div>
          <Link href="/leads">
            <Button variant="ghost" className="text-muted-foreground hover:text-primary group">
              View All Leads <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>

        {leadsLoading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : todayLeads && todayLeads.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {todayLeads.map((lead) => (
              <LeadCard 
                key={lead.id} 
                lead={lead} 
                onEdit={setEditingLead} 
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <div className="bg-muted/30 border border-dashed border-muted-foreground/20 rounded-2xl p-12 text-center">
            <div className="bg-background w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
              <PhoneCall className="h-8 w-8 text-muted-foreground/50" />
            </div>
            <h3 className="text-lg font-medium text-foreground">No calls scheduled for today</h3>
            <p className="text-muted-foreground max-w-sm mx-auto mt-2">
              You're all caught up! Check the full leads list to schedule more follow-ups.
            </p>
            <Link href="/leads">
              <Button variant="outline" className="mt-6">View All Leads</Button>
            </Link>
          </div>
        )}
      </div>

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
