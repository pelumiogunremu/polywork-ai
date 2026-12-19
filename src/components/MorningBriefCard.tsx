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
        summary: "Monday 9 AM post has a wrong event date and is missing a UTM link.",
        prompt: "Audit Monday's Buffer post queue, fix the event date typo, add missing UTM links, and draft corrected copy.",
      },
      {
        id: `mb_${base}_2`,
        source: "Calendar",
        severity: "action",
        summary: "Unvetted starter lead booked the partner's 45-min call for tomorrow (<72h notice).",
        prompt: "Flag the unvetted partner calendar booking, enforce the 72-hour qualification gate, and draft a polite reschedule message.",
      },
      {
        id: `mb_${base}_3`,
        source: "Google Sheets",
        severity: "fyi",
        summary: "Weekly scorecard combined LinkedIn impressions and Instagram views into one total.",
        prompt: "Separate LinkedIn impressions and Instagram views in the weekly scorecard and draft a clean Friday summary for the MD.",
      },
    ];
  }

  if (/teach|instruct|data|ml|academy|cohort|faculty/.test(hay)) {
    return [
      {
        id: `mb_${base}_1`,
        source: "Google Classroom",
        severity: "incident",
        summary: "3 students uploaded wrong file formats for Lab 4 (risk of accidental zero).",
        prompt: "Draft warm re-upload reminders for the 3 students who submitted wrong Lab 4 files instead of assigning zeros.",
      },
      {
        id: `mb_${base}_2`,
        source: "Work Email",
        severity: "action",
        summary: "Program lead requested cohort progress averages before Friday check-in.",
        prompt: "Compile cohort Lab 4 averages excluding test accounts and draft a concise status email to the program lead.",
      },
      {
        id: `mb_${base}_3`,
        source: "Calendar",
        severity: "fyi",
        summary: "Live cohort office hours scheduled for 11:00 AM today.",
        prompt: "Prepare a focused 15-minute agenda for today's 11 AM cohort office hours covering top Lab 4 mistakes.",
      },
    ];
  }

  if (/design|figma|freelance|product|build|dev|client/.test(hay)) {
    return [
      {
        id: `mb_${base}_1`,
        source: "WhatsApp",
        severity: "incident",
        summary: "Client requested 2 unquoted dashboard features before Friday's demo.",
        prompt: "Compare the client's new dashboard requests against signed scope and draft Phase 1 (launch) vs Phase 2 (paid add-on) options.",
      },
      {
        id: `mb_${base}_2`,
        source: "Figma",
        severity: "action",
        summary: "Checkout mobile flow frames awaiting final component review.",
        prompt: "Review the checkout flow screens in Figma and prepare a crisp component checklist before handing off to development.",
      },
      {
        id: `mb_${base}_3`,
        source: "GitHub",
        severity: "fyi",
        summary: "2 pull requests open awaiting review ahead of client demo.",
        prompt: "Audit the 2 open GitHub pull requests and draft a clear client-ready weekly build update.",
      },
    ];
  }

  return [
    {
      id: `mb_${base}_1`,
      source: "Linear",
      severity: "incident",
      summary: "ENG-214 (Paystack Webhook) marked Done in Slack but still In Review with no owner (52h).",
      prompt: "Prepare Monday strategy brief for the MD: backend claims ENG-214 is done in Slack, but Linear still shows it In Review with no owner for 52 hours ahead of tomorrow's 10 AM demo.",
    },
    {
      id: `mb_${base}_2`,
      source: "Work Email",
      severity: "action",
      summary: "RetailFlow requested Monday kickoff, but 50% deposit proof & staging credentials are missing.",
      prompt: "Enforce the Client Kickoff Gate for RetailFlow: deposit proof and staging credentials are pending. Draft an escalation to the Business Lead and MD.",
    },
    {
      id: `mb_${base}_3`,
      source: "Calendar",
      severity: "fyi",
      summary: "Client Demo tomorrow at 10:00 AM — pre-flight risk check recommended.",
      prompt: "Cross-check Slack #eng-standup claims against live Linear tickets and draft a pre-flight checklist for tomorrow's 10 AM client demo.",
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

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // ignore storage errors
    }
  }, [items, storageKey]);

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
        agentName: "Morning Brief Orchestrator",
        badge: `Daily Scan · ${workspace.org}`,
        summary: `Starting morning check across ${appsToPull.join(", ")} strictly under ${workspace.accountIdentity}.`,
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
        agentName: "Rules & Gate Agent",
        badge: `${pulled.length} Items Prioritized`,
        summary: `Flagged 1 incident, 1 action item & 1 upcoming check for your morning brief.`,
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FEF3DC] text-[#92400E]">
            <Sun className="h-4 w-4" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[14px] font-semibold text-[#171717]">
                Morning Brief
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF1F7] px-2 py-0.5 text-[10.5px] font-medium text-[#475569]">
                <Clock className="h-3 w-3" />
                Daily · 08:00 AM
              </span>
              {lastPulledAt && (
                <span className="font-mono text-[10.5px] text-[#64748B]">
                  Updated {lastPulledAt}
                </span>
              )}
            </div>
            <p className="text-[12px] text-[#64748B]">
              Pull overnight updates &amp; incidents across {workspace.org}&apos;s
              connected apps before you start.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCallNote((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#DCE3ED] bg-white px-3 py-1.5 text-[12px] font-medium text-[#334155] transition hover:border-[#94A3B8] hover:text-[#171717]"
          >
            <Mic className="h-3.5 w-3.5 text-[#64748B]" />
            Add Call / Meeting
          </button>

          <button
            type="button"
            onClick={handleRunMorningBrief}
            disabled={isPulling}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#171717] px-3.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:opacity-55"
          >
            {isPulling ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Pulling updates…
              </>
            ) : items.length > 0 ? (
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh Brief
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5" />
                Run Morning Brief
              </>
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

      {/* Pulled Overnight Updates & Incidents */}
      {items.length > 0 && (
        <div className="mt-3.5 divide-y divide-[#E6ECF4] overflow-hidden rounded-lg border border-[#DCE3ED]">
          {items.map((item) => (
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
      )}
    </section>
  );
}
