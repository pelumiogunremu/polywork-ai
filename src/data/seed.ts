import { GigOpportunity, ReviewItem, Workspace } from "@/types/polywork";

export const INITIAL_WORKSPACES: Workspace[] = [
  {
    id: "ops",
    name: "Operations & KPIs",
    org: "NovaStack Digital",
    role: "Operations Lead",
    workMode: "Manage",
    accountIdentity: "ops@novastack.example",
    accent: "blue",
    monthlyValue: "$1,100 / mo",
    routineCadence: "Daily 9:00 AM Check · Fridays 4:00 PM Weekly Report",
    mandate: {
      outcomeX: "Keep all four teams hitting monthly targets with zero missed updates.",
      measuredByY: "Weekly KPI reports checked · Payments confirmed before kickoff · Updates sent on time",
    },
    people: {
      reportsTo: "Managing Director",
      collaboratesWith: ["Academy Lead", "Business Lead", "Community Lead", "Engineering Lead"],
    },
    connectedTools: ["Work Mail", "Slack", "Google Sheets", "Calendar", "Linear", "Paystack"],
    gates: [
      {
        id: "gate-a",
        name: "Payment Before Kickoff",
        rule: "Confirm the client deposit and signed agreement before the team starts work.",
      },
      {
        id: "gate-b",
        name: "Weekly Report Check",
        rule: "Confirm every team's numbers against live trackers before sending to the Managing Director.",
      },
    ],
    sopRules: [
      "Always verify team updates against the live tracking sheet before marking a goal complete.",
      "Flag missing names, overdue dates, and unfinished tasks carried over from last week.",
      "Keep updates to the Managing Director short, clear, and easy to scan.",
    ],
    neverDoRules: [
      "Never mark a task done based only on a chat message without checking proof.",
      "Never start a new client project before confirming the initial deposit.",
      "Never mix files or emails from another job into NovaStack Digital.",
    ],
    learnedPatterns: [
      "Start Monday updates with the top 3 wins and 1 blocker needing a decision.",
      "Compare monthly targets side-by-side across Academy, Business, Community, and Engineering.",
      "Always list who owns the next step and the due date.",
    ],
    routines: [
      {
        id: "ops-fri-recon",
        name: "Weekly Team Goals Check",
        cadence: "Fridays · 4:00 PM",
        primitive: "truth_vs_claims",
        description: "Compare each team's chat update against the live monthly tracking sheet before the Monday briefing.",
        targetApp: "Google Sheets + Work Mail",
        recipient: "Managing Director",
        sampleSignals: [
          "Team chat says the April attendance report and admission list are completely finished.",
          "Live tracking sheet shows 2 learner records still missing phone confirmation and 1 overdue review.",
          "Calendar: Monday leadership briefing scheduled for 9:00 AM.",
        ],
      },
      {
        id: "ops-gate-a",
        name: "New Client Start Check",
        cadence: "Daily · 12:30 PM",
        primitive: "pre_flight_gate",
        description: "Check that deposit payment and client files have arrived before putting a new project on Monday's schedule.",
        targetApp: "Work Mail",
        recipient: "Business Lead",
        sampleSignals: [
          "Business Lead asked to start the RetailFlow website project on Monday morning.",
          "Payment tracker: 50% deposit invoice was sent, payment is still pending.",
          "Shared folder: Logo uploaded, product photos still missing.",
        ],
      },
    ],
    sampleInput:
      "Team update from Slack: Community Lead says the April learner admission sheet and monthly goals tracker are finished. However, the live sheet still shows 2 missing partner hub counts and leadership briefing is Monday at 9 AM.",
    agentPersona:
      "Organized Operations Lead. Double-checks weekly progress against live sheets, confirms payments before kickoff, and writes clear updates for leadership.",
  },
  {
    id: "instructor",
    name: "Training & Cohorts",
    org: "BrightPath Academy",
    role: "Programme Coordinator",
    workMode: "Hybrid",
    accountIdentity: "coordinator@brightpath.example",
    accent: "emerald",
    monthlyValue: "$850 / mo",
    routineCadence: "Daily Attendance Check · Evening Assignment Review · Weekly Sponsor Report",
    mandate: {
      outcomeX: "Keep every training week running smoothly with fair grading and accurate reports.",
      measuredByY: "All assignments reviewed within 24h · Clean attendance totals · Error-free sponsor decks",
    },
    people: {
      reportsTo: "Programme Director & Sponsors",
      collaboratesWith: ["Trainee Cohort (17 Learners)", "Class Facilitators", "Programme Admin"],
    },
    connectedTools: ["Google Classroom", "Google Sheets", "Work Mail", "Calendar", "Attendance Logs"],
    gates: [
      {
        id: "inst-publish-gate",
        name: "Assignment Check Before Posting",
        rule: "Confirm the deadline is set clearly and no answer key is accidentally attached.",
      },
    ],
    sopRules: [
      "Give kind, clear feedback that helps learners understand their mistakes—not just a score.",
      "If a learner uploads the wrong day's file, ask them to re-upload instead of giving a zero.",
      "Remove test accounts before calculating weekly attendance or class averages.",
    ],
    neverDoRules: [
      "Never attach the teacher's answer key when posting a student assignment.",
      "Never include test or staff accounts in final attendance numbers.",
      "Never send sponsor reports without checking the totals match the raw attendance sheet.",
    ],
    learnedPatterns: [
      "Group feedback clearly: what went well, one thing to fix, and the next step.",
      "Keep weekly sponsor summaries to one page with attendance %, submissions, and highlights.",
      "Send a gentle reminder to learners who have missed two classes in a row.",
    ],
    routines: [
      {
        id: "inst-lab-grade",
        name: "Daily Assignment & Attendance Review",
        cadence: "Daily · 6:00 PM",
        primitive: "exception_loop",
        description: "Review submitted homework, spot wrong-file uploads, and prepare accurate weekly attendance notes.",
        targetApp: "Google Classroom",
        recipient: "Trainee Cohort (Cohort 3)",
        sampleSignals: [
          "Week 9 Python homework: 14 of 17 learners submitted on time.",
          "One learner accidentally uploaded Wednesday's file inside Friday's folder.",
          "Attendance sheet still includes 1 practice test account that should be excluded.",
        ],
      },
    ],
    sampleInput:
      "Week 9 check: 14 learners submitted their Python practice notebook, but Amina uploaded last week's file by mistake. Also, the attendance sheet still includes a test account that is lowering the class average.",
    agentPersona:
      "Warm, detail-oriented Training Coordinator. Supports learners fairly, keeps attendance spreadsheets spotless, and prepares clear sponsor reports.",
  },
  {
    id: "marketing",
    name: "Client Services",
    org: "DeltaLink Services",
    role: "Client & Operations Manager",
    workMode: "Manage",
    accountIdentity: "support@deltalink.example",
    accent: "amber",
    monthlyValue: "$900 / mo",
    routineCadence: "Morning Message Sweep · Quote Follow-Ups · Friday Client Summary",
    mandate: {
      outcomeX: "Keep every client answered on time, quotes clear, and jobs moving without chat confusion.",
      measuredByY: "Same-day client replies · Accurate quotes & dates · Zero missed follow-ups",
    },
    people: {
      reportsTo: "Managing Partner",
      collaboratesWith: ["Field Team", "Accounts Officer", "Client Contacts"],
    },
    connectedTools: ["WhatsApp Business", "Work Mail", "Google Sheets", "Calendar", "Paystack"],
    gates: [
      {
        id: "mkt-gate-a",
        name: "Quote & Schedule Check",
        rule: "Confirm dates, prices, and team availability before sending any client message or booking a call.",
      },
    ],
    sopRules: [
      "Summarize long client group chat threads into clear action items with names and deadlines.",
      "Double-check event dates, names, and quoted prices before sending anything out.",
      "Flag unanswered client messages older than 24 hours during the morning check.",
    ],
    neverDoRules: [
      "Never send a client quote without checking the current price list.",
      "Never double-book a partner's meeting slot without a 24-hour notice.",
      "Never share another client's details inside a different chat or email.",
    ],
    learnedPatterns: [
      "Clients appreciate short replies that confirm the cost, timeline, and next step.",
      "Always log agreed changes from WhatsApp into the email thread so nothing gets lost.",
      "Check pending invoice reminders every Friday afternoon.",
    ],
    routines: [
      {
        id: "mkt-fri-qa",
        name: "Client Messages & Quote Follow-Up",
        cadence: "Fridays · 3:00 PM",
        primitive: "truth_vs_claims",
        description: "Review open client WhatsApp messages, fix typos or wrong dates, and prepare clear follow-up emails.",
        targetApp: "WhatsApp Business + Work Mail",
        recipient: "Managing Partner & Clients",
        sampleSignals: [
          "Client group chat asked for a delivery date update on their order from Tuesday.",
          "Draft flyer/post for Monday shows the wrong event date (Dec 29 instead of Dec 19).",
          "Two follow-up invoices sent last week still have no payment confirmation.",
        ],
      },
    ],
    sampleInput:
      "WhatsApp client update: A client asked when their service request from Tuesday will be ready, Monday's scheduled announcement has the wrong date, and two invoices from last week are still unpaid.",
    agentPersona:
      "Reliable Client & Operations Manager. Turns busy WhatsApp chats into clear action lists, checks dates before posting, and keeps clients well-informed.",
  },
  {
    id: "freelance",
    name: "Freelance Consulting",
    org: "Independent Projects",
    role: "Project & Reporting Consultant",
    workMode: "Execute",
    accountIdentity: "hello@consultant.example",
    accent: "violet",
    monthlyValue: "$750 / mo",
    routineCadence: "New Request Review · Deliverable Handoff · Invoice Follow-Up",
    mandate: {
      outcomeX: "Deliver freelance reports and websites on time while keeping extra requests properly priced.",
      measuredByY: "No unpaid extra work · Fast client replies · On-time milestone payments",
    },
    people: {
      reportsTo: "Direct Freelance Clients",
      collaboratesWith: ["Small Business Owners", "Contract Designers"],
    },
    connectedTools: ["Work Mail", "WhatsApp Client Chat", "Google Sheets", "Paystack", "Calendar"],
    gates: [
      {
        id: "dev-scope-gate",
        name: "Extra Work Check",
        rule: "Compare every new request against the original agreement before saying yes—offer a fair add-on price politely.",
      },
    ],
    sopRules: [
      "Check new client requests against what was originally agreed and paid for.",
      "Give clients 2 friendly options: finish what was agreed first, or add the extra work for a small fee.",
      "Send a polite payment reminder once the client approves a deliverable.",
    ],
    neverDoRules: [
      "Never do unapproved extra work for free without mentioning the added cost.",
      "Never reveal another client's project details, brand name, or pricing.",
    ],
    learnedPatterns: [
      "Clients say yes faster when given clear choices (current plan vs. Phase 2 add-on).",
      "Plain-English summaries win more repeat business than technical explanations.",
    ],
    routines: [
      {
        id: "dev-scope-check",
        name: "New Request & Quote Check",
        cadence: "On New Client Message",
        primitive: "scope_guard",
        description: "Check a new client request against the agreed work and draft a friendly reply with clear pricing options.",
        targetApp: "WhatsApp Client Chat + Paystack",
        recipient: "KoraFresh Owner",
        sampleSignals: [
          "Agreed job ($400): Redesign the main business page and add a WhatsApp order button.",
          "New client message: 'Love the preview! Can you also add live delivery tracking and a vendor login before Friday at no extra cost?'",
        ],
      },
    ],
    sampleInput:
      "Client WhatsApp message from KoraFresh Mart: 'We love the preview! Before Friday launch, can you also add a delivery tracking map and extra vendor dashboard inside this same $400 payment?'",
    agentPersona:
      "Calm, friendly Consultant. Protects your time and earnings while keeping clients happy with clear, fair options.",
  },
];

export const INITIAL_REVIEW_ITEMS: ReviewItem[] = [
  {
    id: "rev-1",
    workspaceId: "ops",
    title: "Weekly Team Goals Check: 2 Items Need Confirmation Before Monday",
    routineTrigger: "Fri 4:00 PM Weekly Report",
    priority: "P0",
    status: "pending",
    createdAt: "12 mins ago",
    confidence: 96,
    dispatchTarget: {
      app: "Google Sheets + Work Mail",
      recipient: "Managing Director",
      accountUsed: "ops@novastack.example",
    },
    draftContent:
      "MONDAY BRIEFING SUMMARY (NovaStack Digital):\n- Academy & Admissions: Team shared that the April list is complete, but 2 learner entries still need phone verification on the live sheet.\n- Business & Payments: RetailFlow deposit invoice is still marked 'Pending' — hold Monday kickoff until payment clears.\n\nNext Step: Confirm the 2 missing entries today and share the updated report before Monday's 9:00 AM meeting.",
    reasoning: {
      sopApplied: [
        "Verify team chat updates against live tracking sheets before reporting",
        "Confirm client deposits before starting Monday work",
        "Keep leadership updates brief and action-focused",
      ],
      evidenceChecked: [
        "April team goals spreadsheet",
        "Learner admission sheet",
        "Calendar: Monday 9:00 AM briefing",
      ],
      riskFlag: "Monday leadership meeting is coming up with 2 unverified items",
      timeSavedMins: 42,
    },
  },
  {
    id: "rev-2",
    workspaceId: "instructor",
    title: "Week 9 Homework & Attendance: 1 Resubmission + Test Account Removed",
    routineTrigger: "Daily 6:00 PM Review",
    priority: "P1",
    status: "pending",
    createdAt: "24 mins ago",
    confidence: 95,
    dispatchTarget: {
      app: "Google Classroom",
      recipient: "Cohort 3 Learners",
      accountUsed: "coordinator@brightpath.example",
    },
    draftContent:
      "WEEK 9 COHORT UPDATE (BrightPath Academy):\n1. Resubmission Request (No Penalty): Hi Amina, it looks like last week's file was uploaded into the Week 9 folder by mistake. Please upload your Week 9 notebook so we can review it fairly!\n2. Attendance Cleanup: Removed the practice test account from the master sheet so the weekly sponsor report shows true learner averages.",
    reasoning: {
      sopApplied: [
        "Ask for resubmission kindly on wrong-file uploads instead of giving a zero",
        "Remove test accounts before sharing class averages",
      ],
      evidenceChecked: [
        "Week 9 submission folder filenames",
        "Master cohort attendance sheet",
      ],
      timeSavedMins: 35,
    },
  },
  {
    id: "rev-3",
    workspaceId: "marketing",
    title: "Client Follow-Up: Wrong Event Date Caught + 2 Unpaid Invoices",
    routineTrigger: "Fri 3:00 PM Client Summary",
    priority: "P1",
    status: "pending",
    createdAt: "40 mins ago",
    confidence: 94,
    dispatchTarget: {
      app: "WhatsApp Business + Work Mail",
      recipient: "Managing Partner & Clients",
      accountUsed: "support@deltalink.example",
    },
    draftContent:
      "CLIENT SERVICES SUMMARY (DeltaLink Services):\n1. Fixed Date Before Sending: Paused Monday's announcement because the graphic showed 'Dec 29' instead of 'Dec 19'.\n2. Client Status Reply: Drafted a quick update confirming Tuesday's service request is in progress and will be delivered tomorrow.\n3. Payment Reminders: Prepared polite reminders for 2 invoices from last week still awaiting confirmation.",
    reasoning: {
      sopApplied: [
        "Double-check event dates and names before posting",
        "Flag unanswered client requests and overdue invoices",
      ],
      evidenceChecked: [
        "Client WhatsApp message thread",
        "Monday scheduled announcement draft",
        "Pending invoices list",
      ],
      riskFlag: "Wrong event date was about to go live on Monday morning",
      timeSavedMins: 38,
    },
  },
  {
    id: "rev-4",
    workspaceId: "freelance",
    title: "Friendly Add-On Quote for KoraFresh Mart Extra Requests",
    routineTrigger: "New Request & Quote Check",
    priority: "Standard",
    status: "pending",
    createdAt: "1 hr ago",
    confidence: 92,
    dispatchTarget: {
      app: "WhatsApp Client Chat",
      recipient: "KoraFresh Owner",
      accountUsed: "hello@consultant.example",
    },
    draftContent:
      "Hi! So glad you love the preview. To keep your Friday launch on schedule, here are two simple options:\n1. Current Plan ($400): Launch the new business page and WhatsApp order button this Friday as agreed.\n2. Phase 2 Add-On ($350, 5 extra days): Add live delivery tracking and the extra vendor page right after launch so we don't delay your sales.\n\nLet me know which option works best for you!",
    reasoning: {
      sopApplied: [
        "Compare new requests against what was originally agreed",
        "Offer 2 clear, friendly pricing options",
      ],
      evidenceChecked: [
        "Signed project agreement ($400)",
        "Client WhatsApp message",
      ],
      timeSavedMins: 25,
    },
  },
];

export const INITIAL_GIGS: GigOpportunity[] = [
  {
    id: "gig-1",
    title: "Operations & Monthly KPI Coordinator",
    client: "PayBridge Africa (Remote)",
    location: "Remote · Nigeria / West Africa",
    compensation: "$1,200 / mo (15 hrs/wk)",
    type: "Part-Time Retainer",
    matchedWorkspaceId: "ops",
    fitScore: 97,
    whyItFits:
      "Matches your Operations Lead work: weekly KPI checks, team updates, and keeping payments confirmed before work starts.",
    skills: ["Team Coordination", "KPI Sheets", "Weekly Reports", "Process Checklists"],
    postedAgo: "3h ago",
  },
  {
    id: "gig-2",
    title: "Training Cohort Coordinator & Python Tutor",
    client: "SkillForge Academy",
    location: "Remote · Flexible Hours",
    compensation: "$900 / contract",
    type: "Contract",
    matchedWorkspaceId: "instructor",
    fitScore: 95,
    whyItFits:
      "Matches your Training Coordinator experience: tracking attendance, reviewing weekly homework, and preparing sponsor reports.",
    skills: ["Python", "Attendance Tracking", "Fair Feedback", "Sponsor Reports"],
    postedAgo: "5h ago",
  },
  {
    id: "gig-3",
    title: "Client Services & Operations Assistant",
    client: "ScaleHub Advisory",
    location: "Remote · Lagos / Ilorin",
    compensation: "$950 / mo",
    type: "Part-Time Retainer",
    matchedWorkspaceId: "marketing",
    fitScore: 94,
    whyItFits:
      "Matches your Client Services work: fast WhatsApp & email follow-ups, quote checks, and weekly summaries.",
    skills: ["Client Support", "Invoice Follow-Up", "Quote Checks", "Scheduling"],
    postedAgo: "8h ago",
  },
  {
    id: "gig-4",
    title: "Small Business Website & WhatsApp Order Setup",
    client: "Lagos Commerce Collective",
    location: "Remote · Nigeria",
    compensation: "₦450,000 ($300) / project",
    type: "Freelance Sprint",
    matchedWorkspaceId: "freelance",
    fitScore: 92,
    whyItFits:
      "Matches your Freelance Consulting work building clean business pages with easy WhatsApp ordering.",
    skills: ["Client Discovery", "Scope Clarity", "WhatsApp Orders", "Project Delivery"],
    postedAgo: "1d ago",
  },
];
