# Internet Rabbit Hole

An AI-powered interactive knowledge graph explorer. Enter any topic and explore an animated graph of related concepts — click nodes to expand infinitely, save your maps, and share them with a link.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, proxied to /api)
- `pnpm --filter @workspace/internet-rabbit-hole run dev` — run the frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `OPENAI_API_KEY` — user's own OpenAI key (gpt-4o-mini)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, @xyflow/react (React Flow), TailwindCSS, shadcn/ui
- API: Express 5
- DB: PostgreSQL + Drizzle ORM (`saved_maps` table)
- AI: OpenAI gpt-4o-mini via `artifacts/api-server/src/lib/openai.ts`
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)
- Export: html-to-image (PNG export of graph)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/api-zod/src/generated/` — generated Zod schemas
- `lib/api-client-react/src/generated/` — generated React Query hooks
- `lib/db/src/schema/saved_maps.ts` — saved_maps DB schema
- `artifacts/api-server/src/routes/explore.ts` — AI explore/expand/random/learning-path routes
- `artifacts/api-server/src/routes/maps.ts` — maps CRUD + share routes
- `artifacts/api-server/src/lib/openai.ts` — OpenAI client (uses OPENAI_API_KEY)
- `artifacts/internet-rabbit-hole/src/pages/explorer.tsx` — main search + graph page
- `artifacts/internet-rabbit-hole/src/pages/library.tsx` — saved maps grid
- `artifacts/internet-rabbit-hole/src/components/graph/` — React Flow canvas + custom nodes

## Architecture decisions

- Contract-first: OpenAPI spec drives all codegen; never write API hooks or Zod schemas by hand
- Custom OpenAI client uses user's own `OPENAI_API_KEY` (not Replit-managed integration)
- Nodes use radial layout computed server-side; positions are absolute (no auto-layout lib needed)
- Graph data is stored as JSON blob in `saved_maps.graphData` column
- Share tokens are random 12-byte hex strings generated on first share request; idempotent

## Product

- **Explorer**: search bar, "Surprise Me" button, React Flow graph with custom glassmorphism nodes
- **Node expansion**: click any node to expand 5 new related subtopics via AI
- **Save & share**: save named maps to library; generate shareable read-only link with token
- **Library**: grid of saved maps with open/delete actions
- **PNG export**: download current graph as image
- **Learning path**: AI-generated step-by-step learning progression (API ready, UI hookable)

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- OpenAI API returns 429 if the key has hit quota — this surfaces as an HTML error page from Express; add proper JSON error middleware if needed
- The `@workspace/integrations-openai-ai-server` package is present but NOT used — we use our own `lib/openai.ts` with `OPENAI_API_KEY`
- Shared map URL uses `REPLIT_DOMAINS` env var: `https://${domains[0]}/shared/${token}`
- Node positions from expand are relative to (0,0); the merging logic in GraphCanvas.tsx offsets them to the clicked node's position

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
