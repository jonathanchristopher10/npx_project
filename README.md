# NFX Persona

Netflix-style web app: pick a show, take a selfie, and get an AI-generated portrait of yourself
as a character from that show. Powered by Google **Gemini 2.5 Flash Image** ("Nano Banana").

**Flow:** Intro splash → pick a show (Squid Game / Money Heist / Bridgerton) → pick gender →
camera capture (with retake + upload fallback) → generate → download / share.

## Tech
- Next.js (App Router, TypeScript, Tailwind v4)
- Google Gemini via `@google/genai` (`gemini-2.5-flash-image`)
- Supabase (Postgres + Storage) for persistence
- Per-IP daily rate limiting (no login required)

## Setup

### 1. Install
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env.local
```
Fill in:
- `GEMINI_API_KEY` — from https://aistudio.google.com/apikey
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` — Supabase → Project Settings → API
- `IP_HASH_SALT` — any random string
- `DAILY_LIMIT` — free generations per IP per day (default 5)

### 3. Set up Supabase
1. Create a project at https://supabase.com.
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql) to create the
   `generations` table.
3. In **Storage**, create two **public** buckets: `selfies` and `results`.

### 4. Run
```bash
npm run dev
```
Open http://localhost:3000.

> Camera access requires `https://` or `localhost`. On a phone during dev, use the upload
> fallback or expose the dev server over HTTPS (e.g. a tunnel).

## Deploy (Vercel)
1. Push to GitHub and import into Vercel.
2. Add the same env vars in Vercel → Project → Settings → Environment Variables.
3. Deploy. The `/api/generate` route runs on the Node.js runtime (`maxDuration` 60s).

## Architecture
| Path | Purpose |
| --- | --- |
| `app/page.tsx` | Intro splash |
| `app/profiles/page.tsx` | Show selection grid |
| `app/create/page.tsx` | Gender → camera → generate → result stepper |
| `app/api/generate/route.ts` | Rate limit → store selfie → Gemini → store result → DB row |
| `lib/themes.ts` | Themes + per-gender prompts (add shows here) |
| `lib/gemini.ts` | Gemini image client |
| `lib/prompts.ts` | Prompt builder + identity-preservation instruction |
| `lib/supabase.ts` | Server Supabase client + upload helpers |
| `lib/ratelimit.ts` | IP-hash daily limiter |

## Adding a show
Add an entry to `THEMES` in [`lib/themes.ts`](lib/themes.ts) with an `id`, display fields, and a
`prompt` for `male` / `female`. It automatically appears in the grid — no other changes needed.
