# TENEBIRIS OFFICE

Dark-gothic isometric pixel-art virtual office for a Hermes-native AI workforce.
React 19 frontend, Express backend, Hermes CLI as the sole AI execution engine.

`main` is production. Every push to `main` triggers `.github/workflows/deploy.yml`.

## Stack

| Layer | Tech |
|---|---|
| UI | React 19, Vite 8, TypeScript, Tailwind 4, `motion`, `lucide-react` |
| Server | Express 4, `tsx` runtime, SQLite runtime store (`data/runtime.sqlite`) |
| AI execution | Hermes CLI (`HERMES_BIN`, default `/opt/hermes/.venv/bin/hermes`), profile `tenebiris` |
| Model gateway | OpenAI-compatible, default `https://tenebiris9.ipt.solutions/v1` |

## Quick start

```bash
npm ci
npm run dev        # Vite on http://0.0.0.0:3000
```

Production-style run (serves `dist/` plus the API from one process):

```bash
npm run build
npm start          # Express on 0.0.0.0:3000
```

## AI workforce

Eleven agents, each with a persistent Hermes session of its own, seeded into
SQLite on boot. The roster is defined once in `src/data/initialState.ts`; the
server derives the machine definition from it (`src/server/agentRoster.ts`) and
the human dossiers in `agents/*.md` are generated from the same data.

```
Pendiri (humans): Sunan, Rizky
└─ 001 Pa Fathur — Direktur Utama (Eselon I)
   ├─ 011 Jhoni — Asisten Direktur Utama (Eselon I-B)
   │  ├─ 007 Ajoy — Sekretaris Dewan Agen
   │  └─ 008 Oya  — Manajer Strategi & Perencanaan
   ├─ 002 Ujjo — GM Teknologi & Rekayasa      └─ 009 Rama   — Manajer Jaminan Mutu
   ├─ 003 Ipan — GM Riset & Intelijen         └─ 004 Opang  — Manajer Arsip
   ├─ 005 Agung — GM Desain & Produksi Visual
   └─ 006 Ute  — GM Infrastruktur & Operasi   └─ 010 Sugeng — Manajer Layanan Tugas
```

Every agent carries the whole org chart in its context, so it knows who it is,
who it reports to, who reports to it, and who handles what elsewhere in the
office. Prompts are wrapped with that persona block before reaching Hermes.

Target a specific agent by passing `agentId`:

```bash
curl -s -X POST http://127.0.0.1:3000/api/live/chat \
  -H 'content-type: application/json' \
  -d '{"prompt":"cek progres hari ini","agentId":"agent_jhoni"}'
```

Omit `agentId` and the request goes to the Direktur Utama (`agent_pa_fathur`).

## Founders

`Sunan` and `Rizky` are the owners, defined in `FOUNDERS` (`src/data/initialState.ts`).
They are **not agents**: no Hermes session, no roster seat, cannot be dispatched a
task. They appear as desks in Ruang Pendiri, as cards on the roster page, and at
the top of every agent's org chart — which is why each agent knows who owns the
company and that escalations stop with them. Their dossier is generated to
`agents/000-pendiri.md`.

Regenerate the dossiers after editing the roster:

```bash
npx tsx scripts/generate-agent-docs.ts
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server, port 3000, host 0.0.0.0 |
| `npm start` | Express server (`src/server/index.ts`) serving API + built SPA |
| `npm run build` | `vite build` to `dist/` |
| `npm run lint` | `tsc --noEmit` type check |
| `npm test` | `node --test` via `tsx`, 26 tests |
| `npm run clean` | remove `dist/` and `server.js` |

Baseline on Node 26.12.1 / npm 12.2.2: lint clean, build OK, 26/26 tests pass.

## Environment

Copy `.env.example` and fill in. Server vars are read in `src/server/index.ts`:

| Var | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | Express listen port |
| `HOST` | `0.0.0.0` | Express bind host |
| `TENEBIRIS_DATABASE_PATH` | `data/runtime.sqlite` | SQLite file for runtime persistence |
| `TENEBIRIS_HERMES_PROFILE` | `tenebiris` | Hermes profile used for agent sessions |
| `TENEBIRIS_9ROUTER_BASE_URL` | `https://tenebiris9.ipt.solutions/v1` | Model gateway base URL |
| `TENEBIRIS_DEFAULT_MODEL` | `cx/gpt-5.6-luna[1m]` | Default model id |
| `HERMES_BIN` | `/opt/hermes/.venv/bin/hermes` | Hermes CLI binary |
| `GEMINI_API_KEY` | — | Only for direct Gemini client calls (AI Studio origin) |
| `DISABLE_HMR` | — | `true` disables Vite HMR and file watching |

`data/` is gitignored. Do not commit it.

## Layout

```
src/
  App.tsx                 app shell
  components/
    office/               isometric office canvas
    dock/                 bottom dock
    chat/                 chat surface
    layout/               chrome
    views/                room/workstation views
  store/officeStore.tsx   client state
  data/initialState.ts    seed state
  types/office.ts         shared types
  utils/isoMath.ts        grid <-> isometric transforms
  utils/taskRules.ts      task state machine + agent/skill matching
  liveHermesApi.ts        Vite plugin proxying /api to Hermes
  services/liveHermesService.ts
  server/
    index.ts              entrypoint: config + RuntimeStore + listen
    createApp.ts          Express app, all /api routes, SPA fallback
    runtimeStore.ts       SQLite persistence (agents, tasks, sessions, audits)
    sessionManager.ts     Hermes CLI arg builders (oneshot / session continuation)
    modelRegistry.ts      model catalog sync from the gateway
docs/                     PRD, DATABASE_SCHEMA, ERD, HERMES_INTEGRATION
scripts/deploy.sh         pull-to-sha, npm ci, test, lint, build, restart, health check
```

## API surface

Served by `src/server/createApp.ts`:

- Health / runtime: `GET /api/live/health`, `GET /api/runtime/status`,
  `GET /api/runtime/status/detail`, `GET /api/runtime/models`,
  `POST /api/runtime/models/refresh`
- Agents: `GET/POST /api/agents`, `GET/PUT /api/agents/:id`,
  `GET /api/agents/:id/versions`, `GET /api/agents/:id/tools-policy`,
  `GET /api/agents/:id/memory-policy`, `GET/POST /api/agents/:id/skills`,
  `POST /api/agents/:id/learning-runs`
- Sessions: `GET/POST /api/agents/:id/sessions`,
  `GET /api/sessions/:sessionId/messages`
- Tasks: `POST /api/tasks`, `GET /api/tasks/:id`,
  `PATCH /api/tasks/:id/status`, `GET /api/task-runs/:id`
- Skills: `GET/POST /api/skills/registry`
- Workspaces: `GET/PUT /api/workspaces/:agentId`
- Chat / execution: `POST /api/live/chat`, `POST /api/live/chat/stream`,
  `POST /api/live/task`, `GET /api/live/skills`, `GET /api/run-audits/:id`

Anything not matching `/api` falls back to `dist/index.html`.

## Task lifecycle

`DRAFT → QUEUED → ASSIGNED → RUNNING → WAITING_APPROVAL → COMPLETED | FAILED | CANCELLED`

Transitions are enforced in `src/utils/taskRules.ts` and covered by
`taskRules.test.ts`. Do not loosen them without updating the tests.

## Deploy

`.github/workflows/deploy.yml` runs on `[self-hosted, linux, x64, tenebiris-production]`
for every push to `main` and for `workflow_dispatch`.

`scripts/deploy.sh <expected-sha>` runs inside `TENEBIRIS_APP_DIR`
(default `/opt/data/Tenebiris Office/Tenebiris-Office-v1`): fetch, fast-forward
to the exact SHA, `npm ci`, `npm test`, `npm run lint`, `npm run build`,
restart `npm start` under `nohup` with a pidfile at `.tenebiris.pid`, then
health-check `/` and `/api/live/health`. A commit mismatch fails the deploy.

If the runner is offline, pushes still land on `main`; the workflow run just
stays queued.

## Deployment (production)

Live at **https://tenebirisoffice.iskandarpratama.com** — Cloudflare Tunnel
`tenebiris-api-vm101` → `http://127.0.0.1:3005` on VM101.

```bash
bash scripts/office-service.sh start|stop|restart|status
```

The runner sets: `PORT=3005`, `HOST=127.0.0.1`, `TENEBIRIS_HERMES_PROFILE=tenebiris`,
`TENEBIRIS_9ROUTER_BASE_URL=http://127.0.0.1:20127/v1`, `HERMES_BIN=/opt/hermes/bin/hermes`,
and reads the gateway key from `/opt/data/services/9router-pro/hermes-key.json`.

Prerequisites that are easy to miss:

- Hermes profile `tenebiris` must exist (`hermes profile create tenebiris`).
- The 9Router process must be up on `127.0.0.1:20127`.
- `scripts/tenebiris-office-keepalive.sh` (cron, every 5m) restarts the service
  when port 3005 stops answering 200.

The hosting box also serves other products on :3000, so a Cloudflare ingress rule
must stay host-scoped — never point a wildcard at :3005.

## Conventions

- TypeScript strict; `npm run lint` is the gate. No `any` sprinkled to silence it.
- Tests live next to the code as `*.test.ts` and run with the built-in
  `node --test` runner through `tsx`. Add tests with any behavior change.
- Server code never shells out to arbitrary commands: Hermes is invoked only
  through the arg builders in `sessionManager.ts`.
- Keep `docs/` in sync when you change the data model or the Hermes contract.
