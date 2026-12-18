"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
  GitBranch,
  Loader2,
  Play,
  Plug,
  Plus,
  Send,
  ShieldBan,
  ShieldCheck,
  Sparkles,
  Webhook,
  Wrench,
  X,
} from "lucide-react";
import {
  ActivityStep,
  BlockedWorkspaceRef,
  ExecutionReceipt,
  ReviewItem,
  Workspace,
  WorkspaceConnectors,
  WorkspaceRoutine,
} from "@/types/polywork";
import { ReviewCard } from "./ReviewCard";
import { cleanPlainEnglish, createFrontendStep } from "./ui-helpers";

type ApprovalFilter = "waiting" | "sent" | "all";
type RoutineCadenceChoice = "Daily" | "Weekly" | "On Demand";

const DETECTABLE_APPS: { name: string; keywords: string[] }[] = [
  { name: "Linear", keywords: ["linear"] },
  { name: "Slack", keywords: ["slack"] },
  { name: "GitHub", keywords: ["github", "pull request"] },
  { name: "WhatsApp", keywords: ["whatsapp"] },
  { name: "Buffer", keywords: ["buffer"] },
  { name: "Figma", keywords: ["figma"] },
  { name: "Google Classroom", keywords: ["google classroom", "classroom"] },
  { name: "Google Sheets", keywords: ["google sheets", "spreadsheet"] },
  { name: "Calendar", keywords: ["calendar"] },
  { name: "Notion", keywords: ["notion"] },
  { name: "Attio", keywords: ["attio"] },
  { name: "Paystack", keywords: ["paystack"] },
  { name: "Trello", keywords: ["trello"] },
];

function detectMissingApp(
  text: string,
  connectedTools: string[]
): string | null {
  const lower = text.toLowerCase();
  if (!lower.trim()) return null;
  const connectedLower = connectedTools.map((t) => t.toLowerCase());

  for (const app of DETECTABLE_APPS) {
    const mentioned = app.keywords.some((kw) =>
      new RegExp(`\\b${kw.replace(/\s+/g, "\\s+")}\\b`, "i").test(lower)
    );
    if (!mentioned) continue;

    const alreadyConnected = connectedLower.some(
      (tool) =>
        tool.includes(app.name.toLowerCase()) ||
        app.keywords.some((kw) => tool.includes(kw))
    );
    if (!alreadyConnected) {
      return app.name;
    }
  }
  return null;
}

interface WorkDeskProps {
  workspace: Workspace;
  siblingWorkspaces: BlockedWorkspaceRef[];
  items: ReviewItem[];
  onLogSteps: (steps: ActivityStep[]) => void;
  onAddReviewItem: (item: ReviewItem) => void;
  onConnectApp: (appName: string) => void;
  onUpdateConnectors: (connectors: Partial<WorkspaceConnectors>) => void;
  onSaveRoutine: (routine: WorkspaceRoutine) => void;
  onItemApproved: (
    itemId: string,
    finalContent: string,
    receipt: ExecutionReceipt
  ) => void;
  onItemRevised: (
    itemId: string,
    updated: Partial<ReviewItem>,
    revisionNote: string
  ) => void;
}

export function WorkDesk({
  workspace,
  siblingWorkspaces,
  items,
  onLogSteps,
  onAddReviewItem,
  onConnectApp,
  onUpdateConnectors,
  onSaveRoutine,
  onItemApproved,
  onItemRevised,
}: WorkDeskProps) {
  const [commandInput, setCommandInput] = useState("");
  const [isRunningCommand, setIsRunningCommand] = useState(false);
  const [lastCommand, setLastCommand] = useState<string | null>(null);
  const [routineCadence, setRoutineCadence] =
    useState<RoutineCadenceChoice>("Daily");

  const [runningRoutineId, setRunningRoutineId] = useState<string | null>(null);
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>("all");
  const [connectorsOpen, setConnectorsOpen] = useState(false);
  const [githubRepo, setGithubRepo] = useState(
    workspace.connectors?.githubRepo || "pelumiogunremu/polywork-ai"
  );
  const [isPullingGithub, setIsPullingGithub] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);

  const [zapierMcpUrl, setZapierMcpUrl] = useState(
    workspace.connectors?.zapierMcpUrl || ""
  );
  const [isConnectingMcp, setIsConnectingMcp] = useState(false);
  const [mcpError, setMcpError] = useState<string | null>(null);
  const [discoveredTools, setDiscoveredTools] = useState<
    { name: string; description?: string }[]
  >([]);

  const [webhookUrl, setWebhookUrl] = useState(
    workspace.connectors?.webhookUrl || ""
  );
  const [webhookSaved, setWebhookSaved] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [deskError, setDeskError] = useState<string | null>(null);

  const hasLiveConnector = Boolean(
    workspace.connectors?.zapierMcpUrl || workspace.connectors?.webhookUrl
  );

  const missingApp = useMemo(
    () => detectMissingApp(commandInput, workspace.connectedTools),
    [commandInput, workspace.connectedTools]
  );

  const waitingItems = items.filter((i) => i.status !== "approved");
  const sentItems = items.filter((i) => i.status === "approved");

  const visibleItems =
    approvalFilter === "waiting"
      ? waitingItems
      : approvalFilter === "sent"
        ? sentItems
        : [...waitingItems, ...sentItems];

  const handleConnectMissingApp = (appName: string) => {
    onConnectApp(appName);
    onLogSteps([
      createFrontendStep(
        "READ",
        `READ · ${appName} Connected`,
        `Connected ${appName} strictly to ${workspace.org} (${workspace.accountIdentity}). Ready to run.`
      ),
    ]);
  };

  const handleRunCommand = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = commandInput.trim();
    if (!trimmed || isRunningCommand) return;

    setIsRunningCommand(true);
    setDeskError(null);

    const urlMatch = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
    const extractedUrl = urlMatch ? urlMatch[0].replace(/[),.;]+$/, "") : null;

    onLogSteps([
      createFrontendStep(
        "READ",
        extractedUrl ? "READ · Live Website URL" : "READ · Command Received",
        extractedUrl
          ? `Detected live URL (${extractedUrl}) — fetching real page content for ${workspace.org}.`
          : `Running "${trimmed.slice(0, 72)}${trimmed.length > 72 ? "…" : ""}" inside ${workspace.org} (${workspace.accountIdentity}).`
      ),
    ]);

    try {
      const res = extractedUrl
        ? await fetch("/api/integrations/live", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              provider: "url",
              workspace,
              siblingWorkspaces,
              url: extractedUrl,
              instruction: trimmed,
            }),
          })
        : await fetch("/api/agent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              workspace,
              siblingWorkspaces,
              input: trimmed,
            }),
          });

      const data = await res.json();

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (!res.ok || !data.result) {
        setDeskError(
          data.error || "Could not run that right now. Please try again."
        );
        return;
      }

      const newItem: ReviewItem = {
        id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        workspaceId: workspace.id,
        title: data.result.title,
        routineTrigger: extractedUrl ? "Live Website Audit" : "Command Bar",
        priority: data.result.priority,
        status: "pending",
        createdAt: "Just now",
        confidence: data.result.confidence,
        draftContent: data.result.draftContent,
        dispatchTarget: {
          app: workspace.connectedTools[0] || "Work Email",
          recipient: workspace.people.reportsTo || "Team",
          accountUsed: workspace.accountIdentity,
        },
        reasoning: {
          sopApplied: data.result.sopApplied || [],
          evidenceChecked: data.result.evidenceChecked || [],
          riskFlag: data.result.riskFlag,
          timeSavedMins: data.result.timeSavedMins || 20,
        },
      };

      onAddReviewItem(newItem);
      setLastCommand(trimmed);
      setCommandInput("");
      if (approvalFilter === "sent") setApprovalFilter("all");
    } catch {
      setDeskError("Network issue while running command. Please try again.");
    } finally {
      setIsRunningCommand(false);
    }
  };

  const handlePullLiveGithub = async () => {
    const repo = githubRepo.trim();
    if (!repo || isPullingGithub) return;

    setIsPullingGithub(true);
    setGithubError(null);
    setDeskError(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        `READ · GitHub Sync (${repo})`,
        `Requesting live commits and open issues from ${repo} for ${workspace.org}.`
      ),
    ]);

    try {
      const res = await fetch("/api/integrations/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "github",
          workspace,
          siblingWorkspaces,
          repo,
        }),
      });

      const data = await res.json();

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (!res.ok || !data.result) {
        setGithubError(
          data.error || "Could not pull that repository right now."
        );
        return;
      }

      onUpdateConnectors({ githubRepo: data.repo || repo });

      const newItem: ReviewItem = {
        id: `rev_gh_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        workspaceId: workspace.id,
        title: data.result.title,
        routineTrigger: `Live GitHub · ${data.repo || repo}`,
        priority: data.result.priority,
        status: "pending",
        createdAt: "Just now",
        confidence: data.result.confidence,
        draftContent: data.result.draftContent,
        dispatchTarget: {
          app: workspace.connectedTools[0] || "Work Email",
          recipient: workspace.people.reportsTo || "Team",
          accountUsed: workspace.accountIdentity,
        },
        reasoning: {
          sopApplied: data.result.sopApplied || [],
          evidenceChecked: data.result.evidenceChecked || [],
          riskFlag: data.result.riskFlag,
          timeSavedMins: data.result.timeSavedMins || 25,
        },
      };

      onAddReviewItem(newItem);
      if (approvalFilter === "sent") setApprovalFilter("all");
    } catch {
      setGithubError("Network issue while pulling GitHub repository.");
    } finally {
      setIsPullingGithub(false);
    }
  };

  const handleConnectZapierMcp = async () => {
    const url = zapierMcpUrl.trim();
    if (!url || isConnectingMcp) return;

    setIsConnectingMcp(true);
    setMcpError(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        "READ · Zapier MCP Handshake",
        `Connecting Zapier MCP server strictly for ${workspace.org}.`
      ),
    ]);

    try {
      const res = await fetch("/api/integrations/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "zapier_mcp",
          workspace,
          zapierMcpUrl: url,
        }),
      });

      const data = await res.json();

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (!res.ok) {
        setMcpError(data.error || "Could not connect to Zapier MCP server.");
        return;
      }

      onUpdateConnectors({ zapierMcpUrl: url });
      setDiscoveredTools(Array.isArray(data.tools) ? data.tools : []);
    } catch {
      setMcpError("Network issue while connecting to Zapier MCP.");
    } finally {
      setIsConnectingMcp(false);
    }
  };

  const handleSaveWebhook = () => {
    const cleanUrl = webhookUrl.trim();
    onUpdateConnectors({ webhookUrl: cleanUrl || undefined });
    setWebhookSaved(Boolean(cleanUrl));
    onLogSteps([
      createFrontendStep(
        "LOCK",
        cleanUrl ? "LOCK · Webhook Saved" : "LOCK · Webhook Cleared",
        cleanUrl
          ? `Saved live outbound webhook for ${workspace.org}. Approve & Send will now deliver live.`
          : `Cleared outbound webhook for ${workspace.org}.`
      ),
    ]);
  };

  const handleSaveAsRoutine = () => {
    if (!lastCommand) return;
    const cleanName =
      lastCommand.length > 52
        ? `${lastCommand.slice(0, 49).trim()}…`
        : lastCommand;

    const newRoutine: WorkspaceRoutine = {
      id: `routine_${Date.now()}`,
      name: cleanName,
      cadence: routineCadence,
      primitive:
        workspace.workMode === "Execute"
          ? "scope_guard"
          : workspace.workMode === "Hybrid"
            ? "exception_loop"
            : "truth_vs_claims",
      description: `Saved from your command: "${lastCommand}"`,
      targetApp: workspace.connectedTools[0] || "Work Email",
      recipient: workspace.people.reportsTo || "Team",
      sampleSignals: [lastCommand],
    };

    onSaveRoutine(newRoutine);
    onLogSteps([
      createFrontendStep(
        "WRITE",
        "WRITE · Routine Saved",
        `Saved "${cleanName}" (${routineCadence}) to ${workspace.org}'s 1-click routines.`
      ),
    ]);
    setLastCommand(null);
  };

  const handleRunRoutine = async (routine: WorkspaceRoutine) => {
    if (runningRoutineId) return;
    setRunningRoutineId(routine.id);
    setDeskError(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        `READ · ${routine.name}`,
        `Started "${routine.name}" for ${workspace.org} using ${workspace.connectedTools.slice(0, 2).join(" & ") || "connected apps"}.`
      ),
    ]);

    try {
      const res = await fetch("/api/routines/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace,
          siblingWorkspaces,
          routineId: routine.id,
        }),
      });

      const data = await res.json();

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (!res.ok || !data.result) {
        setDeskError(
          data.error || "Could not run this routine right now. Please try again."
        );
        return;
      }

      const newItem: ReviewItem = {
        id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        workspaceId: workspace.id,
        title: data.result.title,
        routineTrigger: `${routine.name} (${routine.cadence})`,
        priority: data.result.priority,
        status: "pending",
        createdAt: "Just now",
        confidence: data.result.confidence,
        draftContent: data.result.draftContent,
        dispatchTarget: data.dispatchTarget || {
          app: routine.targetApp,
          recipient: routine.recipient,
          accountUsed: workspace.accountIdentity,
        },
        reasoning: {
          sopApplied: data.result.sopApplied || [],
          evidenceChecked: data.result.evidenceChecked || [],
          riskFlag: data.result.riskFlag,
          timeSavedMins: data.result.timeSavedMins || 25,
        },
      };

      onAddReviewItem(newItem);
      if (approvalFilter === "sent") setApprovalFilter("all");
    } catch {
      setDeskError("Network issue while running routine. Please try again.");
    } finally {
      setRunningRoutineId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Prominent Top Command Bar */}
      <section className="space-y-2.5">
        <form
          onSubmit={handleRunCommand}
          className="flex items-center gap-2 rounded-xl border border-[#DCE3ED] bg-white p-1.5 pl-4 transition focus-within:border-[#171717] focus-within:ring-2 focus-within:ring-[#171717]/10"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[#6B3FC2]" />
          <input
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            disabled={isRunningCommand}
            placeholder={`What do you want to do for ${workspace.org} right now? (e.g., Review current tickets on Linear)`}
            className="h-[38px] min-w-0 flex-1 bg-transparent text-[13.5px] text-[#171717] placeholder:text-[#94A3B8] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isRunningCommand || !commandInput.trim()}
            className="inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] bg-[#171717] px-4 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isRunningCommand ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Running
              </>
            ) : (
              <>
                Run
                <CornerDownLeft className="h-3.5 w-3.5 opacity-70" />
              </>
            )}
          </button>
        </form>

        {/* Smart Connector Check Notice */}
        {missingApp && (
          <div className="animate-slide-fade flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#DCE3ED] bg-white px-4 py-2.5">
            <p className="text-[12.5px] text-[#475569]">
              <strong className="font-semibold text-[#171717]">
                {missingApp}
              </strong>{" "}
              isn&apos;t connected to {workspace.org} yet.
            </p>
            <button
              type="button"
              onClick={() => handleConnectMissingApp(missingApp)}
              className="inline-flex items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.97]"
            >
              <Plus className="h-3.5 w-3.5" />
              Connect {missingApp}
            </button>
          </div>
        )}

        {/* Organic Living Routine Suggestion Strip */}
        {lastCommand && (
          <div className="animate-slide-fade flex flex-col gap-2.5 rounded-xl border border-[#DCE3ED] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2 text-[12.5px] text-[#334155]">
              <span className="shrink-0 text-[#6B3FC2]">✦</span>
              <span className="truncate">
                Save{" "}
                <strong className="font-medium text-[#171717]">
                  &ldquo;{lastCommand}&rdquo;
                </strong>{" "}
                as a recurring routine?
              </span>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <div className="inline-flex rounded-[8px] bg-[#EDF1F7] p-0.5 text-[11.5px]">
                {(["Daily", "Weekly", "On Demand"] as RoutineCadenceChoice[]).map(
                  (cadence) => (
                    <button
                      key={cadence}
                      type="button"
                      onClick={() => setRoutineCadence(cadence)}
                      className={`rounded-[6px] px-2 py-1 font-medium transition ${
                        routineCadence === cadence
                          ? "bg-white text-[#171717] shadow-2xs"
                          : "text-[#64748B] hover:text-[#171717]"
                      }`}
                    >
                      {cadence}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                onClick={handleSaveAsRoutine}
                className="inline-flex items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.97]"
              >
                <Plus className="h-3.5 w-3.5" />
                Save Routine
              </button>

              <button
                type="button"
                onClick={() => setLastCommand(null)}
                aria-label="Dismiss routine suggestion"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] text-[#94A3B8] transition hover:bg-[#EDF1F7] hover:text-[#171717]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>

      {deskError && (
        <div className="rounded-xl border border-[#FCA5A5] bg-[#FEECEC] px-4 py-3 text-[13px] text-[#B91C1C]">
          {deskError}
        </div>
      )}

      {/* 2. Today's Routines — Single Grouped Hairline Card (or Calm Empty State) */}
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
            Today&apos;s Routines
          </h2>
          <span className="tabular-nums text-[12px] text-[#64748B]">
            {workspace.routines.length}{" "}
            {workspace.routines.length === 1 ? "routine" : "routines"}
          </span>
        </div>

        {workspace.routines.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white/70 px-6 py-7 text-center">
            <p className="text-[13px] text-[#64748B]">
              No routines saved yet. Run any task above and save it as a 1-click
              routine as your workflow takes shape.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4]">
            {workspace.routines.map((routine) => {
              const isRunning = runningRoutineId === routine.id;
              return (
                <div
                  key={routine.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-[#F6F8FB]/60 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#171717]">
                      {routine.name}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                      {routine.cadence} · {routine.targetApp} · To{" "}
                      {routine.recipient}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRunRoutine(routine)}
                    disabled={Boolean(runningRoutineId)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Running...
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-current" />
                        Run Now
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Ready to Approve — Pill Filter Chips + Review Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
            Ready to Approve
          </h2>

          <div
            role="group"
            aria-label="Filter drafts"
            className="inline-flex items-center gap-1.5"
          >
            {(
              [
                {
                  id: "waiting" as const,
                  label: "Waiting",
                  count: waitingItems.length,
                },
                {
                  id: "sent" as const,
                  label: "Sent",
                  count: sentItems.length,
                },
                {
                  id: "all" as const,
                  label: "All",
                  count: items.length,
                },
              ]
            ).map((chip) => {
              const active = approvalFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setApprovalFilter(chip.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium transition active:scale-[0.98] ${
                    active
                      ? "bg-[#171717] text-white"
                      : "bg-[#E3E9F2] text-[#334155] hover:bg-[#DCE3ED] hover:text-[#171717]"
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`tabular-nums text-[11.5px] ${
                      active ? "text-white/75" : "text-[#64748B]"
                    }`}
                  >
                    {chip.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-10 text-center">
            <p className="text-[14px] font-medium text-[#171717]">
              {approvalFilter === "sent"
                ? `No sent receipts yet for ${workspace.org}`
                : `All clear for ${workspace.org}`}
            </p>
            <p className="mt-1 text-[12.5px] text-[#64748B]">
              Type a task in the command bar above or run a routine to prepare a
              draft.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleItems.map((item) => (
              <ReviewCard
                key={item.id}
                item={item}
                workspace={workspace}
                siblingWorkspaces={siblingWorkspaces}
                onLogSteps={onLogSteps}
                onItemApproved={onItemApproved}
                onItemRevised={onItemRevised}
              />
            ))}
          </div>
        )}
      </section>

      {/* 4. Sleek Collapsible Live Connectors Section */}
      <section>
        <div className="overflow-hidden rounded-xl border border-[#DCE3ED] bg-white">
          <button
            type="button"
            onClick={() => setConnectorsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-[#F6F8FB]/70 sm:px-5"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <Plug className="h-4 w-4 text-[#475569]" />
              <span className="text-[13.5px] font-medium text-[#171717]">
                Live Connectors · Zapier MCP, GitHub &amp; Webhooks
              </span>
              {hasLiveConnector && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F6EE] px-2 py-0.5 text-[11px] font-medium text-[#147A4B]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#147A4B]" />
                  Live
                </span>
              )}
            </div>
            {connectorsOpen ? (
              <ChevronUp className="h-4 w-4 text-[#64748B]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#64748B]" />
            )}
          </button>

          {connectorsOpen && (
            <div className="border-t border-[#E6ECF4] divide-y divide-[#E6ECF4]">
              {/* Row 1 — Live GitHub Repo Sync */}
              <div className="px-4 py-4 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="connector-github"
                      className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#171717]"
                    >
                      <GitBranch className="h-3.5 w-3.5 text-[#475569]" />
                      Live GitHub Repo Sync
                    </label>
                    <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                      Pull real recent commits &amp; open issues directly into{" "}
                      {workspace.org}.
                    </p>
                    <input
                      id="connector-github"
                      type="text"
                      value={githubRepo}
                      onChange={(e) => setGithubRepo(e.target.value)}
                      placeholder="owner/repo (e.g. pelumiogunremu/polywork-ai)"
                      className="mt-2 w-full rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB]/60 px-3 py-1.5 text-[13px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#94A3B8] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handlePullLiveGithub}
                    disabled={isPullingGithub || !githubRepo.trim()}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPullingGithub ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Pulling...
                      </>
                    ) : (
                      "Pull Live Repo"
                    )}
                  </button>
                </div>
                {githubError && (
                  <p className="mt-2 text-[12px] text-[#B91C1C]">{githubError}</p>
                )}
              </div>

              {/* Row 2 — Zapier MCP (7,000+ Apps) */}
              <div className="px-4 py-4 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="connector-zapier"
                      className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#171717]"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#6B3FC2]" />
                      Zapier MCP (7,000+ Apps)
                    </label>
                    <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                      Paste your Zapier MCP Server URL to discover live tools
                      strictly for {workspace.org}.
                    </p>
                    <input
                      id="connector-zapier"
                      type="url"
                      value={zapierMcpUrl}
                      onChange={(e) => setZapierMcpUrl(e.target.value)}
                      placeholder="https://mcp.zapier.com/..."
                      className="mt-2 w-full rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB]/60 px-3 py-1.5 text-[13px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#94A3B8] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleConnectZapierMcp}
                    disabled={isConnectingMcp || !zapierMcpUrl.trim()}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isConnectingMcp ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      "Connect & Discover"
                    )}
                  </button>
                </div>

                {mcpError && (
                  <p className="mt-2 text-[12px] text-[#B91C1C]">{mcpError}</p>
                )}

                {discoveredTools.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {discoveredTools.map((tool) => (
                      <span
                        key={tool.name}
                        className="inline-flex items-center gap-1 rounded-md bg-[#E6F6EE] px-2 py-0.5 text-[11px] font-medium text-[#147A4B]"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {tool.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Row 3 — Live Slack / Zapier Outbound Webhook */}
              <div className="px-4 py-4 sm:px-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="connector-webhook"
                      className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#171717]"
                    >
                      <Webhook className="h-3.5 w-3.5 text-[#475569]" />
                      Live Slack / Zapier Outbound Webhook
                    </label>
                    <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                      When you click Approve &amp; Send, PolyWork delivers the
                      approved message live to this webhook.
                    </p>
                    <input
                      id="connector-webhook"
                      type="url"
                      value={webhookUrl}
                      onChange={(e) => {
                        setWebhookUrl(e.target.value);
                        setWebhookSaved(false);
                      }}
                      placeholder="https://hooks.slack.com/services/... or https://hooks.zapier.com/..."
                      className="mt-2 w-full rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB]/60 px-3 py-1.5 text-[13px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#94A3B8] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveWebhook}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
                  >
                    <Send className="h-3.5 w-3.5 text-[#475569]" />
                    Save Webhook
                  </button>
                </div>

                {(webhookSaved || workspace.connectors?.webhookUrl) && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#147A4B]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Webhook active — Approve &amp; Send will deliver live.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Job Rules & What It Learned About You — Collapsible Hairline Card */}
      <section>
        <h2 className="mb-3 font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
          Job Rules &amp; Memory
        </h2>

        <div className="overflow-hidden rounded-xl border border-[#DCE3ED] bg-white">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-[#F6F8FB]/70 sm:px-5"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#147A4B]" />
              <span className="text-[13.5px] font-medium text-[#171717]">
                Your Rules, Red Lines &amp; What It Learned About You
              </span>
              <span className="tabular-nums rounded-full bg-[#EDF1F7] px-2 py-0.5 text-[11.5px] font-medium text-[#475569]">
                {workspace.learnedPatterns.length} saved habits
              </span>
            </div>
            {profileOpen ? (
              <ChevronUp className="h-4 w-4 text-[#64748B]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#64748B]" />
            )}
          </button>

          {profileOpen && (
            <div className="space-y-4 border-t border-[#E6ECF4] px-4 py-4 text-[12.5px] sm:px-5">
              {/* Connected Apps */}
              <div>
                <p className="flex items-center gap-1.5 font-semibold text-[#334155]">
                  <Wrench className="h-3.5 w-3.5 text-[#64748B]" />
                  Connected Apps ({workspace.accountIdentity})
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {workspace.connectedTools.map((tool) => (
                    <span
                      key={tool}
                      className="rounded-md border border-[#DCE3ED] bg-[#F6F8FB] px-2.5 py-1 text-[11.5px] font-medium text-[#334155]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Your Rules */}
                <div className="rounded-[10px] border border-[#E6ECF4] bg-[#F6F8FB] p-3.5">
                  <p className="font-semibold text-[#171717]">Your Rules</p>
                  <ul className="mt-2 space-y-1.5 text-[#475569]">
                    {workspace.sopRules.map((rule, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#171717]" />
                        <span>{cleanPlainEnglish(rule)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Red Lines */}
                <div className="rounded-[10px] bg-[#FEECEC]/70 p-3.5">
                  <p className="flex items-center gap-1.5 font-semibold text-[#B91C1C]">
                    <ShieldBan className="h-3.5 w-3.5" />
                    Red Lines (Never Do)
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[#7F1D1D]">
                    {workspace.neverDoRules.map((rule, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B91C1C]" />
                        <span>{cleanPlainEnglish(rule)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* What It Learned About You */}
              <div className="rounded-[10px] bg-[#E6F6EE]/80 p-3.5">
                <p className="flex items-center gap-1.5 font-semibold text-[#147A4B]">
                  <Sparkles className="h-3.5 w-3.5" />
                  What It Learned About You
                </p>
                <ul className="mt-2 space-y-1.5 text-[#14532D]">
                  {workspace.learnedPatterns.map((habit, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#147A4B]" />
                      <span>{cleanPlainEnglish(habit)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
