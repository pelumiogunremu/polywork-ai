"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Loader2,
  Mail,
  MessageSquarePlus,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  ActivityStep,
  BlockedWorkspaceRef,
  ExecutedAppAction,
  ExecutionReceipt,
  ReviewItem,
  Workspace,
  WorkspaceRoutine,
} from "@/types/polywork";
import { AppBrandLogo } from "./AppLogos";
import {
  cleanPlainEnglish,
  createFrontendStep,
  formatPriorityClass,
  formatPriorityLabel,
  safeJson,
} from "./ui-helpers";

interface ReviewCardProps {
  item: ReviewItem;
  workspace: Workspace;
  siblingWorkspaces: BlockedWorkspaceRef[];
  onLogSteps: (steps: ActivityStep[]) => void;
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
  onDeleteItem?: (itemId: string) => void;
  onSaveRoutine?: (routine: WorkspaceRoutine) => void;
  onFocusLiveActivity?: () => void;
  defaultCollapsed?: boolean;
}

function isExecutionTask(
  targetApp: string,
  title: string
): boolean {
  const appLower = targetApp.toLowerCase();
  const titleLower = title.toLowerCase();

  if (titleLower.includes("application draft")) return false;

  const hasMessageApp = /email|webmail|mail|slack|whatsapp/.test(appLower);
  const hasExecutionApp = /figma|linear|github|buffer|classroom|sheets|website/.test(
    appLower
  );

  if (hasExecutionApp && !hasMessageApp) return true;
  if (
    !hasMessageApp &&
    /figma|design|screen|code|audit|grade|github|linear|commit|repo|pull request/.test(
      titleLower
    )
  ) {
    return true;
  }
  return false;
}

function resolveLaunchApp(
  targetApp: string,
  title: string,
  routineTrigger: string,
  githubRepo?: string
): { label: string; href: string } | null {
  const haystack = `${targetApp} ${title} ${routineTrigger}`.toLowerCase();

  if (haystack.includes("figma")) {
    return { label: "Figma", href: "https://www.figma.com/files/recents" };
  }
  if (haystack.includes("linear")) {
    return { label: "Linear", href: "https://linear.app" };
  }
  if (haystack.includes("github")) {
    const repoSlug = githubRepo || "pelumiogunremu/polywork-ai";
    return { label: "GitHub", href: `https://github.com/${repoSlug}` };
  }
  if (haystack.includes("buffer")) {
    return { label: "Buffer", href: "https://publish.buffer.com" };
  }
  if (haystack.includes("classroom")) {
    return { label: "Google Classroom", href: "https://classroom.google.com" };
  }
  if (haystack.includes("slack")) {
    return { label: "Slack", href: "https://app.slack.com" };
  }
  if (haystack.includes("whatsapp")) {
    return { label: "WhatsApp", href: "https://web.whatsapp.com" };
  }
  if (haystack.includes("sheets") || haystack.includes("spreadsheet")) {
    return { label: "Google Sheets", href: "https://sheets.google.com" };
  }
  return null;
}

export function ReviewCard({
  item,
  workspace,
  siblingWorkspaces,
  onLogSteps,
  onItemApproved,
  onItemRevised,
  onDeleteItem,
  onSaveRoutine,
  onFocusLiveActivity,
  defaultCollapsed = false,
}: ReviewCardProps) {
  const [draftText, setDraftText] = useState(item.draftContent);
  const [showWhy, setShowWhy] = useState(false);
  const [showChangeBox, setShowChangeBox] = useState(false);
  const [changeNote, setChangeNote] = useState("");
  const [isRevising, setIsRevising] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [blockedTokens, setBlockedTokens] = useState<string[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [learnedNotice, setLearnedNotice] = useState<string | null>(null);
  const [selectedPreviewApp, setSelectedPreviewApp] = useState<string | null>(
    null
  );

  useEffect(() => {
    setDraftText(item.draftContent);
  }, [item.draftContent]);

  const isSent = item.status === "approved" && Boolean(item.executionReceipt);
  const targetApp =
    item.dispatchTarget?.app || workspace.connectedTools[0] || "Work Email";
  const recipient =
    item.dispatchTarget?.recipient || workspace.people.reportsTo || "Team";
  const accountUsed =
    item.dispatchTarget?.accountUsed || workspace.accountIdentity;
  const isExecution = isExecutionTask(targetApp, item.title);
  const launchApp = resolveLaunchApp(
    targetApp,
    item.title,
    item.routineTrigger,
    workspace.connectors?.githubRepo
  );

  const [showRoutineBox, setShowRoutineBox] = useState(false);
  const [routineFreq, setRoutineFreq] = useState<"Daily" | "Weekly" | "On Demand">("Weekly");
  const [routineDay, setRoutineDay] = useState("Mon");
  const [routineTime, setRoutineTime] = useState("09:00");
  const [routineSaved, setRoutineSaved] = useState(false);
  const [collapsed, setCollapsed] = useState(
    defaultCollapsed && item.status === "approved"
  );
  const [inspectedAction, setInspectedAction] =
    useState<ExecutedAppAction | null>(null);

  const handleSaveTaskAsRoutine = () => {
    if (!onSaveRoutine) return;
    const cadenceLabel =
      routineFreq === "On Demand"
        ? "On Demand"
        : routineFreq === "Weekly"
          ? `Weekly · ${routineDay} · ${routineTime}`
          : `Daily · ${routineTime}`;

    const newRoutine: WorkspaceRoutine = {
      id: `routine_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: item.title,
      cadence: cadenceLabel,
      primitive:
        workspace.workMode === "Execute"
          ? "scope_guard"
          : workspace.workMode === "Hybrid"
            ? "exception_loop"
            : "truth_vs_claims",
      description: `Scheduled from task "${item.title}" (${cadenceLabel}).`,
      targetApp,
      recipient,
      sampleSignals: [
        `${item.title}: ${draftText.slice(0, 260).replace(/\s+/g, " ").trim()}`,
      ],
    };

    onSaveRoutine(newRoutine);
    setRoutineSaved(true);
    setShowRoutineBox(false);
  };

  const handleTestMixUpShield = () => {
    const sibling = siblingWorkspaces[0];
    if (!sibling) return;
    const sampleLeak = `\n\nPS: Also sharing the latest update from ${sibling.org} (${sibling.name}).`;
    if (!draftText.includes(sibling.org)) {
      setDraftText((prev) => `${prev}${sampleLeak}`);
    }
    setBlockedTokens(null);
    setErrorMessage(null);
    onLogSteps([
      createFrontendStep(
        "WRITE",
        "WRITE · Mix-Up Test Added",
        `Inserted "${sibling.org}" into this ${workspace.name} draft. Click Approve & Send to see Privacy Shield catch it.`
      ),
    ]);
  };

  const handleRemoveBlockedTokens = () => {
    if (!blockedTokens || blockedTokens.length === 0) return;
    let cleaned = draftText;
    cleaned = cleaned.replace(
      /\n\nPS: Also sharing the latest update from .*$/m,
      ""
    );
    for (const token of blockedTokens) {
      const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      cleaned = cleaned.replace(new RegExp(escaped, "gi"), "[removed]");
    }
    setDraftText(cleaned.trim());
    setBlockedTokens(null);
    setErrorMessage(null);
    onLogSteps([
      createFrontendStep(
        "WRITE",
        "WRITE · Mix-Up Cleaned",
        `Removed the reference to another job so your ${workspace.name} draft is safe to send.`
      ),
    ]);
  };

  const handleAskForChanges = async () => {
    const note = changeNote.trim();
    if (!note || isRevising) return;

    setIsRevising(true);
    setErrorMessage(null);
    setBlockedTokens(null);
    setLearnedNotice(null);

    onLogSteps([
      createFrontendStep(
        "WRITE",
        "WRITE · Change Requested",
        `Asked your ${workspace.name} assistant to revise this draft: "${note}".`
      ),
    ]);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace,
          siblingWorkspaces,
          input: `Revise draft "${item.title}" for ${targetApp} to ${recipient}.`,
          revisionNote: note,
          previousDraft: draftText,
        }),
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await safeJson<any>(res);

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (!res.ok || !data.result) {
        setErrorMessage(
          data.error || "Could not update the draft right now. Please try again."
        );
        return;
      }

      const nextDraft: string = data.result.draftContent || draftText;
      setDraftText(nextDraft);
      onItemRevised(
        item.id,
        {
          title: data.result.title || item.title,
          priority: data.result.priority || item.priority,
          confidence: data.result.confidence || item.confidence,
          draftContent: nextDraft,
          revisionNote: note,
          reasoning: {
            sopApplied: data.result.sopApplied || item.reasoning.sopApplied,
            evidenceChecked:
              data.result.evidenceChecked || item.reasoning.evidenceChecked,
            riskFlag: data.result.riskFlag,
            timeSavedMins:
              data.result.timeSavedMins || item.reasoning.timeSavedMins,
          },
        },
        note
      );

      setChangeNote("");
      setShowChangeBox(false);
      setLearnedNotice(
        `Saved to "What It Learned About You" for ${workspace.name}.`
      );
    } catch {
      setErrorMessage("Network issue while updating the draft. Please retry.");
    } finally {
      setIsRevising(false);
    }
  };

  const handleApproveAndSend = async () => {
    if (isSending || !draftText.trim()) return;

    // Immediately slide in the left navbar and slide out Live Activity so the user watches MCP execution live
    onFocusLiveActivity?.();

    setIsSending(true);
    setErrorMessage(null);
    setBlockedTokens(null);

    onLogSteps([
      createFrontendStep(
        "WRITE",
        isExecution
          ? `MCP → ${targetApp} · Approved to Execute`
          : `MCP → ${targetApp} · Approved to Send`,
        isExecution
          ? `Authorized execution of "${item.title}" in ${targetApp} (${accountUsed}).`
          : `Authorized sending "${item.title}" via ${targetApp} (${accountUsed}).`,
        { appName: targetApp, protocol: "MCP" }
      ),
    ]);

    try {
      const res = await fetch("/api/actions/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace,
          siblingWorkspaces,
          reviewItemId: item.id,
          title: item.title,
          finalContent: draftText,
          targetApp,
          recipient,
          actionKind: isExecution ? "execute" : "send",
        }),
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await safeJson<any>(res);

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (res.status === 409) {
        setBlockedTokens(
          Array.isArray(data.flaggedTokens) && data.flaggedTokens.length > 0
            ? data.flaggedTokens
            : ["another job"]
        );
        return;
      }

      if (!res.ok || !data.receipt) {
        setErrorMessage(
          data.error || "Could not send this draft right now. Please try again."
        );
        return;
      }

      onItemApproved(item.id, draftText, data.receipt as ExecutionReceipt);
    } catch {
      setErrorMessage("Network issue while sending. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <article
      className={`rounded-xl border bg-white p-5 transition ${
        blockedTokens
          ? "border-[#FCA5A5]"
          : isSent
            ? "border-[#DCE3ED]"
            : "border-[#DCE3ED] hover:border-[#CBD5E1]"
      }`}
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${formatPriorityClass(
                item.priority
              )}`}
            >
              {formatPriorityLabel(item.priority)}
            </span>
            <span className="text-[12px] text-[#64748B]">
              {item.routineTrigger}
            </span>
            <span className="text-[#CBD5E1]">·</span>
            <span className="text-[12px] text-[#94A3B8]">{item.createdAt}</span>
          </div>
          <h3 className="mt-1.5 text-[15px] font-semibold leading-snug text-[#171717]">
            {item.title}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {isSent ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6EE] px-2.5 py-1 text-[12px] font-medium text-[#147A4B]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isExecution ? "Executed" : "Sent"}
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-[#FEF3DC] px-2.5 py-1 text-[12px] font-medium text-[#92400E]">
              Waiting for your click
            </span>
          )}
          {onSaveRoutine && (
            <button
              type="button"
              onClick={() => setShowRoutineBox((prev) => !prev)}
              title="Schedule this task as a recurring routine"
              className={`inline-flex items-center gap-1 rounded-[7px] border px-2.5 py-1 text-[11.5px] font-medium transition active:scale-[0.98] ${
                routineSaved
                  ? "border-[#147A4B]/30 bg-[#E6F6EE] text-[#147A4B]"
                  : showRoutineBox
                    ? "border-[#171717] bg-[#171717] text-white"
                    : "border-[#DCE3ED] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#171717]"
              }`}
            >
              <Clock className="h-3 w-3" />
              {routineSaved ? "Routine Saved" : "Save as Routine"}
            </button>
          )}
          {isSent && (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              title={collapsed ? "Expand task details" : "Collapse task details"}
              className="inline-flex items-center gap-1 rounded-[7px] border border-[#DCE3ED] bg-white px-2 py-1 text-[11.5px] font-medium text-[#475569] transition hover:border-[#94A3B8] hover:text-[#171717]"
            >
              {collapsed ? (
                <>
                  Expand
                  <ChevronDown className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Collapse
                  <ChevronUp className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
          {onDeleteItem && (
            <button
              type="button"
              onClick={() => onDeleteItem(item.id)}
              title="Remove this item"
              aria-label="Remove this item"
              className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] text-[#94A3B8] transition hover:bg-[#FEECEC] hover:text-[#B91C1C]"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Timed Routine Scheduler for This Task */}
      {showRoutineBox && onSaveRoutine && (
        <div className="animate-slide-fade mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-[10px] border border-[#DCE3ED] bg-[#F6F8FB] px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-[7px] bg-[#E3E9F2] p-0.5 text-[11.5px]">
              {(["Daily", "Weekly", "On Demand"] as const).map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => setRoutineFreq(freq)}
                  className={`rounded-[5px] px-2 py-1 font-medium transition ${
                    routineFreq === freq
                      ? "bg-white text-[#171717] shadow-2xs"
                      : "text-[#64748B] hover:text-[#171717]"
                  }`}
                >
                  {freq}
                </button>
              ))}
            </div>

            {routineFreq === "Weekly" && (
              <select
                aria-label="Day of week"
                value={routineDay}
                onChange={(e) => setRoutineDay(e.target.value)}
                className="rounded-[7px] border border-[#CBD5E1] bg-white px-2 py-1 text-[12px] font-medium text-[#171717] focus:border-[#171717] focus:outline-none"
              >
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            )}

            {routineFreq !== "On Demand" && (
              <input
                type="time"
                aria-label="Scheduled time"
                value={routineTime}
                onChange={(e) => setRoutineTime(e.target.value)}
                className="rounded-[7px] border border-[#CBD5E1] bg-white px-2 py-1 font-mono text-[12px] text-[#171717] focus:border-[#171717] focus:outline-none"
              />
            )}
          </div>

          <button
            type="button"
            onClick={handleSaveTaskAsRoutine}
            className="inline-flex items-center gap-1 rounded-[7px] bg-[#171717] px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            Save Schedule
          </button>
        </div>
      )}

      {/* Collapsed 1-line summary when an executed task is folded */}
      {isSent && collapsed ? (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#E6ECF4] bg-[#F6F8FB] px-3.5 py-2 text-[12px] text-[#475569]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-[#147A4B]">
              {item.executionReceipt?.appActions?.length
                ? `${item.executionReceipt.appActions.length} apps updated`
                : `Completed in ${targetApp}`}
            </span>
            <span className="text-[#CBD5E1]">·</span>
            <span>{accountUsed}</span>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="text-[11.5px] font-medium text-[#171717] hover:underline"
          >
            View results →
          </button>
        </div>
      ) : (
        <>
      {/* Destination / Multi-App Context Strip */}
      {(() => {
        const displayApps =
          item.executionReceipt?.appActions &&
          item.executionReceipt.appActions.length > 0
            ? item.executionReceipt.appActions.map((a) => a.appName)
            : item.dispatchTarget?.apps && item.dispatchTarget.apps.length > 0
              ? item.dispatchTarget.apps
              : [targetApp];

        return (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#E6ECF4] bg-[#F6F8FB] px-3.5 py-2 text-[12px] text-[#475569]">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-medium text-[#64748B]">
                {displayApps.length > 1 ? "Apps:" : "App:"}
              </span>
              {displayApps.map((appLabel) => (
                <span
                  key={appLabel}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#DCE3ED] bg-white px-2 py-0.5 text-[11.5px] font-medium text-[#171717]"
                >
                  <span className="inline-flex h-3.5 w-3.5 items-center justify-center [&>svg]:h-3.5 [&>svg]:w-3.5">
                    <AppBrandLogo appName={appLabel} />
                  </span>
                  {appLabel}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {!isExecution && (
                <span>
                  To:{" "}
                  <strong className="font-medium text-[#171717]">
                    {recipient}
                  </strong>
                </span>
              )}
              <span>
                Account:{" "}
                <strong className="font-medium text-[#171717]">
                  {accountUsed}
                </strong>
              </span>
            </div>
          </div>
        );
      })()}

      {/* Cross-Job Mix-Up Blocked Banner (409) */}
      {blockedTokens && (
        <div className="mt-4 rounded-[10px] border border-[#FCA5A5] bg-[#FEECEC] p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" />
            <div className="flex-1">
              <p className="text-[13px] font-semibold text-[#B91C1C]">
                Cross-Job Mix-Up Blocked
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-[#7F1D1D]">
                Nothing was sent. Privacy Shield caught a reference to another
                job (
                <strong className="font-semibold">
                  {blockedTokens.join(", ")}
                </strong>
                ) inside your {workspace.org} draft. Edit the text below or
                remove it, then click Approve &amp; Send again.
              </p>
              <button
                type="button"
                onClick={handleRemoveBlockedTokens}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-[8px] border border-[#FCA5A5] bg-white px-3 py-1.5 text-[12px] font-medium text-[#B91C1C] transition hover:bg-[#FEF2F2] active:scale-[0.98]"
              >
                Remove Mix-Up &amp; Clean Draft
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Learned Habit Notice */}
      {learnedNotice && (
        <div className="mt-3 flex items-center gap-2 rounded-[8px] bg-[#E6F6EE] px-3.5 py-2 text-[12px] font-medium text-[#147A4B]">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>{learnedNotice}</span>
        </div>
      )}

      {/* Generic Error */}
      {errorMessage && (
        <div className="mt-3 rounded-[8px] bg-[#FEECEC] px-3.5 py-2 text-[12px] text-[#B91C1C]">
          {errorMessage}
        </div>
      )}

      {/* Pre-Approve Staged App Previews — inspect exact Email, Slack post, Linear update BEFORE approving */}
      {!isSent &&
        (() => {
          const apps =
            item.dispatchTarget?.apps && item.dispatchTarget.apps.length > 0
              ? item.dispatchTarget.apps
              : [targetApp];
          if (apps.length === 0) return null;

          const activeApp =
            selectedPreviewApp && apps.includes(selectedPreviewApp)
              ? selectedPreviewApp
              : apps[0];

          const ticketMatch = `${item.title} ${draftText}`.match(
            /\b([A-Z]{2,6}-\d{2,5})\b/
          );
          const ticketId = ticketMatch ? ticketMatch[1] : null;
          const lower = activeApp.toLowerCase();

          let headerLine = `Action staged in ${activeApp}`;
          let bodyPreview = draftText;

          if (/mail|gmail/.test(lower)) {
            headerLine = `To: ${recipient}  ·  From: ${accountUsed}  ·  Subject: ${item.title}`;
          } else if (/slack/.test(lower)) {
            headerLine = `Channel: #${/market|growth/.test(workspace.role.toLowerCase()) ? "growth-ops" : /teach|data|ml/.test(workspace.role.toLowerCase()) ? "cohort-ops" : "eng-standup"}  ·  As: ${accountUsed}`;
            bodyPreview = ticketId
              ? `Update on ${ticketId} — holding "Done" status until live ticket verification & owner assignment are confirmed. Full brief queued with ${recipient}.`
              : `Quick update for ${workspace.org}: ${draftText.slice(0, 260).trim()}${draftText.length > 260 ? "…" : ""}`;
          } else if (/linear/.test(lower)) {
            headerLine = ticketId
              ? `Ticket: ${ticketId}  ·  Status: Blocker Flagged  ·  Owner Needed`
              : `Board: ${workspace.org} Active Sprint  ·  Action: Add Comment & Owner`;
            bodyPreview = ticketId
              ? `Comment to post on ${ticketId}:\n"Flagged as Urgent blocker prior to upcoming demo. Status held in In Review until owner is assigned and live verification is attached."`
              : `Ticket comment staged for ${workspace.org} sprint board based on the plan below.`;
          } else if (/paystack/.test(lower)) {
            headerLine = `Verification: Deposit / Invoice Status  ·  Action: Place Kickoff Gate Hold`;
            bodyPreview = `Read-only check confirmed pending invoice/deposit status. Kickoff Gate hold note prepared until payment receipt clears.`;
          } else if (/calendar/.test(lower)) {
            headerLine = `Event Note: Pre-Flight Risk Checklist Attached`;
            bodyPreview = `Attached summary & blocker checklist to the upcoming ${workspace.org} calendar event (${accountUsed}).`;
          } else if (/github/.test(lower)) {
            headerLine = `Repo Comment / PR Check  ·  Scoped to ${workspace.org}`;
            bodyPreview = `Linked verification comment referencing latest commits & open PR review status.`;
          } else if (/figma/.test(lower)) {
            headerLine = `Figma File Comment & Component Spec`;
            bodyPreview = `Ready to log frame specs, missing states, and handoff checklist inside ${workspace.org}'s Figma file.`;
          }

          return (
            <div className="mt-4 overflow-hidden rounded-xl border border-[#DCE3ED] bg-[#F8FAFC]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6ECF4] bg-white px-3.5 py-2">
                <span className="text-[11.5px] font-semibold text-[#334155]">
                  Preview Every App Action Before Approving
                </span>
                <div className="flex flex-wrap gap-1">
                  {apps.map((appName) => {
                    const active = activeApp === appName;
                    return (
                      <button
                        key={appName}
                        type="button"
                        onClick={() => setSelectedPreviewApp(appName)}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                          active
                            ? "bg-[#171717] text-white"
                            : "bg-[#EDF1F7] text-[#475569] hover:text-[#171717]"
                        }`}
                      >
                        <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm bg-white p-[1px] [&>svg]:h-3 [&>svg]:w-3">
                          <AppBrandLogo appName={appName} />
                        </span>
                        {appName}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 p-3.5 text-[12px]">
                <p className="font-mono text-[11px] text-[#475569]">
                  {headerLine}
                </p>
                <p className="whitespace-pre-wrap leading-relaxed text-[#1E293B]">
                  {bodyPreview}
                </p>
              </div>
            </div>
          );
        })()}

      {/* Multi-App MCP Execution Results (shown right at top after Approve) */}
      {isSent &&
        item.executionReceipt?.appActions &&
        item.executionReceipt.appActions.length > 0 && (
          <div className="animate-slide-fade mt-4 rounded-xl border border-[#147A4B]/25 bg-[#F4FBF7] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#147A4B]" />
                <span className="text-[12.5px] font-semibold text-[#14532D]">
                  Completed Across {item.executionReceipt.appActions.length}{" "}
                  Connected{" "}
                  {item.executionReceipt.appActions.length === 1 ? "App" : "Apps"}
                </span>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#147A4B] ring-1 ring-[#147A4B]/20">
                Privacy Shield Passed · {item.executionReceipt.accountUsed}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {item.executionReceipt.appActions.map((act, idx) => (
                <div
                  key={`${act.appName}_${idx}`}
                  className="flex items-start justify-between gap-3 rounded-lg border border-[#DCE3ED] bg-white p-3"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#DCE3ED] bg-[#F8FAFC] [&>svg]:h-4 [&>svg]:w-4">
                      <AppBrandLogo appName={act.appName} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[12.5px] font-semibold text-[#171717]">
                          {act.appName}
                        </span>
                        <span className="rounded bg-[#EDF1F7] px-1.5 py-0.5 font-mono text-[10.5px] text-[#475569]">
                          {act.mcpMethod}
                        </span>
                        <span className="font-mono text-[10.5px] text-[#94A3B8]">
                          {act.latencyMs}ms
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] font-medium text-[#1E293B]">
                        {act.actionTitle}
                      </p>
                      <p className="mt-0.5 text-[12px] leading-relaxed text-[#475569]">
                        {act.resultDetail}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F6EE] px-2 py-0.5 text-[10.5px] font-medium text-[#147A4B]">
                      <CheckCircle2 className="h-3 w-3" />
                      {act.status === "live_webhook" ? "Live" : "Done"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setInspectedAction(act)}
                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#DCE3ED] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#171717] transition hover:border-[#94A3B8] hover:bg-white"
                    >
                      Open
                      <ArrowUpRight className="h-3 w-3 text-[#64748B]" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      {/* Editable Draft — Front & Center, Auto-Sized so You Read the Whole Message */}
      <div className="mt-4">
        <label
          htmlFor={`draft-${item.id}`}
          className="mb-1.5 block text-[12px] font-semibold text-[#334155]"
        >
          {isSent
            ? isExecution
              ? "Executed Plan & Deliverable"
              : "Sent Message"
            : isExecution
              ? "Proposed Plan & Deliverable (Edit Freely)"
              : "Draft Message (Edit Freely)"}
        </label>
        <textarea
          id={`draft-${item.id}`}
          rows={Math.max(8, Math.min(20, draftText.split("\n").length + 3))}
          value={draftText}
          disabled={isSent || isRevising || isSending}
          onChange={(e) => {
            setDraftText(e.target.value);
            if (blockedTokens) setBlockedTokens(null);
          }}
          className="w-full rounded-[10px] border border-[#DCE3ED] bg-white px-4 py-3.5 text-[13.5px] leading-relaxed text-[#171717] transition focus:border-[#94A3B8] focus:outline-none disabled:bg-[#F6F8FB] disabled:text-[#475569]"
        />
      </div>

      {/* Rules & Sources Checked — Collapsed Below Draft */}
      <div className="mt-3 rounded-[10px] border border-[#E6ECF4] bg-[#F6F8FB]/70">
        <button
          type="button"
          onClick={() => setShowWhy((prev) => !prev)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-[12px] font-semibold text-[#334155] transition hover:text-[#171717]"
        >
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-[#147A4B]" />
            Rules &amp; Sources Checked
          </span>
          {showWhy ? (
            <ChevronUp className="h-4 w-4 text-[#64748B]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#64748B]" />
          )}
        </button>

        {showWhy && (
          <div className="space-y-3 border-t border-[#E6ECF4] px-3.5 py-3 text-[12px]">
            {item.reasoning.riskFlag && (
              <div className="flex items-start gap-2 rounded-[8px] bg-[#FEF3DC] px-3 py-2 text-[#92400E]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{cleanPlainEnglish(item.reasoning.riskFlag)}</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="font-semibold text-[#334155]">Rules Followed</p>
                <ul className="mt-1.5 space-y-1 text-[#475569]">
                  {item.reasoning.sopApplied.map((rule, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#147A4B]" />
                      <span>{cleanPlainEnglish(rule)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="font-semibold text-[#334155]">Checked Items</p>
                <ul className="mt-1.5 space-y-1 text-[#475569]">
                  {item.reasoning.evidenceChecked.map((ev, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#64748B]" />
                      <span>{cleanPlainEnglish(ev)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Send Receipt (when approved & sent) */}
      {isSent && item.executionReceipt ? (
        <div className="mt-4 rounded-[10px] bg-[#E6F6EE] p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#147A4B]" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[13px] font-semibold text-[#147A4B]">
                  {isExecution ? "Execution Receipt" : "Send Receipt"}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-medium text-[#147A4B]">
                  <ShieldCheck className="h-3 w-3" />
                  Privacy Shield Passed
                </span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#14532D]">
                {item.executionReceipt.summary}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#166534]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>App: {item.executionReceipt.targetApp}</span>
                  <span>Email Used: {item.executionReceipt.accountUsed}</span>
                </div>
                {launchApp && (
                  <a
                    href={launchApp.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-[7px] border border-[#147A4B]/25 bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#147A4B] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
                  >
                    Open in {launchApp.label}
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Action Footer: Approve & Send is the ONLY solid #171717 CTA */
        <div className="mt-4 space-y-3">
          {showChangeBox && (
            <div className="rounded-[10px] border border-[#DCE3ED] bg-[#F6F8FB] p-3">
              <label
                htmlFor={`change-${item.id}`}
                className="block text-[12px] font-semibold text-[#334155]"
              >
                What should your assistant change?
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  id={`change-${item.id}`}
                  type="text"
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAskForChanges();
                    }
                  }}
                  placeholder='e.g. "Make it shorter and firmer on the Friday deadline"'
                  className="flex-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-2 text-[12.5px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#64748B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAskForChanges}
                  disabled={isRevising || !changeNote.trim()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#171717] transition hover:bg-[#EDF1F7] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isRevising ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Update Draft"
                  )}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                Your assistant will also remember this preference under{" "}
                <strong className="font-medium text-[#334155]">
                  Rules &amp; Habits
                </strong>
                .
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowChangeBox((prev) => !prev)}
                disabled={isSending || isRevising}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-2 text-[12.5px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98] disabled:opacity-50"
              >
                <MessageSquarePlus className="h-3.5 w-3.5 text-[#475569]" />
                Ask for Changes
              </button>

              {siblingWorkspaces.length > 0 && (
                <button
                  type="button"
                  onClick={handleTestMixUpShield}
                  disabled={isSending || isRevising}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-2 text-[12.5px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98] disabled:opacity-50"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-[#64748B]" />
                  Test Mix-Up Shield
                </button>
              )}

              {launchApp && (
                <a
                  href={launchApp.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-2 text-[12.5px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
                >
                  Open in {launchApp.label}
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#64748B]" />
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={handleApproveAndSend}
              disabled={isSending || isRevising || !draftText.trim()}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Approving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve
                </>
              )}
            </button>
          </div>
        </div>
      )}
        </>
      )}

      {/* Simulated Live App Detail Modal */}
      {inspectedAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4 backdrop-blur-[2px]"
          onClick={() => setInspectedAction(null)}
        >
          <div
            className="animate-slide-fade w-full max-w-lg rounded-2xl border border-[#DCE3ED] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E6ECF4] pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DCE3ED] bg-[#F8FAFC] [&>svg]:h-5 [&>svg]:w-5">
                  <AppBrandLogo appName={inspectedAction.appName} />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-[15px] font-semibold text-[#171717]">
                      {inspectedAction.appName}
                    </h4>
                    <span className="rounded bg-[#EDF1F7] px-1.5 py-0.5 font-mono text-[10.5px] text-[#475569]">
                      {inspectedAction.mcpMethod}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#64748B]">
                    {workspace.org} · {accountUsed} · {inspectedAction.latencyMs}ms
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectedAction(null)}
                aria-label="Close app details"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] transition hover:bg-[#EDF1F7] hover:text-[#171717]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div className="rounded-xl border border-[#147A4B]/25 bg-[#F4FBF7] px-3.5 py-2.5">
                <p className="text-[12.5px] font-semibold text-[#14532D]">
                  {inspectedAction.actionTitle}
                </p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#166534]">
                  {inspectedAction.resultDetail}
                </p>
              </div>

              <div className="rounded-xl border border-[#DCE3ED] bg-[#F6F8FB] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Payload Executed via MCP
                </p>
                <pre className="mt-2 max-h-52 overflow-y-auto whitespace-pre-wrap font-sans text-[12.5px] leading-relaxed text-[#1E293B]">
                  {draftText}
                </pre>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px] text-[#64748B]">
                <span className="inline-flex items-center gap-1.5 text-[#147A4B]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Chrome Extension tracks live browser follow-ups
                </span>
                {inspectedAction.deepLink && (
                  <a
                    href={inspectedAction.deepLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-[7px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB]"
                  >
                    Launch {inspectedAction.appName}
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
