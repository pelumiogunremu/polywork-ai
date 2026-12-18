import { GigOpportunity, ReviewItem, Workspace } from "@/types/polywork";

export const INITIAL_WORKSPACES: Workspace[] = [
  {
    id: "ops",
    name: "Ops & Delivery",
    org: "NovaStack Digital",
    role: "Operations Lead",
    accent: "blue",
    monthlyValue: "$1,100 / mo",
    routineCadence: "Daily 9:15 AM Blocker Check · Fri 4:00 PM Reconciliation",
    connectedTools: ["Linear", "Slack", "Google Sheets", "Gmail"],
    sopRules: [
      "Evidence over claims: zero verbal updates counted as Done without ticket proof.",
      "Flag 5 exact defects: status mismatch, missing owner, untracked carryover, stale date, missing acceptance criteria.",
      "Escalate P0 blockers within 4h and P1 blockers within 24h.",
    ],
    learnedPatterns: [
      "You reject sprint reports missing ticket IDs and owner names.",
      "Friday 4 PM reconciliation always prioritizes 'In Review' items older than 48h.",
      "You prefer concise bulleted executive summaries with clear SLA tags.",
    ],
    sampleInput:
      "Team update from Slack: Backend team says the Paystack webhook fix (ENG-214) and onboarding API (ENG-219) are 100% done! However, Linear still shows ENG-214 in 'In Review' with no assignee, and client demo is tomorrow at 10 AM.",
    agentPersona:
      "Strict Operations Reconciler. Cross-checks claims against evidence, enforces SLAs, and drafts crisp escalation or sign-off notes.",
  },
  {
    id: "instructor",
    name: "Technical Instructor",
    org: "DeltaTech Academy",
    role: "Lead Data Faculty",
    accent: "emerald",
    monthlyValue: "$850 / mo",
    routineCadence: "Tue/Thu Lab Grading · Sat Oral Defense Prep",
    connectedTools: ["JupyterHub", "Google Classroom", "Docs"],
    sopRules: [
      "Grade across 6 dimensions: Problem Understanding, Pseudocode, Mental Models, Implementation, Live Debugging, Oral Defense.",
      "Never award full marks for working code if the learner cannot explain assumptions or edge cases.",
      "Generate 2 targeted oral defense questions for every submission.",
    ],
    learnedPatterns: [
      "You flag generic AI-sounding markdown explanations for live defense.",
      "You always check for data-leakage and missing null-handling in Pandas labs.",
      "Feedback tone: encouraging, direct, and structured by rubric.",
    ],
    sampleInput:
      "Student submission (Lab 4 - Retail Churn): Code runs and outputs 94% accuracy using RandomForest, but student trained on the full dataset before train_test_split and wrote 'The model is accurate because the score is high' in the reasoning box.",
    agentPersona:
      "AI-Era Pedagogical Grader. Evaluates mental models over raw syntax, spots data leakage or copy-paste gaps, and writes oral defense prompts.",
  },
  {
    id: "auditor",
    name: "Conversion Auditor",
    org: "Independent Consulting",
    role: "CRO & UX Specialist",
    accent: "amber",
    monthlyValue: "$700 / mo",
    routineCadence: "Mon/Wed Prospect Audits · 48h Follow-Up Loop",
    connectedTools: ["Web Scraper", "GA4", "Paystack", "Mail"],
    sopRules: [
      "Audit every storefront across 5 pillars: 5-Sec Clarity, Info Architecture, Checkout Friction, Trust Signals, Mobile Speed.",
      "Output a 0-100 Conversion Scorecard and Top 3 Revenue Leaks.",
      "Draft a polite, high-value outreach message with 1 quick win.",
    ],
    learnedPatterns: [
      "You lead client pitches with a concrete revenue-leak fix, never generic flattery.",
      "WhatsApp-first checkout links convert better for Nigerian SMEs than 5-step forms.",
      "Keep cold outreach under 120 words.",
    ],
    sampleInput:
      "Audit request for KoraFresh Mart (korafresh.example): Hero headline says 'Welcome to our online store'. No prices shown until you register an account. Checkout requires 9 fields and has no WhatsApp order option or customer reviews.",
    agentPersona:
      "5-Pillar Conversion & Revenue Leak Analyst. Scores offers objectively and drafts concise, high-converting client briefs.",
  },
  {
    id: "pipeline",
    name: "Career & Gig Engine",
    org: "Personal Growth",
    role: "Pipeline & Continuity",
    accent: "violet",
    monthlyValue: "Pipeline Continuity",
    routineCadence: "Daily 8:00 AM Gig Radar · 48h Application Follow-Up",
    connectedTools: ["Gmail", "LinkedIn", "Upwork", "RemoteOK"],
    sopRules: [
      "Continuously match active skills from Ops, Teaching, and Auditing to new remote contracts.",
      "Draft tailored, metric-backed pitches referencing real outcomes (never generic templates).",
      "Trigger polite follow-up drafts 48h after unanswered proposals.",
    ],
    learnedPatterns: [
      "You prioritize async-friendly UTC+1 / CET / EST remote retainers.",
      "Best conversion comes from leading with a 2-sentence case study.",
      "Never let active pipeline drop below 3 warm opportunities.",
    ],
    sampleInput:
      "New gig alert: Remote Operations & AI Workflow Specialist needed (15 hrs/wk, $1,000/mo) for a SaaS startup scaling engineering sprints and SOP documentation across 3 time zones.",
    agentPersona:
      "Proactive Talent Agent. Protects income continuity by matching new gigs to active workspace skills and drafting high-signal pitches.",
  },
];

export const INITIAL_REVIEW_ITEMS: ReviewItem[] = [
  {
    id: "rev-1",
    workspaceId: "ops",
    title: "Weekly Sprint Reconciliation: 2 Status Mismatches Flagged",
    routineTrigger: "Fri 4:00 PM Reconciliation",
    priority: "P0",
    status: "pending",
    createdAt: "12 mins ago",
    confidence: 96,
    draftContent:
      "RECONCILIATION ALERT (NovaStack Sprint 14):\n- ENG-214 (Paystack Webhook Fix): Marked 'Done' in Slack, but Linear status is 'In Review' with NO assignee. Client demo is in < 24h.\n- ENG-219 (Onboarding API): Missing QA sign-off evidence.\n\nRecommended Action: Reject 'Done' claim, assign ENG-214 to Backend Lead with P0 4-hour SLA before tomorrow's 10 AM demo.",
    reasoning: {
      sopApplied: [
        "Evidence over claims: zero verbal updates counted as Done",
        "Flag status mismatch & missing owner",
        "Escalate P0 blockers within 4h",
      ],
      evidenceChecked: [
        "Slack #eng-standup thread",
        "Linear Sprint 14 board",
        "Calendar: Client Demo (Tomorrow 10:00 AM)",
      ],
      riskFlag: "Client-facing demo within 24 hours with unverified P0 ticket",
      timeSavedMins: 42,
    },
  },
  {
    id: "rev-2",
    workspaceId: "instructor",
    title: "Lab 4 Grading: Data Leakage Detected in Churn Model",
    routineTrigger: "Thu Lab Grading Batch",
    priority: "P1",
    status: "pending",
    createdAt: "28 mins ago",
    confidence: 94,
    draftContent:
      "GRADE: 64 / 100 (Hold for Oral Defense)\n\nBreakdown:\n- Implementation: 13/15 (Code executes cleanly)\n- Mental Models: 8/20 (Scaled & fit before train_test_split — severe data leakage)\n- Problem Reasoning: 7/20 (Equated raw accuracy with model quality on imbalanced churn data)\n\nOral Defense Prompts for Student:\n1. Why does fitting preprocessing before splitting invalidate your 94% accuracy?\n2. Which metric would you use instead of accuracy if only 6% of customers churn?",
    reasoning: {
      sopApplied: [
        "Grade across 6 AI-era dimensions",
        "Flag data-leakage & superficial explanations",
        "Generate 2 targeted oral defense questions",
      ],
      evidenceChecked: [
        "Notebook cell #7 (StandardScaler before split)",
        "Markdown reflection cell #11",
      ],
      riskFlag: "Working code masks fundamental ML mental-model gap",
      timeSavedMins: 35,
    },
  },
  {
    id: "rev-3",
    workspaceId: "auditor",
    title: "5-Pillar Storefront Audit: KoraFresh Mart (Score: 52/100)",
    routineTrigger: "Wed Prospect Audit",
    priority: "Standard",
    status: "pending",
    createdAt: "1 hr ago",
    confidence: 91,
    draftContent:
      "CONVERSION SCORECARD: 52 / 100\nTop 3 Revenue Leaks:\n1. 5-Sec Clarity (9/20): Headline 'Welcome to our online store' hides value prop.\n2. Checkout Friction (8/20): Account wall before viewing prices + 9-field form.\n3. Trust Signals (10/20): Zero social proof or delivery guarantees.\n\nDraft Outreach (<120 words):\nHi KoraFresh team — I ran a quick 5-pillar conversion audit on your store and spotted 3 fixes that typically lift mobile checkout completion by 20-35%, starting with removing the pre-price login wall and adding a 1-tap WhatsApp order fallback. Happy to share the 1-page breakdown!",
    reasoning: {
      sopApplied: [
        "Audit across 5 pillars (0-100 scorecard)",
        "Identify Top 3 Revenue Leaks",
        "Keep outreach under 120 words with concrete quick win",
      ],
      evidenceChecked: [
        "Landing page hero & pricing flow",
        "Mobile checkout form DOM",
      ],
      timeSavedMins: 55,
    },
  },
  {
    id: "rev-4",
    workspaceId: "pipeline",
    title: "48h Follow-Up + New Retainer Match Ready",
    routineTrigger: "Daily 8:00 AM Gig Radar",
    priority: "Standard",
    status: "pending",
    createdAt: "2 hrs ago",
    confidence: 89,
    draftContent:
      "FOLLOW-UP DRAFT (48h Unanswered):\nSubject: Quick follow-up — Async Ops & Sprint Governance\n\nHi Hiring Team, following up on my application for Operations Lead. In my current multi-sprint role, I cut schedule variance and instituted a live-system reconciliation engine across 16 apps. Happy to walk through a 5-minute Loom of my ops scorecard this week.",
    reasoning: {
      sopApplied: [
        "Trigger follow-up 48h after unanswered proposal",
        "Lead with concrete metric-backed outcome",
      ],
      evidenceChecked: [
        "Sent mail tracker (48h elapsed)",
        "Ops & Delivery workspace outcomes",
      ],
      timeSavedMins: 20,
    },
  },
];

export const INITIAL_GIGS: GigOpportunity[] = [
  {
    id: "gig-1",
    title: "Fractional Operations & Sprint Governance Lead",
    client: "PayBridge Africa (Remote)",
    location: "Remote · UTC+1 / CET",
    compensation: "$1,200 / mo (15 hrs/wk)",
    type: "Part-Time Retainer",
    matchedWorkspaceId: "ops",
    fitScore: 97,
    whyItFits:
      "Matches your Ops & Delivery SOPs: Linear sprint hygiene, P0/P1 blocker SLAs, and weekly live-system reconciliations.",
    skills: ["Linear", "Sprint Governance", "SOPs", "KPI Scorecards"],
    postedAgo: "3h ago",
  },
  {
    id: "gig-2",
    title: "AI-Era Python & Data Analytics Curriculum Reviewer",
    client: "SkillForge Cohort 6",
    location: "Remote · Async",
    compensation: "$900 / contract",
    type: "Contract",
    matchedWorkspaceId: "instructor",
    fitScore: 94,
    whyItFits:
      "Matches your Technical Instructor rubric: 6-dimension grading, mental-model checks, and oral defense design.",
    skills: ["Python", "Pandas", "Rubric Design", "Oral Defense"],
    postedAgo: "5h ago",
  },
  {
    id: "gig-3",
    title: "D2C Storefront & WhatsApp Funnel Audit (3 Brands)",
    client: "Lagos Commerce Collective",
    location: "Remote · Nigeria",
    compensation: "₦450,000 ($300) / sprint",
    type: "Freelance Sprint",
    matchedWorkspaceId: "auditor",
    fitScore: 91,
    whyItFits:
      "Matches your 5-Pillar Conversion Auditor workflow and Nigerian SME WhatsApp-checkout expertise.",
    skills: ["CRO Audit", "WhatsApp Commerce", "UX Friction", "Copywriting"],
    postedAgo: "1d ago",
  },
];
