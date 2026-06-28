# BrandFlow AI 🚀

**Your AI Marketing Squad.** Instead of a single LLM call, BrandFlow orchestrates
**four specialized AI agents** — Research, Copywriting, Image Prompts, and QA —
that collaborate to produce a complete, on-brand marketing campaign in one shot.

The point isn't AI *generation* — it's AI *orchestration*: each agent has one
responsibility, strict JSON output, and feeds its work to the next.

> Inspired by companies like ShopOS that compose specialized agents into a
> useful product, rather than asking one mega-model to do everything.

---

## ✨ Highlights

- **4 specialized agents** with single responsibilities and strict JSON contracts
- **Dual-mode orchestration**: an **n8n workflow** (the showcase) *and* an
  in-app fallback orchestrator — same prompts, same output shape, single source
  of truth. The live deploy never breaks, even if n8n is down.
- **Swappable LLM providers** behind one interface: **OpenRouter** (default,
  free models), **Gemini**, or **OpenAI** — a single env var switch
- **Polished dark dashboard** with an animated workflow timeline, skeleton
  loaders, per-field & per-card copy buttons, and graceful error handling
- **End-to-end validation** with Zod — the brief, every agent's output, and the
  n8n response all flow through the same schemas
- **Automatic retry with exponential backoff** on transient 429/503 errors
  (makes free-tier models actually usable)

---

## 🖼️ Screenshots

| Dashboard | Workflow Timeline | Results |
| --- | --- | --- |
| ![Dashboard](docs/screenshot-dashboard.png) | ![Timeline](docs/screenshot-timeline.png) | ![Results](docs/screenshot-results.png) |

*(Drop screenshots into `docs/` to populate.)*

---

## 🏗️ Architecture

See [`architecture.md`](architecture.md) for the full diagrams (Mermaid).

```
┌──────────────────────┐
│  Next.js Dashboard   │  ← form + animated timeline + 4 result cards
└──────────┬───────────┘
           │ POST /api/generate-campaign
           ▼
┌──────────────────────┐
│   API Route (Zod)    │  ← validates brief, picks mode
└──────────┬───────────┘
           │
   ┌───────┴────────┐
   ▼                ▼
n8n workflow   Direct orchestrator   ← same 4 prompts, single source of truth
(showcase)     (fallback / Vercel)
   │                │
   ▼                ▼
   ┌─── OpenRouter / Gemini / OpenAI ───┐
   └────────────────────────────────────┘
```

**Key design call:** the four agent prompts live in **one shared module**
(`lib/agents/prompts.ts`). The in-app orchestrator imports them directly; the
n8n workflow embeds them verbatim (its JSON is generated from that same file).
So there's only one place to edit a prompt, and the two execution paths can
never drift.

---

## 🧠 The Agents

Each agent runs with a strict JSON output contract enforced by Zod.

| # | Agent | Input | Output |
| - | ----- | ----- | ------ |
| 1 | **Research**  | brief | `competitorAnalysis[]`, `campaignAngle`, `suggestedMessaging[]` |
| 2 | **Copywriting** | brief + research | `linkedin`, `twitter`, `instagram`, `email`, `cta`, `hashtags[]` |
| 3 | **Image Prompts** | brief + research + copy | `heroImage`, `instagramImage`, `productPhotography` |
| 4 | **QA** | everything | `toneConsistency`, `grammar`, `brandAlignment`, `missingInfo[]`, `score (1-10)`, `summary` |

The QA agent is instructed to be honest — it reserves 9-10 for genuinely
excellent work and flags concrete gaps. Real runs typically land 6-8.

---

## 🧰 Tech Stack

| Layer       | Choice                                          |
| ----------- | ----------------------------------------------- |
| Frontend    | **Next.js 16** (App Router) · React 19 · TypeScript |
| Styling     | **Tailwind v4** · shadcn/ui · framer-motion · lucide-react |
| Backend     | Next.js **API route handlers** (runtime: Node)  |
| Validation  | **Zod** (input + every agent output + n8n response) |
| AI          | **OpenRouter** (default) / **Gemini** / **OpenAI** |
| Workflow    | **n8n** (importable JSON in `workflow/`)        |
| Deployment  | **Vercel** (app) + **Render** (n8n)             |

---

## ⚡ Quick start

**1. Clone & install**

```bash
git clone <repo>
cd "BrandFlow AI"
npm install
```

**2. Add API keys**

```bash
cp .env.example .env.local
```

Edit `.env.local`. The fastest path: grab a free **OpenRouter** key at
https://openrouter.ai/keys and paste it as `OPENROUTER_API_KEY`. Leave
`N8N_WEBHOOK_URL` blank for now (the app will use direct mode).

**3. Run**

```bash
npm run dev
# open http://localhost:3000
```

Click **"Try an example"** and **Generate Campaign**. The timeline animates as
the 4 agents run; the cards fill with the result.

---

## 🔄 Using the n8n workflow

The full importable workflow is at [`workflow/brandflow-ai.n8n.json`](workflow/brandflow-ai.n8n.json).
See [`workflow/N8N_GUIDE.md`](workflow/N8N_GUIDE.md) for the one-click import
walkthrough (and a node-by-node reference if you'd rather build it manually).

Once n8n is running and the webhook URL is set in `.env.local`:

```bash
N8N_WEBHOOK_URL=http://localhost:5678/webhook/brandflow
```

The timeline badge changes from **"direct mode"** to **"n8n workflow"** —
proving the orchestration is happening externally. If n8n is unreachable, the
app silently falls back to direct mode (graceful degradation).

---

## 🚀 Deployment

Full guide in [`DEPLOYMENT.md`](DEPLOYMENT.md).

- **Next.js → Vercel** — one click after pushing to GitHub. Set env vars in
  Project Settings.
- **n8n → Render** — Docker image `n8nio/n8n` + a persistent disk + a Header
  Auth credential for OpenRouter.

> **Speed tip for Vercel:** Vercel Hobby caps functions at 60s. Free
> OpenRouter models can take ~55-60s for the 4-agent chain. For the live
> deploy, set `AI_PROVIDER=gemini` (gemini-2.5-flash runs the chain in ~30s).

---

## 📂 Repo layout

```
app/
  api/generate-campaign/route.ts   # dual-mode endpoint
  page.tsx                         # dashboard
components/
  CampaignForm · WorkflowTimeline · ResultCard · ResultsGrid · CopyButton
lib/
  agents/
    prompts.ts        ← single source of truth for the 4 prompts
    schemas.ts        ← Zod schemas (input + every agent output)
    orchestrator.ts   ← direct-mode runner with retry/backoff
  providers/
    types.ts · gemini.ts · openai.ts · openrouter.ts · index.ts
  n8n.ts              ← n8n forwarder + response normalizer
  use-campaign.ts     ← optimistic timeline state machine
  api.ts              ← single client-side data seam
  types.ts            ← shared domain types
workflow/
  brandflow-ai.n8n.json  ← ready-to-import workflow
  N8N_GUIDE.md
architecture.md · DEPLOYMENT.md
```

---

## 🌱 Future improvements

These were intentionally deferred to ship a clean MVP. Each is a natural next step:

- **SSE / live per-agent streaming** — replace the optimistic timeline with real
  per-agent status events from the server
- **Persistence** — save campaigns to Postgres so users can revisit / share runs
- **Image generation** — feed the Image Prompt Agent's output into DALL·E or
  Imagen so the prompts become actual visuals on the card
- **Per-agent provider routing** — e.g. Research on a smart model, Copy on a
  creative one — already trivial via the provider interface
- **Auth + multi-user** — Clerk / NextAuth, per-user campaign history
- **Eval harness** — score the QA agent's scores against human raters to tune
  prompts
- **Cost & latency tracking** in the UI badge

---

## 📜 License

MIT — built as a portfolio project. Use it, fork it, ship it.
