# NFX Persona — Architecture & Debugging Guide

A map of how the app is wired, how one request flows end-to-end, and where to look
when something breaks. Read this before debugging.

---

## 1. Mental model

NFX Persona is **one Next.js app** with two halves:

- **Client (browser) half** — the screens the user taps through. React components under
  `app/` and `components/`. They run in the phone's browser and hold no secrets.
- **Server half** — a *single* API endpoint, `app/api/generate/route.ts`. It is the only
  code that touches secret/paid services, so the Gemini key and Supabase service key never
  reach the browser.

Two external services:
- **Google Gemini** (`gemini-2.5-flash-image`, "Nano Banana") — selfie + prompt → persona image.
- **Supabase** — Postgres (one row per generation) + Storage (selfie & result files).

```
   PHONE (browser)                         YOUR SERVER (Next.js)              EXTERNAL
┌────────────────────┐                  ┌───────────────────────────┐
│ /            intro │                  │                           │
│ /profiles   picker │                  │                           │
│ /create     stepper│                  │                           │
│   ├ GenderSelect   │                  │                           │
│   ├ CameraCapture  │  selfie(base64)  │  app/api/generate/route.ts│
│   │        ────────┼─────POST────────▶│   1. rate-limit check     │
│   ├ LoadingState   │                  │   2. store selfie ────────┼──▶ Supabase Storage
│   └ ResultView ◀───┼─── imageUrl ─────│   3. call Gemini ─────────┼──▶ Gemini API
│                    │                  │   4. store result ────────┼──▶ Supabase Storage
└────────────────────┘                  │   5. write DB row ────────┼──▶ Supabase Postgres
                                        └───────────────────────────┘
```

Everything left of the POST is public browser code. Everything right of it is server-only.

---

## 2. Request lifecycle (one persona, start to finish)

1. `/` — `app/page.tsx` intro splash → "Tap Here to Begin" → `/profiles`.
2. `/profiles` — `app/profiles/page.tsx` renders a `ThemeCard` per show (from `lib/themes.ts`).
   Tapping a card links to `/create?theme=<id>` (the show id travels in the URL).
3. `/create` — `app/create/page.tsx` is the orchestrator: a `step` state machine
   (`gender → camera → generating → result → error`).
4. Gender → `components/GenderSelect.tsx`. Camera → `components/CameraCapture.tsx`, which
   downscales the photo to ≤1024px JPEG (`lib/image.ts`) and returns a base64 data URL.
5. `create/page.tsx` POSTs `{ themeId, gender, selfie }` to `/api/generate`, shows
   `LoadingState`.
6. The route runs its 5 steps (see §4), returns `{ imageUrl }`.
7. `create/page.tsx` sets `resultUrl` → `ResultView` shows the full-screen image with
   Download/Share (branding burned in by `lib/image.ts`).

Any server throw → the route returns an error JSON → `step` becomes `error`.

---

## 3. Deep dive: `app/create/page.tsx` (the state machine)

This client component owns the whole multi-step flow. Everything else in the flow is a
"dumb" child that takes props and reports back via a callback.

**State it holds:**
- `step` — which screen is showing (`gender | camera | generating | result | error`).
- `gender` — chosen gender (drives the prompt variant).
- `resultUrl` — the finished image URL (Supabase public URL, or an inline data URL).
- `errorMsg` — the message to show on the error screen.

**Key pieces:**
- `useSearchParams()` reads `?theme=` from the URL; `getTheme(themeId)` looks up the show.
  If it's missing/invalid, it renders a "that show doesn't exist" fallback.
- `generate(selfieDataUrl, gender)` — the one async function that calls the backend:
  sets `step = "generating"`, `fetch("/api/generate")`, then **branches on `res.ok`**:
  success → `setResultUrl` + `step = "result"`; failure → `setErrorMsg(data.error)` +
  `step = "error"`. A `catch` handles network failures separately.
- `startOver()` resets all state back to the `gender` step.
- The `return` is a switch on `step`: each value renders one child component and passes the
  callbacks that advance the machine (e.g. `GenderSelect`'s `onSelect` sets gender and moves
  to `camera`; `CameraCapture`'s `onConfirm` calls `generate`).

**Why the `<Suspense>` wrapper?** `useSearchParams()` requires it in the App Router. The
default export `CreatePage` just wraps `CreateFlow` in `<Suspense>`; all real logic is in
`CreateFlow`.

**Mental note for debugging:** this file never knows *how* an image is made — it only knows
"I POST a selfie and get back a URL or an error." If the *screens* misbehave (wrong step,
stuck spinner, error not showing), it's here. If the *image* is wrong, it's the server.

---

## 4. Deep dive: `app/api/generate/route.ts` (the only backend)

An App Router **Route Handler**: `export async function POST(req)` handles
`POST /api/generate`. Two module-level exports matter:
- `runtime = "nodejs"` — needs Node (Buffers, crypto), not the Edge runtime.
- `maxDuration = 60` — allow up to 60s (Gemini can take ~15s; this matters on Vercel).

**The flow, in order:**

1. **Guard: key present.** If `GEMINI_API_KEY` is unset → 500 with a clear message. (Fail
   fast instead of a confusing downstream error.)
2. **Parse & validate.** Read JSON body; require a known `theme`, `gender` of
   `male|female`, and a `selfie`. `parseDataUrl()` splits the `data:image/...;base64,...`
   string into `{ mimeType, base64 }`; a bad string → 400.
3. **Decide persistence.** `persist = isSupabaseConfigured()`. If Supabase env is set,
   `supabase` is a client; otherwise `null`. **This one boolean is why the app runs with or
   without a database** — see §6.
4. **Rate limit (two layers).**
   - `consumeRateLimit(ipHash)` — fast in-memory guard, per server instance, reserves a slot.
   - If `supabase`, also `countRecentGenerations(...) >= DAILY_LIMIT` — the *durable* count
     from the DB (survives restarts, works across serverless instances).
   Either one over the limit → 429.
5. **The work (inside `try`):**
   - If persisting: **insert a `pending` row first** (the "reservation"), then upload the
     selfie. Reserving *before* the paid Gemini call means concurrent/other-instance requests
     already count this attempt — so the cap can't be raced past.
   - `buildPrompt(theme, gender)` (from `lib/prompts.ts`) → `generatePersona(...)` (from
     `lib/gemini.ts`).
   - **If not persisting:** return the image inline as a data URL and stop here.
   - If persisting: upload the result, `update` the reserved row to `completed` with the
     result path, return the Supabase public URL.
6. **Error handling (`catch`).** If persisting, the reserved row is marked `status = "error"`
   (kept, so it still counts toward the cap — protects your spend). Then the error message is
   normalized (thrown by `lib/gemini.ts`) into a user-facing response:
   - `NO_IMAGE` → 422 "try a clearer selfie" (model returned no image / safety block)
   - `QUOTA` → 429 "enable billing"
   - `AUTH` → 401 "invalid key"
   - anything else → 500 (and the *real* error is `console.error`'d to the server log)

**The reservation pattern (why insert a `pending` row):** the durable rate limit counts DB
rows. If we only wrote a row *after* a successful generation, ten simultaneous requests would
all see "0 used" and all call Gemini. Writing the row *first* closes that race and guarantees
the daily cap holds even under load or across serverless instances.

**Golden debugging rule:** the browser only ever sees the friendly `error` string. The
*actual* stack trace is `console.error`'d here — read the **server terminal** (local) or the
**Vercel function logs** (production).

---

## 5. File reference

### Routing & screens (`app/`)
| File | Purpose |
|---|---|
| `app/layout.tsx` | Root HTML shell: fonts, `<title>`, mobile viewport/theme-color. |
| `app/globals.css` | Design tokens (Netflix palette) + animations. Change colors here. |
| `app/page.tsx` | Intro splash. |
| `app/profiles/page.tsx` | Show picker grid. |
| `app/create/page.tsx` | The flow state machine (§3). |
| `app/api/generate/route.ts` | The only backend (§4). |

### UI components (`components/`) — browser-only, prop-driven
| File | Purpose |
|---|---|
| `ThemeCard.tsx` | One show poster card. |
| `GenderSelect.tsx` | Gender buttons. |
| `CameraCapture.tsx` | Camera preview, capture/retake, upload fallback. |
| `LoadingState.tsx` | Spinner + rotating messages. |
| `ResultView.tsx` | Full-screen result + Download/Share/Start over. |

### Logic & integrations (`lib/`)
| File | Purpose | Runs on |
|---|---|---|
| `themes.ts` | The 3 shows + per-gender prompt text. Add a show here → it appears automatically. | both |
| `prompts.ts` | Builds the final Gemini prompt (show text + style + identity rules). Tune quality here. | server |
| `gemini.ts` | Gemini SDK wrapper; requests 3:4 portrait; normalizes errors to `QUOTA`/`AUTH`/`NO_IMAGE`. | server |
| `supabase.ts` | Server Supabase client (service-role key) + `uploadImage()`; `isSupabaseConfigured()`. | server |
| `ratelimit.ts` | `consumeRateLimit` (in-memory) + `countRecentGenerations` (durable DB) + IP hashing. | server |
| `image.ts` | Browser image utils: `drawToJpegDataUrl` (downscale), `renderBrandedImage` (burn-in branding). | client |

### Config & assets
| File | Purpose |
|---|---|
| `.env.local` | Secrets (gitignored, never pushed). |
| `.env.example` | Template of required vars (safe to commit). |
| `supabase/schema.sql` | The `generations` table definition. |
| `public/posters/*.jpg` | Show poster images. |
| `.claude/launch.json` | How the dev tooling starts the server (`npm run dev`, port 3000). |

---

## 6. Environment variables

Set in `.env.local`. **The server reads them only at startup — restart after editing.**

| Variable | Powers | If missing/empty |
|---|---|---|
| `GEMINI_API_KEY` | Image generation | Route returns "Server missing GEMINI_API_KEY" (500). |
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | Storing images + durable rate limit | App still works; results return **inline (not saved)**; limit is in-memory only. |
| `DAILY_LIMIT` | Max generations per IP / 24h | Defaults to 5. |
| `IP_HASH_SALT` | Anonymizes IPs before storing | Uses a default salt. |

**Graceful degradation:** `isSupabaseConfigured()` lets the app run fully without a database
(no storage, in-memory limit). That's why generation worked before Supabase was set up.

---

## 7. Debugging cheat-sheet

| Symptom | Look at | Likely cause |
|---|---|---|
| Flow won't advance / blank screen | `app/create/page.tsx` + browser console | Client state / JS error |
| "Generation failed" (any generation error) | **Server terminal logs** (`npm run dev` window) | The route `console.error`s the real error |
| Quota / billing error | `lib/gemini.ts` error mapping | Gemini billing/quota |
| Face not preserved / wrong style | `lib/prompts.ts` + `lib/themes.ts` | Prompt tuning |
| Images not saving | `lib/supabase.ts` + `.env.local` | Missing service-role key or buckets not created |
| Rate limit behaving oddly | `lib/ratelimit.ts` | In-memory resets on restart; DB count is the durable one |
| Camera won't open | `components/CameraCapture.tsx` | Needs HTTPS/localhost; permission denied → upload fallback |
| Colors/branding off | `app/globals.css` + `components/ResultView.tsx` | CSS tokens |

**When generation breaks, always read the server logs first** — the browser hides the real
error behind a friendly message on purpose.

---

## 8. Running & deploying

- **Local dev:** `npm run dev` → http://localhost:3000. Camera needs `localhost` or HTTPS.
- **Build check:** `npm run build` (catches type/route errors before deploy).
- **Deploy (Vercel):** import the repo, set the same env vars in the Vercel dashboard. The
  API route runs on the Node.js runtime with `maxDuration = 60`. Note: the in-memory rate
  limit resets per serverless instance — the **DB count** is what enforces the cap in
  production, so keep Supabase configured for a public deploy.
