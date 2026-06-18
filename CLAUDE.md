K-9 Collar AI Dashboard
What this project is
An AI-powered health monitoring dashboard for working dogs (police K-9, military, SAR). The conceptual product is a smart collar (like an Oura Ring for dogs) that captures continuous biometric data. This dashboard interprets that data using AI and surfaces actionable insights to handlers.
The collar itself is conceptual for the demo. The dashboard is real and built to demonstrate the architecture of a modern AI-native product.
Why this project exists
Built as a portfolio project to demonstrate AI-native product fluency to a high-growth startup recruiter. The deliverable is a working web app, not a pitch deck. The product idea is the vehicle. The real artifact is showing the workflow of using AI tools (Claude Code, Claude API, Perplexity) to ship a functional prototype in roughly 9 days.
Architecture
Standard React frontend that loads sample dog data files. When the user clicks "Analyze," the dashboard sends the data plus a structured system prompt to the Claude API. The Claude API is doing the work of a custom ML model: interpreting the dog's biometric data, computing scores, flagging anomalies, generating recommendations. The dashboard then renders the structured output cleanly.
sample data file (JSON)
        ↓
React dashboard
        ↓
Claude API (with system prompt baked from research)
        ↓
Structured analysis returned
        ↓
Dashboard renders scores, timeline, recommendations
There is no backend server in the prototype. API calls go directly from the React app to the Anthropic API. In production this would have a proper backend, but for the prototype it's fine.
Tech stack

Vite + React (JavaScript, not TypeScript)
Tailwind CSS v4 via @tailwindcss/vite plugin
Anthropic Claude API (claude-sonnet-4 or similar) for the AI analysis layer
No backend, no database, sample data is local JSON files

Folder structure
k9-collar-ai/
├── src/
│   ├── components/    (UI components)
│   └── lib/           (utility functions, Claude API helpers)
├── sample-data/       (JSON files, one per dog-day scenario)
├── docs/              (research, metric definitions, formulas)
├── prompts/           (the AI system prompts the dashboard sends to Claude)
├── CLAUDE.md
├── README.md
└── vite.config.js
Eight metrics the dashboard computes

Working Readiness Score (0-100) — primary headline metric, "is this dog ready to deploy today"
Recovery Status (Green/Yellow/Red) — fast traffic-light read of recovery state
Cumulative Load Score (0-100) — chronic load over last 7 days, overload early warning
Sleep Quality Score (0-100) — last night's sleep, foundation of recovery
Stress Index (0-100) — physiological stress experienced today
Hydration and Heat Risk (Green/Yellow/Red) — real-time safety, heat stroke is leading K-9 cause of death in active duty
Performance Trend (7-day directional indicator) — catches slow decline single-day scores miss
Anomaly Flag (binary plus context) — AI-spotted patterns that don't fit dog's normal

Each metric is computed by Claude based on the input data and the system prompt, not by frontend math.
Data shape
Each sample data file represents one full day for one dog. Four layers:

dog_profile — identity, breed, age, weight, role, and personal_baselines
timeseries — 2-minute-interval sensor readings (HR, HRV, temp, RR, motion)
events — discrete operational events (sleep, training, deployments, patrol)
daily_aggregates — pre-computed roll-ups (avg HR, max HR, total sleep, etc.)
history_context — last-7-days context needed for cumulative load and trend metrics

See docs/data-structure.md for the full spec when it's written.
Demo flow

Landing page — branded header
Dog selection — "Use sample dog: Rex" button or "Onboard new dog" form
Day selector — 4-7 days visible, color-coded by Working Readiness
Daily dashboard — eight metric scores at top, timeline graph, AI analysis paragraph, recommendations
Click between days to show contrast (rest day vs high-stress deployment day)
Click on an event in timeline to drill into HR/HRV trace around that moment

Working preferences

One Claude Code prompt at a time. Don't batch multiple unrelated changes into one prompt.
Ask for confirmation before destructive operations (deleting files, force-pushing git).
Default to simplicity. This is a prototype. No premature optimization, no over-engineering, no TypeScript, no state management libraries beyond useState/useContext.
Keep components small and focused. One component per file. Descriptive names.
Tailwind classes inline, no separate CSS files unless absolutely necessary.
When stuck on architecture or design choices, surface the question, don't guess.

Writing style for any user-facing text

No em dashes. Use periods or parentheses instead.
Casual professional voice, not corporate marketing.
Short, direct sentences. No filler.
For dashboard copy specifically: handler-friendly, not vet-jargon. The user is a cop, not a doctor.

Current build state

Project scaffolded
Folder structure in place
Tailwind configured and verified working
Dev server confirmed running on localhost:5173
No application code yet
No sample data files yet
No system prompt drafted yet
No formulas finalized yet

Next steps are to draft formulas, write the system prompt, generate sample data files, then build the UI.
Honest scope notes
The "AI model" in this prototype is the Claude API guided by a system prompt seeded with veterinary research. It is not a custom-trained ML model. Production version would fine-tune a model or build a proprietary dataset. This is the right architecture for a 9-day prototype and is also how most modern AI products actually work today.
Personal baselines for each dog are estimates derived from breed, weight, and age in the prototype. Real product would learn baselines over 1-2 weeks of wear time.
