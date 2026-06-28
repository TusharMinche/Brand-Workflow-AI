# BrandFlow AI — Architecture

Two equivalent diagrams. Mermaid renders on GitHub directly; export to
`architecture.png` from any Mermaid renderer (e.g. https://mermaid.live).

## System diagram

```mermaid
flowchart LR
    User([👤 User])

    subgraph Frontend["🎨 Next.js — Vercel"]
        UI["Dashboard<br/>CampaignForm · WorkflowTimeline · ResultsGrid"]
        Hook["useCampaign hook<br/>(optimistic timeline state machine)"]
        UI --> Hook
    end

    subgraph API["⚙️ API Route — /api/generate-campaign"]
        Validate["zod validate brief"]
        Switch{"N8N_WEBHOOK_URL<br/>set & reachable?"}
        Validate --> Switch
    end

    subgraph Orchestrators["🧠 Orchestration"]
        direction TB
        subgraph N8N["n8n workflow — Render"]
            W[Webhook] --> R1[Research LLM] --> R2[Parse]
            R2 --> C1[Copy LLM] --> C2[Parse]
            C2 --> I1[Image LLM] --> I2[Parse]
            I2 --> Q1[QA LLM] --> Q2[Parse]
            Q2 --> A[Build Result] --> RW[Respond]
        end
        subgraph Direct["Direct (in-app)<br/>fallback path"]
            DR[Research] --> DC[Copy] --> DI[Image] --> DQ[QA]
        end
    end

    LLM[("☁️ LLM Provider<br/>OpenRouter · Gemini · OpenAI")]

    User --> UI
    Hook -- "POST brief" --> Validate
    Switch -- yes --> N8N
    Switch -- "no / failed" --> Direct
    N8N -.calls.-> LLM
    Direct -.calls.-> LLM
    N8N -- CampaignResult --> Switch
    Direct -- CampaignResult --> Switch
    Switch -- "JSON + mode badge" --> Hook
```

## Agent collaboration

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant API as API Route
    participant R as Research Agent
    participant C as Copywriting Agent
    participant I as Image Prompt Agent
    participant Q as QA Agent

    U->>API: POST brief (brand, goal, audience, platform, tone)
    API->>R: brief
    R-->>API: { competitorAnalysis, campaignAngle, suggestedMessaging }
    API->>C: brief + research
    C-->>API: { linkedin, twitter, instagram, email, cta, hashtags }
    API->>I: brief + research + copy
    I-->>API: { heroImage, instagramImage, productPhotography }
    API->>Q: brief + everything
    Q-->>API: { toneConsistency, grammar, brandAlignment, score, summary }
    API-->>U: CampaignResult { research, copy, imagePrompts, qa }
```
