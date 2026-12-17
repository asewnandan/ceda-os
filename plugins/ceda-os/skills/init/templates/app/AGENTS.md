# AGENTS.md

pnpm monorepo: `apps/web` (React, TanStack Router), `apps/server` (Hono), `packages/api` (oRPC), `packages/db` (Drizzle, SQLite), `packages/ui` (shadcn/ui).

## Commands
- `pnpm dev`: run web and server.
- `pnpm biome check`: lint and format check.
- `pnpm check-types`: type check.
- `pnpm build`: build everything.

Run the last three before you finish a task.

## Rules
- **Logic stays out of the framework.** Put business logic in plain functions in `packages/api/src/core/` that import no Hono, oRPC or React. A procedure only calls those functions: one procedure per call.
- **UI comes from `packages/ui`.** Build screens with the shadcn components there. Do not write your own button, input, dialog or similar. If one is missing, add it: `cd apps/web && pnpm dlx shadcn@latest add <name>`.
- **Synthetic data only.** No real or personal data in the repo, tests, fixtures or logs.
- **No keys in the browser.** Secrets and API keys live in `apps/server` and `.env`. Never in `apps/web`. Never commit `.env`.
- **Fail fast.** Validate input at the edge and return clear errors.
- **Code and errors in English.**
- **Commits:** do not commit unless asked. Use Conventional Commits.
- **Versions:** CalVer.
