# Deployment Guide

Two pieces deploy independently:

| Piece            | Where   | Why                                                        |
| ---------------- | ------- | ---------------------------------------------------------- |
| Next.js app      | Vercel  | First-class Next.js hosting; API routes run serverless.    |
| n8n (showcase)   | Render  | n8n needs a persistent server + storage — can't run on Vercel. |

The app runs in **dual mode**: if `N8N_WEBHOOK_URL` is set and reachable it uses
the n8n workflow; otherwise it runs the in-app orchestrator. So the Vercel
deploy works **with or without** n8n — the public link is never dead.

---

## 1. Next.js → Vercel

1. Push the repo to GitHub.
2. On https://vercel.com → **Add New → Project** → import the repo. Vercel
   auto-detects Next.js; keep defaults.
3. Add **Environment Variables** (Project → Settings → Environment Variables):

   | Key                 | Value                                   |
   | ------------------- | --------------------------------------- |
   | `AI_PROVIDER`       | `gemini` *(recommended for Vercel — see note)* |
   | `GEMINI_API_KEY`    | your Gemini key                         |
   | `GEMINI_MODEL`      | `gemini-2.5-flash`                      |
   | `OPENROUTER_API_KEY`| your OpenRouter key *(if using it)*     |
   | `OPENROUTER_MODEL`  | `openai/gpt-oss-20b:free`               |
   | `N8N_WEBHOOK_URL`   | your Render n8n URL *(optional)*         |

4. **Deploy.** Done — Vercel gives you `https://<project>.vercel.app`.

> **⚠️ Function timeout & model speed.** Vercel **Hobby** caps serverless
> functions at **60s**. The 4-agent chain on free `:free` OpenRouter models can
> take ~55-60s and may time out. **Gemini `gemini-2.5-flash` runs the full chain
> in ~30s**, so it's the safer provider for the live deploy. The route already
> declares `export const maxDuration = 60` (`app/api/generate-campaign/route.ts`).
> Locally you can use any provider; on Vercel prefer a fast one.

---

## 2. n8n → Render

1. On https://render.com → **New → Web Service**.
2. Choose **"Deploy an existing image from a registry"** → image: `n8nio/n8n`.
3. Instance type: at least the cheapest paid tier for a persistent disk (the
   free tier has no disk and spins down — see note).
4. **Environment Variables:**

   | Key             | Value                                            |
   | --------------- | ------------------------------------------------ |
   | `N8N_HOST`      | `0.0.0.0`                                         |
   | `N8N_PORT`      | `5678`                                            |
   | `N8N_PROTOCOL`  | `https`                                           |
   | `WEBHOOK_URL`   | `https://<your-service>.onrender.com/`           |
   | `GENERIC_TIMEZONE` | e.g. `Asia/Kolkata`                           |
   | `N8N_BASIC_AUTH_ACTIVE` | `true`                                   |
   | `N8N_BASIC_AUTH_USER` / `N8N_BASIC_AUTH_PASSWORD` | your choice         |

5. In **Settings → Health Check Path** set `/healthz`. Set the service **Port**
   to `5678`.
6. **Add a Disk** (Settings → Disks): mount path `/home/node/.n8n`, ~1 GB. This
   persists your workflow + SQLite DB across restarts.
7. Deploy, open the Render URL, build the workflow from `workflow/N8N_GUIDE.md`,
   **activate** it, then set `N8N_WEBHOOK_URL` in Vercel to
   `https://<your-service>.onrender.com/webhook/brandflow` and redeploy.

> **Render free tier spins down after ~15 min idle.** The first request after
> idle cold-starts (can take 30-60s) — which is exactly why the app falls back to
> direct mode. For a reliable n8n demo, use a paid instance or warm it before
> showing it off.

---

## Local development recap

```bash
cp .env.example .env.local   # then fill in keys
npm install
npm run dev                  # http://localhost:3000

# optional: run n8n locally
npx n8n                      # http://localhost:5678
```
