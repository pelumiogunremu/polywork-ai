import { Workspace } from "@/types/polywork";
import {
  SimAppId,
  SimArchetype,
  SimFlag,
  SimFieldValue,
  SimRecord,
  SimWorld,
} from "./types";

function rec(
  id: string,
  kind: string,
  title: string,
  fields: Record<string, SimFieldValue>,
  flag?: SimFlag
): SimRecord {
  return { id, kind, title, fields, ...(flag ? { flag } : {}) };
}

export function detectArchetype(
  ws: Pick<Workspace, "id" | "role" | "name" | "org" | "workMode">
): SimArchetype {
  if (ws.id === "ops") return "ops";
  if (ws.id === "marketing") return "marketing";
  if (ws.id === "instructor") return "instructor";
  if (ws.id === "freelance") return "freelance";
  const hay = `${ws.role} ${ws.name} ${ws.org}`.toLowerCase();
  if (/market|growth|media|content|social|brand|campaign/.test(hay)) return "marketing";
  if (/teach|instruct|faculty|academy|cohort|tutor|curriculum|student/.test(hay))
    return "instructor";
  if (/design|figma|freelance|builder|studio|frontend|developer|\bdev\b/.test(hay))
    return "freelance";
  if (/ops|operations|manager|engineering|eng\b|delivery|product|lead/.test(hay))
    return "ops";
  if (ws.workMode === "Execute") return "freelance";
  if (ws.workMode === "Hybrid") return "instructor";
  return "generic";
}

function opsApps(): Partial<Record<SimAppId, SimRecord[]>> {
  return {
    linear: [
      rec("ENG-214", "issue", "Paystack webhook fix", {
        status: "In Review",
        assignee: "none",
        ageHours: 52,
        labels: "none",
        comments: 0,
        reportedInSlackAs: "Done",
      }, {
        severity: "incident",
        summary:
          "ENG-214 (Paystack webhook) was reported Done in Slack, but Linear shows In Review with no assignee for 52 hours — the client demo is tomorrow at 10:00.",
        action:
          "Assign an owner to ENG-214, block it from Done until QA verifies the webhook, and escalate in #eng-standup and the MD brief.",
      }),
      rec("ENG-219", "issue", "Onboarding API", {
        status: "Done",
        assignee: "Backend Dev",
        ageHours: 20,
        labels: "none",
        comments: 0,
        qaSignoff: "none",
      }, {
        severity: "action",
        summary: "ENG-219 (Onboarding API) is marked Done with no QA sign-off linked.",
        action: "Flag ENG-219 for QA sign-off before it counts as Done.",
      }),
      rec("ENG-208", "issue", "Staging environment cleanup", {
        status: "In Progress",
        assignee: "Ops Engineer",
        ageHours: 61,
        labels: "carryover",
        comments: 0,
      }, {
        severity: "action",
        summary: "ENG-208 is a carryover ticket, In Progress for 61 hours.",
        action: "Ask the owner of ENG-208 for a status and a new ETA.",
      }),
      rec("ENG-221", "issue", "Invoice export endpoint", {
        status: "Todo",
        assignee: "Backend Dev",
        ageHours: 6,
        labels: "none",
        comments: 0,
      }),
    ],
    github: [
      rec("#91", "pull_request", "Webhook retry fix (ENG-214)", {
        state: "open",
        checks: "passing",
        reviewers: 0,
        comments: 0,
      }, {
        severity: "action",
        summary: "PR #91 (fix for ENG-214) is open with checks passing but no reviewer assigned.",
        action: "Request a review on PR #91 so ENG-214 can be verified.",
      }),
      rec("#88", "pull_request", "Onboarding API", {
        state: "merged",
        checks: "passing",
        qaLink: "none",
        reviewers: 1,
        comments: 0,
      }),
    ],
    slack: [
      rec("#eng-standup", "channel", "eng-standup", {
        lastMessage:
          "Backend: ENG-214 (Paystack webhook) and ENG-219 (Onboarding API) are 100% done!",
        posts: 0,
      }),
      rec("#product", "channel", "product", {
        lastMessage:
          "Product Lead: does yesterday's unapproved scope change go into Sprint 14?",
        posts: 0,
      }, {
        severity: "action",
        summary: "Product Lead is asking whether yesterday's unapproved scope change goes into Sprint 14.",
        action: "Reply that Sprint 14 stays locked until the spec is approved, and log the decision.",
      }),
    ],
    email: [
      rec("thr-md-brief", "thread", "Monday strategy brief", {
        from: "Managing Director",
        awaitingHours: 20,
        replied: false,
      }, {
        severity: "action",
        summary: "The MD asked for Monday's strategy brief (client risks, sprint readiness, decisions needed) 20 hours ago.",
        action: "Send the MD a 3-bullet brief with the decision needed on line 1.",
      }),
    ],
    calendar: [
      rec("evt-demo", "event", "Client Demo — RetailFlow Portal", {
        when: "Tomorrow",
        time: "10:00",
        notes: "none",
      }, {
        severity: "fyi",
        summary: "Client demo tomorrow at 10:00 depends on ENG-214 and the Paystack webhook.",
        action: "Prepare a pre-flight checklist for tomorrow's 10:00 client demo and attach it to the invite.",
      }),
      rec("evt-recon", "event", "Friday Reconciliation", {
        when: "Friday",
        time: "16:00",
        notes: "none",
      }),
    ],
    sheets: [
      rec("row-retailflow", "row", "RetailFlow Portal — kickoff tracker", {
        deposit: "Pending",
        scope: "Signed",
        assets: "Brand uploaded; staging credentials missing",
        kickoffRequested: "Monday",
      }, {
        severity: "incident",
        summary:
          "RetailFlow Portal kickoff is requested for Monday, but the 50% deposit is Pending and staging credentials are missing.",
        action:
          "Hold the RetailFlow kickoff and email the Business Lead the exact missing items.",
      }),
    ],
    paystack: [
      rec("INV-301", "invoice", "RetailFlow Portal — 50% deposit", {
        status: "Pending",
        amount: "$1,500",
        ageDays: 3,
        reminders: 0,
        kickoffHold: false,
      }),
    ],
  };
}

function marketingApps(): Partial<Record<SimAppId, SimRecord[]>> {
  return {
    buffer: [
      rec("post-mon-9", "post", "Monday 9 AM — Q1 webinar announcement (LinkedIn)", {
        status: "scheduled",
        eventDateInPost: "Dec 29",
        expectedEventDate: "Dec 19",
        utm: "missing",
        qa: "fail",
      }, {
        severity: "incident",
        summary:
          "Monday 9 AM post shows the event date 'Dec 29' (should be Dec 19) and has no UTM link.",
        action:
          "Hold the Monday 9 AM post, correct the date to Dec 19 and add UTM tags before it goes live.",
      }),
      rec("post-tue-12", "post", "Tuesday 12 PM — case study (Instagram)", {
        status: "scheduled",
        eventDateInPost: "n/a",
        expectedEventDate: "n/a",
        utm: "ok",
        qa: "pass",
      }),
    ],
    sheets: [
      rec("row-weekly-report", "row", "Intern weekly report", {
        reportedReach: "14,200 combined",
        linkedin: "8,100 impressions",
        instagram: "6,100 views",
        method: "summed across platforms",
      }, {
        severity: "action",
        summary:
          "The intern's weekly report adds LinkedIn impressions and Instagram views into one 14,200 'reach' figure.",
        action:
          "Split LinkedIn and Instagram into separate rows and flag the calculation error to the intern privately.",
      }),
    ],
    calendar: [
      rec("evt-lead-call", "event", "Diagnostic call — starter lead", {
        when: "Tomorrow",
        time: "09:00",
        noticeHours: 12,
        leadQualified: false,
        with: "Commercial Partner",
        notes: "none",
      }, {
        severity: "incident",
        summary:
          "An unvetted starter lead booked the senior partner's 45-minute diagnostic call with only 12 hours' notice (72 hours required).",
        action:
          "Move the lead to the Starter Bundle clinic and request the 3-question brief before any senior call.",
      }),
    ],
    email: [
      rec("thr-proposals", "thread", "Inbound proposal requests (2)", {
        from: "Prospects",
        awaitingHours: 21,
        replied: false,
      }, {
        severity: "action",
        summary: "2 inbound B2B proposal requests have waited 21 hours (24-hour SLA).",
        action: "Check both leads against the CRM and send proposal follow-ups today.",
      }),
    ],
    whatsapp: [
      rec("chat-creative", "chat", "Creative Lead — Q1 webinar carousel", {
        unread: 2,
        awaiting: "copy and handle QA",
        replied: false,
      }, {
        severity: "fyi",
        summary: "The Creative Lead sent revised Q1 carousel slides that are waiting for copy and handle QA.",
        action: "Review the carousel for typos and broken handles and reply with approval notes.",
      }),
    ],
  };
}

function instructorApps(): Partial<Record<SimAppId, SimRecord[]>> {
  return {
    classroom: [
      rec("TR-04", "submission", "Lab 4 — TR-04 (Retail Churn)", {
        file: "lab4_tr04.ipynb",
        folder: "Lab 4",
        accuracy: "94%",
        feedback: "not posted",
      }, {
        severity: "action",
        summary:
          "TR-04's notebook scales the full dataset before train_test_split — the 94% accuracy is inflated by data leakage.",
        action:
          "Post feedback explaining the leakage and schedule a quick oral check; do not penalise the score unfairly.",
      }),
      rec("TR-11", "submission", "Lab 4 — TR-11", {
        file: "day3_notebook.ipynb",
        folder: "Lab 4",
        feedback: "not posted",
      }, {
        severity: "incident",
        summary: "TR-11 uploaded the Day 3 notebook into the Lab 4 folder.",
        action: "Ask TR-11 to re-upload the right file; do not give an automatic zero.",
      }),
      rec("TR-07", "submission", "Lab 4 — TR-07", {
        file: "lab4_answers.docx",
        folder: "Lab 4",
        feedback: "not posted",
      }, {
        severity: "incident",
        summary: "TR-07 submitted a .docx instead of an .ipynb notebook.",
        action: "Ask TR-07 to resubmit as a notebook within 24 hours instead of a zero.",
      }),
      rec("TR-02", "submission", "Lab 4 — TR-02", {
        file: "lab4_screenshot.png",
        folder: "Lab 4",
        feedback: "not posted",
      }, {
        severity: "incident",
        summary: "TR-02 submitted a .png screenshot instead of an .ipynb notebook.",
        action: "Ask TR-02 to resubmit as a notebook within 24 hours instead of a zero.",
      }),
    ],
    sheets: [
      rec("row-cohort-avg", "row", "Week 4 cohort average", {
        average: "61.2%",
        includesTestAccounts: "Academy_dummy, Test_Trainee",
      }, {
        severity: "incident",
        summary:
          "Two internal test accounts (Academy_dummy, Test_Trainee) are included in the Week 4 cohort average.",
        action: "Remove the test accounts from the average and recompute the cohort pass rate.",
      }),
    ],
    email: [
      rec("thr-coordinator", "thread", "Mid-cohort mastery breakdown", {
        from: "Programme Coordinator",
        awaitingHours: 30,
        replied: false,
      }, {
        severity: "action",
        summary: "The Programme Coordinator wants a mid-cohort mastery breakdown and at-risk learner list before Friday.",
        action: "Send a concise update flagging at-risk learners and next interventions.",
      }),
    ],
    calendar: [
      rec("evt-office-hours", "event", "Cohort office hours", {
        when: "Today",
        time: "11:00",
        notes: "none",
      }, {
        severity: "fyi",
        summary: "Live office hours at 11:00 today — 4 recurring questions on model evaluation.",
        action: "Prepare a 30-minute office-hours plan on precision vs recall, overfitting and train/test split.",
      }),
    ],
  };
}

function freelanceApps(): Partial<Record<SimAppId, SimRecord[]>> {
  return {
    whatsapp: [
      rec("chat-client-1", "chat", "Client founder — scope request", {
        lastMessage:
          "Love the preview! Can we also add a rider tracking map and vendor dashboard before Friday, inside the same $400 milestone?",
        signedScope: "1-page storefront redesign + WhatsApp checkout ($400)",
        replied: false,
      }, {
        severity: "incident",
        summary:
          "The client asked for a rider tracking map and vendor dashboard inside the signed $400 milestone (not in scope).",
        action:
          "Compare against the signed scope and offer Phase 1 (launch Friday) vs a Phase 2 paid add-on.",
      }),
    ],
    github: [
      rec("#42", "pull_request", "Auth refresh fix", {
        state: "open",
        checks: "failing: typecheck",
        previewUrl: "blocked",
        comments: 0,
        reviewers: 0,
      }, {
        severity: "incident",
        summary: "PR #42 (Auth refresh fix) fails the CI typecheck and blocks the staging preview before the demo.",
        action: "Document the typecheck failure on PR #42 and tell the client whether the demo build is affected.",
      }),
    ],
    figma: [
      rec("file-checkout", "file", "Mobile checkout flow", {
        frames: 4,
        missing: "error, loading and empty states",
        notes: 0,
      }, {
        severity: "action",
        summary: "The mobile checkout flow (4 frames) is missing error, loading and empty states.",
        action: "Design the missing states and list the components needed for frontend handoff.",
      }),
    ],
    paystack: [
      rec("INV-208", "invoice", "Milestone 2 invoice", {
        status: "Overdue",
        overdueDays: 4,
        amount: "$350",
        reminders: 0,
        kickoffHold: false,
      }, {
        severity: "action",
        summary: "Milestone 2 invoice INV-208 is 4 days overdue while the client is asking for Phase 3 kickoff.",
        action: "Send a polite payment reminder for INV-208 and hold Phase 3 kickoff until it clears.",
      }),
    ],
    email: [
      rec("thr-client-summary", "thread", "Friday progress summary request", {
        from: "Client stakeholder",
        awaitingHours: 18,
        replied: false,
      }, {
        severity: "action",
        summary: "A client stakeholder asked for a concise Friday progress summary with preview links.",
        action: "Send a jargon-free weekly update with shipped items and pending decisions.",
      }),
    ],
    calendar: [
      rec("evt-rehearsal", "event", "Client demo rehearsal", {
        when: "Tomorrow",
        time: "15:00",
        notes: "none",
      }, {
        severity: "fyi",
        summary: "Client demo rehearsal tomorrow at 15:00 — a walkthrough script is still needed.",
        action: "Prepare a 5-minute walkthrough aligned to finished Figma screens and passing builds.",
      }),
    ],
  };
}

function genericApps(ws: Pick<Workspace, "org" | "people">): Partial<Record<SimAppId, SimRecord[]>> {
  const boss = ws.people?.reportsTo || "Team Lead";
  return {
    email: [
      rec("thr-weekly-update", "thread", `Weekly update request — ${ws.org}`, {
        from: boss,
        awaitingHours: 22,
        replied: false,
      }, {
        severity: "action",
        summary: `${boss} asked for this week's update 22 hours ago.`,
        action: `Send ${boss} a short update with what shipped, what is blocked and decisions needed.`,
      }),
    ],
    calendar: [
      rec("evt-weekly-sync", "event", `Weekly sync — ${ws.org}`, {
        when: "Tomorrow",
        time: "10:00",
        notes: "none",
      }, {
        severity: "fyi",
        summary: "Weekly sync tomorrow at 10:00 has no agenda attached.",
        action: "Draft a short agenda and attach it to the invite.",
      }),
    ],
  };
}

export function seedWorld(
  ws: Pick<Workspace, "id" | "role" | "name" | "org" | "workMode" | "people">
): SimWorld {
  const archetype = detectArchetype(ws);
  const apps =
    archetype === "ops"
      ? opsApps()
      : archetype === "marketing"
        ? marketingApps()
        : archetype === "instructor"
          ? instructorApps()
          : archetype === "freelance"
            ? freelanceApps()
            : genericApps(ws);
  return { v: 1, archetype, rev: 0, apps, writes: [] };
}

/** The job's world: persisted copy if present, otherwise a fresh deterministic seed. */
export function ensureWorld(
  ws: Pick<Workspace, "id" | "role" | "name" | "org" | "workMode" | "people"> & {
    simWorld?: SimWorld;
  }
): SimWorld {
  const w = ws.simWorld;
  if (w && w.v === 1 && w.apps && Array.isArray(w.writes)) return w;
  return seedWorld(ws);
}
