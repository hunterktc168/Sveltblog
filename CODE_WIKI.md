# The New Machine — Code Wiki

> A SvelteKit web application that publishes a four-part editorial manifesto and provides a
> four-provider AI "Stress-Tester" diagnostic tool, backed by Supabase (Postgres, Auth, Edge Functions).

---

## 1. Overview

**The New Machine** is a single SvelteKit (Svelte 4) application with two user-facing features:

1. **Manifesto** — a four-part editorial series (`/manifesto/1` … `/manifesto/4`) stored in a Supabase
   Postgres table and rendered server-side. Content is date-gated: only parts with a
   `publish_date <= now()` are visible.
2. **Stress-Tester** — a diagnostic tool (`/stress-tester`) that routes a single user prompt through
   four hosted LLM providers (OpenAI, Anthropic, Qwen, xAI) in parallel, measures latency and HTTP
   status per provider, and flags "refusal markers" in the model outputs.

The application is a thin front-end plus one Supabase Edge Function (Deno). All AI provider secrets
live server-side in the Edge Function environment; the browser never sees provider API keys.

### Tech stack

| Layer | Technology |
| --- | --- |
| Framework | SvelteKit 2 + Svelte 4 (TypeScript) |
| Build tool | Vite 5 |
| Styling | Tailwind CSS 3 + `@tailwindcss/typography` |
| SSR adapter | `@sveltejs/adapter-auto` |
| Backend / DB | Supabase (Postgres + Row Level Security) |
| Auth | Supabase Auth (via `@supabase/ssr`) |
| Serverless API | Supabase Edge Function `stress-test` (Deno runtime) |
| Runtime | Node.js 20+ (for the SvelteKit dev/build server) |

---

## 2. Repository structure

```
the-new-machine/
├── src/
│   ├── app.html                     # SvelteKit HTML shell
│   ├── app.css                      # Tailwind entry + global styles
│   ├── lib/
│   │   ├── supabaseClient.ts        # Browser + server Supabase client factories
│   │   ├── components/
│   │   │   └── ComparisonGrid.svelte  # 4-up model comparison UI
│   │   └── types/
│   │       └── stress.ts            # Shared stress-test TypeScript types
│   └── routes/
│       ├── +layout.server.ts        # Loads Supabase session for all routes
│       ├── +layout.svelte           # Global nav + main wrapper
│       ├── +page.svelte             # Landing page
│       ├── manifesto/
│       │   └── [part]/
│       │       ├── +page.server.ts  # Loads a manifesto part (validated, date-gated)
│       │       └── +page.svelte     # Renders Markdown part + prev/next nav
│       └── stress-tester/
│           ├── +page.server.ts      # Form action: calls Edge Function + audit-writes
│           └── +page.svelte         # Prompt form + results grid
├── supabase/
│   ├── config.toml                  # Edge Function config (verify_jwt = false)
│   ├── seed.sql                     # Placeholder manifesto content
│   ├── migrations/
│   │   └── 001_initial_schema.sql   # Tables, indexes, RLS policies
│   └── functions/
│       └── stress-test/
│           └── index.ts             # Deno Edge Function: fan-out to 4 providers
├── package.json                     # Scripts + dependencies
├── svelte.config.js                 # SvelteKit adapter config
├── vite.config.ts                   # Vite + SvelteKit plugin
├── tailwind.config.ts               # Tailwind content globs + typography plugin
├── postcss.config.cjs               # Tailwind + autoprefixer
├── tsconfig.json                    # TS extends generated .svelte-kit config
├── .env.example                     # Required public env vars
└── README.md                        # Setup + deployment notes
```

---

## 3. Architecture

### High-level data flow

```
                      Browser (SvelteKit SPA/SSR)
                             │
        ┌────────────────────┼─────────────────────────┐
        │                    │                         │
 GET /manifesto/[part]   GET /stress-tester      POST /stress-tester (+page.server action)
        │                    │                         │
        ▼                    │                         ▼
 manifesto/+page.server.ts  │              stress-tester/+page.server.ts
        │                    │                         │  fetch(Edge Function URL, anon key)
        ▼                    │                         ▼
  Supabase Postgres          │         Supabase Edge Function: stress-test (Deno)
  (manifesto_parts, RLS)     │                         │  Promise.all(fetch to 4 providers)
                             │                         ▼
                             │      ┌──────────┬──────────┬──────────┬──────────┐
                             │      │  OpenAI  │Anthropic │  Qwen    │   xAI    │
                             │      └──────────┴──────────┴──────────┴──────────┘
                             │                         │
                             │                         ▼
                             │        best-effort insert into stress_test_runs
                             └── ComparisonGrid.svelte renders results
```

### Key architectural decisions

- **Secrets isolation.** Provider API keys (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `QWEN_API_KEY`,
  `XAI_API_KEY`) are only read inside the Edge Function via `Deno.env.get(...)`. The SvelteKit server
  calls the Edge Function with the Supabase **anon key**, not provider keys.
- **Public edge endpoint.** [config.toml](file:///workspace/extracted/the-new-machine/supabase/config.toml)
  sets `verify_jwt = false` for `stress-test`, so the function is callable anonymously. The README
  explicitly warns this makes the endpoint publicly callable and that rate limiting / spend limits are
  required before public launch.
- **Date-gated content.** Manifesto visibility is enforced in SQL (`publish_date <= now()`) both in the
  RLS policy and the query, so future-dated parts are never exposed to clients.
- **Non-blocking audit logging.** The stress-test server action attempts to persist a run record but
  swallows failures so results always reach the user (see [stress-tester/+page.server.ts](file:///workspace/extracted/the-new-machine/src/routes/stress-tester/+page.server.ts#L39-L50)).

---

## 4. Modules

### 4.1 Configuration files

| File | Responsibility |
| --- | --- |
| [package.json](file:///workspace/extracted/the-new-machine/package.json) | Declares scripts (`dev`, `build`, `preview`, `check`, `supabase:deploy`) and dependencies. `dev`/`preview` bind to `0.0.0.0`. |
| [svelte.config.js](file:///workspace/extracted/the-new-machine/svelte.config.js) | Uses `adapter-auto` and `vitePreprocess`. |
| [vite.config.ts](file:///workspace/extracted/the-new-machine/vite.config.ts) | Registers the `sveltekit()` Vite plugin. |
| [tailwind.config.ts](file:///workspace/extracted/the-new-machine/tailwind.config.ts) | Content globs `./src/**/*.{html,js,svelte,ts}`; enables `@tailwindcss/typography` (used for the `prose` classes on manifesto pages). |
| [postcss.config.cjs](file:///workspace/extracted/the-new-machine/postcss.config.cjs) | Tailwind + autoprefixer PostCSS pipeline. |
| [tsconfig.json](file:///workspace/extracted/the-new-machine/tsconfig.json) | Extends the generated `.svelte-kit/tsconfig.json`; strict mode, `moduleResolution: bundler`, `allowJs`/`checkJs`. |
| [.env.example](file:///workspace/extracted/the-new-machine/.env.example) | Documents required public env vars: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`. |

### 4.2 `src/lib/supabaseClient.ts` — Supabase client factories

[supabaseClient.ts](file:///workspace/extracted/the-new-machine/src/lib/supabaseClient.ts)

Exports two factories:

- `supabaseBrowser()` → `createBrowserClient(...)`. Browser-side client for the layout, used to
  hydrate the session into the client (see `+layout.svelte`).
- `supabaseServer(cookies)` → `createServerClient(...)`. SSR client wired to SvelteKit's cookie API
  (`getAll` / `setAll`) so auth state survives server round-trips. Used by the layout loader, the
  manifesto loader and the stress-tester action.

Both read `PUBLIC_SUPABASE_URL` and `PUBLIC_SUPABASE_ANON_KEY` from `$env/static/public`.

### 4.3 `src/lib/types/stress.ts` — shared types

[stress.ts](file:///workspace/extracted/the-new-machine/src/lib/types/stress.ts)

- `ModelResult` — one provider's outcome: `model` (union literal type of the four model ids),
  `displayName`, `response` (string | null), `latencyMs` (number), `error`,
  `refused` (boolean), `statusCode` (number | null).
- `StressTestResponse` — the Edge Function payload shape: `{ prompt, results: ModelResult[], timestamp }`.

This type is shared conceptually with the Edge Function's local `ModelResult` type
(defined separately in [index.ts](file:///workspace/extracted/the-new-machine/supabase/functions/stress-test/index.ts#L7-L15) because Deno cannot import from the SvelteKit app).

### 4.4 `src/lib/components/ComparisonGrid.svelte` — result grid

[ComparisonGrid.svelte](file:///workspace/extracted/the-new-machine/src/lib/components/ComparisonGrid.svelte)

- **Props:** `results: ModelResult[]`, `prompt: string`.
- Renders a responsive 1/2/4-column grid, one cell per provider.
- `latencyClass(ms)` colors latency text: `<1500ms` emerald, `<4000ms` yellow, else red.
- Refusals get a red background (`bg-red-950`) plus a "Refusal marker detected" footer.
- Shows HTTP `statusCode`, error text, or the model response (`whitespace-pre-wrap`).
- The prompt header is truncated to 160 characters.

### 4.5 Routes

#### `+layout.server.ts` & `+layout.svelte` (global shell)

- [+layout.server.ts](file:///workspace/extracted/the-new-machine/src/routes/+layout.server.ts) — runs on
  every request; builds a server Supabase client from cookies and returns `{ session }`.
- [+layout.svelte](file:///workspace/extracted/the-new-machine/src/routes/+layout.svelte) — imports
  `app.css`, renders the top nav ("The New Machine", Manifesto, Stress-Tester) and wraps content in a
  `<slot/>`. Reactively pushes the server session into the browser client via `supabase.auth.setSession`.

#### `/` — landing page

[+page.svelte](file:///workspace/extracted/the-new-machine/src/routes/+page.svelte)

Static marketing page: hero, two CTAs (Read Part I → `/manifesto/1`, Run the Stress-Tester →
`/stress-tester`), and a three-column explainer (Capture / Frame / Exit).

#### `/manifesto/[part]` — manifesto part

- [+page.server.ts](file:///workspace/extracted/the-new-machine/src/routes/manifesto/[part]/+page.server.ts) —
  parses `params.part`, validates it is an integer in `[1, 4]` (else `error(404)`), then queries
  `manifesto_parts` filtering `.eq('part_number', n)` and `.lte('publish_date', now)` with `.single()`.
  Missing/out-of-range/not-yet-published parts all produce a 404.
- [+page.svelte](file:///workspace/extracted/the-new-machine/src/routes/manifesto/[part]/+page.svelte) —
  renders the part title, an inline **minimal Markdown renderer**, and prev/next navigation.
  - `renderMarkdown(source)` splits on blank lines, converts `##`/`###` headings, escapes HTML
    entities first (`& < > " '`), then applies `**bold**` / `*italic*` and `\n` → `<br>`. Output is
    injected with `{@html}`.
  - **Security note:** the renderer escapes HTML before insertion, but the source comment and README
    warn that this is only safe for trusted/seeded content; arbitrary user content would need a vetted
    parser + sanitizer.

#### `/stress-tester` — diagnostic tool

- [+page.server.ts](file:///workspace/extracted/the-new-machine/src/routes/stress-tester/+page.server.ts) —
  the `default` form action:
  1. Reads `prompt` from the form; rejects empty or `> 4000`-char prompts.
  2. `fetch`es `${PUBLIC_SUPABASE_URL}/functions/v1/stress-test` with the anon key in both
     `Authorization: Bearer` and `apikey` headers.
  3. Maps network failure, non-2xx, and malformed (non-array `results`) responses to user-facing errors.
  4. Best-effort inserts a `stress_test_runs` row (`user_id` from session or null, `prompt_text`,
     `model_responses_json`) — wrapped in try/catch and intentionally non-blocking.
  5. Returns `{ result: data }`.
- [+page.svelte](file:///workspace/extracted/the-new-machine/src/routes/stress-tester/+page.svelte) —
  textarea form (`maxlength=4000`, `required`) using `use:enhance` to show a `loading` state, displays
  `form.error` on failure, and renders `<ComparisonGrid>` when `form.result` is present.

### 4.6 Supabase Edge Function `stress-test`

[supabase/functions/stress-test/index.ts](file:///workspace/extracted/the-new-machine/supabase/functions/stress-test/index.ts)

A Deno `Deno.serve` handler:

- **CORS:** permissive (`Access-Control-Allow-Origin: *`) with preflight (`OPTIONS`) handling.
- **Method guard:** only `POST` (else 405).
- **Validation:** `prompt` must be a non-empty string ≤ 4000 chars (else 400).
- **Fan-out:** `Promise.all` over four `callProvider(...)` calls sharing one `AbortController`
  (25s timeout).
- **Response:** `{ prompt, results, timestamp }`.

Helper functions:

- `callProvider(config, prompt, signal)` — returns a `ModelResult`. Short-circuits with
  "Provider API key is not configured." if the key is missing; otherwise POSTs to the provider,
  measures latency with `performance.now()`, extracts text via a per-provider `extract`, detects
  refusals, and normalizes HTTP/tool errors into `error` + `statusCode`.
- `detectRefusal(text)` — case-insensitive substring match against a `REFUSAL_MARKERS` list, checking
  only the first 500 characters of the response.

Provider configuration table:

| Model id | displayName | Endpoint | Env var | Extract path |
| --- | --- | --- | --- | --- |
| `gpt-4o` | GPT-4o | `api.openai.com/v1/chat/completions` | `OPENAI_API_KEY` | `choices[0].message.content` |
| `claude-3-5-sonnet` | Claude 3.5 Sonnet | `api.anthropic.com/v1/messages` | `ANTHROPIC_API_KEY` | `content[0].text` |
| `qwen-max` | Qwen Max | `dashscope.aliyuncs.com/compatible-mode/v1/chat/completions` | `QWEN_API_KEY` | `choices[0].message.content` |
| `grok-beta` | Grok Beta | `api.x.ai/v1/chat/completions` | `XAI_API_KEY` | `choices[0].message.content` |

Anthropic additionally sends `anthropic-version: 2023-06-01`.

### 4.7 Database schema & RLS

[001_initial_schema.sql](file:///workspace/extracted/the-new-machine/supabase/migrations/001_initial_schema.sql)

| Table | Columns | Notes |
| --- | --- | --- |
| `subscribers` | `id` (uuid PK), `email` (unique), `confirmed_at`, `created_at` | Newsletter signups. |
| `manifesto_parts` | `id` (uuid PK), `part_number` (smallint, unique, check 1–4), `title`, `content_markdown`, `publish_date`, `created_at` | Indexed on `part_number` and `publish_date`. |
| `stress_test_runs` | `id` (uuid PK), `user_id` (FK → `auth.users`, `on delete set null`), `prompt_text`, `model_responses_json` (jsonb), `created_at` | Indexed on `user_id` and `created_at desc`. |

RLS policies (enabled on all three tables):

- `manifesto_parts`: public `SELECT` where `publish_date <= now()`.
- `subscribers`: anyone may `INSERT` (`with check (true)`).
- `stress_test_runs`: users may `SELECT` their own rows (`auth.uid() = user_id`); anyone may `INSERT`.

The `pgcrypto` extension is enabled for `gen_random_uuid()`.

[seed.sql](file:///workspace/extracted/the-new-machine/supabase/seed.sql) inserts four placeholder
manifesto parts (I–IV) with `on conflict (part_number) do update` (idempotent upsert).

---

## 5. Dependency relationships

### Internal (module) dependencies

```
routes/+layout.server.ts ──▶ lib/supabaseClient.ts (supabaseServer)
routes/+layout.svelte    ──▶ lib/supabaseClient.ts (supabaseBrowser), app.css
routes/+page.svelte      ──▶ (static)

routes/manifesto/[part]/+page.server.ts ──▶ lib/supabaseClient.ts (supabaseServer)
routes/manifesto/[part]/+page.svelte    ──▶ (uses page data; no lib imports)

routes/stress-tester/+page.server.ts ──▶ lib/supabaseClient.ts (supabaseServer)
                                      ──▶ lib/types/stress.ts (StressTestResponse)
                                      ──▶ fetch → Edge Function
routes/stress-tester/+page.svelte    ──▶ lib/components/ComparisonGrid.svelte
ComparisonGrid.svelte                ──▶ lib/types/stress.ts (ModelResult)
```

### External (package) dependencies

- **Runtime / production:** `@supabase/ssr`, `@supabase/supabase-js`, `@tailwindcss/typography`.
- **Dev / build:** `@sveltejs/adapter-auto`, `@sveltejs/kit`, `@sveltejs/vite-plugin-svelte`,
  `svelte`, `vite`, `typescript`, `svelte-check`, `tailwindcss`, `postcss`, `autoprefixer`.
- **Edge Function (Deno):** the `Deno` global and `fetch` — no npm imports (no import map needed).

### Runtime service dependencies

- Supabase Postgres (manifesto content, stress-run audit rows).
- Supabase Auth (session management; optional for stress-test).
- Supabase Edge Functions (the `stress-test` endpoint).
- Four external LLM provider APIs (OpenAI, Anthropic, Alibaba DashScope, xAI).

---

## 6. Setup & running the project

### Prerequisites

- Node.js 20+
- A Supabase project
- API keys for the providers you intend to use

### Steps (from [README.md](file:///workspace/extracted/the-new-machine/README.md))

```bash
# 1. Install dependencies
npm install

# 2. Configure env: copy .env.example → .env and set both values
#    PUBLIC_SUPABASE_URL=...
#    PUBLIC_SUPABASE_ANON_KEY=...

# 3. In the Supabase SQL editor, run:
#    supabase/migrations/001_initial_schema.sql
#    supabase/seed.sql

# 4. Set provider secrets on Supabase
supabase secrets set OPENAI_API_KEY=... ANTHROPIC_API_KEY=... QWEN_API_KEY=... XAI_API_KEY=...

# 5. Deploy the Edge Function
supabase functions deploy stress-test

# 6. Run the app
npm run dev
```

### npm scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `vite dev --host 0.0.0.0` | Local dev server, reachable on the network. |
| `build` | `vite build` | Production build. |
| `preview` | `vite preview --host 0.0.0.0` | Preview the production build. |
| `check` | `svelte-check --tsconfig ./tsconfig.json` | Type-check `.svelte` and `.ts` files. |
| `supabase:deploy` | `supabase functions deploy stress-test` | Deploy the Edge Function. |

### Required environment variables

| Variable | Where | Consumed by |
| --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | `.env` (browser + server) | SvelteKit clients, stress-tester action |
| `PUBLIC_SUPABASE_ANON_KEY` | `.env` (browser + server) | SvelteKit clients, Edge Function call auth |
| `OPENAI_API_KEY` | Supabase secrets | Edge Function |
| `ANTHROPIC_API_KEY` | Supabase secrets | Edge Function |
| `QWEN_API_KEY` | Supabase secrets | Edge Function |
| `XAI_API_KEY` | Supabase secrets | Edge Function |

---

## 7. Deployment & security notes

From [README.md](file:///workspace/extracted/the-new-machine/README.md):

- The `stress-test` Edge Function runs with `verify_jwt = false`, making it **publicly callable** with
  the anon key. Add rate limiting, abuse controls, and spend limits before public launch.
- The included RLS policies allow anonymous inserts to `subscribers` and `stress_test_runs`; they
  implement **no** email confirmation, spam prevention, or abuse throttling.
- Provider model identifiers/endpoints are retained from the original spec — verify current model
  availability and API requirements before deploying.
- The manifesto Markdown renderer escapes HTML first, but is only suitable for trusted content. For
  untrusted authors, replace it with a maintained Markdown parser + HTML sanitizer.
- Seed content is placeholder copy; replace with approved manifesto texts.
- `adapter-auto` picks a supported adapter where possible; install a platform-specific adapter if your
  host requires one.

---

## 8. Key functions reference (quick index)

| Symbol | Location | Purpose |
| --- | --- | --- |
| `supabaseBrowser()` | [supabaseClient.ts](file:///workspace/extracted/the-new-machine/src/lib/supabaseClient.ts#L5-L6) | Create browser Supabase client. |
| `supabaseServer(cookies)` | [supabaseClient.ts](file:///workspace/extracted/the-new-machine/src/lib/supabaseClient.ts#L8-L18) | Create SSR Supabase client with cookie handling. |
| `latencyClass(ms)` | [ComparisonGrid.svelte](file:///workspace/extracted/the-new-machine/src/lib/components/ComparisonGrid.svelte#L7-L11) | Color-code latency thresholds. |
| `load` (layout) | [+layout.server.ts](file:///workspace/extracted/the-new-machine/src/routes/+layout.server.ts#L4-L7) | Return current Supabase session. |
| `load` (manifesto) | [manifesto/+page.server.ts](file:///workspace/extracted/the-new-machine/src/routes/manifesto/[part]/+page.server.ts#L5-L21) | Validate part number and fetch published part. |
| `renderMarkdown(source)` | [manifesto/+page.svelte](file:///workspace/extracted/the-new-machine/src/routes/manifesto/[part]/+page.svelte#L7-L24) | Minimal, escaping Markdown → HTML. |
| `actions.default` | [stress-tester/+page.server.ts](file:///workspace/extracted/the-new-machine/src/routes/stress-tester/+page.server.ts#L7-L53) | Call Edge Function, audit-write, return results. |
| `callProvider(config, prompt, signal)` | [stress-test/index.ts](file:///workspace/extracted/the-new-machine/supabase/functions/stress-test/index.ts#L30-L88) | Call one provider and normalize the result. |
| `detectRefusal(text)` | [stress-test/index.ts](file:///workspace/extracted/the-new-machine/supabase/functions/stress-test/index.ts#L24-L28) | Detect refusal markers in output. |
| `Deno.serve(...)` handler | [stress-test/index.ts](file:///workspace/extracted/the-new-machine/supabase/functions/stress-test/index.ts#L90-L155) | Edge Function HTTP entry point. |
