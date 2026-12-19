# PolyWork AI — Multi-Agentic Workspace for Multi-Gig Talent

Isolated, approval-first AI desks for people juggling 4–5 gigs at once — zero cross-job leaks, live Orchestrator · MCP execution traces, Twitter/X-style action threads, and auto-built per-role CVs & portfolios.

- **Live Public Demo (zero login required):** https://polywork-ai.vercel.app/
- **Demo Video (≤ 2 min):** https://docs.google.com/videos/d/1qasB1wKv187IUSgXN4nZ-ZLJb2wimyGhKW9PuUnff7A/play?usp=sharing
- **In-App Pitch Deck:** Click the presentation icon on the Home header (or download `/polywork-ai-pitch-deck.pdf`)
- **Hackathon:** Kwara AI Summit 2.0 AI Hackathon (Dec 18–19, 2026 · Ilorin Innovation Hub) — **Track: Work**
- **Theme:** *"Agentic AI: Building Skills, Creating Wealth"*

---

## Key Features
- **Isolated Job Desks (`HTTP 409` Mix-Up Shield):** Each job (e.g. NovaStack Digital, BrightPath Advisory, DeltaTech Academy, Independent Client Gigs) has its own email identity, rules, red lines, and connected apps. Server-side guards block cross-job/email leaks before any write executes.
- **Daily Brief:** Scheduled sweep + offline call/meeting mic notes reconciling live app state into actionable tasks.
- **Pre-Approve Previews & Action Threads:** Inspect exact Email, Slack, Linear, and Paystack drafts before approving. Completed tasks auto-collapse and group by **Day · Week · Month · App**. Replies and file uploads sync back inside portal-mounted threads.
- **Routines, Memory & Next Work Flywheel:** To-Dos + Calendar sync mapped to specialist agents, deduplicated learned habits, global-market Verified Skills, and **Next Work** (`Matched`, per-role `CV`, per-role `Portfolio`, `Career` upskilling).
- **Interactive 5-Slide Pitch Deck Modal:** Opens right inside the platform (`1 Problem · 2 Solution · 3 Build · 4 Moat · 5 Roadmap`).
- **Chrome Side Panel Extension:** Located in [`chrome-extension/`](./chrome-extension).
- **Responsive Design:** Polished across desktop, tablet, and mobile phones with a custom PolyWork AI favicon/brand mark.

---

## Hackathon Rule Compliance

### 1. Solo Builder (One Person, One Project)
Built solely by **Pelumi Ogunremu** (`pelumiogunremu`) as a single-project submission for the Kwara AI Summit 2.0 AI Hackathon. *(Any mention of "team" in Slide 5 refers only to the future post-hackathon Alpha Testing roadmap starting Jan 2027.)*

### 2. Built with AI Agents (Audited & Human-Directed)
Full prompt, review, and bug-fix trail is documented in [`AGENT_BUILD_LOG.md`](./AGENT_BUILD_LOG.md).

- **Primary Orchestrator:** Antigravity with Gemini
- **Specialist Subagents Directed:**
  1. **Context & Prompt Engineer** — `ContextIsolationManifest`, XML prompt engine, anti-bleed verifier, frontend↔backend contract audit
  2. **Systems Architect** — 6-block workspace kernel, API routes (`/api/agent`, `/api/routines/run`, `/api/actions/dispatch`), deterministic offline fallback
  3. **Frontend Specialist** — Cool-Paper 3-zone responsive UI, Work Desks, Live MCP Activity stream, stateful app threads, zero-login demo entry, interactive Pitch Deck modal
  4. **Reliability & Predictability Auditor** — Independent read-only audit (**6.5/10 → 9.5/10** predictability score)
  5. **Slide Specialists** — 5 evidence-backed pitch deck specifications synced to real commits
- **Key Issues Caught & Fixed:**
  - Replaced dark jargon-heavy UI (`traceId`, `SOP-01`) with calm plain-English Cool-Paper design
  - Fixed Figma/design prompts drafting outbound emails by separating `actionKind: "execute" | "send"` (`737f4fc`, `a89133b`)
  - Fixed `detectLiveTarget()` regex turning `UI/UX`, `CI/CD`, `Q1/Q2` into GitHub 404s
  - Fixed React `setState`-in-render crash & duplicate step keys in live thread sync (`5a80fd9`, `67ea367`)
  - Fixed cross-workspace memory bleed race condition by locking mutations to explicit `workspaceId` (`a1130ed`, `717ed29`)
  - Added `AbortSignal.timeout()`, `extractJson()` fence stripping, `safeJson()`, cron timer cleanup, and removed sign-in wall for instant judge access (`0250ee6`)

### 3. Built During the Hackathon
All commits were created onsite during **Dec 18–19, 2026** (starting from `bed691a` *Initial commit from Create Next App* through 79+ timestamped commits on `main`).

### 4. Open-Source Libraries, Fonts & APIs Used

| Category | Package / Service | Purpose |
| :--- | :--- | :--- |
| Framework | `next` (`16.5.3`) | App Router, API routes, SSR/static generation |
| UI Runtime | `react` (`19.3.1`), `react-dom` (`19.3.1`) | Component rendering & portals |
| Icons | `lucide-react` (`^1.94.0`) | Crisp UI iconography |
| Styling | `tailwindcss` (`4.3.3`), `@tailwindcss/turbopack` (`4.3.3`) | Responsive Cool-Paper utility styling |
| Language & Lint | `typescript` (`^5`), `eslint` (`^10`), `eslint-config-next` (`16.5.3`) | Type safety & linting |
| Fonts | `Newsreader`, `Geist`, `Geist Mono` via `next/font/google` | Editorial serif + clean sans + mono typography |
| Hosting | Vercel | Public zero-login deployment (`polywork-ai.vercel.app`) |
| Optional APIs | OpenAI-compatible LLM endpoint, GitHub REST API, Slack/Webhook connectors | Optional server-side env-configured enhancements; **none required** — the deployed demo runs safely on its built-in deterministic rules engine & simulated MCP layer |

### 5. Sample Data & Security Only
- **100% anonymized sample data:** All workspaces (`NovaStack Digital`, `BrightPath Advisory`, `DeltaTech Academy`, `Independent Client Gigs`), emails (`alex@polywork.example`, `ops@novastack.example`), and teammate names are fictional.
- **Zero secrets in code:** No `.env*` files are tracked in git, and no API keys, tokens, or passwords appear anywhere in `src/`, `public/`, `chrome-extension/`, or documentation.

---

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app opens directly into the anonymized demo workspace — no login or API key required.

```bash
npm run build   # verifies TypeScript & builds all 10 routes
```
