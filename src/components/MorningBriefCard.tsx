"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Loader2,
  Mic,
  Plus,
  RefreshCw,
  Sun,
} from "lucide-react";
import { ActivityStep, Workspace } from "@/types/polywork";
import { getMcpAppProfile } from "@/lib/mcp-catalog";
import { AppBrandLogo } from "./AppLogos";
import { nowTimeLabel } from "./ui-helpers";

interface BriefItem {
  id: string;
  source: string;
  severity: "incident" | "action" | "fyi";
  summary: string;
  prompt: string;
  added?: boolean;
}

interface MorningBriefCardProps {
  workspace: Workspace;
  onLogSteps: (steps: ActivityStep[]) => void;
  onFocusLiveActivity?: () => void;
  onExecuteBriefItem: (promptText: string) => void;
}

function buildRoleMorningBrief(workspace: Workspace): BriefItem[] {
  const hay = `${workspace.role} ${workspace.name} ${workspace.org}`.toLowerCase();
  const base = Date.now();

  if (/market|growth|media|content|social|brand/.test(hay)) {
    return [
      {
        id: `mb_${base}_1`,
        source: "Buffer",
        severity: "incident",
        summary: "Monday 9 AM campaign post has the wrong event date ('Dec 29' vs 'Dec 19') and is missing UTM tags.",
        prompt: "Audit Monday's scheduled Buffer post queue: correct the event date from Dec 29 to Dec 19, append clean UTM parameters, hold publishing until Creative Lead approves in Slack, and email the Marketing Assistant the exact 2-line fix note.",
      },
      {
        id: `mb_${base}_2`,
        source: "Calendar",
        severity: "incident",
        summary: "Unvetted starter lead booked the partner's 45-min diagnostic call for tomorrow (<72h notice, no brief).",
        prompt: "Enforce the 72-hour Lead Qualification Gate: remove the unvetted call from the senior partner's Calendar, send the lead a polite email requesting the 3-question diagnostic brief first, and notify the Commercial Partner on Slack.",
      },
      {
        id: `mb_${base}_3`,
        source: "Google Sheets",
        severity: "action",
        summary: "Intern's weekly report summed LinkedIn impressions + Instagram views into one fake '14,200 reach' total.",
        prompt: "Reconcile the weekly Master CRM Sheet and Buffer analytics: split LinkedIn impressions and Instagram views cleanly into separate rows, flag the calculation error to the intern privately, and prepare the verified Friday scorecard email for the MD.",
      },
      {
        id: `mb_${base}_4`,
        source: "Work Email",
        severity: "action",
        summary: "2 inbound B2B proposal requests waiting past 20 hours (24h SLA deadline approaching).",
        prompt: "Cross-check both inbound B2B leads against the Master CRM Sheet, verify qualified budget/scope criteria, draft tailored proposal follow-up emails from our brand address, and update the CRM status column.",
      },
      {
        id: `mb_${base}_5`,
        source: "WhatsApp",
        severity: "fyi",
        summary: "Creative Lead sent revised Q1 webinar carousel slides awaiting copy & handle QA.",
        prompt: "Review the revised Q1 webinar carousel slides for typos, broken handles, and consistent branding; log approval notes for the Creative Lead and schedule the approved thread in Buffer.",
      },
      {
        id: `mb_${base}_6`,
        source: "Slack",
        severity: "fyi",
        summary: "MD asked for Monday's growth & revenue pipeline priorities before the 9:30 AM leadership sync.",
        prompt: "Compile a concise executive growth brief linking this week's qualified diagnostic calls, proposal turnaround SLA, and Buffer campaign status; post the summary to Slack #leadership and email the MD before 9:30 AM.",
      },
    ];
  }

  if (/teach|instruct|data|ml|academy|cohort|faculty/.test(hay)) {
    return [
      {
        id: `mb_${base}_1`,
        source: "Google Classroom",
        severity: "incident",
        summary: "3 cohort students uploaded .docx/.png instead of .ipynb notebooks for Lab 4 (risk of automatic 0).",
        prompt: "Check all Lab 4 submissions in Google Classroom, identify the 3 students who submitted wrong file formats, draft warm individual re-upload emails giving them a 24-hour window (instead of zeros), and update the cohort tracker in Google Sheets.",
      },
      {
        id: `mb_${base}_2`,
        source: "Google Sheets",
        severity: "incident",
        summary: "2 internal test accounts were accidentally included in the Week 4 cohort average formula.",
        prompt: "Audit the Google Sheets grading tracker, strip out the 2 internal test accounts, recalculate real cohort averages & pass rates, and verify no answer keys are attached to any student-facing assignment.",
      },
      {
        id: `mb_${base}_3`,
        source: "Work Email",
        severity: "action",
        summary: "Program Director requested mid-cohort mastery breakdown & at-risk learner list before Friday.",
        prompt: "Cross-check attendance logs, Lab 1–4 progression, and rubric feedback across Google Classroom and Google Sheets; draft a concise executive update email to the Program Director flagging at-risk learners and intervention steps.",
      },
      {
        id: `mb_${base}_4`,
        source: "Calendar",
        severity: "action",
        summary: "Live cohort office hours at 11:00 AM today — 4 recurring student questions on model evaluation.",
        prompt: "Build a crisp 30-minute office hours teaching plan addressing the top 4 confusion points (precision vs recall, overfitting, train/test split, missing values), update the Calendar invite description, and share prep notes in the cohort channel.",
      },
      {
        id: `mb_${base}_5`,
        source: "GitHub",
        severity: "action",
        summary: "Lab 5 starter notebook PR missing updated dataset path before Monday's class release.",
        prompt: "Inspect the Lab 5 starter notebook repository on GitHub, flag the broken dataset path and missing grading rubric notes, and draft the clean release checklist for the teaching assistant.",
      },
      {
        id: `mb_${base}_6`,
        source: "Slack",
        severity: "fyi",
        summary: "Teaching assistant asked for grading consistency calibration notes before finishing Week 4 scripts.",
        prompt: "Summarize the exact grading rubric criteria emphasizing real conceptual understanding over just runnable code, post calibration guidance to the TA in Slack, and log the rubric update in Rules & Memory.",
      },
    ];
  }

  if (/design|figma|freelance|product|build|dev|client/.test(hay)) {
    return [
      {
        id: `mb_${base}_1`,
        source: "WhatsApp",
        severity: "incident",
        summary: "Client requested 2 unquoted analytics features added to Friday's demo without updating scope.",
        prompt: "Compare both new WhatsApp client requests against the signed project scope, enforce our Scope Protection Gate, draft a warm reply presenting Option A (keep Friday MVP launch on time) vs Option B (Phase 2 paid add-on), and log the change request in Linear.",
      },
      {
        id: `mb_${base}_2`,
        source: "Figma",
        severity: "action",
        summary: "Mobile checkout flow (4 frames) missing error/empty states and responsive spacing notes.",
        prompt: "Design the missing error, loading, and empty states for the mobile checkout flow in Figma, generate a crisp component & token checklist for frontend handoff, and attach links to the corresponding Linear tickets.",
      },
      {
        id: `mb_${base}_3`,
        source: "GitHub",
        severity: "incident",
        summary: "PR #42 (Auth refresh fix) failing CI typecheck; staging preview URL blocked before demo.",
        prompt: "Inspect PR #42 and recent commits on GitHub, document the exact typecheck failure blocking staging deployment, draft a concise unblock note in Slack/Linear, and flag whether tomorrow's demo build is affected.",
      },
      {
        id: `mb_${base}_4`,
        source: "Paystack",
        severity: "action",
        summary: "Milestone 2 invoice (#INV-208) is 4 days overdue while client requests Phase 3 kickoff.",
        prompt: "Verify Milestone 2 payment status on Paystack, place a polite hold on Phase 3 engineering kickoff, and draft a professional payment reminder email with invoice link and updated kickoff timeline.",
      },
      {
        id: `mb_${base}_5`,
        source: "Work Email",
        severity: "action",
        summary: "Client stakeholder asked for a concise Friday progress summary with preview links & next milestones.",
        prompt: "Pull verified shipped items from GitHub, design review status from Figma, and pending client decisions; draft a jargon-free weekly demo email ready for approval and update the client tracker sheet.",
      },
      {
        id: `mb_${base}_6`,
        source: "Calendar",
        severity: "fyi",
        summary: "Client demo rehearsal tomorrow at 3:00 PM — need walkthrough script & risk backup.",
        prompt: "Prepare a 5-minute demo walkthrough outline aligned to completed Figma screens and passing GitHub builds, attach it to tomorrow's Calendar event, and list any open blockers to avoid live surprises.",
      },
    ];
  }

  return [
    {
      id: `mb_${base}_1`,
      source: "Linear",
      severity: "incident",
      summary: "ENG-214 (Paystack Webhook) marked Done in Slack, but Linear shows In Review with no owner for 52 hours.",
      prompt: "Cross-check Slack #eng-standup claims against Linear ENG-214 and GitHub commits: assign an owner to ENG-214, block marking it Done until QA verifies the webhook fix, post the escalation to #eng-standup on Slack, and include it in the MD's morning risk email.",
    },
    {
      id: `mb_${base}_2`,
      source: "Paystack",
      severity: "incident",
      summary: "RetailFlow requested Monday engineering kickoff, but 50% deposit is still Pending & staging credentials missing.",
      prompt: "Enforce the Client Kickoff Gate for RetailFlow: verify deposit status on Paystack, confirm missing staging credentials, hold Monday's engineering kickoff in Linear, email the Business Lead with the exact missing items, and update the MD brief.",
    },
    {
      id: `mb_${base}_3`,
      source: "GitHub",
      severity: "action",
      summary: "ENG-219 (Onboarding API) merged yesterday with no QA sign-off linked; 3 carryover tickets older than 48h.",
      prompt: "Audit recent GitHub commits and open PRs against the active Linear sprint board: flag ENG-219 for QA sign-off, list all carryover tickets older than 48 hours with owners, and post the exact defect table to Engineering Lead on Slack.",
    },
    {
      id: `mb_${base}_4`,
      source: "Work Email",
      severity: "action",
      summary: "MD asked for Monday's strategy brief covering active client risks, sprint readiness & decisions needed.",
      prompt: "Synthesize RetailFlow's pending kickoff gate, ENG-214's demo risk, and ENG-219's QA gap into a crisp 3-bullet executive brief for the MD (decision needed on line 1), draft it in Work Email, and flag tomorrow's 10 AM client demo dependency.",
    },
    {
      id: `mb_${base}_5`,
      source: "Slack",
      severity: "action",
      summary: "Product Lead asked whether the unapproved scope change from yesterday's client thread goes into Sprint 14.",
      prompt: "Check the Sprint Readiness Gate: compare the new scope request against signed deliverables and <=2-day ticket sizing, draft a reply to Product Lead on Slack keeping Sprint 14 locked until spec approval, and log the decision in Linear.",
    },
    {
      id: `mb_${base}_6`,
      source: "Calendar",
      severity: "fyi",
      summary: "Client Demo scheduled tomorrow at 10:00 AM + Friday 4:00 PM Reconciliation ahead.",
      prompt: "Build a pre-flight checklist for tomorrow's 10 AM Client Demo covering Paystack webhook live proof, staging uptime, and backup plan; attach notes to the Calendar invite and queue owners on Slack.",
    },
  ];
}

export function MorningBriefCard({
  workspace,
  onLogSteps,
  onFocusLiveActivity,
  onExecuteBriefItem,
}: MorningBriefCardProps) {
  const storageKey = `polywork_brief_${workspace.id}`;
  const timeKey = `polywork_brief_time_${workspace.id}`;
  const [sweepTime, setSweepTime] = useState<string>(() => {
    if (typeof window !== "undefined") {
      try {
        return localStorage.getItem(timeKey) || "08:00";
      } catch {
        // ignore storage errors
      }
    }
    return "08:00";
  });
  const [items, setItems] = useState<BriefItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) return JSON.parse(raw) as BriefItem[];
      } catch {
        // ignore storage errors
      }
    }
    return [];
  });
  const [isPulling, setIsPulling] = useState(false);
  const [showCallNote, setShowCallNote] = useState(false);
  const [callNoteText, setCallNoteText] = useState("");
  const [lastPulledAt, setLastPulledAt] = useState<string | null>(null);
  const [expandedBrief, setExpandedBrief] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(timeKey, sweepTime);
    } catch {
      // ignore storage errors
    }
  }, [sweepTime, timeKey]);

  const handleRunMorningBrief = () => {
    if (isPulling) return;
    setIsPulling(true);
    onFocusLiveActivity?.();

    const pulled = buildRoleMorningBrief(workspace);
    const appsToPull = Array.from(
      new Set([
        ...workspace.connectedTools.slice(0, 3),
        ...pulled.map((p) => p.source),
      ])
    ).slice(0, 4);

    const steps: ActivityStep[] = [
      {
        id: `mb_lock_${Date.now()}`,
        actor: "BACKEND",
        actionType: "LOCK",
        agentName: "Daily Brief Orchestrator",
        badge: `Daily Sweep & Reconciliation · ${sweepTime}`,
        summary: `Sweeping ${appsToPull.join(", ")} and cross-checking claims vs live evidence strictly under ${workspace.accountIdentity}.`,
        timestamp: nowTimeLabel(),
        protocol: "SHIELD",
        latencyMs: 31,
      },
      ...appsToPull.map((appName, idx) => {
        const profile = getMcpAppProfile(appName);
        return {
          id: `mb_mcp_${Date.now() + 1 + idx}`,
          actor: "BACKEND" as const,
          actionType: "READ" as const,
          agentName: "Context & MCP Agent",
          badge: `${appName} · ${profile.readMethod}`,
          summary: `Retrieved overnight updates, threads & deadlines from ${appName} via MCP.`,
          timestamp: nowTimeLabel(),
          appName,
          protocol: "MCP" as const,
          latencyMs: profile.handshakeMs,
        };
      }),
      {
        id: `mb_synth_${Date.now() + 10}`,
        actor: "BACKEND",
        actionType: "THINK",
        agentName: "Rules & Reconciliation Agent",
        badge: `${pulled.length} Reconciled Tasks`,
        summary: `Reconciled claims vs live status across apps — flagged ${pulled.filter((p) => p.severity === "incident").length} incidents, ${pulled.filter((p) => p.severity === "action").length} actions & ${pulled.filter((p) => p.severity === "fyi").length} upcoming checks.`,
        timestamp: nowTimeLabel(),
        protocol: "GATE",
        latencyMs: 74,
      },
    ];

    onLogSteps(steps);

    window.setTimeout(() => {
      setItems((prev) => {
        const manualCalls = prev.filter((p) => p.source === "Call / Meeting");
        return [...manualCalls, ...pulled];
      });
      setLastPulledAt(nowTimeLabel());
      setIsPulling(false);
    }, 900);
  };

  const handleAddCallNote = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = callNoteText.trim();
    if (!clean) return;
    const newItem: BriefItem = {
      id: `call_${Date.now()}`,
      source: "Call / Meeting",
      severity: "action",
      summary: clean,
      prompt: `From a live phone call / meeting in ${workspace.org}: ${clean}. Organize clear next steps, owners, and draft any follow-up needed.`,
    };
    setItems((prev) => [newItem, ...prev]);
    setCallNoteText("");
    setShowCallNote(false);
    onFocusLiveActivity?.();
    onLogSteps([
      {
        id: `call_log_${Date.now()}`,
        actor: "BACKEND",
        actionType: "READ",
        agentName: "Context & MCP Agent",
        badge: "Call / Meeting Captured",
        summary: `Merged offline meeting context into ${workspace.org}'s Morning Brief so nothing gets lost.`,
        timestamp: nowTimeLabel(),
        protocol: "AI",
        latencyMs: 28,
      },
    ]);
  };

  return (
    <section className="rounded-xl border border-[#DCE3ED] bg-white p-4 sm:p-5">
      {/* Single Compact Header Row: Icon + Title + Subtitle | Time + Icon Controls */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FEF3DC] text-[#92400E]">
            <Sun className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[14px] font-semibold text-[#171717]">
                Daily Brief
              </h3>
              {lastPulledAt && (
                <span className="font-mono text-[10.5px] text-[#64748B]">
                  {lastPulledAt}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[12px] text-[#64748B]">
              Sweep &amp; reconcile updates across all connected apps — review
              every action here before approving.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <label className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB] px-2.5 text-[11px] font-medium text-[#475569]">
            <Clock className="h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="time"
              aria-label="Daily Brief sweep time"
              value={sweepTime}
              onChange={(e) => setSweepTime(e.target.value)}
              className="bg-transparent font-mono text-[11px] text-[#171717] focus:outline-none"
            />
          </label>

          <button
            type="button"
            onClick={() => setShowCallNote((prev) => !prev)}
            title="Add call or meeting note"
            aria-label="Add call or meeting note"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-[8px] border transition active:scale-[0.96] ${
              showCallNote
                ? "border-[#171717] bg-[#171717] text-white"
                : "border-[#DCE3ED] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#171717]"
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleRunMorningBrief}
            disabled={isPulling}
            title={items.length > 0 ? "Refresh Daily Brief" : "Run Daily Brief"}
            aria-label={items.length > 0 ? "Refresh Daily Brief" : "Run Daily Brief"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#171717] text-white transition hover:bg-[#292929] active:scale-[0.96] disabled:opacity-55"
          >
            {isPulling ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : items.length > 0 ? (
              <RefreshCw className="h-3.5 w-3.5" />
            ) : (
              <Sun className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Inline Offline Call / Meeting Capture */}
      {showCallNote && (
        <form
          onSubmit={handleAddCallNote}
          className="animate-slide-fade mt-3 flex flex-col gap-2 rounded-lg border border-[#DCE3ED] bg-[#F6F8FB] p-3 sm:flex-row"
        >
          <input
            type="text"
            value={callNoteText}
            onChange={(e) => setCallNoteText(e.target.value)}
            placeholder="Paste a quick takeaway from a phone call or meeting..."
            className="min-w-0 flex-1 rounded-[7px] border border-[#DCE3ED] bg-white px-3 py-1.5 text-[12.5px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#171717] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!callNoteText.trim()}
            className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[7px] bg-[#171717] px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#292929] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            Add to Brief
          </button>
        </form>
      )}

      {/* Pulled Overnight Updates & Incidents (shows top 2 collapsed by default) */}
      {items.length > 0 && (
        <div className="mt-3.5 overflow-hidden rounded-lg border border-[#DCE3ED]">
          <div className="divide-y divide-[#E6ECF4]">
            {(expandedBrief ? items : items.slice(0, 2)).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2.5 bg-white px-3.5 py-2.5 transition hover:bg-[#F6F8FB]/60"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#DCE3ED] bg-[#F8FAFC] [&>svg]:h-3.5 [&>svg]:w-3.5">
                    {item.source === "Call / Meeting" ? (
                      <Mic className="h-3.5 w-3.5 text-[#475569]" />
                    ) : (
                      <AppBrandLogo appName={item.source} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11.5px] font-semibold text-[#171717]">
                        {item.source}
                      </span>
                      {item.severity === "incident" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEECEC] px-2 py-0.5 text-[10px] font-semibold text-[#B91C1C]">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          Incident
                        </span>
                      ) : item.severity === "action" ? (
                        <span className="rounded-full bg-[#FEF3DC] px-2 py-0.5 text-[10px] font-semibold text-[#92400E]">
                          Action Needed
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#EDF1F7] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                          Today
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-[#334155]">
                      {item.summary}
                    </p>
                  </div>
                </div>

                {item.added ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-[#147A4B]">
                    <Check className="h-3.5 w-3.5" />
                    Sent to Tasks
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setItems((prev) =>
                        prev.map((x) =>
                          x.id === item.id ? { ...x, added: true } : x
                        )
                      );
                      onExecuteBriefItem(item.prompt);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[7px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.97]"
                  >
                    Run Task
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {items.length > 2 && (
            <button
              type="button"
              onClick={() => setExpandedBrief((prev) => !prev)}
              className="flex w-full items-center justify-center border-t border-[#E6ECF4] bg-[#F6F8FB]/70 py-2 text-[12px] font-medium text-[#475569] transition hover:bg-[#EDF1F7] hover:text-[#171717]"
            >
              {expandedBrief
                ? "Show fewer updates ↑"
                : `Show ${items.length - 2} more updates ↓`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
