# PropCRM - Real Estate Lead Management System

## Overview

PropCRM is a full-stack real estate CRM application for managing leads, tracking follow-ups, and monitoring sales pipeline metrics. The system allows agents to create, update, and track leads through various stages from initial contact to deal closure.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens (Inter + Outfit fonts, blue/purple color scheme)
- **Forms**: React Hook Form with Zod validation
- **Charts**: Recharts for dashboard visualizations

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas for request/response validation
- **Development Server**: Vite dev server with HMR, proxied through Express
- **Production Build**: esbuild bundles server code, Vite builds client assets

### Data Storage
- **ORM**: Drizzle ORM with schema defined in `shared/schema.ts`
- **Database**: PostgreSQL (primary config) with MySQL support available
- **Fallback**: Client-side localStorage storage when database unavailable (see `client/src/lib/storage.ts`)
- **Schema Push**: Use `npm run db:push` to sync schema to database

### Key Design Patterns
- **Shared Types**: Schema and route definitions in `shared/` folder are used by both client and server
- **Type-safe API**: Zod schemas validate both API requests and responses
- **Component-based UI**: Reusable UI components in `client/src/components/ui/`
- **Custom Hooks**: Data fetching logic encapsulated in `client/src/hooks/`

### Lead Management Flow
- Leads have statuses: New → Contacted → Site Visit Done → Negotiation → Closed/Lost
- Each lead tracks: name, phone, project, source, status, follow-up date, notes, assigned agent
- Dashboard shows stats and today's follow-ups with browser notification support

## External Dependencies

### Database
- **PostgreSQL**: Primary database (requires `DATABASE_URL` environment variable)
- **Drizzle Kit**: Database migration and schema management

### Frontend Libraries
- **@tanstack/react-query**: Server state management
- **Radix UI**: Accessible component primitives (dialog, select, popover, etc.)
- **date-fns**: Date formatting and manipulation
- **recharts**: Dashboard charts and visualizations
- **lucide-react**: Icon library

### Build Tools
- **Vite**: Frontend build and dev server
- **esbuild**: Server bundling for production
- **TypeScript**: Type checking across the codebase

### Replit-specific
- **@replit/vite-plugin-runtime-error-modal**: Error overlay in development
- **@replit/vite-plugin-cartographer**: Replit-specific development tooling