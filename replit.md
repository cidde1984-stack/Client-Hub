# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Two applications:
1. **Client Portal** — A client-facing portal for a freelance design business
2. **FacturatiePro** — An internal business management system (quotes, invoices, orders, planning, etc.)

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: Replit Auth (OIDC/PKCE) via `openid-client`
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server (shared backend)
│   ├── client-portal/      # React + Vite client portal (served at /)
│   └── facturatie/         # React + Vite FacturatiePro business system (served at /facturatie/)
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── replit-auth-web/    # useAuth() hook for Replit Auth in the browser
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Application 1: Client Portal (/)

- **Client Portal** — Clients log in via Replit Auth and can:
  - Submit design project requests (logo, branding, web, etc.)
  - Upload reference files
  - Track project status (submitted → in review → in progress → delivered → completed)
  - Leave comments on their projects
  - View and accept/reject quotes sent by the designer
  - View invoices
- **Admin Dashboard** — Admins (controlled via ADMIN_USER_ID env var) can:
  - See all projects across all clients
  - Update project status and leave internal notes
  - Create quotes with line items, VAT, and send to clients
  - Create invoices and mark as paid
  - View all file uploads and comments

### Admin Setup

Set `ADMIN_USER_ID` env var to the Replit user ID of the admin. If not set, no one has admin access.

### Database Schema

- `users` — created by Replit Auth (no email unique constraint; sub/id is the primary key)
- `sessions` — Replit Auth session storage
- `projects` — client project requests
- `comments` — per-project comment threads
- `project_files` — uploaded files (stored as base64 in DB)
- `quotes` — project quotes with line items (JSON), VAT, status (draft/sent/accepted/rejected)
- `invoices` — project invoices with line items (JSON), VAT, status (draft/sent/paid/overdue)

### API Endpoints

- `GET /api/auth/user` — current auth user
- `GET/POST /api/projects` — list/create client's projects
- `GET/PATCH /api/projects/:id` — get/update project
- `GET/POST /api/projects/:id/comments` — list/add comments
- `GET /api/projects/:id/files` — list files
- `POST /api/projects/:id/upload` — upload a file
- `GET /api/projects/:id/files/:fileId/download` — download a file
- `GET/POST /api/projects/:id/quotes` — list/create quotes (admin create)
- `PATCH /api/quotes/:id` — admin update quote
- `POST /api/quotes/:id/accept` — client accepts quote
- `POST /api/quotes/:id/reject` — client rejects quote
- `GET/POST /api/projects/:id/invoices` — list/create invoices (admin create)
- `PATCH /api/invoices/:id` — admin update invoice (e.g. mark as paid)
- `GET /api/admin/projects` — admin: all projects with client info

## Application 2: FacturatiePro (/facturatie/)

A standalone Dutch business management system with multi-user authentication and role-based access.

### Pages
- **Dashboard** — overview stats (revenue, clients, quotes, invoices)
- **Klanten** — customer management
- **Projecten** — project tracking
- **Leveranciers** — supplier management
- **Techniekers** — technician management
- **Artikels** — product/article catalog
- **Alle Documenten** — document overview
- **Offertes** — quote management with line items, VAT, print/PDF
- **Bestelbonnen** — order management
- **Planning** — scheduling
- **Werkorders** — work order management with signatures and photos
- **Aankoopfacturen** — purchase invoice management
- **Verkoopfacturen** — sales invoice management

### Authentication & Authorization
- Custom email/password auth via `POST /api/fp/auth/login` (bcrypt password hashing)
- Session cookie: `fp_sid` (stored in same `sessions` PostgreSQL table as Replit auth)
- Two roles: `admin` (full access) and `planning_only` (only Planning + Werkorders)
- Login page: `/facturatie/` when not authenticated
- Logout: `POST /api/fp/auth/logout`

### FP API Endpoints
- `POST /api/fp/auth/login` — email/password login
- `POST /api/fp/auth/logout` — clear session
- `GET /api/fp/auth/me` — current FP user
- `GET /api/fp/data` — get all company data (JSON blob)
- `PUT /api/fp/data` — save all company data
- `GET /api/fp/data/updated-at` — poll for remote changes

### Data Architecture
- All FacturatiePro data stored as a single JSON blob in `fp_company_data` table (shared across all users)
- Frontend uses a module-level singleton store (`mock-data.ts`) with event-based reactivity
- Store loads from API on startup, polls every 6 seconds for changes from other users
- `fp_users` table: id, email, password_hash, role, created_at

### DB Tables
- `fp_users` — FP user accounts (email, password_hash, role)
- `fp_company_data` — shared JSON blob of all business data (customers, quotes, invoices, etc.)

**Language**: Dutch (Belgian)

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists lib packages as project references.

- Always typecheck from the root: `pnpm run typecheck`
- Run codegen after spec changes: `pnpm --filter @workspace/api-spec run codegen`
- Push DB schema: `pnpm --filter @workspace/db run push`
