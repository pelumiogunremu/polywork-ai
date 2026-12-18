"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
  Globe,
  Loader2,
  Play,
  Plus,
  ShieldBan,
  ShieldCheck,
  Sparkles,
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

interface WorkspaceTodo {
  id: string;
  text: string;
  done: boolean;
}

const DEMO_STARTER_TODOS: Record<string, WorkspaceTodo[]> = {
  ops: [
    {
      id: "todo-ops-1",
      text: "Check ENG-214 status on Linear before tomorrow's 10 AM client demo",
      done: false,
    },
    {
      id: "todo-ops-2",
      text: "Confirm RetailFlow Portal 50% deposit proof before Monday kickoff",
      done: false,
    },
  ],
  marketing: [
    {
      id: "todo-mkt-1",
      text: "Fix Monday Buffer post event date from Dec 29 to Dec 19 and add UTM link",
      done: false,
    },
    {
      id: "todo-mkt-2",
      text: "Split LinkedIn impressions and Instagram views in the weekly scorecard",
      done: false,
    },
  ],
  instructor: [
    {
      id: "todo-inst-1",
      text: "Send TR-04 quick feedback on data leakage before train_test_split",
      done: false,
    },
    {
      id: "todo-inst-2",
      text: "Prompt TR-11 to re-upload the Day 4 notebook with no penalty",
      done: false,
    },
  ],
  freelance: [
    {
      id: "todo-dev-1",
      text: "Reply to KoraFresh founder with clear Phase 1 launch vs. Phase 2 quote",
      done: false,
    },
    {
      id: "todo-dev-2",
      text: "Audit https://kwarapulseai.lovable.app for quick UX conversion wins",
      done: false,
    },
  ],
};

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

function detectLiveTarget(text: string):
  | { type: "github"; repo: string }
  | { type: "url"; url: string }
  | null {
  const ghUrlMatch = text.match(
    /https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+)/i
  );
  if (ghUrlMatch) {
    return {
      type: "github",
      repo: ghUrlMatch[1].replace(/\.git$/i, "").replace(/[),.;]+$/, ""),
    };
  }

  const urlMatch = text.match(/https?:\/\/[^\s"'<>]+/i);
  if (urlMatch) {
    return {
      type: "url",
      url: urlMatch[0].replace(/[),.;]+$/, ""),
    };
  }

  const slugMatch = text.match(
    /(?:^|\s)([a-zA-Z][a-zA-Z0-9-]{1,38}\/[a-zA-Z0-9][a-zA-Z0-9_.-]{1,64})(?=\s|[.,;!?)]|$)/
  );
  if (slugMatch) {
    return {
      type: "github",
      repo: slugMatch[1].replace(/\.git$/i, ""),
    };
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
  onUpdateConnectors?: (connectors: Partial<WorkspaceConnectors>) => void;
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

  // Built-In Browser Drawer state
  const [browserOpen, setBrowserOpen] = useState(false);
  const [browserAddress, setBrowserAddress] = useState(
    "https://kwarapulseai.lovable.app"
  );
  const [iframeSrc, setIframeSrc] = useState(
    "https://kwarapulseai.lovable.app"
  );
  const [isAnalyzingBrowser, setIsAnalyzingBrowser] = useState(false);

  // Per-Job Today's To-Dos state (persisted in localStorage per workspace)
  const [todos, setTodos] = useState<WorkspaceTodo[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(`polywork_todos_${workspace.id}`);
        if (raw) {
          const parsed = JSON.parse(raw) as WorkspaceTodo[];
          if (Array.isArray(parsed)) return parsed;
        }
      } catch {
        // ignore storage errors
      }
    }
    return DEMO_STARTER_TODOS[workspace.id] || [];
  });
  const [newTodoText, setNewTodoText] = useState("");
  const [executingTodoId, setExecutingTodoId] = useState<string | null>(null);

  const [runningRoutineId, setRunningRoutineId] = useState<string | null>(null);
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>("all");
  const [profileOpen, setProfileOpen] = useState(false);
  const [deskError, setDeskError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        `polywork_todos_${workspace.id}`,
        JSON.stringify(todos)
      );
    } catch {
      // ignore storage errors
    }
  }, [workspace.id, todos]);

  const missingApp = useMemo(
    () => detectMissingApp(commandInput, workspace.connectedTools),
    [commandInput, workspace.connectedTools]
  );

  const openTodosCount = todos.filter((t) => !t.done).length;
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

  const executeTextInstruction = async (
    rawText: string,
    opts?: { fromTodoId?: string }
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || isRunningCommand) return;

    setIsRunningCommand(true);
    if (opts?.fromTodoId) setExecutingTodoId(opts.fromTodoId);
    setDeskError(null);

    const liveTarget = detectLiveTarget(trimmed);

    onLogSteps([
      createFrontendStep(
        "READ",
        liveTarget?.type === "github"
          ? `READ · Live GitHub (${liveTarget.repo})`
          : liveTarget?.type === "url"
            ? "READ · Live Website URL"
            : opts?.fromTodoId
              ? "READ · To-Do Executed"
              : "READ · Command Received",
        liveTarget?.type === "github"
          ? `Detected GitHub repo (${liveTarget.repo}) — pulling live commits & issues for ${workspace.org}.`
          : liveTarget?.type === "url"
            ? `Detected live URL (${liveTarget.url}) — fetching real page content for ${workspace.org}.`
            : `Running "${trimmed.slice(0, 72)}${trimmed.length > 72 ? "…" : ""}" inside ${workspace.org} (${workspace.accountIdentity}).`
      ),
    ]);

    try {
      const res =
        liveTarget?.type === "github"
          ? await fetch("/api/integrations/live", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                provider: "github",
                workspace,
                siblingWorkspaces,
                repo: liveTarget.repo,
                instruction: trimmed,
              }),
            })
          : liveTarget?.type === "url"
            ? await fetch("/api/integrations/live", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  provider: "url",
                  workspace,
                  siblingWorkspaces,
                  url: liveTarget.url,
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

      if (liveTarget?.type === "github" && onUpdateConnectors) {
        onUpdateConnectors({ githubRepo: data.repo || liveTarget.repo });
      }

      const newItem: ReviewItem = {
        id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        workspaceId: workspace.id,
        title: data.result.title,
        routineTrigger:
          liveTarget?.type === "github"
            ? `Live GitHub · ${data.repo || liveTarget.repo}`
            : liveTarget?.type === "url"
              ? "Live Website Audit"
              : opts?.fromTodoId
                ? "Today's To-Do"
                : "Command Bar",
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
      if (!opts?.fromTodoId) setCommandInput("");
      if (approvalFilter === "sent") setApprovalFilter("all");
    } catch {
      setDeskError("Network issue while running command. Please try again.");
    } finally {
      setIsRunningCommand(false);
      setExecutingTodoId(null);
    }
  };

  const handleRunCommand = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await executeTextInstruction(commandInput);
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTodoText.trim();
    if (!clean) return;
    setTodos((prev) => [
      { id: `todo_${Date.now()}`, text: clean, done: false },
      ...prev,
    ]);
    setNewTodoText("");
  };

  const handleToggleTodo = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const handleExecuteTodo = async (todo: WorkspaceTodo) => {
    const missing = detectMissingApp(todo.text, workspace.connectedTools);
    if (missing) {
      setCommandInput(todo.text);
      return;
    }
    await executeTextInstruction(todo.text, { fromTodoId: todo.id });
  };

  const handleBrowserGo = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = browserAddress.trim();
    if (!raw) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    setBrowserAddress(normalized);
    setIframeSrc(normalized);
  };

  const handleAnalyzeBrowserPage = async () => {
    const raw = browserAddress.trim();
    if (!raw || isAnalyzingBrowser) return;
    const targetUrl = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    setBrowserAddress(targetUrl);
    setIframeSrc(targetUrl);
    setIsAnalyzingBrowser(true);
    setDeskError(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        "READ · Built-In Browser",
        `Reading live page ${targetUrl} inside ${workspace.org}'s Workspace Browser.`
      ),
    ]);

    try {
      const res = await fetch("/api/integrations/live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "url",
          workspace,
          siblingWorkspaces,
          url: targetUrl,
          instruction: `Inspect and analyze ${targetUrl} through my ${workspace.role} lens at ${workspace.org}.`,
        }),
      });

      const data = await res.json();

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (!res.ok || !data.result) {
        setDeskError(
          data.error || "Could not read that website right now. Please try again."
        );
        return;
      }

      const newItem: ReviewItem = {
        id: `rev_browser_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        workspaceId: workspace.id,
        title: data.result.title,
        routineTrigger: "Workspace Browser Analysis",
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
      if (approvalFilter === "sent") setApprovalFilter("all");
    } catch {
      setDeskError("Network issue while reading website. Please try again.");
    } finally {
      setIsAnalyzingBrowser(false);
    }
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

  const habitsCount = workspace.learnedPatterns.length;

  return (
    <div className="space-y-8">
      {/* 1. Prominent Top Command Bar + Built-In Browser Toggle */}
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
            placeholder={`What do you want to do for ${workspace.org} right now? (e.g., Audit https://... or owner/repo)`}
            className="h-[38px] min-w-0 flex-1 bg-transparent text-[13.5px] text-[#171717] placeholder:text-[#94A3B8] focus:outline-none disabled:opacity-60"
          />

          <button
            type="button"
            onClick={() => setBrowserOpen((prev) => !prev)}
            className={`inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] border px-3 text-[12.5px] font-medium transition active:scale-[0.98] ${
              browserOpen
                ? "border-[#171717] bg-[#EDF1F7] text-[#171717]"
                : "border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F6F8FB] hover:text-[#171717]"
            }`}
            title="Toggle Built-In Workspace Browser"
          >
            <Globe className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Browser</span>
          </button>

          <button
            type="submit"
            disabled={isRunningCommand || !commandInput.trim()}
            className="inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] bg-[#171717] px-4 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isRunningCommand && !executingTodoId ? (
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

        {/* Sleek Built-In Browser Drawer */}
        {browserOpen && (
          <div className="animate-slide-fade overflow-hidden rounded-xl border border-[#DCE3ED] bg-white">
            <form
              onSubmit={handleBrowserGo}
              className="flex flex-wrap items-center gap-2 border-b border-[#E6ECF4] bg-[#F6F8FB] px-3.5 py-2.5"
            >
              <Globe className="h-4 w-4 shrink-0 text-[#64748B]" />
              <input
                type="text"
                value={browserAddress}
                onChange={(e) => setBrowserAddress(e.target.value)}
                placeholder="https://..."
                className="min-w-0 flex-1 rounded-[8px] border border-[#DCE3ED] bg-white px-3 py-1.5 text-[12.5px] text-[#171717] focus:border-[#94A3B8] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12px] font-medium text-[#171717] transition hover:bg-[#EDF1F7] active:scale-[0.98]"
              >
                Go
              </button>
              <button
                type="button"
                onClick={handleAnalyzeBrowserPage}
                disabled={isAnalyzingBrowser || !browserAddress.trim()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] bg-[#171717] px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:opacity-50"
              >
                {isAnalyzingBrowser ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Reading...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Read &amp; Analyze Page
                  </>
                )}
              </button>
            </form>

            <iframe
              src={iframeSrc}
              title={`${workspace.org} Workspace Browser`}
              sandbox="allow-scripts allow-same-origin allow-forms"
              className="h-[340px] w-full bg-white"
            />

            <p className="border-t border-[#E6ECF4] bg-[#F6F8FB] px-3.5 py-2 text-[11.5px] text-[#64748B]">
              Some sites block embedded previews — click{" "}
              <strong className="font-medium text-[#171717]">
                Read &amp; Analyze Page
              </strong>{" "}
              to inspect any live URL directly with your workspace assistant.
            </p>
          </div>
        )}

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

      {/* 2. Per-Job Today's To-Dos Notebook */}
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
            Today&apos;s To-Dos
          </h2>
          <span className="tabular-nums text-[12px] text-[#64748B]">
            {openTodosCount} open
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4]">
          {/* Inline Add To-Do Row */}
          <form
            onSubmit={handleAddTodo}
            className="flex items-center gap-2 px-4 py-2.5 sm:px-5"
          >
            <Plus className="h-4 w-4 shrink-0 text-[#94A3B8]" />
            <input
              type="text"
              value={newTodoText}
              onChange={(e) => setNewTodoText(e.target.value)}
              placeholder={`Add a to-do for ${workspace.org}...`}
              className="min-w-0 flex-1 bg-transparent py-1 text-[13.5px] text-[#171717] placeholder:text-[#94A3B8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newTodoText.trim()}
              className="inline-flex shrink-0 items-center rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Add
            </button>
          </form>

          {todos.length === 0 ? (
            <div className="px-5 py-5 text-[12.5px] text-[#64748B]">
              Jot down your daily to-dos for {workspace.org} above — then click{" "}
              <strong className="font-medium text-[#171717]">Execute →</strong>{" "}
              on any item to have your assistant handle it.
            </div>
          ) : (
            todos.map((todo) => {
              const isExecuting = executingTodoId === todo.id;
              return (
                <div
                  key={todo.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-[#F6F8FB]/60 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleTodo(todo.id)}
                      aria-label={
                        todo.done ? "Mark to-do open" : "Mark to-do done"
                      }
                      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition ${
                        todo.done
                          ? "border-[#171717] bg-[#171717] text-white"
                          : "border-[#CBD5E1] bg-white hover:border-[#64748B]"
                      }`}
                    >
                      {todo.done && <Check className="h-3 w-3 stroke-[2.5]" />}
                    </button>
                    <span
                      className={`truncate text-[13.5px] transition ${
                        todo.done
                          ? "text-[#94A3B8] line-through"
                          : "text-[#171717]"
                      }`}
                    >
                      {todo.text}
                    </span>
                  </div>

                  {!todo.done && (
                    <button
                      type="button"
                      onClick={() => handleExecuteTodo(todo)}
                      disabled={isRunningCommand}
                      className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isExecuting ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Running...
                        </>
                      ) : (
                        <>
                          Execute
                          <ArrowRight className="h-3 w-3" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 3. Today's Routines — Single Grouped Hairline Card (or Calm Empty State) */}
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

      {/* 4. Ready to Approve — Pill Filter Chips + Review Cards */}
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

      {/* 5. Rules & Memory — Shortened Clean Collapsible Hairline Card */}
      <section>
        <h2 className="mb-3 font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
          Rules &amp; Memory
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
                Rules &amp; Habits
              </span>
              <span className="tabular-nums rounded-full bg-[#EDF1F7] px-2 py-0.5 text-[11.5px] font-medium text-[#475569]">
                {habitsCount} saved {habitsCount === 1 ? "habit" : "habits"}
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
