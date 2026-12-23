# AGENTS.md — notes for AI agents working in this repo

Read `README.md` first. This file is the short version of what costs time to rediscover.

## Verify before you claim

Never report a change as done without running the gates yourself:

```bash
npm run lint     # tsc --noEmit
npm test         # 26 tests, node --test via tsx
npm run build    # vite build
```

All three pass on a clean `main`. If one is red before you touch anything, say so
and fix nothing unrelated.

`npm test` takes ~40s and spawns real processes; that is normal. There is no
watch mode — use a narrow `node --import tsx --test src/utils/isoMath.test.ts`
while iterating.

## Agent dossiers (src/data/initialState.ts -> agents/*.md)

- The roster is defined ONCE in `src/data/initialState.ts`. `src/server/agentRoster.ts`
  derives the machine definition (soul/role/tool/memory policy) from it, and
  `scripts/generate-agent-docs.ts` generates `agents/*.md`.
- Never hand-edit `agents/*.md` — they are generated and will be overwritten.
  Edit the roster, then run `npx tsx scripts/generate-agent-docs.ts`.
- Every agent seed must have: unique `id`, unique `workstationId` (a seat in
  `INITIAL_WORKSTATIONS`), unique `agentNumber`, a `reportsTo` that resolves to
  another agent or `'pendiri'`, plus `authority` and `kpi`. Tests in
  `src/server/agentRoster.test.ts` enforce this.
- Chat is routed per agent via `agentId` in the request body; the prompt is wrapped
  with `buildPersonaBlock` (identity + superior + subordinates + whole org chart).
  Without `agentId` it defaults to `agent_pa_fathur`.

## Where things live

- HTTP routes and the SPA fallback: `src/server/createApp.ts` (single file, ~600 lines).
  Add routes there and register the test in `createApp.test.ts`.
- Persistence: `src/server/runtimeStore.ts` — SQLite via `node:sqlite`, path from
  `TENEBIRIS_DATABASE_PATH`, default `data/runtime.sqlite` (gitignored).
- Hermes invocation: only through `buildSessionArgs` / `buildOneshotArgs` in
  `src/server/sessionManager.ts`. Never interpolate user text into a shell string
  anywhere else.
- Task state machine: `src/utils/taskRules.ts`. `taskRules.test.ts` pins the legal
  transitions. Changing them is a product decision, not a refactor.
- Isometric math: `src/utils/isoMath.ts`, covered by `isoMath.test.ts`. The office
  canvas depends on these being exact; do not "simplify" the transforms.

## Traps

- `vite.config.ts` imports `./src/liveHermesApi` without an extension on purpose
  (it is a Vite config plugin). The build prints a warning about it; do not "fix"
  it by adding `.js` unless the build actually breaks.
- `server.watch` and `server.hmr` in `vite.config.ts` are driven by `DISABLE_HMR`
  because AI Studio disables file watching. Do not hardcode them back on.
- `allowedHosts` is pinned to `tenebiris.ipt.solutions`. A new tunnel host needs
  adding there or Vite rejects it.
- The runtime store opens SQLite in-process. Killing the server hard can leave the
  DB in a state that will not reopen — stop it via the pidfile, never `kill -9`.
- `.env` is gitignored via `.env*` with an explicit `!.env.example` exception.
  Do not rename the example file without updating that rule.
- `data/` and `dist/` are gitignored build/runtime artifacts. Never commit them.

## Repo state you should know

- The primary agent is Mr Sunan / Agent 001 and maps 1:1 to the Hermes primary
  agent. When Hermes is unreachable the UI must show `Hermes Binding Required`,
  not a simulated agent. See `docs/HERMES_INTEGRATION.md`.
- `package.json` still carries the AI Studio template name; the project name is
  TENEBIRIS OFFICE.
- Deploy targets a self-hosted runner labelled `tenebiris-production`. That runner
  is not necessarily this machine. Editing `scripts/deploy.sh` paths without
  knowing where the runner lives turns every push into a failed deploy.

## Working style for this repo

- Conventional commits: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `test:`.
- One concern per commit. Docs and code that describe the same change belong in
  the same commit; unrelated cleanup does not.
- If a change alters behavior covered by a test, update the test in the same
  commit and say which assertion moved.
- Report what you ran, not what you intend to run.
