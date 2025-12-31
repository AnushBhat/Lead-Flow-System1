// Real Estate Lead System Configuration

export const config = {
  // Notification Settings
  notifications: {
    enabled: true,
    requestPermission: true, // Request browser notification permission on app load
    soundEnabled: false, // Play sound with notifications
  },

  // Lead Follow-up Reminder Settings
  reminders: {
    enabled: true,
    checkInterval: 60000, // Check for due reminders every 60 seconds (in milliseconds)
    showNotificationBefore: 0, // Show notification immediately when due (0 minutes before)
    notificationTitle: "Leads to Follow Up!",
    notificationIcon: "/favicon.png",
  },

  // Lead Status Colors
  statusColors: {
    "New": "#3b82f6",           // Blue
    "Contacted": "#f59e0b",     // Yellow/Amber
    "Site Visit Done": "#a855f7", // Purple
    "Negotiation": "#f97316",   // Orange
    "Closed": "#22c55e",        // Green
    "Lost": "#ef4444",          // Red
  },

  // Lead Sources
  leadSources: ["Call", "WhatsApp", "Portal", "Walk-in", "Referral"],

  // Dashboard Settings
  dashboard: {
    refreshInterval: 30000, // Refresh stats every 30 seconds
    showPieChart: true,
    showLeadsTodaySection: true,
    itemsPerPage: 10,
  },

  // Default Agent Settings
  agents: {
    unassignedLabel: "Unassigned",
    showUnassignedLeads: true,
  },

  // Data Storage
  storage: {
    useLocalStorage: true,
    storageKeys: {
      leads: "real_estate_leads",
      users: "real_estate_users",
      nextId: "next_lead_id",
    },
  },

  // Notification Message Templates
  messages: {
    leadCreatedSuccess: "Lead created successfully",
    leadUpdatedSuccess: "Lead updated successfully",
    leadDeletedSuccess: "Lead deleted successfully",
    followUpDue: (count) => `You have ${count} lead(s) to call today.`,
    noFollowUpsDue: "No follow-ups scheduled for today",
    confirmDeleteLead: "Are you sure you want to delete this lead?",
  },
};

export default config;
