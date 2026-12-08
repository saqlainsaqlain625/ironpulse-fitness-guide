# IronPulse Fitness Gym — Full-Stack AI Assistant

**Live Demo:** [https://saqlainsaqlain625.github.io/ironpulse-fitness-guide/](https://saqlainsaqlain625.github.io/ironpulse-fitness-guide/)

A full-stack agentic AI web application for **IronPulse Fitness Gym**, pairing a modern **React + TypeScript + Tailwind CSS** chat interface with an **n8n multi-tool AI agent backend**. Visitors and members can inquire about gym hours and membership plans via a RAG knowledge base, look up real-time membership status and assigned trainers, book free trial sessions with automated email confirmations, and get evidence-based workout and nutrition guidance.

---

## Architecture Overview

The application decouples presentation from AI orchestration over a stateless JSON REST webhook contract, maintaining multi-turn conversation memory per browser session on the backend.

```mermaid
flowchart LR
    subgraph Frontend["Frontend (React + TypeScript + Tailwind CSS)"]
        UI["Chat Interface & Quick-Action Chips"]
        LS["localStorage (Webhook URL & sessionId)"]
        UI <--> LS
    end

    subgraph Backend["Agentic AI Backend (n8n)"]
        WH["POST Webhook"]
        AG["IronPulse Gym Agent (OpenAI Chat Model)"]
        MEM["Sliding Window Memory (10 turns / sessionId)"]
        RES["Respond to Webhook ({ reply })"]

        WH --> AG --> RES
        MEM <--> AG

        subgraph Tools["Agent Tools"]
            RAG["gym_knowledge_base (In-Memory Vector Store + OpenAI Embeddings)"]
            MEM_TOOL["check_member_status (Google Sheets Read)"]
            BOOK["book_free_trial (Google Sheets Append)"]
            MAIL["send_confirmation_email (Gmail)"]
            WEB["web_fitness_search (Tavily Search)"]
        end

        AG --> RAG
        AG --> MEM_TOOL
        AG --> BOOK
        AG --> MAIL
        AG --> WEB
    end

    subgraph Ingestion["Knowledge Base Ingestion Pipeline"]
        FORM["Form Trigger (/ironpulse-knowledge-upload)"]
        LOAD["Default Data Loader (.pdf, .txt, .md, .docx)"]
        EMB["OpenAI Embeddings"]
        FORM --> LOAD --> EMB --> RAG
    end

    UI -- "POST { message, sessionId }" --> WH
    RES -- "200 OK { reply }" --> UI
```

---

## Key Features

### Frontend (`src/`)
- **Tech Stack**: React 19, TypeScript, Tailwind CSS v4, TanStack Start / TanStack Router, Vite, Radix UI / shadcn components, `lucide-react`, `sonner`, and `react-markdown` (`remark-gfm`).
- **Session-Aware Chat UI**: Generates and persists a unique `sessionId` (`crypto.randomUUID()`) in `localStorage` so the n8n agent preserves conversational context across turns. Clearing the chat rotates the `sessionId` for a fresh session.
- **Runtime Webhook Configuration**: Built-in header settings drawer lets you configure and save your n8n Production Webhook URL in `localStorage` with live connection status indicators and URL validation.
- **Quick-Action Chips**: One-click prompts for common gym workflows:
  - `Timings & Packages`
  - `Check Membership (M-101)`
  - `Book Free Trial`
  - `Deadlift Technique`
- **Rich Markdown Rendering & Resilience**: Renders tables, lists, bold highlights, and links returned by the agent, with typing animations and toast/inline error handling if the webhook is unreachable.

### Agentic AI Backend (`n8n-workflow/ironpulse-gym-agent.json`)
- **RAG Knowledge Base (`gym_knowledge_base`)**: Dedicated n8n Form Trigger (`/ironpulse-knowledge-upload`) ingests gym documents (`.pdf`, `.txt`, `.md`, `.docx`) into an in-memory vector store (`ironpulse_knowledge_base`) using OpenAI embeddings. The agent queries this store for timings, opening hours, monthly packages, pricing, address, facilities, and gym policies.
- **Member Status Lookup (`check_member_status`)**: Queries the `Members` tab in Google Sheets by `Member_ID` and returns the member's `Name`, membership `Status`, and assigned `Trainer`.
- **Automated Free-Trial Booking (`book_free_trial`)**: Executes a guided multi-step workflow:
  1. Collects visitor `Name`, `Phone`, `Email`, and `Preferred_Time` without fabricating missing values.
  2. Appends the booking record to the `Bookings` tab in Google Sheets.
  3. Retrieves the gym address and operating hours from the RAG knowledge base.
  4. Sends a formatted HTML confirmation email via Gmail and confirms completion in chat.
- **Automated Email Confirmations (`send_confirmation_email`)**: Dispatches trial booking confirmations (`Subject: "Your IronPulse Fitness free trial is confirmed"`) and user-requested summaries via Gmail OAuth2.
- **Web Fitness Search (`web_fitness_search`)**: Integrates Tavily search for general exercise technique, workout routines, and nutrition questions outside internal gym details.
- **Conversational Memory (`Simple Memory`)**: Maintains a 10-message sliding buffer window keyed by `body.sessionId`.

---

## REST Webhook Contract

Every message sent from the React frontend calls the configured n8n Production Webhook URL:

**Request**
```http
POST <YOUR_N8N_PRODUCTION_WEBHOOK_URL>
Content-Type: application/json

{
  "message": "Check Membership (M-101)",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Response**
```json
{
  "reply": "Hi Alex! Your IronPulse membership is currently **Active**, and your assigned trainer is **Coach Marcus**."
}
```

---

## Google Sheets Data Schema

Create a Google Spreadsheet (e.g., `Gym_Data`) with two tabs matching the column headers expected by the n8n workflow:

### 1. `Members` Sheet (Read by `check_member_status`)

| Column | Type | Description | Example |
| :--- | :--- | :--- | :--- |
| `Member_ID` | String | Unique member identifier used for exact lookup | `M-101` |
| `Name` | String | Member's full name | `Alex Rivera` |
| `Status` | String | Current membership status | `Active` |
| `Trainer` | String | Assigned personal trainer | `Coach Marcus` |

### 2. `Bookings` Sheet (Appended by `book_free_trial`)

| Column | Type | Description | Example |
| :--- | :--- | :--- | :--- |
| `Name` | String | Visitor's full name | `Jordan Lee` |
| `Phone` | String | Contact phone number | `+1 555-0194` |
| `Preferred_Time` | String | Requested free-trial date and time slot | `Saturday at 10:00 AM` |

---

## Project Structure

```text
ironpulse-fitness-guide/
├── .github/
│   └── workflows/
│       └── deploy.yml               # GitHub Actions CI/CD workflow for GitHub Pages
├── n8n-workflow/
│   └── ironpulse-gym-agent.json     # Exported n8n agentic AI workflow (RAG, Sheets, Gmail, Tavily)
├── public/
│   ├── favicon.ico
│   └── robots.txt
├── src/
│   ├── components/
│   │   └── ui/                      # Reusable Radix/shadcn UI primitives
│   ├── hooks/
│   │   └── use-mobile.tsx
│   ├── lib/
│   │   ├── error-capture.ts         # Error formatting utilities
│   │   ├── error-page.ts            # Fallback error page renderer
│   │   └── utils.ts                 # Tailwind class merge helper (cn)
│   ├── routes/
│   │   ├── __root.tsx               # Root layout route
│   │   └── index.tsx                # Index route wrapper
│   ├── test/
│   │   ├── app-routing.test.tsx     # Vitest route-matching test
│   │   └── setup.ts
│   ├── App.tsx                      # IronPulse AI Assistant chat interface & webhook client
│   ├── main.tsx                     # React SPA entry point
│   └── styles.css                   # Tailwind v4 design tokens & markdown styling
├── index.html                       # Static HTML shell for Vite & GitHub Pages
├── package.json
├── tsconfig.json
├── vite.config.ts                   # Vite build config (base: /ironpulse-fitness-guide/)
└── vitest.config.ts
```

---

## Local Setup

### Prerequisites
- **Node.js** `>= 18` (with `npm` or `bun`)
- An **n8n** instance (self-hosted or n8n Cloud)
- Connected credentials inside n8n for:
  - **OpenAI** (Chat Model & Embeddings)
  - **Google Sheets** (OAuth2)
  - **Gmail** (OAuth2)
  - **Tavily** (Web search)

### 1. Clone & Install Frontend Dependencies

```bash
git clone https://github.com/saqlainsaqlain625/ironpulse-fitness-guide.git
cd ironpulse-fitness-guide
npm install
```

### 2. Import & Configure the n8n Backend Workflow

1. Open your n8n dashboard and select **Import from File**.
2. Upload [`n8n-workflow/ironpulse-gym-agent.json`](n8n-workflow/ironpulse-gym-agent.json).
3. Bind your own credentials in n8n for the **OpenAI**, **Google Sheets**, **Gmail**, and **Tavily** nodes.
4. Point `check_member_status` and `book_free_trial` to your Google Spreadsheet containing the `Members` and `Bookings` tabs described above.
5. **Activate** the workflow.
6. Seed the RAG knowledge base by opening the **Upload Gym Document** Form Trigger URL (`/form/ironpulse-knowledge-upload`) and uploading your gym details document (timings, address, packages, rules).
7. Copy the **Production Webhook URL** from the `Webhook` node.

### 3. Start the Frontend Development Server

```bash
npm run dev
```

1. Open the local URL printed by Vite (typically `http://localhost:3000` or `http://localhost:5173`).
2. Click the **Settings (gear)** icon in the top-right header if the input bar is not already open.
3. Paste your n8n **Production Webhook URL** and click **Save**.
4. Click any quick-action chip or type a message to interact with the AI assistant.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite development server |
| `npm run build` | Build the production bundle |
| `npm run preview` | Preview the production build locally |
| `npm run test` | Run unit tests with Vitest |
| `npm run lint` | Lint the codebase with ESLint |
| `npm run format` | Format source files with Prettier |
