# AgencyFlow - Agency Management System

## Overview

AgencyFlow is a full-stack business management application designed for agencies to manage leads, tasks, team communication, and workflow processes. The system provides role-based dashboards for different departments (sales, technical, content) with features including lead tracking, task management, internal messaging, and user administration.

The application is built with a React frontend and Express backend, using PostgreSQL for data persistence. It follows a monorepo structure with shared schema definitions between client and server.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter with hash-based routing (`/#/path`) for static hosting compatibility
- **State Management**: TanStack React Query for server state, React Context for auth state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with CSS variables for theming
- **Build Tool**: Vite

### Backend Architecture
- **Framework**: Express 5 with TypeScript
- **Authentication**: Passport.js with local strategy, session-based auth using express-session
- **Session Storage**: MemoryStore (in-memory, suitable for development/single instance)
- **API Design**: RESTful endpoints under `/api/*` prefix
- **Build**: esbuild for production bundling with selective dependency bundling

### Data Storage
- **Database**: PostgreSQL (required via DATABASE_URL environment variable)
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit with `npm run db:push` for schema sync

### Key Design Patterns
- **Shared Types**: Schema definitions in `shared/` directory are imported by both client and server
- **Path Aliases**: `@/` maps to client source, `@shared/` maps to shared directory
- **API Client**: Centralized fetch wrapper in `queryClient.ts` with automatic credential handling
- **Role-Based Access**: Three roles (manager, head, employee) across four departments (sales, technical, content, board)

### Project Structure
```
├── client/           # React frontend
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── pages/       # Route components
│   │   ├── lib/         # Utilities, auth, API client
│   │   └── hooks/       # Custom React hooks
├── server/           # Express backend
│   ├── index.ts      # Server entry point
│   ├── routes.ts     # API route definitions
│   ├── storage.ts    # Database operations
│   ├── auth.ts       # Passport configuration
│   └── db.ts         # Drizzle database connection
├── shared/           # Shared between client/server
│   └── schema.ts     # Drizzle table definitions
└── script/           # Build scripts
```

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle ORM**: Database queries and schema management

### Authentication & Sessions
- **passport**: Authentication middleware
- **passport-local**: Username/password strategy
- **express-session**: Session management
- **memorystore**: In-memory session storage

### UI Framework
- **Radix UI**: Accessible component primitives (dialog, dropdown, tabs, etc.)
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library
- **date-fns**: Date formatting and manipulation

### Data Handling
- **@tanstack/react-query**: Server state management and caching
- **zod**: Runtime type validation
- **drizzle-zod**: Generate Zod schemas from Drizzle tables
- **xlsx**: Excel file import/export for lead data

### Build & Development
- **Vite**: Frontend build tool with HMR
- **esbuild**: Backend production bundling
- **tsx**: TypeScript execution for development

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string (required)
- `SESSION_SECRET`: Session encryption key (optional, has default)
- `PORT`: Server port (optional, defaults to 5000)