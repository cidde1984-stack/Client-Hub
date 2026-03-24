# Workspace

## Overview

pnpm workspace monorepo using TypeScript. A client portal for a freelance design business.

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
│   ├── api-server/         # Express API server
│   └── client-portal/      # React + Vite frontend (served at /)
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

## Features

- **Client Portal** (`/`) — Clients log in via Replit Auth and can:
  - Submit design project requests (logo, branding, web, etc.)
  - Upload reference files
  - Track project status (submitted → in review → in progress → delivered → completed)
  - Leave comments on their projects
- **Admin Dashboard** — Admins (controlled via ADMIN_USER_ID env var) can:
  - See all projects across all clients
  - Update project status and leave internal notes
  - View all file uploads and comments

## Admin Setup

To designate an admin, set the `ADMIN_USER_ID` environment variable to the Replit user ID of the admin. If not set, no one will have admin access.

## Database Schema

- `users` — created by Replit Auth (sessions stored in `sessions` table)
- `sessions` — Replit Auth session storage
- `projects` — client project requests
- `comments` — per-project comment threads
- `project_files` — uploaded files (stored as base64 in DB)

## API Endpoints

- `GET /api/auth/user` — current auth user
- `GET/POST /api/projects` — list/create client's projects
- `GET/PATCH /api/projects/:id` — get/update project
- `GET/POST /api/projects/:id/comments` — list/add comments
- `GET /api/projects/:id/files` — list files
- `POST /api/projects/:id/upload` — upload a file
- `GET /api/projects/:id/files/:fileId/download` — download a file
- `GET /api/admin/projects` — admin: all projects with client info

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists lib packages as project references.

- Always typecheck from the root: `pnpm run typecheck`
- Run codegen after spec changes: `pnpm --filter @workspace/api-spec run codegen`
- Push DB schema: `pnpm --filter @workspace/db run push`
