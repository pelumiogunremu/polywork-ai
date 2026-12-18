"use client";

import React, { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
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
import { ACCENT_STYLES, cleanPlainEnglish, createFrontendStep } from "./ui-helpers";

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
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickMessage, setQuickMessage] = useState("");
  const [isDraftingQuick, setIsDraftingQuick] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [deskError, setDeskError] = useState<string | null>(null);

  const accent = ACCENT_STYLES[workspace.accent] || ACCENT_STYLES.blue;
  const pendingItems = items.filter((i) => i.status !== "approved");
  const sentItems = items.filter((i) => i.status === "approved");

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
        `READ · Quick Note`,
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
    } catch {
      setDeskError("Network issue while drafting. Please try again.");
    } finally {
      setIsDraftingQuick(false);
    }
  };

  return (
    <div className="space-y-6">
      {deskError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {deskError}
        </div>
      )}

      {/* 1-Click Routines Strip */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              1-Click Routines
            </h2>
            <p className="text-xs text-slate-500">
              Syncs your {workspace.name} apps and prepares a draft for approval.
            </p>
          </div>
          <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 sm:inline-flex sm:items-center sm:gap-1">
            <ShieldCheck className="h-3 w-3" />
            Kept Separate
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {workspace.routines.map((routine) => {
            const isRunning = runningRoutineId === routine.id;
            return (
              <div
                key={routine.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${accent.softBg} ${accent.softText}`}
                    >
                      <Clock className="h-3 w-3" />
                      {routine.cadence}
                    </span>
                    <span className="truncate text-[11px] text-slate-400">
                      {routine.targetApp}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-slate-900">
                    {routine.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {routine.description}
                  </p>
                </div>

                <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    To: {routine.recipient}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRunRoutine(routine)}
                    disabled={Boolean(runningRoutineId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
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
              </div>
            );
          })}
        </div>
      </section>

      {/* Compact Collapsible Quick Message */}
      <section className="rounded-2xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setQuickOpen((prev) => !prev)}
          className="flex w-full items-center justify-between px-4 py-3 text-left transition hover:bg-slate-50/70 rounded-2xl"
        >
          <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
            <MessageSquare className="h-4 w-4 text-slate-400" />
            Or type a quick note for {workspace.name}...
          </span>
          {quickOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {quickOpen && (
          <div className="border-t border-slate-100 px-4 py-3.5 space-y-2.5">
            <textarea
              rows={3}
              value={quickMessage}
              onChange={(e) => setQuickMessage(e.target.value)}
              placeholder={`Paste a message, update, or request for ${workspace.org}...`}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setQuickMessage(workspace.sampleInput)}
                className="text-xs font-medium text-slate-500 underline decoration-slate-300 underline-offset-2 hover:text-slate-800"
              >
                Try sample update
              </button>
              <button
                type="button"
                onClick={handleRunQuickMessage}
                disabled={isDraftingQuick || !quickMessage.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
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
      </section>

      {/* Ready to Approve Cards */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Ready to Approve
          </h2>
          <span className="text-xs text-slate-500">
            {pendingItems.length} waiting · {sentItems.length} sent
          </span>
        </div>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              All clear for {workspace.name}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Click <strong>Run Now</strong> on any routine above to prepare a
              fresh draft.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {[...pendingItems, ...sentItems].map((item) => (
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

      {/* Compact Job Profile & Learned Habits Accordion */}
      <section className="rounded-2xl border border-slate-200 bg-white">
        <button
          type="button"
          onClick={() => setProfileOpen((prev) => !prev)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-left transition hover:bg-slate-50/70 rounded-2xl"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span className="text-xs font-semibold text-slate-800">
              Job Profile &amp; What It Learned About You
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
              {workspace.learnedPatterns.length} saved habits
            </span>
          </div>
          {profileOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {profileOpen && (
          <div className="space-y-4 border-t border-slate-100 px-4 py-4 text-xs">
            {/* Connected Apps */}
            <div>
              <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                <Wrench className="h-3.5 w-3.5 text-slate-400" />
                Connected Apps ({workspace.accountIdentity})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {workspace.connectedTools.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Your Rules */}
              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                <p className="font-semibold text-slate-800">Your Rules</p>
                <ul className="mt-2 space-y-1.5 text-slate-600">
                  {workspace.sopRules.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                      <span>{cleanPlainEnglish(rule)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Red Lines */}
              <div className="rounded-xl border border-rose-100 bg-rose-50/40 p-3.5">
                <p className="flex items-center gap-1.5 font-semibold text-rose-800">
                  <ShieldBan className="h-3.5 w-3.5 text-rose-500" />
                  Red Lines (Never Do)
                </p>
                <ul className="mt-2 space-y-1.5 text-rose-900/80">
                  {workspace.neverDoRules.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                      <span>{cleanPlainEnglish(rule)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* What It Learned About You */}
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3.5">
              <p className="flex items-center gap-1.5 font-semibold text-emerald-900">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                What It Learned About You
              </p>
              <ul className="mt-2 space-y-1.5 text-emerald-900/80">
                {workspace.learnedPatterns.map((habit, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                    <span>{cleanPlainEnglish(habit)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
