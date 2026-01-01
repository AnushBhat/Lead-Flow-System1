import { LeadResponse } from "@shared/schema";
import { format } from "date-fns";
import { Calendar, Phone, User, MapPin, Edit, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardFooter, CardHeader } from "./ui/card";
import { cn } from "@/lib/utils";

interface LeadCardProps {
  lead: LeadResponse;
  onEdit: (lead: LeadResponse) => void;
  onDelete: (id: number) => void;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "New": return "bg-blue-100 text-blue-700 border-blue-200";
    case "Contacted": return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "Site Visit Done": return "bg-purple-100 text-purple-700 border-purple-200";
    case "Negotiation": return "bg-orange-100 text-orange-700 border-orange-200";
    case "Closed": return "bg-green-100 text-green-700 border-green-200";
    case "Lost": return "bg-red-100 text-red-700 border-red-200";
    default: return "bg-gray-100 text-gray-700 border-gray-200";
  }
};

export function LeadCard({ lead, onEdit, onDelete }: LeadCardProps) {
  return (
    <Card className="hover:shadow-lg transition-all duration-300 border-border/50 group">
      <CardHeader className="p-4 pb-2 flex flex-row items-start justify-between space-y-0">
        <div className="space-y-1">
          <h3 className="font-display font-semibold text-lg text-foreground">{lead.name}</h3>
          <div className="flex items-center text-sm text-muted-foreground">
            <MapPin className="h-3 w-3 mr-1" />
            {lead.project}
          </div>
        </div>
        <Badge variant="outline" className={cn("font-medium", getStatusColor(lead.status))}>
          {lead.status}
        </Badge>
      </CardHeader>
      
      <CardContent className="p-4 pt-2 space-y-3">
        <div className="flex items-center text-sm text-muted-foreground bg-muted/30 p-2 rounded-md">
          <Phone className="h-4 w-4 mr-2 text-primary" />
          {lead.phone}
        </div>
        
        <div className="flex justify-between items-center text-xs text-muted-foreground">
          <div className="flex items-center">
            <User className="h-3 w-3 mr-1" />
            {lead.agent ? lead.agent.name : "Unassigned"}
          </div>
          <div className="flex items-center">
            Source: <span className="font-medium ml-1">{lead.source}</span>
          </div>
        </div>

        {lead.nextFollowUp && (
          <div className="flex items-center text-xs font-medium text-amber-600 bg-amber-50 p-2 rounded border border-amber-100" data-testid={`text-follow-up-${lead.id}`}>
            <Calendar className="h-3 w-3 mr-1.5" />
            Follow up: {lead.nextFollowUp}
          </div>
        )}
        
        {lead.notes && (
          <p className="text-xs text-muted-foreground line-clamp-2 italic">
            "{lead.notes}"
          </p>
        )}
      </CardContent>

      <CardFooter className="p-4 pt-0 flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => onEdit(lead)}>
          <Edit className="h-4 w-4 text-muted-foreground hover:text-primary" />
        </Button>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => onDelete(lead.id)}>
          <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
        </Button>
      </CardFooter>
    </Card>
  );
}
