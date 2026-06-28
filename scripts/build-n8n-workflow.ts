/**
 * Generator for `workflow/brandflow-ai.n8n.json`.
 *
 * Run with: npx tsx scripts/build-n8n-workflow.ts
 *
 * Architecture (the why behind each design choice):
 *
 *   Webhook → [Build Research Req (Code)] → [Research LLM (HTTP)] → [Parse Research (Code)]
 *           → [Build Copy Req     (Code)] → [Copy LLM     (HTTP)] → [Parse Copy     (Code)]
 *           → [Build Image Req    (Code)] → [Image LLM    (HTTP)] → [Parse Image    (Code)]
 *           → [Build QA Req       (Code)] → [QA LLM       (HTTP)] → [Parse QA       (Code)]
 *           → [Build Result (Code)] → [Respond to Webhook]
 *
 * Each LLM call is preceded by a "Build … Req" Code node that constructs the
 * full OpenRouter request body as a plain JS object and puts it on
 * `$json.requestBody`. The HTTP node then sends it via `jsonBody = $json.requestBody`
 * — a parameter-style binding, not a template string.
 *
 * Why this structure (the bugs it dodges):
 *  - n8n's expression parser scans the ENTIRE template for `{{ ... }}` even
 *    inside string literals. Our Copy prompt contains the literal text
 *    `{{first_name}}` (a merge-tag instruction for the LLM), which n8n then
 *    tries to evaluate as JS → "invalid syntax". Code nodes don't have this
 *    issue: the prompt is just a JS string.
 *  - n8n's `jsonBody` template interpolation doesn't JSON-escape values, so
 *    raw newlines/quotes from prior agents broke the outer JSON. Building the
 *    body as a JS object in a Code node sidesteps all string-escaping.
 */
import {
  researchSystem,
  copySystem,
  imageSystem,
  qaSystem,
} from "../lib/agents/prompts";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const MODEL = "openai/gpt-oss-20b:free";

const lit = (s: string) => JSON.stringify(s);

/**
 * Generate the Code-node JS that assembles a request body for an agent.
 * `userBuilder` is a JS expression evaluating to the user-message string.
 */
function buildReqCode(system: string, userBuilder: string): string {
  return [
    `const requestBody = {`,
    `  model: ${lit(MODEL)},`,
    `  temperature: 0.7,`,
    `  max_tokens: 4000,`,
    `  response_format: { type: "json_object" },`,
    `  messages: [`,
    `    { role: "system", content: ${lit(system)} },`,
    `    { role: "user", content: ${userBuilder} },`,
    `  ],`,
    `};`,
    `return [{ json: { requestBody } }];`,
    "",
  ].join("\n");
}

// User-content builder expressions for each agent. These are pure JS evaluated
// inside the Build … Req Code node — so n8n template parsing never sees them.
const briefExpr =
  `"Brand name: " + $('Webhook').first().json.body.brandName + ` +
  `"\\nCampaign goal: " + $('Webhook').first().json.body.campaignGoal + ` +
  `"\\nTarget audience: " + $('Webhook').first().json.body.targetAudience + ` +
  `"\\nPlatform focus: " + $('Webhook').first().json.body.platform + ` +
  `"\\nTone of voice: " + $('Webhook').first().json.body.tone`;

const researchUserExpr = `"Brand brief:\\n" + ${briefExpr}`;

const copyUserExpr =
  `"Brand brief:\\n" + ${briefExpr} + ` +
  `"\\n\\nResearch Agent output:\\nCampaign angle: " + ` +
  `$('Parse Research').first().json.campaignAngle + ` +
  `"\\nSuggested messaging:\\n- " + ` +
  `$('Parse Research').first().json.suggestedMessaging.join("\\n- ") + ` +
  `"\\nCompetitor insights:\\n- " + ` +
  `$('Parse Research').first().json.competitorAnalysis.join("\\n- ")`;

const imageUserExpr =
  `"Brand brief:\\n" + ${briefExpr} + ` +
  `"\\n\\nCampaign angle: " + ` +
  `$('Parse Research').first().json.campaignAngle + ` +
  `"\\nInstagram caption (for visual context): " + ` +
  `$('Parse Copy').first().json.instagram`;

const qaUserExpr =
  `"Brand brief:\\n" + ${briefExpr} + ` +
  `"\\n\\n=== RESEARCH ===\\nCampaign angle: " + ` +
  `$('Parse Research').first().json.campaignAngle + ` +
  `"\\nCompetitor insights:\\n- " + ` +
  `$('Parse Research').first().json.competitorAnalysis.join("\\n- ") + ` +
  `"\\nSuggested messaging:\\n- " + ` +
  `$('Parse Research').first().json.suggestedMessaging.join("\\n- ") + ` +
  `"\\n\\n=== COPY ===\\nLinkedIn: " + $('Parse Copy').first().json.linkedin + ` +
  `"\\nTwitter: " + $('Parse Copy').first().json.twitter + ` +
  `"\\nInstagram: " + $('Parse Copy').first().json.instagram + ` +
  `"\\nEmail: " + $('Parse Copy').first().json.email + ` +
  `"\\nCTA: " + $('Parse Copy').first().json.cta + ` +
  `"\\nHashtags: " + $('Parse Copy').first().json.hashtags.join(" ") + ` +
  `"\\n\\n=== IMAGE PROMPTS ===\\nHero: " + $('Parse Image').first().json.heroImage + ` +
  `"\\nInstagram: " + $('Parse Image').first().json.instagramImage + ` +
  `"\\nProduct: " + $('Parse Image').first().json.productPhotography`;

// Parser for an LLM response. Falls back to message.reasoning because
// reasoning models (gpt-oss) sometimes put structured output there.
const parseCode = [
  `const msg = $input.first().json.choices && $input.first().json.choices[0] && $input.first().json.choices[0].message;`,
  `const raw = (msg && msg.content && msg.content.trim()) || (msg && msg.reasoning && msg.reasoning.trim()) || '';`,
  `if (!raw) {`,
  `  throw new Error('Empty model response. message=' + JSON.stringify(msg || {}).slice(0, 300));`,
  `}`,
  `const start = raw.indexOf('{');`,
  `const end = raw.lastIndexOf('}');`,
  `if (start === -1 || end === -1) {`,
  `  throw new Error('No JSON object in response. Got: ' + raw.slice(0, 300));`,
  `}`,
  `return [{ json: JSON.parse(raw.slice(start, end + 1)) }];`,
  "",
].join("\n");

const assembleCode =
  `return [{\n` +
  `  json: {\n` +
  `    research:     $('Parse Research').first().json,\n` +
  `    copy:         $('Parse Copy').first().json,\n` +
  `    imagePrompts: $('Parse Image').first().json,\n` +
  `    qa:           $('Parse QA').first().json,\n` +
  `  }\n` +
  `}];\n`;

const http = (name: string, x: number, y: number) => ({
  parameters: {
    method: "POST",
    url: "https://openrouter.ai/api/v1/chat/completions",
    authentication: "genericCredentialType",
    genericAuthType: "httpHeaderAuth",
    sendHeaders: true,
    headerParameters: {
      parameters: [{ name: "Content-Type", value: "application/json" }],
    },
    sendBody: true,
    contentType: "json",
    specifyBody: "json",
    // Body comes from the preceding "Build … Req" Code node. Simple reference,
    // no nested templates → no `{{first_name}}` collision.
    jsonBody: "={{ JSON.stringify($json.requestBody) }}",
    options: { timeout: 60000 },
  },
  name,
  type: "n8n-nodes-base.httpRequest",
  typeVersion: 4.2,
  position: [x, y],
});

const code = (name: string, x: number, y: number, jsCode: string) => ({
  parameters: { language: "javaScript", jsCode },
  name,
  type: "n8n-nodes-base.code",
  typeVersion: 2,
  position: [x, y],
});

let x = -1100;
const STEP = 220;
const next = () => (x += STEP);

const nodes = [
  {
    parameters: {
      httpMethod: "POST",
      path: "brandflow",
      responseMode: "responseNode",
      options: {},
    },
    name: "Webhook",
    type: "n8n-nodes-base.webhook",
    typeVersion: 2,
    position: [x, 0],
    webhookId: "brandflow-webhook",
  },
  code("Build Research Req", next(), 0, buildReqCode(researchSystem, researchUserExpr)),
  http("Research LLM", next(), 0),
  code("Parse Research", next(), 0, parseCode),
  code("Build Copy Req", next(), 0, buildReqCode(copySystem, copyUserExpr)),
  http("Copy LLM", next(), 0),
  code("Parse Copy", next(), 0, parseCode),
  code("Build Image Req", next(), 0, buildReqCode(imageSystem, imageUserExpr)),
  http("Image LLM", next(), 0),
  code("Parse Image", next(), 0, parseCode),
  code("Build QA Req", next(), 0, buildReqCode(qaSystem, qaUserExpr)),
  http("QA LLM", next(), 0),
  code("Parse QA", next(), 0, parseCode),
  code("Build Result", next(), 0, assembleCode),
  {
    parameters: { respondWith: "json", responseBody: "={{ $json }}" },
    name: "Respond to Webhook",
    type: "n8n-nodes-base.respondToWebhook",
    typeVersion: 1,
    position: [next(), 0],
  },
];

const order = [
  "Webhook",
  "Build Research Req", "Research LLM", "Parse Research",
  "Build Copy Req",     "Copy LLM",     "Parse Copy",
  "Build Image Req",    "Image LLM",    "Parse Image",
  "Build QA Req",       "QA LLM",       "Parse QA",
  "Build Result",
  "Respond to Webhook",
];
const connections: Record<string, unknown> = {};
for (let i = 0; i < order.length - 1; i++) {
  connections[order[i]] = {
    main: [[{ node: order[i + 1], type: "main", index: 0 }]],
  };
}

const wf = {
  name: "BrandFlow AI — Marketing Squad",
  nodes,
  connections,
  active: false,
  settings: { executionOrder: "v1" },
  meta: { instanceId: "brandflow-ai" },
  pinData: {},
};

const out = resolve("workflow/brandflow-ai.n8n.json");
writeFileSync(out, JSON.stringify(wf, null, 2));
console.log("✓ wrote", out);
console.log("  nodes:", nodes.length, "| structure: 1 webhook + 4×(build,LLM,parse) + assemble + respond");
