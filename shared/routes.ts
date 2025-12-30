import { z } from 'zod';
import { insertLeadSchema, insertUserSchema, leads, users } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// Extend insertLeadSchema to accept ISO date strings
const createLeadSchema = insertLeadSchema.extend({
  nextFollowUp: z.union([
    z.instanceof(Date),
    z.string().datetime().optional(),
    z.string().date().optional(),
  ]).optional().nullable(),
});

const updateLeadSchema = createLeadSchema.partial();

export const api = {
  leads: {
    list: {
      method: 'GET' as const,
      path: '/api/leads',
      input: z.object({
        status: z.string().optional(),
        agentId: z.coerce.number().optional(),
        dueToday: z.string().optional(), // "true" if filter by today's follow-ups
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof leads.$inferSelect & { agent?: typeof users.$inferSelect | null }>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/leads/:id',
      responses: {
        200: z.custom<typeof leads.$inferSelect & { agent?: typeof users.$inferSelect | null }>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/leads',
      input: createLeadSchema,
      responses: {
        201: z.custom<typeof leads.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/leads/:id',
      input: updateLeadSchema,
      responses: {
        200: z.custom<typeof leads.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/leads/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
  },
  users: {
    list: {
      method: 'GET' as const,
      path: '/api/users',
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      },
    },
  },
  dashboard: {
    stats: {
      method: 'GET' as const,
      path: '/api/dashboard/stats',
      responses: {
        200: z.object({
          totalLeads: z.number(),
          pendingFollowUps: z.number(),
          siteVisits: z.number(),
          closedDeals: z.number(),
        }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

// Export InsertLead type for frontend
export type InsertLead = z.infer<typeof createLeadSchema>;
export type DashboardStats = z.infer<typeof api.dashboard.stats.responses[200]>;
