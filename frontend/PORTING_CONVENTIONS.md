# Porting conventions: Python FastAPI → Next.js App Router API routes

You are porting Python FastAPI routers to TypeScript route handlers so the app
runs identically on `localhost:3000` (next dev) and on Netlify (functions).
The frontend (`lib/api.ts`) is already written and MUST NOT be changed. It calls
relative URLs like `/api/surplus?status=X` — your job is to make those URLs
return the same JSON the Python backend returns, field-for-field.

## Sources of truth
- Python backend: `backend/app/**` (routers in `backend/app/api/*.py`, engines in
  `backend/app/{matching,safety,iot,analytics,prediction,ai,circular,fpu,routing}/*.py`,
  Pydantic models in `backend/app/schemas/schemas.py`, ORM models in `backend/app/models/entities.py`).
- Database: Supabase Postgres. Tables/columns are snake_case and match `entities.py`
  `__tablename__`/Column names exactly. The DB is already created and seeded —
  never create tables, never seed.

## Shared TS modules (already exist — import, don't recreate)
- `lib/server/db.ts`: `q<T>(sql, params)` → rows; `one`, `exec`, `withTx`,
  `nowUtc()` (naive-UTC "YYYY-MM-DDTHH:MM:SS" string, matches Python
  `datetime.utcnow()` serialization), `plusMinutes`, `plusSeconds`,
  `secondsRemaining(naiveTs)` (int seconds, clamped ≥0).
- `lib/server/util.ts`: `round(v, digits)`, `tokenHex`, `randomChoice`,
  `randomFloat(min,max)`, `randomInt(min,max)`, `haversineKm`,
  `writeAudit({event_type, actor_name, entity_type, entity_id, previous_state,
  new_state, metadata_json})`, `jsonOk(data, status?)`, `jsonError(status, body)`.

## File layout rules
- One `route.ts` per REST path segment under `frontend/app/api/...`.
  Examples:
  - `GET /api/surplus` → `app/api/surplus/route.ts` exporting `export async function GET(req: Request)`.
  - `GET /api/surplus/{batch_id}` → `app/api/surplus/[batch_id]/route.ts`.
  - `POST /api/surplus/confirm` → `app/api/surplus/confirm/route.ts` (static beats dynamic — OK).
  - `POST /api/matching/{batch_id}` and `POST /api/matching/allocate`:
    `app/api/matching/[batch_id]/route.ts` + `app/api/matching/allocate/route.ts`.
- Shared engine logic used by >1 route goes in `lib/server/<domain>.ts`
  (e.g. `lib/server/passport.ts`, `lib/server/matching.ts`). If a Python module
  is used by routers owned by another agent, still put it in `lib/server/` under
  the name listed in your assignment and tell the orchestrator in your summary.
- Route params: `const { batch_id } = ctx.params` via
  `export async function GET(req: Request, ctx: { params: Record<string,string> })`.
- Query params: `const url = new URL(req.url); url.searchParams.get("status")`.
- Body: `const body = await req.json()` (wrap in try/catch → treat as `{}`).

## Fidelity rules (CRITICAL — "no functions break")
1. Response JSON must match Python EXACTLY:
   - field names in snake_case exactly as the Pydantic response models /
     dict literals in the Python router (`id`, `donor_name`, `seconds_remaining`, …).
   - numbers: ints as ints, floats as floats. Python `round(x, 2)` → `round(x, 2)` helper.
   - naive datetimes serialize like `"2026-09-12T10:30:00"` — timestamps come back
     from pg already in that shape (string). Pass them through unchanged.
   - `None` → `null` included (FastAPI includes None fields). Keep keys present.
2. Status codes: 200 default; 404 with `{"detail": "..."}` when Python raises
   `HTTPException(404, ...)`; 400/422 similarly with `{"detail": ...}`.
3. Read the Python router + every helper/engine it calls, and port ALL of the
   behavior, including audit-log side effects and status transitions. Do not
   simplify, do not skip branches. If Python writes a DB row in a specific
   order, keep that order.
4. Dynamic values (random choices, "now", tokens) must follow the same shape,
   ranges and formats as Python (e.g. batch ids `AA-2026-00082`-style:
   `AA-2026-` + String(count + 82).padStart(5, "0")).
5. Transactions: use `withTx` when Python does multiple commits that must be
   atomic; plain `q/exec` calls otherwise are fine (autocommit per statement).
6. Use parameterized SQL ($1, $2, ...) everywhere — never interpolate values.
7. JSON columns (`extraction_metadata`, `metadata_json`, `waypoints`) come back
   from pg already parsed — pass through. When inserting, `JSON.stringify`.
8. Python `db.query(FoodBatch).count()` → `SELECT count(*)::int FROM food_batches`.
   Note `q` returns numeric strings for bigint counts — always `::int` cast counts.
9. `ORDER BY` must match (`created_at DESC` etc.).
10. Do NOT add authentication, validation, logging, or error handling beyond
    what Python does.

## Runtime notes
- Node 18+ on Netlify; `fetch` is global — use it for outbound HTTP (LLM APIs).
- Outbound API keys: read from `process.env` with the same names Python uses
  (`GROQ_API_KEY`, `GEMINI_API_KEY`, …). When absent, follow Python's mock/
  fallback path EXACTLY (the fallback reply strings matter to the UI).
- Never import `pg` in client components; only route handlers under `app/api/`
  and modules in `lib/server/`.
- TypeScript: pragmatic `any` is acceptable; do not fight types.

## Check before you finish
- `npx tsc --noEmit` passes for your files (or errors are pre-existing elsewhere).
- Every route your assignment lists exists with the right HTTP verb(s).
- Grep your Python source for `@router.` to make sure no endpoint is missed.
