"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  CornerDownLeft,
  History,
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
import type { SimWorld } from "@/lib/sim/types";
import { ReviewCard } from "./ReviewCard";
import { RoutinePlanTab } from "./RoutinePlanTab";
import { MorningBriefCard } from "./MorningBriefCard";
import { AppBrandLogo } from "./AppLogos";
import { getMcpAppProfile } from "@/lib/mcp-catalog";
import { cleanPlainEnglish, createFrontendStep, safeJson } from "./ui-helpers";

function getCurrentSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    let sid = sessionStorage.getItem("polywork_session_id");
    if (!sid) {
      sid = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      sessionStorage.setItem("polywork_session_id", sid);
    }
    return sid;
  } catch {
    return "fallback";
  }
}

type ApprovalFilter = "waiting" | "sent" | "all";
type DeskTab = "work" | "routines" | "rules";

const DEMO_RESUME_CONTEXT: Record<string, string> = {
  ops: "Finish ENG-214 client demo check in Linear",
  marketing: "Finalize Monday Buffer post & UTM links",
  instructor: "Complete Lab 4 feedback in Google Classroom",
  freelance: "Continue checkout page redesign in Figma",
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

  // Only treat bare owner/repo as GitHub when the user explicitly mentions GitHub/repo/PR/commit/issues
  // so normal English like "UI/UX", "CI/CD", "Linear/GitHub", or "Q1/Q2" never triggers a GitHub 404.
  if (/\b(github|repo|repository|commit|commits|pull request|pr|issues)\b/i.test(text)) {
    const slugMatch = text.match(
      /(?:^|\s)([a-zA-Z][a-zA-Z0-9-]{1,38}\/[a-zA-Z0-9][a-zA-Z0-9_.-]{1,64})(?=\s|[.,;!?)]|$)/
    );
    if (slugMatch) {
      return {
        type: "github",
        repo: slugMatch[1].replace(/\.git$/i, ""),
      };
    }
  }

  return null;
}

function detectTargetAppFromInput(
  text: string,
  liveTarget: { type: "github"; repo: string } | { type: "url"; url: string } | null,
  fallbackApp: string
): string {
  if (liveTarget?.type === "github") return "GitHub";
  const lower = text.toLowerCase();
  if (/\bfigma\b/.test(lower)) return "Figma";
  if (/\blinear\b/.test(lower)) return "Linear";
  if (/\bgithub\b|\bpull request\b|\bcommit/.test(lower)) return "GitHub";
  if (/\bbuffer\b/.test(lower)) return "Buffer";
  if (/\bclassroom\b/.test(lower)) return "Google Classroom";
  if (/\bwhatsapp\b/.test(lower)) return "WhatsApp";
  if (/\bslack\b/.test(lower)) return "Slack";
  if (/\bgoogle sheets\b|\bspreadsheet\b/.test(lower)) return "Google Sheets";
  if (/\bemail\b|\bmail\b|\bwebmail\b/.test(lower)) return "Email";
  if (liveTarget?.type === "url") return "Live Website";
  return fallbackApp;
}

interface WorkDeskProps {
  workspace: Workspace;
  siblingWorkspaces: BlockedWorkspaceRef[];
  items: ReviewItem[];
  onLogSteps: (steps: ActivityStep[]) => void;
  onAddReviewItem: (item: ReviewItem) => void;
  onConnectApp: (appName: string) => void;
  onUpdateConnectors?: (
    workspaceId: string,
    connectors: Partial<WorkspaceConnectors>
  ) => void;
  onSaveRoutine: (routine: WorkspaceRoutine) => void;
  onDeleteRoutine?: (routineId: string) => void;
  onDeleteItem?: (itemId: string) => void;
  onClearItems?: () => void;
  onItemApproved: (
    itemId: string,
    finalContent: string,
    receipt: ExecutionReceipt,
    simWorld?: SimWorld
  ) => void;
  onItemRevised: (
    itemId: string,
    updated: Partial<ReviewItem>,
    revisionNote: string
  ) => void;
  onFocusLiveActivity?: () => void;
  onOpenCareer?: () => void;
}

function getDynamicPromptsForWorkspace(workspace: Workspace): string[] {
  const hay = `${workspace.role} ${workspace.name} ${workspace.org}`.toLowerCase();
  if (/market|growth|media|content|social|brand/.test(hay)) {
    return [
      "Audit Monday's Buffer post queue for typos, missing UTM links, and combined reach errors.",
      "Draft a crisp Friday growth scorecard keeping LinkedIn and Instagram metrics separate.",
      "Check the senior partner calendar and flag any unvetted leads booked with <72h notice.",
    ];
  }
  if (/teach|instruct|data|ml|academy|cohort|faculty/.test(hay)) {
    return [
      "Review Week 4 Python & ML lab submissions on real understanding and flag wrong file uploads.",
      "Draft warm, practical feedback notes for students who struggled with model evaluation.",
      "Summarize cohort attendance and pending rubric scores for the program lead.",
    ];
  }
  if (/design|figma|freelance|product|build|dev|client/.test(hay)) {
    return [
      "Design the checkout flow screens in Figma and list the core UI components needed.",
      "Compare the client's new feature request against signed scope and draft Phase 1 vs Phase 2 options.",
      "Audit recent GitHub commits and open PRs before sending our weekly client demo update.",
    ];
  }
  return [
    "Prepare Monday strategy brief for the MD: RetailFlow deposit is pending, and ENG-214 is still In Review on Linear.",
    "Cross-check Slack #eng-standup claims against live Linear tickets ahead of tomorrow's 10 AM client demo.",
    "Create a Q1 delivery roadmap table comparing active client builds by owner, risk, and kickoff gate status.",
  ];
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
  onDeleteRoutine,
  onDeleteItem,
  onClearItems,
  onItemApproved,
  onItemRevised,
  onFocusLiveActivity,
  onOpenCareer,
}: WorkDeskProps) {
  const [deskTab, setDeskTab] = useState<DeskTab>("work");
  const [commandInput, setCommandInput] = useState("");
  const commandInputRef = useRef<HTMLTextAreaElement | null>(null);
  const [isRunningCommand, setIsRunningCommand] = useState(false);
  const [connectingApp, setConnectingApp] = useState<string | null>(null);

  useEffect(() => {
    const el = commandInputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [commandInput]);
  const [isContinuing, setIsContinuing] = useState(false);

  // Only show "Pick up where you left off" from a PREVIOUS session (not for tasks just run in this session)
  const [resumeContext, setResumeContext] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const currentSession = getCurrentSessionId();
        const raw = localStorage.getItem(`polywork_resume_${workspace.id}`);
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as {
              text?: string;
              sessionId?: string;
            };
            if (parsed.text && parsed.sessionId) {
              return parsed.sessionId !== currentSession ? parsed.text : null;
            }
          } catch {
            // Legacy plain string from an earlier session
            return raw;
          }
        }
      } catch {
        // ignore storage errors
      }
    }
    return DEMO_RESUME_CONTEXT[workspace.id] || null;
  });

  const [runningRoutineId, setRunningRoutineId] = useState<string | null>(null);
  const [cronCountdowns, setCronCountdowns] = useState<Record<string, number>>(
    {}
  );
  const cronTimersRef = useRef<
    Record<string, ReturnType<typeof setInterval>>
  >({});
  const [approvalFilter, setApprovalFilter] = useState<ApprovalFilter>("all");
  const [groupBy, setGroupBy] = useState<
    "none" | "day" | "week" | "month" | "app"
  >("none");
  const [groupMenuOpen, setGroupMenuOpen] = useState(false);
  const groupMenuRef = useRef<HTMLDivElement | null>(null);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);

  const dynamicPrompts = useMemo(
    () => getDynamicPromptsForWorkspace(workspace),
    [workspace]
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % dynamicPrompts.length);
    }, 5000);
    return () => clearInterval(id);
  }, [dynamicPrompts.length]);

  useEffect(() => {
    if (!groupMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        groupMenuRef.current &&
        !groupMenuRef.current.contains(e.target as Node)
      ) {
        setGroupMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [groupMenuOpen]);
  const [deskError, setDeskError] = useState<string | null>(null);

  // Clean up any active cron intervals on unmount
  useEffect(() => {
    const timers = cronTimersRef.current;
    return () => {
      Object.values(timers).forEach((id) => clearInterval(id));
    };
  }, []);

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
    if (connectingApp) return;
    setConnectingApp(appName);
    const profile = getMcpAppProfile(appName);

    window.setTimeout(() => {
      onConnectApp(appName);
      onLogSteps([
        {
          id: `mcp_handshake_${Date.now()}`,
          actor: "BACKEND",
          actionType: "LOCK",
          badge: `MCP → ${appName} · Handshake`,
          summary: `Connected ${appName} MCP strictly to ${workspace.org} (${workspace.accountIdentity}) — sealed from your other jobs.`,
          timestamp: new Date().toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          }),
          appName,
          protocol: "MCP",
          latencyMs: profile.handshakeMs,
        },
        {
          id: `mcp_tools_${Date.now() + 1}`,
          actor: "BACKEND",
          actionType: "READ",
          badge: `MCP → ${appName} · ${profile.tools.length} Tools Ready`,
          summary: `Discovered live MCP tools: ${profile.tools.join(", ")}.`,
          timestamp: new Date().toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
          }),
          appName,
          protocol: "MCP",
          latencyMs: profile.discoverMs,
        },
      ]);
      setConnectingApp(null);
    }, 450);
  };

  const executeTextInstruction = async (
    rawText: string,
    opts?: { fromResume?: boolean }
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || isRunningCommand) return;

    // Immediately slide in the left navbar and slide out Live Activity when a prompt is entered
    onFocusLiveActivity?.();

    setIsRunningCommand(true);
    if (opts?.fromResume) setIsContinuing(true);
    setDeskError(null);

    const liveTarget = detectLiveTarget(trimmed);

    onLogSteps([
      createFrontendStep(
        "READ",
        liveTarget?.type === "github"
          ? `READ · Live GitHub (${liveTarget.repo})`
          : liveTarget?.type === "url"
            ? "READ · Live Website URL"
            : opts?.fromResume
              ? "READ · Resumed Context"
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

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await safeJson<any>(res);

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
        onUpdateConnectors(workspace.id, {
          githubRepo: data.repo || liveTarget.repo,
        });
      }

      const resolvedTargetApp = detectTargetAppFromInput(
        trimmed,
        liveTarget,
        workspace.connectedTools[0] || "Email"
      );

      const newItem: ReviewItem = {
        id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        workspaceId: workspace.id,
        title: data.result.title,
        routineTrigger:
          liveTarget?.type === "github"
            ? `Live GitHub · ${data.repo || liveTarget.repo}`
            : liveTarget?.type === "url"
              ? "Live Website Audit"
              : opts?.fromResume
                ? "Picked Up Where You Left Off"
                : "On Demand",
        priority: data.result.priority,
        status: "pending",
        createdAt: "Just now",
        confidence: data.result.confidence,
        draftContent: data.result.draftContent,
        dispatchTarget: {
          app: resolvedTargetApp,
          apps:
            Array.isArray(data.accessedApps) && data.accessedApps.length > 0
              ? data.accessedApps
              : [resolvedTargetApp],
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
      setResumeContext(null);
      try {
        localStorage.setItem(
          `polywork_resume_${workspace.id}`,
          JSON.stringify({
            text: trimmed,
            sessionId: getCurrentSessionId(),
          })
        );
      } catch {
        // ignore storage errors
      }
      if (!opts?.fromResume) setCommandInput("");
      if (approvalFilter === "sent") setApprovalFilter("all");
    } catch {
      setDeskError("Network issue while running command. Please try again.");
    } finally {
      setIsRunningCommand(false);
      setIsContinuing(false);
    }
  };

  const handleRunCommand = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await executeTextInstruction(commandInput);
  };

  const handleContinueResume = async () => {
    if (!resumeContext) return;
    await executeTextInstruction(resumeContext, { fromResume: true });
  };

  const handleRunRoutine = async (
    routine: WorkspaceRoutine,
    opts?: { fromCron?: boolean }
  ) => {
    if (runningRoutineId) return;
    onFocusLiveActivity?.();
    setRunningRoutineId(routine.id);
    setDeskError(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        opts?.fromCron
          ? "READ · Scheduled Cron Triggered"
          : `READ · ${routine.name}`,
        opts?.fromCron
          ? `Scheduled auto-run fired for "${routine.name}" inside ${workspace.org}.`
          : `Started "${routine.name}" for ${workspace.org} using ${workspace.connectedTools.slice(0, 2).join(" & ") || "connected apps"}.`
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

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await safeJson<any>(res);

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
        routineTrigger: opts?.fromCron
          ? `Scheduled Auto-Run · ${routine.name}`
          : `${routine.name} (${routine.cadence})`,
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
      setDeskTab("work");
      if (approvalFilter === "sent") setApprovalFilter("all");
    } catch {
      setDeskError("Network issue while running routine. Please try again.");
    } finally {
      setRunningRoutineId(null);
    }
  };

  const runRoutineRef = useRef(handleRunRoutine);
  runRoutineRef.current = handleRunRoutine;

  const handleToggleRoutineCron = (routine: WorkspaceRoutine) => {
    const existingTimer = cronTimersRef.current[routine.id];
    if (existingTimer) {
      clearInterval(existingTimer);
      delete cronTimersRef.current[routine.id];
      setCronCountdowns((prev) => {
        const next = { ...prev };
        delete next[routine.id];
        return next;
      });
      return;
    }

    let remaining = 15;
    setCronCountdowns((prev) => ({ ...prev, [routine.id]: remaining }));

    const timerId = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(timerId);
        delete cronTimersRef.current[routine.id];
        setCronCountdowns((prev) => {
          const next = { ...prev };
          delete next[routine.id];
          return next;
        });
        void runRoutineRef.current(routine, { fromCron: true });
      } else {
        setCronCountdowns((prev) => ({ ...prev, [routine.id]: remaining }));
      }
    }, 1000);

    cronTimersRef.current[routine.id] = timerId;
  };

  const habitsCount = useMemo(() => {
    const seen = new Set<string>();
    for (const h of workspace.learnedPatterns) {
      const normalized = cleanPlainEnglish(h)
        .replace(/^(?:confirmed rules preference|revision rule):\s*/i, "")
        .replace(/^(?:rules|rule|sop|red|mem)-\d+\s*[:\-]\s*/i, "")
        .replace(/^["“]|["”]$/g, "")
        .trim()
        .toLowerCase();
      if (normalized) seen.add(normalized);
    }
    return seen.size;
  }, [workspace.learnedPatterns]);

  return (
    <div className="space-y-6">
      {/* Workspace Sub-Navigation Tabs: Pure Work Canvas | Routines | Rules & Memory */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE3ED] pb-3">
        <div
          role="tablist"
          aria-label="Workspace sections"
          className="inline-flex rounded-xl bg-[#EDF1F7] p-1 text-[12.5px]"
        >
          {(
            [
              {
                id: "work" as const,
                label: "Workspace",
                count: items.length,
              },
              {
                id: "routines" as const,
                label: "Routine",
                count: workspace.routines.length,
              },
              {
                id: "rules" as const,
                label: "Memory",
                count: habitsCount,
              },
            ]
          ).map((tab) => {
            const active = deskTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDeskTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-[9px] px-3.5 py-1.5 font-medium transition ${
                  active
                    ? "bg-white text-[#171717] shadow-2xs"
                    : "text-[#64748B] hover:text-[#171717]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums rounded-full bg-[#EDF1F7] px-1.5 py-0.5 text-[10.5px] text-[#475569]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-[12px] text-[#64748B]">
          {workspace.connectedTools.length} connected{" "}
          {workspace.connectedTools.length === 1 ? "app" : "apps"}
        </span>
      </div>

      {/* TAB 1: PURE WORK EXECUTION CANVAS */}
      {deskTab === "work" && (
        <div className="animate-slide-fade space-y-8">
      {/* 1. Bare, Ultra-Clean Command Bar + Pick Up Where You Left Off */}
      <section className="space-y-2.5">
        <form
          onSubmit={handleRunCommand}
          className="flex items-end gap-2 rounded-xl border border-[#DCE3ED] bg-white p-2 pl-4 transition focus-within:border-[#171717] focus-within:ring-2 focus-within:ring-[#171717]/10"
        >
          <textarea
            ref={commandInputRef}
            rows={1}
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (!isRunningCommand && commandInput.trim()) {
                  e.currentTarget.form?.requestSubmit();
                }
              }
            }}
            disabled={isRunningCommand}
            placeholder={dynamicPrompts[placeholderIdx]}
            className="max-h-[180px] min-h-[36px] min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-2 text-[13.5px] leading-relaxed text-[#171717] placeholder:text-[#94A3B8] focus:outline-none disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={isRunningCommand || !commandInput.trim()}
            className="inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-[8px] bg-[#171717] px-4 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isRunningCommand && !isContinuing ? (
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

        {/* Dynamic Case-Study Prompt Chips (aligned flush with command bar) */}
        <div className="flex w-full flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
          <span className="shrink-0 text-[11.5px] font-medium text-[#64748B]">
            Try:
          </span>
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-1.5 sm:grid-cols-3">
            {dynamicPrompts.map((promptText, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCommandInput(promptText)}
                className="w-full min-w-0 truncate rounded-full border border-[#DCE3ED] bg-white px-3 py-1 text-left text-[11.5px] text-[#475569] transition hover:border-[#94A3B8] hover:text-[#171717]"
                title={promptText}
              >
                {promptText}
              </button>
            ))}
          </div>
        </div>

        {/* "Pick Up Where You Left Off" — only from a previous session, content cleanly between label & Continue */}
        {resumeContext && (
          <div className="rounded-xl border border-[#DCE3ED] bg-white px-4 py-3.5">
            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#64748B]">
              <History className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
              <span>Pick up where you left off</span>
            </div>

            <p className="mt-1.5 text-[13.5px] leading-relaxed font-medium text-[#171717]">
              {resumeContext}
            </p>

            <div className="mt-3 flex items-center justify-end">
              <button
                type="button"
                onClick={handleContinueResume}
                disabled={isRunningCommand}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isContinuing ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="h-3 w-3" />
                  </>
                )}
              </button>
            </div>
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
              disabled={Boolean(connectingApp)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {connectingApp === missingApp ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Connecting MCP...
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  Connect {missingApp}
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {deskError && (
        <div className="rounded-xl border border-[#FCA5A5] bg-[#FEECEC] px-4 py-3 text-[13px] text-[#B91C1C]">
          {deskError}
        </div>
      )}

      {/* Daily Automated Morning Brief + Offline Call / Meeting Capture */}
      <MorningBriefCard
        workspace={workspace}
        onLogSteps={onLogSteps}
        onFocusLiveActivity={onFocusLiveActivity}
        onExecuteBriefItem={(promptText) => {
          void executeTextInstruction(promptText);
        }}
      />

      {/* 3. Tasks — Clean Filter Chips (All · Waiting · Completed) + Custom Group Menu */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
            Tasks
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Filter tasks"
              className="inline-flex items-center rounded-full bg-[#EDF1F7] p-0.5 text-[12px]"
            >
              {(
                [
                  {
                    id: "all" as const,
                    label: "All",
                    count: items.length,
                  },
                  {
                    id: "waiting" as const,
                    label: "Review",
                    count: waitingItems.length,
                  },
                  {
                    id: "sent" as const,
                    label: "Completed",
                    count: sentItems.length,
                  },
                ]
              ).map((chip) => {
                const active = approvalFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setApprovalFilter(chip.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition active:scale-[0.98] ${
                      active
                        ? "bg-[#171717] text-white"
                        : "text-[#475569] hover:text-[#171717]"
                    }`}
                  >
                    <span>{chip.label}</span>
                    <span
                      className={`tabular-nums text-[11px] ${
                        active ? "text-white/75" : "text-[#64748B]"
                      }`}
                    >
                      {chip.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Custom Cool-Paper Group Dropdown */}
            <div ref={groupMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={groupMenuOpen}
                onClick={() => setGroupMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE3ED] bg-white px-3 py-1 text-[12px] font-medium text-[#334155] transition hover:border-[#94A3B8] hover:text-[#171717]"
              >
                <span>
                  {groupBy === "none"
                    ? "Group: None"
                    : groupBy === "day"
                      ? "Group: By Day"
                      : groupBy === "week"
                        ? "Group: By Week"
                        : groupBy === "month"
                          ? "Group: By Month"
                          : "Group: By App"}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#64748B] transition-transform ${
                    groupMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {groupMenuOpen && (
                <div
                  role="menu"
                  className="animate-slide-fade absolute right-0 z-30 mt-1.5 w-40 overflow-hidden rounded-xl border border-[#DCE3ED] bg-white p-1 shadow-lg"
                >
                  {(
                    [
                      { id: "none" as const, label: "None" },
                      { id: "day" as const, label: "By Day" },
                      { id: "week" as const, label: "By Week" },
                      { id: "month" as const, label: "By Month" },
                      { id: "app" as const, label: "By App" },
                    ]
                  ).map((opt) => {
                    const selected = groupBy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setGroupBy(opt.id);
                          setGroupMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium transition ${
                          selected
                            ? "bg-[#EDF1F7] text-[#171717]"
                            : "text-[#475569] hover:bg-[#F6F8FB] hover:text-[#171717]"
                        }`}
                      >
                        <span>{opt.label}</span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 text-[#171717]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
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
        ) : groupBy === "none" ? (
          <div className="space-y-3">
            {visibleItems.map((item) => (
              <ReviewCard
                key={item.id}
                item={item}
                workspace={workspace}
                siblingWorkspaces={siblingWorkspaces}
                onLogSteps={onLogSteps}
                onItemApproved={onItemApproved}
                onItemRevised={onItemRevised}
                onDeleteItem={onDeleteItem}
                onSaveRoutine={onSaveRoutine}
                onFocusLiveActivity={onFocusLiveActivity}
                defaultCollapsed={item.status === "approved"}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-5">
            {Object.entries(
              visibleItems.reduce<Record<string, ReviewItem[]>>((acc, item) => {
                if (groupBy === "app") {
                  const appsForItem =
                    item.executionReceipt?.appActions &&
                    item.executionReceipt.appActions.length > 0
                      ? item.executionReceipt.appActions.map((a) => a.appName)
                      : item.dispatchTarget?.apps &&
                          item.dispatchTarget.apps.length > 0
                        ? item.dispatchTarget.apps
                        : [
                            item.dispatchTarget?.app ||
                              workspace.connectedTools[0] ||
                              "Workspace",
                          ];
                  for (const appName of Array.from(new Set(appsForItem))) {
                    if (!acc[appName]) acc[appName] = [];
                    acc[appName].push(item);
                  }
                  return acc;
                }

                const key =
                  groupBy === "day"
                    ? /just now|today|mins? ago|hours? ago/i.test(item.createdAt)
                      ? "Today"
                      : item.createdAt || "Earlier"
                    : groupBy === "week"
                      ? /just now|today|mins? ago|hours? ago|yesterday/i.test(item.createdAt)
                        ? "This Week"
                        : "Earlier Weeks"
                      : new Date().toLocaleDateString("en-US", {
                          month: "long",
                          year: "numeric",
                        });
                if (!acc[key]) acc[key] = [];
                acc[key].push(item);
                return acc;
              }, {})
            ).map(([groupLabel, groupItems]) => (
              <div key={groupLabel} className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#DCE3ED] pb-1.5">
                  <span className="text-[12px] font-semibold tracking-wide text-[#475569] uppercase">
                    {groupLabel}
                  </span>
                  <span className="tabular-nums text-[11.5px] text-[#64748B]">
                    {groupItems.length}{" "}
                    {groupItems.length === 1 ? "task" : "tasks"}
                  </span>
                </div>
                <div className="space-y-3">
                  {groupItems.map((item) => (
                    <ReviewCard
                      key={item.id}
                      item={item}
                      workspace={workspace}
                      siblingWorkspaces={siblingWorkspaces}
                      onLogSteps={onLogSteps}
                      onItemApproved={onItemApproved}
                      onItemRevised={onItemRevised}
                      onDeleteItem={onDeleteItem}
                      onSaveRoutine={onSaveRoutine}
                      onFocusLiveActivity={onFocusLiveActivity}
                      defaultCollapsed={item.status === "approved"}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
        </div>
      )}

      {/* TAB 2: PLAN, TO-DOS, CALENDAR SYNC, ROUTINE FLOW MAP & SCHEDULES */}
      {deskTab === "routines" && (
        <RoutinePlanTab
          workspace={workspace}
          runningRoutineId={runningRoutineId}
          cronCountdowns={cronCountdowns}
          onToggleRoutineCron={handleToggleRoutineCron}
          onRunRoutine={(routine) => {
            setDeskTab("work");
            void handleRunRoutine(routine);
          }}
          onDeleteRoutine={(routineId) => {
            const activeTimer = cronTimersRef.current[routineId];
            if (activeTimer) {
              clearInterval(activeTimer);
              delete cronTimersRef.current[routineId];
              setCronCountdowns((prev) => {
                const next = { ...prev };
                delete next[routineId];
                return next;
              });
            }
            onDeleteRoutine?.(routineId);
          }}
          onRunTodoWithAgent={(taskText, agent) => {
            onFocusLiveActivity?.();
            onLogSteps([
              createFrontendStep(
                "THINK",
                `Orchestrator → ${agent}`,
                `Delegating "${taskText}" to ${agent} inside ${workspace.org}.`,
                { protocol: "AI" }
              ),
            ]);
            setDeskTab("work");
            void executeTextInstruction(taskText);
          }}
          onLogSteps={onLogSteps}
          onFocusLiveActivity={onFocusLiveActivity}
        />
      )}

      {/* TAB 3: DEDICATED MEMORY */}
      {deskTab === "rules" && (
        <section className="animate-slide-fade">
          {(() => {
            const seenHabits = new Set<string>();
            const uniqueHabits: string[] = [];
            for (const h of workspace.learnedPatterns) {
              const cleaned = cleanPlainEnglish(h)
                .replace(/^(?:confirmed rules preference|revision rule):\s*/i, "")
                .replace(/^(?:rules|rule|sop|red|mem)-\d+\s*[:\-]\s*/i, "")
                .replace(/^["“]|["”]$/g, "")
                .trim();
              const key = cleaned.toLowerCase();
              if (cleaned && !seenHabits.has(key)) {
                seenHabits.add(key);
                uniqueHabits.push(cleaned);
              }
            }
            return (
          <div className="overflow-hidden rounded-xl border border-[#DCE3ED] bg-white">
            <div className="flex items-center justify-between border-b border-[#E6ECF4] px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
                  Memory
                </h2>
                <span className="tabular-nums rounded-full bg-[#EDF1F7] px-2.5 py-0.5 text-[11.5px] font-medium text-[#475569]">
                  {uniqueHabits.length} learned{" "}
                  {uniqueHabits.length === 1 ? "habit" : "habits"}
                </span>
              </div>
            </div>

            <div className="space-y-4 px-4 py-4 text-[12.5px] sm:px-5">
              {/* Connected Apps with real brand logos */}
              <div>
                <p className="flex items-center gap-1.5 font-semibold text-[#334155]">
                  <Wrench className="h-3.5 w-3.5 text-[#64748B]" />
                  Connected Apps ({workspace.accountIdentity})
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {workspace.connectedTools.map((tool) => (
                    <span
                      key={tool}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE3ED] bg-[#F6F8FB] px-2.5 py-1 text-[11.5px] font-medium text-[#334155]"
                    >
                      <span className="inline-flex h-3.5 w-3.5 items-center justify-center [&>svg]:h-3.5 [&>svg]:w-3.5">
                        <AppBrandLogo appName={tool} />
                      </span>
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
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#171717]" />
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
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#B91C1C]" />
                        <span>{cleanPlainEnglish(rule)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Deduplicated Habits + Global Market Skills + Structured Improvement */}
              <div className="rounded-[10px] bg-[#E6F6EE]/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 font-semibold text-[#147A4B]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Learnt About You So Far
                  </p>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#147A4B] ring-1 ring-[#147A4B]/20">
                    Synced
                  </span>
                </div>
                <ul className="mt-2 space-y-1.5 text-[#14532D]">
                  {uniqueHabits.map((habit, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#147A4B]" />
                      <span>{habit}</span>
                    </li>
                  ))}
                </ul>

                {/* Global-Standard Job-Market Skills */}
                <div className="mt-3.5 border-t border-[#147A4B]/15 pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-[#166534]">
                      Verified Skills
                    </p>
                    <span className="tabular-nums text-[11px] font-medium text-[#166534]">
                      {sentItems.length} completed{" "}
                      {sentItems.length === 1 ? "task" : "tasks"}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {(() => {
                      const hay = `${workspace.role} ${workspace.name} ${workspace.org}`.toLowerCase();
                      const marketSkills = /market|growth|media|brand/.test(hay)
                        ? [
                            "Demand Generation",
                            "Campaign Analytics",
                            "B2B Pipeline Ops",
                            "Brand Strategy",
                            "CRM Management",
                            "Conversion Copywriting",
                          ]
                        : /teach|instruct|data|ml|academy/.test(hay)
                          ? [
                              "Machine Learning Instruction",
                              "Curriculum Design",
                              "Python & Data Analysis",
                              "Rubric Assessment",
                              "Technical Mentorship",
                              "Cohort Operations",
                            ]
                          : /design|figma|freelance|product|build/.test(hay)
                            ? [
                                "Product Design (Figma)",
                                "Design Systems",
                                "Scope Management",
                                "Frontend Engineering",
                                "Client Delivery",
                                "Stakeholder Demos",
                              ]
                            : [
                                "Operations Management",
                                "Sprint & Release Delivery",
                                "Risk & Incident Triage",
                                "Stakeholder Reporting",
                                "Process Governance",
                                "Cross-Functional Leadership",
                              ];
                      return marketSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#14532D] ring-1 ring-[#147A4B]/20"
                        >
                          {skill}
                        </span>
                      ));
                    })()}
                  </div>
                </div>

                {/* Structured Need Improvement -> Links Directly to Career */}
                <div className="mt-3.5 border-t border-[#147A4B]/15 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-[#166534]">
                      Need Improvement
                    </p>
                    {onOpenCareer && (
                      <button
                        type="button"
                        onClick={onOpenCareer}
                        className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#147A4B] ring-1 ring-[#147A4B]/25 transition hover:bg-[#F4FBF7]"
                      >
                        Open Career Plan
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {(() => {
                      const hay = `${workspace.role} ${workspace.name} ${workspace.org}`.toLowerCase();
                      const improvements = /market|growth|media|brand/.test(hay)
                        ? [
                            {
                              area: "Attribution & Pipeline SQL",
                              action: "Tie campaign reporting directly to closed revenue in CRM.",
                            },
                            {
                              area: "Automated Lead Scoring",
                              action: "Replace manual calendar vetting with pre-call rules.",
                            },
                          ]
                        : /teach|instruct|data|ml|academy/.test(hay)
                          ? [
                              {
                                area: "LLM Evaluation & Evals",
                                action: "Add structured grading rubrics for AI/ML student projects.",
                              },
                              {
                                area: "Automated Lab Checks",
                                action: "Catch wrong file uploads before grading begins.",
                              },
                            ]
                          : /design|figma|freelance|product|build/.test(hay)
                            ? [
                                {
                                  area: "Automated QA & CI Checks",
                                  action: "Catch typecheck errors earlier before demo handoffs.",
                                },
                                {
                                  area: "Value-Based Scoping",
                                  action: "Standardize Phase 1 vs Phase 2 change-order templates.",
                                },
                              ]
                            : [
                                {
                                  area: "Compliance & SLA Metrics",
                                  action: "Track ticket aging and kickoff gates inside weekly OKRs.",
                                },
                                {
                                  area: "Executive Automation",
                                  action: "Bundle recurring checks into one automated Monday brief.",
                                },
                              ];
                      return improvements.map((imp) => (
                        <div
                          key={imp.area}
                          className="rounded-lg bg-white px-3 py-2.5 ring-1 ring-[#147A4B]/15"
                        >
                          <p className="text-[12px] font-semibold text-[#171717]">
                            {imp.area}
                          </p>
                          <p className="mt-0.5 text-[11.5px] leading-snug text-[#475569]">
                            {imp.action}
                          </p>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </div>
            );
          })()}
        </section>
      )}
    </div>
  );
}
