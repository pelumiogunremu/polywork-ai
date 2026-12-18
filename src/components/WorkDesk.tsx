"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageSquare,
  Play,
  ShieldBan,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  ActivityStep,
  BlockedWorkspaceRef,
  ExecutionReceipt,
  ReviewItem,
  Workspace,
  WorkspaceRoutine,
} from "@/types/polywork";
import { ReviewCard } from "./ReviewCard";
import { cleanPlainEnglish, createFrontendStep } from "./ui-helpers";

type ApprovalFilter = "waiting" | "sent" | "all";

interface WorkDeskProps {
  workspace: Workspace;
  siblingWorkspaces: BlockedWorkspaceRef[];
  items: ReviewItem[];
  onLogSteps: (steps: ActivityStep[]) => void;
  onAddReviewItem: (item: ReviewItem) => void;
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
  onItemApproved,
  onItemRevised,
}: WorkDeskProps) {
  const [runningRoutineId, setRunningRoutineId] = useState<string | null>(null);
  const [approvalFilter, setApprovalFilter] =
    useState<ApprovalFilter>("all");
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickMessage, setQuickMessage] = useState("");
  const [isDraftingQuick, setIsDraftingQuick] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [deskError, setDeskError] = useState<string | null>(null);

  const waitingItems = items.filter((i) => i.status !== "approved");
  const sentItems = items.filter((i) => i.status === "approved");

  const visibleItems =
    approvalFilter === "waiting"
      ? waitingItems
      : approvalFilter === "sent"
        ? sentItems
        : [...waitingItems, ...sentItems];

  const handleRunRoutine = async (routine: WorkspaceRoutine) => {
    if (runningRoutineId) return;
    setRunningRoutineId(routine.id);
    setDeskError(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        `READ · ${routine.name}`,
        `Started "${routine.name}" for ${workspace.name} using ${workspace.connectedTools.slice(0, 2).join(" & ")}.`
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

  const handleRunQuickMessage = async () => {
    const trimmed = quickMessage.trim();
    if (!trimmed || isDraftingQuick) return;

    setIsDraftingQuick(true);
    setDeskError(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        "READ · Quick Note",
        `Sent your quick note to your ${workspace.name} assistant (${workspace.accountIdentity}).`
      ),
    ]);

    try {
      const res = await fetch("/api/agent", {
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
          data.error || "Could not create a draft right now. Please try again."
        );
        return;
      }

      const newItem: ReviewItem = {
        id: `rev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        workspaceId: workspace.id,
        title: data.result.title,
        routineTrigger: "Quick Note",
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
      setQuickMessage("");
      setQuickOpen(false);
      if (approvalFilter === "sent") setApprovalFilter("all");
    } catch {
      setDeskError("Network issue while drafting. Please try again.");
    } finally {
      setIsDraftingQuick(false);
    }
  };

  return (
    <div className="space-y-8">
      {deskError && (
        <div className="rounded-xl border border-[#FCA5A5] bg-[#FEECEC] px-4 py-3 text-[13px] text-[#B91C1C]">
          {deskError}
        </div>
      )}

      {/* Today's Routines — Single Grouped Hairline Card */}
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
      </section>

      {/* Ready to Approve — Pill Filter Chips + Review Cards */}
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
                ? `No sent receipts yet for ${workspace.name}`
                : `All clear for ${workspace.name}`}
            </p>
            <p className="mt-1 text-[12.5px] text-[#64748B]">
              Click <strong className="font-medium text-[#171717]">Run Now</strong>{" "}
              on any routine above to prepare a fresh draft.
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

      {/* Collapsible Quick Message + Job Rules / What It Learned — Single Hairline-Divided Card */}
      <section>
        <h2 className="mb-3 font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
          Job Notes &amp; Rules
        </h2>

        <div className="overflow-hidden rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4]">
          {/* Row 1: Quick Message */}
          <div>
            <button
              type="button"
              onClick={() => setQuickOpen((prev) => !prev)}
              className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-[#F6F8FB]/70 sm:px-5"
            >
              <span className="inline-flex items-center gap-2.5 text-[13.5px] font-medium text-[#171717]">
                <MessageSquare className="h-4 w-4 text-[#64748B]" />
                Write a quick note for {workspace.name}
              </span>
              {quickOpen ? (
                <ChevronUp className="h-4 w-4 text-[#64748B]" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#64748B]" />
              )}
            </button>

            {quickOpen && (
              <div className="space-y-3 border-t border-[#E6ECF4] bg-[#F6F8FB]/50 px-4 py-4 sm:px-5">
                <textarea
                  rows={3}
                  value={quickMessage}
                  onChange={(e) => setQuickMessage(e.target.value)}
                  placeholder={`Paste a message, update, or request for ${workspace.org}...`}
                  className="w-full rounded-[10px] border border-[#DCE3ED] bg-white px-3.5 py-2.5 text-[13.5px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#94A3B8] focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickMessage(workspace.sampleInput)}
                    className="text-[12.5px] font-medium text-[#64748B] underline decoration-[#CBD5E1] underline-offset-2 transition hover:text-[#171717]"
                  >
                    Try sample update
                  </button>
                  <button
                    type="button"
                    onClick={handleRunQuickMessage}
                    disabled={isDraftingQuick || !quickMessage.trim()}
                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#171717] px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isDraftingQuick ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Drafting...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" />
                        Draft Reply
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Row 2: Job Rules & What It Learned About You */}
          <div>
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
        </div>
      </section>
    </div>
  );
}
