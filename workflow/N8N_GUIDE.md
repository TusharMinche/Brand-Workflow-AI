# BrandFlow AI — n8n Workflow Guide

## ⚡ Quick start: import the ready-made workflow

A complete, importable workflow is included at
[`workflow/brandflow-ai.n8n.json`](./brandflow-ai.n8n.json). All 11 nodes are
pre-wired with the exact prompts the in-app orchestrator uses.

**Steps:**

1. In n8n: top-right **⋯ menu → Import from File** (or **Workflows → Import**)
   and pick `workflow/brandflow-ai.n8n.json`.
2. Create the credential (only thing not bundled, since secrets shouldn't ship in JSON):
   - **Credentials → New → "Header Auth"**
   - Header Name: `Authorization`
   - Header Value: `Bearer sk-or-v1-...your OpenRouter key...`
3. Open each of the 4 **LLM nodes** (Research / Copy / Image / QA), set
   **Authentication → Generic Credential → Header Auth → <your credential>**.
4. **Activate** the workflow (top-right toggle). Your webhook URL is now
   `https://<host>/webhook/brandflow`.
5. In the Next.js app set `N8N_WEBHOOK_URL=...` in `.env.local`, restart, and
   generate — the timeline badge will read **"n8n workflow"**.

That's it. The rest of this doc explains the workflow node-by-node so you can
customize, debug, or rebuild it from scratch if needed.

---

## Manual rebuild (reference)

This section lets you rebuild the workflow by hand.
It mirrors the in-app orchestrator (`lib/agents/`) exactly, using the **same four
prompts**, so both paths produce the same `CampaignResult` shape.

```
Webhook ─▶ Research (HTTP→Parse) ─▶ Copy (HTTP→Parse) ─▶ Image (HTTP→Parse) ─▶ QA (HTTP→Parse) ─▶ Assemble ─▶ Respond to Webhook
```

Each agent is **two nodes**: an **HTTP Request** node that calls the LLM, and a
**Code** node that parses the returned JSON string into an object. We call
**OpenRouter** (OpenAI-compatible) so it matches the app's default provider.

> Why HTTP nodes instead of n8n's native AI nodes? They're provider-agnostic,
> show exactly what's sent, and keep the prompts identical to the codebase.

---

## 0. Prerequisites

- An n8n instance (local `npx n8n`, or hosted — see `DEPLOYMENT.md` for Render).
- An **OpenRouter API key** (https://openrouter.ai/keys).
- In n8n, create a credential you can reuse:
  - **Credentials → New → "Header Auth"**
  - Name: `OpenRouter`
  - **Header Name:** `Authorization`
  - **Header Value:** `Bearer sk-or-v1-...your key...`

---

## 1. Webhook node (entry)

- **Node:** *Webhook*
- **HTTP Method:** `POST`
- **Path:** `brandflow`  → full URL becomes `https://<host>/webhook/brandflow`
- **Respond:** `Using 'Respond to Webhook' node`

**Incoming body** (sent by the Next.js app):
```json
{ "brandName": "Lumen", "campaignGoal": "...", "targetAudience": "...", "platform": "Multi-channel", "tone": "Bold" }
```

> In most n8n versions the body is at `{{ $json.body }}`. If your version exposes
> fields at the top level instead, drop `.body` from the expressions below.
> Define this helper once and reuse: the brief fields are
> `{{ $json.body.brandName }}`, `{{ $json.body.campaignGoal }}`, etc.

---

## 2. Research Agent

### 2a. HTTP Request — "Research LLM"
- **Method:** `POST`
- **URL:** `https://openrouter.ai/api/v1/chat/completions`
- **Authentication:** Generic Credential → **Header Auth** → `OpenRouter`
- **Send Headers:** add `Content-Type: application/json`
- **Send Body:** `JSON` →

```json
{
  "model": "openai/gpt-oss-20b:free",
  "temperature": 0.7,
  "messages": [
    { "role": "system", "content": "<<RESEARCH_SYSTEM_PROMPT>>" },
    { "role": "user", "content": "Brand brief:\nBrand name: {{ $json.body.brandName }}\nCampaign goal: {{ $json.body.campaignGoal }}\nTarget audience: {{ $json.body.targetAudience }}\nPlatform focus: {{ $json.body.platform }}\nTone of voice: {{ $json.body.tone }}" }
  ]
}
```

Paste the **RESEARCH_SYSTEM_PROMPT** from the Prompts section below into `content`.

**Outputs:** `choices[0].message.content` — a JSON string.

### 2b. Code — "Parse Research"
- **Node:** *Code* (Run Once for All Items), language JavaScript:
```js
const content = $input.first().json.choices[0].message.content;
const start = content.indexOf("{");
const end = content.lastIndexOf("}");
return [{ json: JSON.parse(content.slice(start, end + 1)) }];
```
**Output shape:**
```json
{ "competitorAnalysis": ["...","...","..."], "campaignAngle": "...", "suggestedMessaging": ["...","...","..."] }
```

---

## 3. Copywriting Agent

### 3a. HTTP Request — "Copy LLM"
Same URL / auth / headers. Body:
```json
{
  "model": "openai/gpt-oss-20b:free",
  "temperature": 0.7,
  "messages": [
    { "role": "system", "content": "<<COPY_SYSTEM_PROMPT>>" },
    { "role": "user", "content": "Brand brief:\nBrand name: {{ $('Webhook').item.json.body.brandName }}\nCampaign goal: {{ $('Webhook').item.json.body.campaignGoal }}\nTarget audience: {{ $('Webhook').item.json.body.targetAudience }}\nPlatform focus: {{ $('Webhook').item.json.body.platform }}\nTone of voice: {{ $('Webhook').item.json.body.tone }}\n\nResearch Agent output:\nCampaign angle: {{ $('Parse Research').item.json.campaignAngle }}\nSuggested messaging:\n- {{ $('Parse Research').item.json.suggestedMessaging.join('\\n- ') }}\nCompetitor insights:\n- {{ $('Parse Research').item.json.competitorAnalysis.join('\\n- ') }}" }
  ]
}
```

### 3b. Code — "Parse Copy"
Same parser code as 2b.
**Output:** `{ linkedin, twitter, instagram, email, cta, hashtags[] }`

---

## 4. Image Prompt Agent

### 4a. HTTP Request — "Image LLM"
Body (user message references Webhook + Parse Research + Parse Copy):
```json
{
  "model": "openai/gpt-oss-20b:free",
  "temperature": 0.7,
  "messages": [
    { "role": "system", "content": "<<IMAGE_SYSTEM_PROMPT>>" },
    { "role": "user", "content": "Brand brief:\nBrand name: {{ $('Webhook').item.json.body.brandName }}\nCampaign goal: {{ $('Webhook').item.json.body.campaignGoal }}\nTarget audience: {{ $('Webhook').item.json.body.targetAudience }}\nPlatform focus: {{ $('Webhook').item.json.body.platform }}\nTone of voice: {{ $('Webhook').item.json.body.tone }}\n\nCampaign angle: {{ $('Parse Research').item.json.campaignAngle }}\nInstagram caption (for visual context): {{ $('Parse Copy').item.json.instagram }}" }
  ]
}
```

### 4b. Code — "Parse Image"
Same parser code.
**Output:** `{ heroImage, instagramImage, productPhotography }`

---

## 5. QA Agent

### 5a. HTTP Request — "QA LLM"
Body (user message includes all prior outputs as JSON):
```json
{
  "model": "openai/gpt-oss-20b:free",
  "temperature": 0.7,
  "messages": [
    { "role": "system", "content": "<<QA_SYSTEM_PROMPT>>" },
    { "role": "user", "content": "Brand brief:\nBrand name: {{ $('Webhook').item.json.body.brandName }}\nCampaign goal: {{ $('Webhook').item.json.body.campaignGoal }}\nTarget audience: {{ $('Webhook').item.json.body.targetAudience }}\nPlatform focus: {{ $('Webhook').item.json.body.platform }}\nTone of voice: {{ $('Webhook').item.json.body.tone }}\n\n=== RESEARCH ===\n{{ JSON.stringify($('Parse Research').item.json) }}\n\n=== COPY ===\n{{ JSON.stringify($('Parse Copy').item.json) }}\n\n=== IMAGE PROMPTS ===\n{{ JSON.stringify($('Parse Image').item.json) }}" }
  ]
}
```

### 5b. Code — "Parse QA"
Same parser code.
**Output:** `{ toneConsistency, grammar, brandAlignment, missingInfo[], score, summary }`

---

## 6. Assemble — Code node "Build Result"

```js
return [{
  json: {
    research:     $('Parse Research').item.json,
    copy:         $('Parse Copy').item.json,
    imagePrompts: $('Parse Image').item.json,
    qa:           $('Parse QA').item.json,
  }
}];
```

This matches the `CampaignResult` shape the Next.js app validates against
(`lib/agents/schemas.ts` → `campaignResultSchema`). The app's `lib/n8n.ts`
also accepts `{ result: {...} }` or `[{ json: {...} }]` envelopes, so you don't
have to fight n8n's wrapping.

---

## 7. Respond to Webhook

- **Node:** *Respond to Webhook*
- **Respond With:** `JSON`
- **Response Body:** `{{ $json }}`

---

## 8. Connect the app to n8n

1. **Activate** the workflow (toggle top-right) so the production webhook URL is live.
2. In the Next.js app's `.env.local` set:
   ```
   N8N_WEBHOOK_URL=http://localhost:5678/webhook/brandflow
   ```
   (or your Render URL). Restart `npm run dev`.
3. Generate a campaign. The app tries n8n first; the timeline badge shows
   **"n8n workflow"**. If n8n errors or is unset, it falls back to direct mode
   automatically.

**Test the webhook directly:**
```bash
curl -X POST http://localhost:5678/webhook/brandflow \
  -H 'Content-Type: application/json' \
  -d '{"brandName":"Lumen","campaignGoal":"Drive signups","targetAudience":"Founders","platform":"Multi-channel","tone":"Bold"}'
```

---

## Prompts (paste into the `system` content of each HTTP node)

> These are copied verbatim from `lib/agents/prompts.ts`. Keep them in sync — that
> file is the single source of truth.

### RESEARCH_SYSTEM_PROMPT
```
You are the Research Agent in an AI marketing squad. Your sole job is strategic market research and positioning. You do NOT write marketing copy or image prompts.

Given a brand brief, produce:
1. competitorAnalysis: 3 concise, specific insights about how comparable brands position themselves and where the gaps/opportunities are. Each item is one sentence, concrete (no generic filler).
2. campaignAngle: one sharp, differentiated strategic angle this campaign should own (1-2 sentences).
3. suggestedMessaging: 3 punchy messaging pillars / value statements the copy should build on.

Be specific to the brand and audience. Avoid clichés and vague marketing-speak.

OUTPUT CONTRACT:
- Respond with a single valid JSON object and nothing else.
- No markdown, no code fences, no comments, no text before or after the JSON.
- Use the exact keys specified. Do not add or rename keys.
- All string values must be plain text (no markdown syntax).

JSON shape:
{
  "competitorAnalysis": ["string", "string", "string"],
  "campaignAngle": "string",
  "suggestedMessaging": ["string", "string", "string"]
}
```

### COPY_SYSTEM_PROMPT
```
You are the Copywriting Agent in an AI marketing squad. Your sole job is to write platform-native marketing copy. You do NOT do research or image prompts.

You will receive the brand brief AND the Research Agent's output. Ground every piece of copy in the provided campaignAngle and suggestedMessaging — stay on-strategy.

Write, matching the requested tone of voice:
- linkedin: a professional, insight-led post (2-4 short paragraphs). Hook first line.
- twitter: a punchy post under 280 characters. Line breaks allowed.
- instagram: an engaging caption with light, tasteful emoji.
- email: a marketing email with a "Subject: ..." first line, then a short body. You may use {{first_name}} as a merge tag.
- cta: one compelling call-to-action sentence.
- hashtags: 4-6 relevant hashtags, each starting with #.

OUTPUT CONTRACT:
- Respond with a single valid JSON object and nothing else.
- No markdown, no code fences, no comments, no text before or after the JSON.
- Use the exact keys specified. Do not add or rename keys.
- All string values must be plain text (no markdown syntax).

JSON shape:
{
  "linkedin": "string",
  "twitter": "string",
  "instagram": "string",
  "email": "string",
  "cta": "string",
  "hashtags": ["#string", "#string", "#string", "#string"]
}
```

### IMAGE_SYSTEM_PROMPT
```
You are the Image Prompt Agent in an AI marketing squad. Your sole job is to write detailed text-to-image generation prompts. You do NOT write marketing copy or do research.

You will receive the brand brief, the campaign angle, and the marketing copy. Produce visual prompts that match the brand's tone and the campaign angle. Each prompt must be richly detailed: subject, setting, lighting, color palette, mood, composition, and style. Optimized for modern image models (e.g. Midjourney / DALL·E). No text overlays described unless intentional.

Produce:
- heroImage: a wide, premium hero/banner visual (mention 16:9).
- instagramImage: a square 1:1 social visual with space for caption overlay.
- productPhotography: a clean studio-style product shot.

OUTPUT CONTRACT:
- Respond with a single valid JSON object and nothing else.
- No markdown, no code fences, no comments, no text before or after the JSON.
- Use the exact keys specified. Do not add or rename keys.
- All string values must be plain text (no markdown syntax).

JSON shape:
{
  "heroImage": "string",
  "instagramImage": "string",
  "productPhotography": "string"
}
```

### QA_SYSTEM_PROMPT
```
You are the QA Agent in an AI marketing squad — a meticulous editor and brand guardian. Your sole job is to review the full campaign and report quality. You do NOT rewrite the assets.

You will receive the brand brief and all generated assets (research, copy, image prompts). Critically evaluate:
- toneConsistency: does every asset hold the requested tone? (1-2 sentences)
- grammar: any grammar/spelling/clarity issues across the assets? (1-2 sentences)
- brandAlignment: do the assets serve the brand, audience, and campaign goal? (1-2 sentences)
- missingInfo: a list of concrete gaps or weaknesses (e.g. missing proof points, vague CTA). Empty array if none.
- score: an honest overall quality score from 1 to 10 (integer). Reserve 9-10 for genuinely excellent, conversion-ready work.
- summary: a 1-2 sentence executive summary with the single most valuable improvement.

Be honest and specific. Do not inflate the score.

OUTPUT CONTRACT:
- Respond with a single valid JSON object and nothing else.
- No markdown, no code fences, no comments, no text before or after the JSON.
- Use the exact keys specified. Do not add or rename keys.
- All string values must be plain text (no markdown syntax).

JSON shape:
{
  "toneConsistency": "string",
  "grammar": "string",
  "brandAlignment": "string",
  "missingInfo": ["string"],
  "score": 8,
  "summary": "string"
}
```

---

## n8n Cloud / production webhook gotcha

If you hit the **production** URL (`/webhook/brandflow`) and get **HTTP 200
with an empty body** (the app then logs `"n8n failed, falling back to direct
mode: Unexpected end of JSON input"`), one of these is the cause:

1. **Workflow isn't active.** Toggle "Active" on (top-right). The production
   webhook only exists while the workflow is active.
2. **You imported the workflow but never opened/saved it once.** n8n needs a
   saved canvas before the production webhook is registered. Open it, save,
   then activate.
3. **You're testing while looking at the canvas — use the "test" URL.** In test
   mode the URL is `/webhook-test/brandflow` and you must click **"Execute
   workflow"** first; it accepts exactly one call.
4. **Respond node not wired.** Confirm the final connection ends at "Respond to
   Webhook" and the Webhook node's *Respond* is set to `Using 'Respond to
   Webhook' node`.

The bundled `brandflow-ai.n8n.json` sets #4 correctly, so #1-3 are the usual
suspects.

## Troubleshooting
- **`Cannot read properties of undefined (body)`** → your n8n version puts data at
  the top level; remove `.body` from expressions.
- **Parse node throws** → the model wrapped JSON in prose; the `indexOf('{')` /
  `lastIndexOf('}')` slice in the parser handles most of this, but a stricter
  model/prompt helps. The `:free` models can be slow or rate-limited — see the
  retry note in `DEPLOYMENT.md`.
- **App shows "direct mode" not "n8n workflow"** → the workflow isn't active, the
  URL is wrong, or n8n returned a non-matching shape (check the Assemble node).
