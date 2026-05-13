# Pulse

A full-featured social media mobile app (Expo/React Native) competing with Instagram, Threads, and TikTok, with a full Express + PostgreSQL backend.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/scripts run seed` — seed the database with sample data (7 users, 9 posts, 3 conversations)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo SDK 54, React Native, expo-router, Poppins font
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec) → React Query hooks + Zod schemas
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI source of truth for all endpoints
- `lib/db/src/schema/` — Drizzle ORM schema (users, posts, likes, bookmarks, follows, comments, conversations, messages)
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas
- `artifacts/api-server/src/routes/` — Express route handlers (users, feed, posts, conversations)
- `artifacts/api-server/src/lib/queryHelpers.ts` — shared DB query helpers (PostRow, UserProfileRow)
- `artifacts/mobile/` — Expo app (app/(tabs), components, context, hooks)
- `scripts/src/seed.ts` — database seed script

## Architecture decisions

- **No auth yet**: All API routes accept an `x-user-id` header (integer), defaulting to user id 1. User 1 = "you" (the logged-in user after seeding).
- **Contract-first API**: OpenAPI spec is the source of truth; never edit generated files.
- **Codegen hooks in screens**: Each screen calls the generated React Query hooks directly; AppContext only holds UI state (filters).
- **N+1 queries in queryHelpers**: Deliberately simple for now — each post fetches user/likes/comments individually. Good enough for the seed data; will optimize with SQL aggregations before launch.
- **No media uploads**: `mediaUrl` is seeded as null; photo/video posts show placeholders until object storage is wired in.

## Product

- **Home Feed** — scrollable posts with media-type (All/Photos/Videos/Text) and audience (For You/Friends) filters + stories row
- **Explore/Search** — grid view + search with tabs for Posts and People; follow/unfollow inline
- **Messages** — conversation list with unread badge counts; full chat screen
- **Profile** — post grid + bookmarks grid, follower/following stats, edit profile button

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml` before editing screens.
- Run seed only once (or against a fresh DB) — it does not upsert, so re-running duplicates data.
- The API server must be restarted after any route changes (it builds a bundle via esbuild).
- `pnpm run dev` at workspace root is intentionally absent — use `restart_workflow` or the workflow panel instead.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
