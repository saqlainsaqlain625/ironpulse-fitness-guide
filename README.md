# Ironpulse Fitness Guide

Build a clean, modern single-page web application for "IronPulse Fitness Gym" AI Assistant in a single shot (no multi-page routing, no backend database, no Supabase).

Design & Layout:

- Dark fitness theme (charcoal background #0F172A, energetic orange/amber accents #F97316, clean card UI).

- Top header with "IronPulse Fitness Gym" logo/title, a small settings gear/input bar at the top where I can paste and save my n8n Production Webhook URL in localStorage, and a "Clear Chat" button.

- Hero quick-action chips above the chat box that auto-send messages on click:

  1. "Timings & Packages"

  2. "Check Membership (M-101)"

  3. "Book Free Trial"

  4. "Deadlift Technique"

- Main Chat Interface: Scrollable message area (user bubbles on right, AI assistant markdown-formatted bubbles on left with typing/loading indicator) and a bottom message input bar with Send button and Enter-to-send support.

n8n Webhook Integration Logic (CRITICAL):

- My complete AI Agent backend is already built in n8n. Do NOT mock responses—connect directly to the saved n8n Webhook URL via HTTP POST.

- Generate and persist a unique `sessionId` in localStorage per browser session.

- On every user message, send a POST request (`Content-Type: application/json`) to the Webhook URL with exact JSON body:

  { "message": "<user_text>", "sessionId": "<session_id>" }

- Parse the JSON response from n8n expecting `{ "reply": "<agent_response>" }` and render `data.reply` cleanly in the chat bubble (with graceful error toast/message if the Webhook URL is missing or unreachable).

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ironpulse-fitness-guide.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/04e58004-8ae5-485c-afdb-9dba2486dbc0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
