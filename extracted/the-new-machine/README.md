# The New Machine

A SvelteKit application containing a four-part manifesto and a four-provider AI stress tester.

## Requirements

- Node.js 20+
- A Supabase project
- API keys for the model providers you intend to use

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and set:

   - `PUBLIC_SUPABASE_URL`
   - `PUBLIC_SUPABASE_ANON_KEY`

3. In Supabase SQL Editor, run:

   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/seed.sql`

4. Set provider secrets in Supabase:

   ```bash
   supabase secrets set OPENAI_API_KEY=... ANTHROPIC_API_KEY=... QWEN_API_KEY=... XAI_API_KEY=...
   ```

5. Deploy the Edge Function:

   ```bash
   supabase functions deploy stress-test
   ```

6. Run the app:

   ```bash
   npm run dev
   ```

## Important deployment notes

- The Edge Function is configured with `verify_jwt = false` to allow the anonymous stress-tester endpoint to be called with the Supabase anon key. This means the endpoint is publicly callable. Add rate limiting, abuse controls, and spend limits before public launch.
- The included RLS policies allow anonymous subscriber inserts and anonymous stress-run inserts. They do not implement email confirmation, spam prevention, or abuse throttling.
- The four provider model identifiers and endpoints are retained from the supplied specification. Verify current model availability and provider API requirements before deployment.
- The manifesto renderer escapes HTML-sensitive characters before inserting its limited Markdown output. If you expand Markdown features or allow untrusted authors, replace it with a maintained Markdown parser plus an HTML sanitizer.
- The seed content is placeholder copy. Replace it with the approved four manifesto texts.
- `adapter-auto` selects a supported deployment adapter where possible. Install and configure a platform-specific adapter for your chosen host if required.
