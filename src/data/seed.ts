import { GigOpportunity, ReviewItem, Workspace } from "@/types/polywork";

export const INITIAL_WORKSPACES: Workspace[] = [
  {
    id: "ops",
    name: "Ops & Engineering",
    org: "NovaStack Digital",
    role: "Operations & Eng Manager",
    workMode: "Manage",
    accountIdentity: "ops@novastack.example",
    accent: "blue",
    monthlyValue: "$1,100 / mo",
    routineCadence: "Daily 9:15 AM & 5:30 PM · Fri 4:00 PM Reconciliation",
    mandate: {
      outcomeX: "Autonomous delivery across teams with zero operational blind spots.",
      measuredByY: "100% verified weekly reports · <=5% handoff defects · >=95% 48h review triage",
    },
    people: {
      reportsTo: "Managing Director & Executive Director",
      collaboratesWith: ["Product Lead", "Engineering Lead", "Business Lead", "Talent Lead"],
    },
    connectedTools: ["Linear", "GitHub", "Work Webmail", "Slack", "Google Sheets", "Calendar", "Paystack"],
    gates: [
      {
        id: "gate-a",
        name: "Client Kickoff Gate",
        rule: "Deposit proof + signed scope + client assets must arrive before engineering starts.",
      },
      {
        id: "gate-b",
        name: "Sprint Readiness Gate",
        rule: "Approved spec + <=2-day tickets required before Monday kickoff.",
      },
    ],
    sopRules: [
      "Truth over claims: never count verbal chat updates as Done without live Linear/GitHub proof.",
      "Flag 5 exact defects: status mismatch, missing owner, untracked carryover, hardcoded formula, stale date.",
      "Escalate Urgent blockers within 4 hours and Important blockers within 24 hours.",
    ],
    neverDoRules: [
      "Never accept verbal 'Done' claims without live ticket or commit proof.",
      "Never allow staff to message external legal/HR advisors without a logged ops filter.",
      "Never mix data or metrics from any other job into NovaStack reports.",
    ],
    learnedPatterns: [
      "Reject sprint reports missing ticket IDs and owner names.",
      "Friday reconciliation always highlights 'In Review' tickets older than 48 hours.",
      "Keep executive summaries crisp and bulleted with clear owners.",
    ],
    routines: [
      {
        id: "ops-fri-recon",
        name: "Weekly Truth-vs-Claims Check",
        cadence: "Fridays · 4:00 PM",
        primitive: "truth_vs_claims",
        description: "Cross-check team chat claims against live Linear tickets and GitHub commits.",
        targetApp: "Linear + Work Webmail",
        recipient: "Engineering Lead & MD",
        sampleSignals: [
          "Slack #eng-standup: Backend team claims ENG-214 (Paystack Webhook) and ENG-219 (Onboarding API) are 100% done.",
          "Linear live board: ENG-214 is still 'In Review' with NO assignee (52 hours old); ENG-219 has no QA sign-off.",
          "Calendar: Client Demo scheduled for tomorrow at 10:00 AM.",
        ],
      },
      {
        id: "ops-gate-a",
        name: "Client Kickoff Gate Check",
        cadence: "Daily · 12:30 PM",
        primitive: "pre_flight_gate",
        description: "Verify deposit proof and assets before clearing a new client project into Monday sprint.",
        targetApp: "Work Webmail",
        recipient: "Business Lead",
        sampleSignals: [
          "Business Lead requests Monday engineering kickoff for RetailFlow Portal.",
          "Bank/Paystack tracker: 50% deposit invoice sent, payment still 'Pending'.",
          "Drive folder: Brand assets uploaded, staging server credentials missing.",
        ],
      },
    ],
    sampleInput:
      "Team update from Slack: Backend team says the Paystack webhook fix (ENG-214) and onboarding API (ENG-219) are 100% done! However, Linear still shows ENG-214 in 'In Review' with no assignee, and client demo is tomorrow at 10 AM.",
    agentPersona:
      "Strict Operations & Engineering Manager. Cross-checks claims against live evidence, enforces kickoff gates, and writes clear escalation notes.",
  },
  {
    id: "marketing",
    name: "Marketing & Growth",
    org: "BrightPath Advisory",
    role: "Marketing & Media Lead",
    workMode: "Manage",
    accountIdentity: "growth@brightpath.example",
    accent: "amber",
    monthlyValue: "$900 / mo",
    routineCadence: "Mon Pipeline Sync · Fri 3:00 PM Creative QA & Scorecard",
    mandate: {
      outcomeX: "Predictable qualified B2B pipeline and consistent brand authority via delegation.",
      measuredByY: "10+ qualified diagnostics/mo · >=80% proposals in 24h · 0 typos/stale handles",
    },
    people: {
      reportsTo: "MD / CEO & Commercial Partner",
      collaboratesWith: ["Creative Lead", "Marketing Assistant", "Outreach Intern"],
    },
    connectedTools: ["Buffer", "Master CRM Sheet", "Brand Webmail", "WhatsApp Business", "Calendar"],
    gates: [
      {
        id: "mkt-gate-a",
        name: "Lead Qualification Gate",
        rule: "Block unqualified small leads from booking 45-min senior partner calendars; enforce 72h booking notice.",
      },
      {
        id: "mkt-gate-b",
        name: "Pre-Publish Creative Gate",
        rule: "Block any graphic or copy with typos, wrong dates, or broken handles before Buffer scheduling.",
      },
    ],
    sopRules: [
      "Verify weekly team tallies against live Buffer exports, Master CRM, and Calendar bookings.",
      "Report each platform cleanly—never sum LinkedIn impressions and Instagram views into one fake total.",
      "Enforce 72-hour booking notice and 3-question brief before senior partner calls.",
    ],
    neverDoRules: [
      "Never sum metrics across different platforms (LinkedIn + Instagram).",
      "Never book unqualified leads onto senior partner 45-minute calendars.",
      "Never publish third-party or other-job figures in BrightPath reports.",
    ],
    learnedPatterns: [
      "Keep weekly scorecards tied directly to qualified calls and closed revenue.",
      "Flag missing UTM tags before any email brief or campaign goes live.",
      "Delegate routine flyer edits back to Creative Lead with exact 2-line notes.",
    ],
    routines: [
      {
        id: "mkt-fri-qa",
        name: "Friday Buffer & Metrics Audit",
        cadence: "Fridays · 3:00 PM",
        primitive: "truth_vs_claims",
        description: "Verify creative queue for typos/links and reconcile weekly metrics against live Buffer/CRM.",
        targetApp: "Buffer + Brand Webmail",
        recipient: "Creative Lead & MD",
        sampleSignals: [
          "Intern weekly report claims '14,200 total combined reach' by adding LinkedIn impressions + Instagram views together.",
          "Buffer queue for Monday 9 AM post has a typo in the event date ('Dec 29' instead of 'Dec 19') and missing UTM link.",
          "Calendar: 1 unvetted starter lead booked a 45-min MD diagnostic call with only 12 hours notice.",
        ],
      },
    ],
    sampleInput:
      "Weekly marketing update: Intern combined LinkedIn impressions and Instagram views into one '14,200 reach' number. Also, Monday's scheduled post has the wrong date and an unvetted starter lead booked the CEO's 45-minute calendar for tomorrow morning.",
    agentPersona:
      "Disciplined Marketing & Growth Lead. Protects senior calendars, catches creative/UTM errors before publish, and enforces clean per-platform reporting.",
  },
  {
    id: "instructor",
    name: "Data & ML Instructor",
    org: "DeltaTech Academy",
    role: "Lead Data Faculty",
    workMode: "Hybrid",
    accountIdentity: "faculty@deltatech.example",
    accent: "emerald",
    monthlyValue: "$850 / mo",
    routineCadence: "Daily 10 AM–2 PM Class · Evening Grading · Fri 3-Source Report",
    mandate: {
      outcomeX: "Measurable practical mastery, fair rubric grading, and zero-error weekly academic reports.",
      measuredByY: "100% labs graded <=24h · 0 leaked solutions · 0 math errors across 3-source reconciliation",
    },
    people: {
      reportsTo: "Programme Coordinator & Monitoring Team",
      collaboratesWith: ["17-Trainee Cohort", "Programme Admin"],
    },
    connectedTools: ["Google Classroom", "Google Sheets", "Email", "Calendar", "Jupyter / Colab", "Attendance Logs", "Feedback Forms"],
    gates: [
      {
        id: "inst-publish-gate",
        name: "Pre-Publish Classroom Gate",
        rule: "Verify zero model solutions attached, 11:00 PM deadline set, and 1 task per code cell.",
      },
    ],
    sopRules: [
      "Grade notebooks on mental models and reasoning—not just whether code executes.",
      "Check adjacent folders for misplaced files and prompt resubmission instead of an unfair automatic 0.",
      "Reconcile Grades, Feedback CSVs, and Attendance against the exact 17-trainee roster (excluding dummy accounts).",
    ],
    neverDoRules: [
      "Never upload model solution notebooks alongside student assignments.",
      "Never include test/dummy accounts in cohort averages.",
      "Never assign an automatic 0 for a wrong-file upload without prompting resubmission.",
    ],
    learnedPatterns: [
      "Flag untaught advanced syntax in beginner notebooks for a quick oral check.",
      "Keep Classroom feedback short, encouraging, and human-sounding.",
      "Always verify data-leakage and null-handling in Pandas/ML labs.",
    ],
    routines: [
      {
        id: "inst-lab-grade",
        name: "Evening Lab Grading & Exception Sweep",
        cadence: "Daily · 6:00 PM",
        primitive: "exception_loop",
        description: "Grade turned-in notebooks, catch data leakage or wrong-file uploads, and draft human feedback.",
        targetApp: "Google Classroom",
        recipient: "Trainee Cohort (TR-01 to TR-17)",
        sampleSignals: [
          "Trainee TR-04 submitted Lab 4: code runs with 94% accuracy, but scaled full dataset before train_test_split.",
          "Trainee TR-11 uploaded Day 3 notebook into the Day 4 folder by mistake.",
          "Roster export includes 'Academy_dummy' test account with 0% score.",
        ],
      },
    ],
    sampleInput:
      "Student submission (Lab 4 - Retail Churn): Code runs and outputs 94% accuracy using RandomForest, but student trained on the full dataset before train_test_split and wrote 'The model is accurate because the score is high'. Also TR-11 uploaded the wrong day's file.",
    agentPersona:
      "Supportive, sharp Data & ML Instructor. Tests real understanding over copy-pasted code, catches wrong-file edge cases fairly, and keeps cohort stats airtight.",
  },
  {
    id: "freelance",
    name: "Freelance Dev & Design",
    org: "Independent Client Gigs",
    role: "Full-Stack & UX Builder",
    workMode: "Execute",
    accountIdentity: "studio@talent.example",
    accent: "violet",
    monthlyValue: "$750 / mo",
    routineCadence: "Client Brief Scoping · PR & Deliverable Handoff · Scope Guard",
    mandate: {
      outcomeX: "Ship high-converting web builds & audits on time without unpaid scope creep.",
      measuredByY: "0 unbilled scope additions · <=24h client updates · 100% milestone sign-off",
    },
    people: {
      reportsTo: "Direct Freelance Clients",
      collaboratesWith: ["Client Founders", "Contract Designers"],
    },
    connectedTools: ["GitHub", "Figma", "WhatsApp Client Chat", "Paystack Invoices", "Email", "Calendar"],
    gates: [
      {
        id: "dev-scope-gate",
        name: "Scope-Creep Guard",
        rule: "Compare every new client request against the signed milestone before coding; quote add-ons politely.",
      },
    ],
    sopRules: [
      "Audit client requests against the original signed scope and flag extra features clearly.",
      "Keep client updates short, visual, and focused on business impact—no heavy tech jargon.",
      "Send a polite milestone invoice reminder as soon as staging approval is confirmed.",
    ],
    neverDoRules: [
      "Never build unapproved extra features for free without logging a mini change quote.",
      "Never expose another client's repo, brand name, or pricing.",
    ],
    learnedPatterns: [
      "Clients respond fastest when you give 2 clear options (keep in Phase 1 vs. quote as Phase 2).",
      "WhatsApp-first checkout fixes are the highest-value quick win for local SMEs.",
    ],
    routines: [
      {
        id: "dev-scope-check",
        name: "Client Request & Scope-Creep Guard",
        cadence: "On New Client Message",
        primitive: "scope_guard",
        description: "Compare incoming client WhatsApp/email request against signed scope and draft a polite reply + quote.",
        targetApp: "WhatsApp Client Chat + Paystack",
        recipient: "KoraFresh Founder",
        sampleSignals: [
          "Signed Phase 1 Scope ($400): 1-page storefront redesign + WhatsApp checkout button.",
          "Client WhatsApp message: 'Love the preview! Can we also add a full driver tracking mobile app and multi-vendor login before Friday launch at no extra cost?'",
        ],
      },
    ],
    sampleInput:
      "Client WhatsApp message for KoraFresh Mart: 'Love the landing page preview! Before Friday launch, can you also add a full rider tracking map and vendor dashboard into this same $400 milestone?'",
    agentPersona:
      "Calm, commercially sharp Freelance Builder. Protects delivery timelines and margins while keeping clients happy with clear Phase 1 vs. Phase 2 options.",
  },
];

export const INITIAL_REVIEW_ITEMS: ReviewItem[] = [
  {
    id: "rev-1",
    workspaceId: "ops",
    title: "Weekly Truth-vs-Claims Check: 2 Mismatches Before Client Demo",
    routineTrigger: "Fri 4:00 PM Reconciliation",
    priority: "P0",
    status: "pending",
    createdAt: "12 mins ago",
    confidence: 96,
    dispatchTarget: {
      app: "Linear + Work Webmail",
      recipient: "Engineering Lead & MD",
      accountUsed: "ops@novastack.example",
    },
    draftContent:
      "SPRINT RECONCILIATION ALERT (NovaStack):\n- ENG-214 (Paystack Webhook): Claimed 'Done' in Slack, but Linear still shows 'In Review' with NO assignee (52h old). Client demo is tomorrow at 10 AM.\n- ENG-219 (Onboarding API): Missing QA sign-off proof.\n\nNext Step: Hold 'Done' status, assign ENG-214 to Engineering Lead with a 4-hour urgent window before tomorrow's demo.",
    reasoning: {
      sopApplied: [
        "Truth over claims: never count verbal chat updates as Done without live Linear/GitHub proof",
        "Flag status mismatch & missing owner",
        "Escalate Urgent blockers within 4 hours",
      ],
      evidenceChecked: [
        "Slack #eng-standup claims",
        "Linear Sprint live board",
        "Calendar: Client Demo (Tomorrow 10:00 AM)",
      ],
      riskFlag: "Client-facing demo in < 24 hours with unverified urgent ticket",
      timeSavedMins: 42,
    },
  },
  {
    id: "rev-2",
    workspaceId: "marketing",
    title: "Friday Audit: Blocked Bad Metric Sum & Unvetted CEO Booking",
    routineTrigger: "Fri 3:00 PM Creative QA",
    priority: "P1",
    status: "pending",
    createdAt: "24 mins ago",
    confidence: 95,
    dispatchTarget: {
      app: "Buffer + Brand Webmail",
      recipient: "Creative Lead & MD",
      accountUsed: "growth@brightpath.example",
    },
    draftContent:
      "WEEKLY QA & CALENDAR PROTECTION (BrightPath Advisory):\n1. Metric Fix Needed: Split LinkedIn impressions and Instagram views into separate rows — do not sum across platforms.\n2. Buffer Hold: Paused Monday 9 AM post due to wrong event date ('Dec 29' -> 'Dec 19') and missing UTM link.\n3. Calendar Gate: Rerouted unvetted starter lead from CEO's 45-min slot to the self-serve Starter Bundle clinic.",
    reasoning: {
      sopApplied: [
        "Never sum metrics across different platforms",
        "Block graphics/copy with wrong dates before Buffer publish",
        "Protect senior partner 45-min calendars from unvetted leads",
      ],
      evidenceChecked: [
        "Intern weekly metric tally",
        "Buffer Monday 9 AM scheduled queue",
        "Calendar Appointment bookings",
      ],
      riskFlag: "Wrong event date was scheduled to go live Monday morning",
      timeSavedMins: 38,
    },
  },
  {
    id: "rev-3",
    workspaceId: "instructor",
    title: "Lab 4 Grading: Data Leakage Caught + Fair Resubmission Notice",
    routineTrigger: "Daily 6:00 PM Lab Grading",
    priority: "P1",
    status: "pending",
    createdAt: "40 mins ago",
    confidence: 94,
    dispatchTarget: {
      app: "Google Classroom",
      recipient: "Trainee TR-04 & TR-11",
      accountUsed: "faculty@deltatech.example",
    },
    draftContent:
      "TR-04 FEEDBACK (Score: 68/100 — Quick Oral Check Needed):\nGreat job getting your RandomForest model running cleanly! One key concept to fix: scaling the full dataset before train_test_split leaks test data into training. Let's quickly discuss tomorrow why 94% accuracy can be misleading on imbalanced churn data.\n\nTR-11 NOTICE (No Penalty):\nIt looks like your Day 3 notebook was uploaded to the Day 4 folder by mistake—please re-upload Day 4 so I can grade it fairly!",
    reasoning: {
      sopApplied: [
        "Grade notebooks on mental models, not just code execution",
        "Prompt resubmission for wrong-file uploads instead of an automatic 0",
        "Exclude test/dummy accounts from cohort averages",
      ],
      evidenceChecked: [
        "TR-04 Notebook cell #7 (scaler before split)",
        "TR-11 Classroom folder filename check",
      ],
      timeSavedMins: 35,
    },
  },
  {
    id: "rev-4",
    workspaceId: "freelance",
    title: "Scope-Creep Guard: Polite Phase 2 Quote for KoraFresh Mart",
    routineTrigger: "Client Request Scope Check",
    priority: "Standard",
    status: "pending",
    createdAt: "1 hr ago",
    confidence: 92,
    dispatchTarget: {
      app: "WhatsApp Client Chat",
      recipient: "KoraFresh Founder",
      accountUsed: "studio@talent.example",
    },
    draftContent:
      "Hi! So glad you love the landing page preview. To keep your Friday launch 100% on track, let's lock two clean options:\n1. Phase 1 (Current $400 milestone): Launch the redesigned storefront + 1-tap WhatsApp checkout this Friday as agreed.\n2. Phase 2 Add-On ($350, 5 days): Build the rider tracking map + vendor dashboard right after launch so we don't delay your sales.\n\nLet me know if you'd like me to proceed with Friday's launch first!",
    reasoning: {
      sopApplied: [
        "Compare every new client request against signed milestone scope",
        "Offer 2 clear options (Phase 1 launch vs. Phase 2 add-on)",
      ],
      evidenceChecked: [
        "Signed Phase 1 SOW ($400)",
        "Client WhatsApp message",
      ],
      timeSavedMins: 25,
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
      "Matches your Ops & Engineering routine: Linear sprint checks, kickoff gates, and weekly truth-vs-claims reporting.",
    skills: ["Linear", "Sprint Governance", "SOPs", "Weekly Reports"],
    postedAgo: "3h ago",
  },
  {
    id: "gig-2",
    title: "B2B Growth & Content Operations Lead",
    client: "ScaleHub Advisory",
    location: "Remote · Lagos / Async",
    compensation: "$950 / mo",
    type: "Part-Time Retainer",
    matchedWorkspaceId: "marketing",
    fitScore: 95,
    whyItFits:
      "Matches your Marketing & Growth system: Buffer QA gates, per-platform scorecards, and qualified call pipelines.",
    skills: ["B2B Pipeline", "Buffer QA", "CRM Tracking", "Scorecards"],
    postedAgo: "5h ago",
  },
  {
    id: "gig-3",
    title: "Python & Data Analytics Cohort Instructor (Remote)",
    client: "SkillForge Cohort 6",
    location: "Remote · Async + Clinics",
    compensation: "$900 / contract",
    type: "Contract",
    matchedWorkspaceId: "instructor",
    fitScore: 94,
    whyItFits:
      "Matches your Data & ML Instructor workflow: rubric grading, mental-model checks, and 3-source cohort reporting.",
    skills: ["Python", "Pandas", "Rubric Grading", "Cohort Reports"],
    postedAgo: "8h ago",
  },
  {
    id: "gig-4",
    title: "D2C Storefront Redesign & WhatsApp Checkout Build",
    client: "Lagos Commerce Collective",
    location: "Remote · Nigeria",
    compensation: "₦450,000 ($300) / sprint",
    type: "Freelance Sprint",
    matchedWorkspaceId: "freelance",
    fitScore: 92,
    whyItFits:
      "Matches your Freelance Dev & Design execution workflow and Nigerian SME WhatsApp checkout builds.",
    skills: ["Next.js", "WhatsApp Commerce", "UX Friction", "Scope Control"],
    postedAgo: "1d ago",
  },
];
