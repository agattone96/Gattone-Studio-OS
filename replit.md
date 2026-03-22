# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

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

## Project: Gattone Studios Studio OS

Dark premium internal studio operating system. Manages projects across 11 lifecycle statuses, 9 project types, full CRUD, AI assistant features, RBAC (Admin/Viewer).

**Phase 1 complete:** Auth + DB schema + API layer + seed data
**Phase 2 complete:** Full UI (dashboard, project detail, tasks, milestones, notes, links)
**Phase 3:** AI features (summaries, suggestions, relationships)

### Auth Notes
- First user to log in auto-promoted to admin (via upsertUser first-user check)
- Existing sessions get role refreshed from DB via requireAuth middleware
- Role is stored in session data: user.role (admin|viewer)
- Existing users can be promoted via SQL: UPDATE users SET role='admin' WHERE id=...

### UI Features (Phase 2)
- Dashboard: projects grouped by status, collapsible groups, new project modal
- Project detail: Overview, Tasks, Milestones, Notes, Links tabs
- Task CRUD with completion toggle (admin only for create/edit)
- Milestone CRUD with completion toggle
- Notes CRUD (admin only for create/delete)
- Links CRUD with external link support
- Activity log on Overview tab
- Archive / Restore project actions
- Sidebar: All Projects, Active, Completed, Archive, Settings + status filters
- Status badge, priority badge components with color coding

### DB Schema (19 tables)
- `sessions`, `users` (Replit Auth — users.id = Replit sub claim, role: admin|viewer)
- `brands`, `project_types`, `projects` (11 statuses, 4 priorities)
- `project_permissions` (RBAC: Admin sees all, Viewer sees only permitted projects)
- `tasks`, `milestones`, `notes`, `files`, `links`
- `tags`, `project_tags`
- `activity_log`, `decision_log`, `status_history`
- `ai_runs`, `ai_suggestions`, `ai_project_relationships`, `ai_summaries`

### Seed data
Run: `pnpm --filter @workspace/scripts run seed`
- 7 brands (Gattone Studios, Internal, Client Work, Creative Lab, Education, Marketing, R&D)
- 9 project types (Brand Identity, Web Design, Motion Design, Product Design, Print, Photography, Illustration, Strategy, Development)
- 5 tags + 7 projects across various statuses

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080, all routes under /api)
│   └── studio-os/          # React+Vite frontend (port 25372, previewPath /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   └── replit-auth-web/    # useAuth hook for React frontends
├── scripts/
│   └── src/seed.ts         # Database seed script
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── tsconfig.json
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. The root `tsconfig.json` lists all packages as project references. This means:

- **Always typecheck from the root** — run `pnpm run typecheck` (which runs `tsc --build --emitDeclarationOnly`). This builds the full dependency graph so that cross-package imports resolve correctly. Running `tsc` inside a single package will fail if its dependencies haven't been built yet.
- **`emitDeclarationOnly`** — we only emit `.d.ts` files during typecheck; actual JS bundling is handled by esbuild/tsx/vite...etc, not `tsc`.
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array. `tsc --build` uses this to determine build order and skip up-to-date packages.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages that define it
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Packages

### `artifacts/api-server` (`@workspace/api-server`)

Express 5 API server with Replit Auth (OIDC/PKCE), cookie-based sessions, and full CRUD for all Studio OS resources.

- Entry: `src/index.ts` — reads `PORT`, starts Express
- App setup: `src/app.ts` — CORS, cookieParser, authMiddleware, routes at `/api`
- Auth: `src/lib/auth.ts` + `src/middlewares/authMiddleware.ts` + `src/routes/auth.ts`
- Routes: brands, project_types, projects (with archive/restore), tasks, milestones, notes, links, files, tags, logs (activity/status-history/decision-log), permissions
- RBAC: Admin = all access; Viewer = only projects granted via `project_permissions`
- Depends on: `@workspace/db`, `@workspace/api-zod`, openid-client, cookie-parser
- `pnpm --filter @workspace/api-server run dev` — run the dev server
- Build bundles an allowlist of deps (express, cors, pg, drizzle-orm, zod, etc.) and externalizes the rest

### `artifacts/studio-os` (`@workspace/studio-os`)

React + Vite SPA frontend (Wouter routing, Tailwind CSS, Framer Motion, Lucide React).

- Port: 25372, previewPath: /
- Auth: uses `@workspace/replit-auth-web`'s `useAuth()` hook
- Routing: Wouter (client-side SPA routing)
- UI: Full dashboard + project detail implemented (Phase 2 complete)
- Note: Vite SPA was chosen over Next.js App Router — all required features work correctly with this stack

### `lib/db` (`@workspace/db`)

Database layer using Drizzle ORM with PostgreSQL. Exports a Drizzle client instance and schema models.

- `src/index.ts` — creates a `Pool` + Drizzle instance, exports schema
- `src/schema/index.ts` — barrel re-export of all models
- `src/schema/<modelname>.ts` — table definitions with `drizzle-zod` insert schemas (no models definitions exist right now)
- `drizzle.config.ts` — Drizzle Kit config (requires `DATABASE_URL`, automatically provided by Replit)
- Exports: `.` (pool, db, schema), `./schema` (schema only)

Production migrations are handled by Replit when publishing. In development, we just use `pnpm --filter @workspace/db run push`, and we fallback to `pnpm --filter @workspace/db run push-force`.

### `lib/api-spec` (`@workspace/api-spec`)

Owns the OpenAPI 3.1 spec (`openapi.yaml`) and the Orval config (`orval.config.ts`). Running codegen produces output into two sibling packages:

1. `lib/api-client-react/src/generated/` — React Query hooks + fetch client
2. `lib/api-zod/src/generated/` — Zod schemas

Run codegen: `pnpm --filter @workspace/api-spec run codegen`

### `lib/api-zod` (`@workspace/api-zod`)

Generated Zod schemas from the OpenAPI spec (e.g. `HealthCheckResponse`). Used by `api-server` for response validation.

### `lib/api-client-react` (`@workspace/api-client-react`)

Generated React Query hooks and fetch client from the OpenAPI spec (e.g. `useHealthCheck`, `healthCheck`).

### `scripts` (`@workspace/scripts`)

Utility scripts package. Each script is a `.ts` file in `src/` with a corresponding npm script in `package.json`. Run scripts via `pnpm --filter @workspace/scripts run <script>`. Scripts can import any workspace package (e.g., `@workspace/db`) by adding it as a dependency in `scripts/package.json`.
