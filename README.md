<div align="center">

# SamKash

**Create, organize, and reuse your AI work.**

A structured AI productivity workspace: workspaces, persistent streaming chats, a reusable prompt library, credit-based usage and Stripe subscriptions.

[Live demo](#live-demo) · [Features](#features) · [Architecture](#architecture) · [Getting started](#getting-started) · [Stripe setup](#stripe-setup) · [Troubleshooting](#troubleshooting)

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_Storage-3ecf8e?logo=supabase&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-Subscriptions-635bff?logo=stripe&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

![SamKash landing page](docs/screenshots/01-landing-hero.png)

</div>

---

## Live demo

> 🔗 **Live Demo:** [https://sam-kash-neon.vercel.app](https://sam-kash-neon.vercel.app)

---

## Table of contents

- [About](#about)
- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Stripe setup](#stripe-setup)
- [Credits and plans](#credits-and-plans)
- [Scripts](#scripts)
- [Testing](#testing)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [License](#license)

---

## About

SamKash is not just another chat app. It is a structured productivity environment for working with AI: you group your work into **workspaces**, keep every conversation **saved**, and store the prompts you use often in a **Prompt Library** you can insert straight into a chat.

Usage is measured in **message credits**. Every account starts on a Free plan, and paid plans are created and priced in Stripe, so you can add or change plans without touching the code.

---

## Features

### Accounts

- Email + password sign-up and login, plus **Continue with Google**.
- Forgot password and reset password flow.
- Protected routes: signed-out visitors are redirected to the login page and signed-in users are kept out of the auth pages.
- Light and dark theme.

### Workspaces and chats

- Create, rename and delete workspaces.
- Create chats inside a workspace; rename, **pin** and delete them.
- Search chats and filter them (All / Pinned / Recent), grouped by date.
- Every message is stored, so you can leave and continue a conversation later.

### AI chat

- Streaming responses from Groq (`openai/gpt-oss-20b`).
- Markdown rendering with tables and syntax-highlighted code blocks.
- A collapsible **thinking** block that shows the model's reasoning.
- An **AG-UI events** panel that shows the live event stream of each run.
- **File attachments:** attach up to 5 files per message. PDF, DOCX, TXT and MD files are read as text, and images (PNG, JPEG, WebP) are looked at by a vision model. Files show as chips inside the input box and stay visible in the chat history. The AI can answer follow-up questions about earlier files in the same chat.
- **Voice input:** a mic button in the input bar turns speech into text (browser speech recognition, `en-IN`). While you speak, a timer and a moving waveform replace the left buttons. The text goes into the input box and is never sent automatically. It is hidden in browsers that do not support it, such as Firefox.
- A `save_prompt` tool: the AI can propose saving a prompt, and nothing is saved until you approve it on a card.
- If a run fails before producing an answer, the unanswered message is removed and the credit is refunded.

### Prompt Library

- Create, edit, delete and favorite prompts.
- Categories: `GENERAL`, `Coding`, `Writing`, `Marketing`, `Productivity`.
- A prompt can belong to all workspaces or to one workspace.
- Insert a saved prompt into a chat with the prompt picker.
- Search, category filter and Favorites filter.

### Billing

- Plans are read live from Stripe (cached for 60 seconds).
- Upgrade or downgrade between plans in place, without a second checkout.
- Cancel and resume a subscription.
- Credits meter in the sidebar and in Settings.
- A webhook keeps the database in sync with Stripe.

### Settings

- Edit your name and profile photo (JPG, PNG or WebP, up to 2 MB).
- Billing tab with the current plan, credits, available plans and the cancel / resume controls.

---

## Screenshots

### Landing and sign-up

![Landing page](docs/screenshots/01-landing-hero.png)

![Create account](docs/screenshots/02-auth-signup.png)

### Dashboard and workspaces

![Dashboard home](docs/screenshots/03-dashboard-home.png)

![Create workspace dialog](docs/screenshots/04-create-workspace-dialog.png)

![Workspace chat list](docs/screenshots/05-workspace-chat-list.png)

### AI chat

![Chat empty state](docs/screenshots/06-chat-empty-state.png)

![Markdown table in a chat answer](docs/screenshots/07-chat-markdown-table.png)

![Code block and AG-UI events panel](docs/screenshots/08-chat-code-block-and-ag-ui-events.png)

### Prompt Library

![Prompts library](docs/screenshots/09-prompts-library.png)

![Create prompt dialog](docs/screenshots/10-create-prompt-dialog.png)

### Settings and billing

![Profile settings](docs/screenshots/11-settings-profile.png)

![Billing and plans](docs/screenshots/12-settings-billing-plans.png)

---

## Tech stack

| Area                 | Technology                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------- |
| Framework            | Next.js 16 (App Router, Turbopack, `cacheComponents`, React Compiler)                    |
| UI                   | React 19, Tailwind CSS v4, shadcn/ui (Base UI), lucide-react, sonner, next-themes        |
| Forms and validation | react-hook-form, Zod                                                                     |
| Auth and storage     | Supabase (`@supabase/ssr`, Auth with email and Google, Storage for avatars)              |
| Database             | PostgreSQL (Supabase) with Drizzle ORM and drizzle-kit                                   |
| AI                   | Groq chat completions, AG-UI protocol (`@ag-ui/client`, `@ag-ui/core`, `@ag-ui/encoder`) |
| Payments             | Stripe Subscriptions, Checkout and webhooks                                              |
| Markdown             | react-markdown, remark-gfm, react-syntax-highlighter                                     |
| Testing              | Jest 30, Testing Library                                                                 |

---

## Architecture

### System overview

```mermaid
flowchart LR
    User([User's browser])

    subgraph Vercel["Next.js app (App Router)"]
        Proxy["proxy.ts<br/>session refresh + route protection"]
        Pages["Pages and Server Components"]
        Actions["Server Actions<br/>workspaces, chats, prompts,<br/>profile, billing"]
        ChatAPI["POST /api/chat<br/>(AG-UI over SSE)"]
        Hook["POST /api/stripe/webhook"]
    end

    Supabase[("Supabase<br/>Auth + Storage")]
    DB[("PostgreSQL<br/>via Drizzle ORM")]
    Groq["Groq API"]
    Stripe["Stripe"]

    User --> Proxy --> Pages
    User --> Actions
    User --> ChatAPI
    Pages --> DB
    Actions --> DB
    Proxy --> Supabase
    Pages --> Supabase
    ChatAPI --> DB
    ChatAPI --> Groq
    Actions --> Stripe
    Stripe -- "subscription events" --> Hook
    Hook --> DB
    Hook --> Stripe
```

### Chat flow (AG-UI)

The browser sends a run to `/api/chat`. The route checks the user, takes one credit, saves the user message, streams the model answer back as AG-UI events, and saves the final answer.

```mermaid
sequenceDiagram
    participant B as Browser (chat UI)
    participant R as /api/chat
    participant D as Database
    participant G as Groq

    B->>R: RunAgentInput (threadId = chatId, messages, tools)
    R->>R: Validate input and check the user owns the chat
    R->>D: Consume 1 credit (fails if none are left)
    R->>D: Save the user message
    R->>G: Streaming chat completion
    R-->>B: RUN_STARTED
    loop while the model streams
        G-->>R: reasoning / text / tool-call chunks
        R-->>B: REASONING_* / TEXT_MESSAGE_* / TOOL_CALL_* events
    end
    R->>D: Save the assistant message
    R-->>B: RUN_FINISHED

    Note over R,D: If the run fails before any answer,<br/>the saved question is removed and the credit is refunded
```

### Billing and webhook flow

```mermaid
flowchart TD
    A[User opens Settings > Billing] --> B["getStripePlans()<br/>Stripe Prices + Products"]
    B --> C{Paid subscription<br/>already exists?}
    C -- No --> D["Stripe Checkout<br/>(subscription mode)"]
    C -- Yes --> E["Update the same Stripe<br/>subscription in place"]
    D --> F[Redirect back to Billing]
    E --> G[Sync subscription to the database]
    F --> G

    H["Stripe webhook<br/>customer.subscription.created / updated / deleted"] --> I[Verify signature]
    I --> J["Fetch the latest subscription from Stripe"]
    J --> K{Status}
    K -- "active / trialing / past_due" --> G
    K -- "canceled / unpaid / incomplete_expired" --> L["Reset account to Free"]
    G --> M["subscriptions table<br/>plan, credits, period end"]
    L --> M
```

### Cancel and resume

```mermaid
stateDiagram-v2
    [*] --> Free
    Free --> Paid: Checkout (subscribe)
    Paid --> Paid: Upgrade or downgrade (same subscription)
    Paid --> PendingCancel: Cancel subscription
    PendingCancel --> Paid: Resume subscription
    PendingCancel --> Paid: Upgrade (restart, no new checkout)
    PendingCancel --> Free: Billing period ends (webhook)
    note right of PendingCancel
        Stripe keeps the subscription until the period ends.
        The app already shows the Free plan and Free credits.
        Credits already used are kept.
    end note
```

### Database schema

```mermaid
erDiagram
    profiles ||--o{ workspaces : owns
    profiles ||--o{ subscriptions : has
    profiles ||--o{ prompts : writes
    workspaces ||--o{ chats : contains
    workspaces ||--o{ prompts : "scopes (optional)"
    chats ||--o{ messages : contains

    profiles {
        uuid id PK
        text full_name
        text avatar_url
        timestamp updated_at
    }
    workspaces {
        uuid id PK
        text name
        uuid profile_id FK
        timestamp created_at
    }
    chats {
        uuid id PK
        text title
        uuid workspace_id FK
        boolean is_pinned
        timestamp created_at
    }
    messages {
        uuid id PK
        uuid chat_id FK
        enum role "user or assistant"
        text content
        jsonb attachments "file names and extracted text (optional)"
        timestamp created_at
    }
    subscriptions {
        uuid id PK
        uuid profile_id FK
        text play_type "plan type (column name as in the schema)"
        text stripe_customer_id
        text stripe_subscription_id
        text status
        int credits_allowed
        int credits_used
        timestamp current_period_end
    }
    prompts {
        uuid id PK
        uuid profile_id FK
        uuid workspace_id FK "optional"
        text title
        text content
        text category
        boolean is_favorite
        timestamp created_at
    }
```

---

## Project structure

```text
.
├── docs/screenshots/            # README screenshots
├── drizzle/                     # SQL migrations
├── public/brand/                # Logo assets
├── scripts/
│   └── check-stripe-plans.mjs   # Checks that your Stripe plans are set up correctly
└── src/
    ├── app/
    │   ├── (landing)/           # Landing page
    │   ├── (dashboard)/dashboard/
    │   │   ├── page.tsx         # Dashboard home
    │   │   ├── chat/[chatId]/   # Chat screen (AG-UI client)
    │   │   ├── prompts/         # Prompt Library
    │   │   └── settings/        # Profile and Billing
    │   ├── auth/                # login, signup, forgot / reset password, OAuth callback
    │   └── api/
    │       ├── chat/route.ts            # Streaming chat endpoint (AG-UI over SSE)
    │       ├── chat/attachments/route.ts # Reads uploaded PDF, DOCX, TXT and MD files
    │       └── stripe/webhook/route.ts  # Stripe webhook endpoint
    ├── components/
    │   ├── shared/              # auth, brand and dashboard building blocks
    │   └── ui/                  # shadcn/ui components
    ├── constants/               # Project name, avatar rules, prompt categories, plan order
    ├── lib/
    │   ├── actions/             # Server Actions (workspaces, chats, prompts, user, stripe)
    │   ├── agui/                # Groq stream reader and the save_prompt tool
    │   ├── attachments.ts       # Attachment limits and shared types
    │   ├── extract-document.ts  # Text extraction for PDF, DOCX, TXT, MD
    │   ├── db/                  # Drizzle client and schema
    │   ├── stripe/              # Stripe client, plans, sync logic, webhook handlers
    │   ├── subscription/        # Credit logic
    │   ├── supabase/            # Browser and server Supabase clients
    │   └── validation/          # Zod schemas
    └── proxy.ts                 # Session refresh and route protection
```

---

## Getting started

### Prerequisites

- Node.js 20.9 or newer (the project was tested on Node 22) and npm
- A [Supabase](https://supabase.com) project
- A [Groq](https://console.groq.com) API key
- A [Stripe](https://stripe.com) account (test mode is fine)
- The [Stripe CLI](https://docs.stripe.com/stripe-cli) for testing webhooks locally

### 1. Clone and install

```bash
git clone https://github.com/Saniya2229/SamKash.git
cd SamKash
npm install
```

### 2. Configure environment variables

Copy the example file and fill in your own values (see the [table below](#environment-variables)):

```bash
cp .env.example .env
```

On Windows PowerShell use `Copy-Item .env.example .env`.

> Never commit `.env`. Keep your Stripe secret key and Groq key private.

### 3. Set up Supabase

1. **Auth:** in _Authentication > Providers_ enable Email, and enable Google if you want "Continue with Google".
2. **Redirect URLs:** in _Authentication > URL Configuration_ add `http://localhost:3000/auth/callback` (and your production URL later).
3. **Storage:** create a **public** bucket named exactly `saas-workspace-avatars`. Profile photos are uploaded there and read through their public URL.
4. **Database connection:** copy the Postgres connection string into `DATABASE_URL`.

### 4. Create the database tables

```bash
npm run db:push
```

This pushes the schema in `src/lib/db/schema.ts` to your database. You can also use `npm run db:generate` to create migration files.

### 5. Set up Stripe

Follow [Stripe setup](#stripe-setup) below. The app still runs without it, but the Billing tab will have no plans to show.

### 6. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment variables

| Variable                               | Required | Description                                                                                                   |
| -------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                         | Yes      | Supabase Postgres connection string (used by Drizzle)                                                         |
| `NEXT_PUBLIC_SUPABASE_URL`             | Yes      | Your Supabase project URL                                                                                     |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes      | Supabase publishable (anon) key                                                                               |
| `NEXT_PUBLIC_APP_URL`                  | Yes      | Public URL of the app, used for Stripe redirects. Use `http://localhost:3000` locally                         |
| `GROQ_API_KEY`                         | Yes      | Groq API key for the AI chat                                                                                  |
| `GROQ_VISION_MODEL`                    | No       | Groq model used only when a message has images. Defaults to `qwen/qwen3.8-27b`                                |
| `STRIPE_SECRET_KEY`                    | Yes      | Stripe secret key (`sk_...`)                                                                                  |
| `STRIPE_WEBHOOK_SECRET`                | Yes      | Webhook signing secret (`whsec_...`) from `stripe listen` locally, or from the Stripe dashboard in production |

---

## Stripe setup

Plans are not hard-coded. The app reads active recurring **Prices** and their **Products** from Stripe, so you control everything from the Stripe dashboard.

### 1. Create the products

For each paid plan create a Product with a recurring monthly Price, then add these **metadata** keys on the **Product**:

| Metadata key      | Example | Meaning                                                            |
| ----------------- | ------- | ------------------------------------------------------------------ |
| `plan_type`       | `pro`   | Identifies the plan. Known values: `pro`, `pro_plus`, `enterprise` |
| `credits_allowed` | `400`   | Message credits per billing period                                 |

Rules to remember:

- Every plan needs its **own** `plan_type`. Two products with the same value will confuse the "Current" and "Active" markers.
- Use exact values such as `pro_plus` (no spaces or `+`).
- If `credits_allowed` is missing, zero or invalid, the plan falls back to **100** credits.
- Plan data is cached for 60 seconds, so a dashboard change can take up to a minute to appear.

### 2. Check your setup

```bash
node --env-file=.env scripts/check-stripe-plans.mjs
```

The script is read-only. It lists every Stripe price as shown or hidden on the billing page and warns about duplicate `plan_type` values and other problems. It reads `STRIPE_SECRET_KEY` from `.env`.

### 3. Webhook (local development)

```bash
stripe listen --events customer.subscription.created,customer.subscription.updated,customer.subscription.deleted --forward-to localhost:3000/api/stripe/webhook
```

Copy the `whsec_...` value it prints into `STRIPE_WEBHOOK_SECRET` and restart the dev server.

### 4. Webhook (production)

In the Stripe dashboard add an endpoint `https://<your-domain>/api/stripe/webhook` and select these events:

- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Put the endpoint's signing secret in `STRIPE_WEBHOOK_SECRET`.

---

## File attachments

| Rule                                   | Value                                                                         |
| -------------------------------------- | ----------------------------------------------------------------------------- |
| Files per message                      | up to 5 (up to 3 images)                                                      |
| Document types                         | PDF, DOCX, TXT, MD (not scanned PDFs, not old `.doc`)                         |
| Document size                          | up to 4 MB each (Vercel's request limit is about 4.5 MB)                      |
| Text kept per document                 | first 8,000 characters                                                        |
| File text sent to the AI per request   | up to 10,000 characters (newest files first)                                  |
| Earlier chat messages sent per request | newest ones up to 12,000 characters                                           |
| Images                                 | PNG, JPEG or WebP. They are shrunk in the browser first, so large photos work |

How it works: documents are uploaded to `/api/chat/attachments`, which returns their text. The text is saved with the message so follow-up questions still work. Images are sent only with the message they belong to and are not stored, only their names. A message with images uses the vision model (`GROQ_VISION_MODEL`); other messages use `openai/gpt-oss-20b`. If Groq still answers "413 request too large", the server retries once with much less text, so a chat never gets stuck. File text is passed to the AI as data and the AI is told not to follow instructions written inside files.

---

## Credits and plans

- Every account starts on the **Free** plan with **10** message credits.
- Each chat message uses **1** credit. When credits run out, sending is blocked until you upgrade.
- A failed run that produced no answer is refunded automatically.
- **Upgrade:** Stripe charges the prorated difference to the saved card. Credits already used stay counted.
- **Downgrade:** applies immediately and Stripe credits the unused time to the account. Credits already used stay counted.
- **Cancel:** the app moves you to Free straight away. Stripe keeps the subscription until the billing period ends, so you are not charged again. Unused paid time is not refunded.
- **Resume:** before the period ends, Resume (or choosing a plan) brings your paid plan back without a new checkout.
- Credits reset only for a new subscription or a new billing period, not when you change plan inside the same period.
- When the period ends, the webhook resets the account to Free.

---

## Scripts

| Command                 | What it does                    |
| ----------------------- | ------------------------------- |
| `npm run dev`           | Start the development server    |
| `npm run build`         | Create a production build       |
| `npm run start`         | Run the production build        |
| `npm run lint`          | Run ESLint                      |
| `npm test`              | Run the Jest tests              |
| `npm run test:watch`    | Run Jest in watch mode          |
| `npm run test:coverage` | Run Jest with a coverage report |
| `npm run db:generate`   | Generate Drizzle migrations     |
| `npm run db:push`       | Push the schema to the database |

---

## Testing

```bash
npm test
```

The unit tests cover credit handling, file text extraction, attachment validation, plan mapping, Stripe subscription status mapping, profile validation and the user and workspace actions.

---

## Deployment

The app is built for [Vercel](https://vercel.com):

1. Push the repository to GitHub and import it in Vercel.
2. Add all [environment variables](#environment-variables). Set `NEXT_PUBLIC_APP_URL` to your production URL.
3. Add your production URL to the Supabase redirect URLs (`https://<your-domain>/auth/callback`).
4. Create the production webhook endpoint in Stripe and copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
5. Deploy.

---

## Troubleshooting

| Problem                                       | Likely cause and fix                                                                                                                           |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Only one plan shows, or both say "Current"    | Product metadata is missing or duplicated. Run `node --env-file=.env scripts/check-stripe-plans.mjs` and fix `plan_type` and `credits_allowed` |
| Plan shows 100 credits instead of your number | `credits_allowed` is missing, zero or not a number on the Stripe Product                                                                       |
| `stripe` is not recognized (Windows)          | Install the Stripe CLI (for example with Scoop) and open a new terminal                                                                        |
| "You must specify events to forward"          | Add `--events ...` to `stripe listen` as shown above                                                                                           |
| Webhook returns 400                           | `STRIPE_WEBHOOK_SECRET` does not match the `stripe listen` session or the dashboard endpoint                                                   |
| Plan does not update after paying locally     | Make sure `stripe listen` is running. Without it, the database only updates through the in-app actions and the "Refresh plan status" button    |
| "No such customer" or "No such subscription"  | Stored Stripe ids are from another Stripe account or mode. The app now repairs this itself; refresh the Billing tab                            |
| Chat returns an authentication error          | `GROQ_API_KEY` is missing or invalid                                                                                                           |
| "This request is too large for the AI"        | Groq's free plan limits tokens per request. Use a shorter message or smaller file, or start a new chat                                         |
| Image questions fail                          | The vision model name may have changed on Groq. Set `GROQ_VISION_MODEL` to a vision model that your Groq account can use                       |
| "No readable text found" for a PDF            | The PDF is a scan (pictures of pages). Export it as a text PDF or attach it as images                                                          |
| Avatar upload fails                           | The bucket `saas-workspace-avatars` does not exist or is not public                                                                            |
| Google login redirects wrongly                | Add `<your-url>/auth/callback` to the Supabase redirect URLs and enable the Google provider                                                    |

---

## Roadmap

Planned or possible next steps:

- Stop and Regenerate buttons in the chat
- Downgrade at the end of the billing period (using Stripe subscription schedules)
- "Go to Dashboard" button in the landing header for signed-in users
- Confirmation dialog before deleting a prompt

---

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Saniya2229.
