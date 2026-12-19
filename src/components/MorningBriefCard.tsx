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
import {
  appDisplayName,
  connectedApps,
  ensureWorld,
  openFlags,
  simRead,
  SimAppId,
} from "@/lib/sim";
import { AppBrandLogo } from "./AppLogos";
import { nowTimeLabel } from "./ui-helpers";

interface BriefItem {
  id: string;
  source: string;
  severity: "incident" | "action" | "fyi";
  summary: string;
  prompt: string;
  added?: boolean;
  /** The app record this item came from (so it disappears once an approved action resolves it). */
  ref?: { app: SimAppId; id: string };
}

interface MorningBriefCardProps {
  workspace: Workspace;
  onLogSteps: (steps: ActivityStep[]) => void;
  onFocusLiveActivity?: () => void;
  onExecuteBriefItem: (promptText: string) => void;
}

function buildBriefFromWorld(workspace: Workspace): BriefItem[] {
  const world = ensureWorld(workspace);
  return openFlags(workspace, world)
    .slice(0, 6)
    .map(({ app, record }) => {
      const appName = appDisplayName(workspace, app);
      return {
        id: `mb_${app}_${record.id}`,
        source: appName,
        severity: record.flag!.severity,
        summary: record.flag!.summary,
        prompt: `${record.flag!.action} Source: ${appName} ${record.id} "${record.title}". Context: ${record.flag!.summary}`,
        ref: { app, id: record.id },
      };
    });
}

/** Has an approved action already dealt with the record behind this brief item? */
function isResolved(workspace: Workspace, item: BriefItem): boolean {
  if (!item.ref) return false;
  const rec = (ensureWorld(workspace).apps[item.ref.app] || []).find(
    (r) => r.id === item.ref!.id
  );
  return Boolean(rec?.handled);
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
  const visibleItems = items.filter(
    (i) => (i.source === "Call / Meeting" || i.ref) && !isResolved(workspace, i)
  );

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

    const world = ensureWorld(workspace);
    const pulled = buildBriefFromWorld(workspace);
    const connected = connectedApps(workspace);
    const appsToPull = (Object.keys(world.apps) as SimAppId[])
      .filter((a) => connected.has(a))
      .sort((a, b) => {
        const fa = openFlags(workspace, world).filter((f) => f.app === a).length;
        const fb = openFlags(workspace, world).filter((f) => f.app === b).length;
        return fb - fa;
      })
      .slice(0, 4);
    const reads = appsToPull.map((app) =>
      simRead(workspace, world, app, "overnight updates deadlines")
    );

    const steps: ActivityStep[] = [
      {
        id: `mb_lock_${Date.now()}`,
        actor: "BACKEND",
        actionType: "LOCK",
        agentName: "Daily Brief Orchestrator",
        badge: `Daily Sweep & Reconciliation · ${sweepTime}`,
        summary:
          reads.length > 0
            ? `Sweeping ${reads.map((r) => r.appName).join(", ")} strictly under ${workspace.accountIdentity}.`
            : `No connected apps to sweep for ${workspace.org} yet.`,
        timestamp: nowTimeLabel(),
        protocol: "SHIELD",
        latencyMs: 31,
      },
      ...reads.map((r, idx) => ({
        id: `mb_mcp_${Date.now() + 1 + idx}`,
        actor: "BACKEND" as const,
        actionType: "READ" as const,
        agentName: "Context & MCP Agent",
        badge: `${r.appName} · ${r.method}`,
        summary: r.summary,
        timestamp: nowTimeLabel(),
        appName: r.appName,
        protocol: "MCP" as const,
        latencyMs: r.latencyMs,
      })),
      {
        id: `mb_synth_${Date.now() + 10}`,
        actor: "BACKEND",
        actionType: "THINK",
        agentName: "Rules & Reconciliation Agent",
        badge: `${pulled.length} Open ${pulled.length === 1 ? "Item" : "Items"}`,
        summary:
          pulled.length === 0
            ? `Nothing needs attention across ${reads.length} app${reads.length === 1 ? "" : "s"} — everything flagged earlier has been handled.`
            : `${[
              [pulled.filter((p) => p.severity === "incident").length, "incident", "incidents"],
              [pulled.filter((p) => p.severity === "action").length, "action", "actions"],
              [pulled.filter((p) => p.severity === "fyi").length, "upcoming check", "upcoming checks"],
            ]
              .map(([n, one, many]) => `${n} ${n === 1 ? one : many}`)
              .join(", ")} flagged from live app state.`,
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
          <label
            title="Click to change Daily Brief sweep time"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB] px-2.5 text-[11px] font-medium text-[#475569] transition hover:border-[#94A3B8]"
          >
            <Clock className="h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="time"
              aria-label="Daily Brief sweep time"
              value={sweepTime}
              onChange={(e) => setSweepTime(e.target.value)}
              className="cursor-pointer bg-transparent font-mono text-[11px] text-[#171717] focus:outline-none"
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
            title={visibleItems.length > 0 ? "Refresh Daily Brief" : "Run Daily Brief"}
            aria-label={visibleItems.length > 0 ? "Refresh Daily Brief" : "Run Daily Brief"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#171717] text-white transition hover:bg-[#292929] active:scale-[0.96] disabled:opacity-55"
          >
            {isPulling ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : visibleItems.length > 0 ? (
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
      {visibleItems.length > 0 && (
        <div className="mt-3.5 overflow-hidden rounded-lg border border-[#DCE3ED]">
          <div className="divide-y divide-[#E6ECF4]">
            {(expandedBrief ? visibleItems : visibleItems.slice(0, 2)).map((item) => (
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

          {visibleItems.length > 2 && (
            <button
              type="button"
              onClick={() => setExpandedBrief((prev) => !prev)}
              className="flex w-full items-center justify-center border-t border-[#E6ECF4] bg-[#F6F8FB]/70 py-2 text-[12px] font-medium text-[#475569] transition hover:bg-[#EDF1F7] hover:text-[#171717]"
            >
              {expandedBrief
                ? "Show fewer updates ↑"
                : `Show ${visibleItems.length - 2} more updates ↓`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
