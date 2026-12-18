"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mail,
  MessageSquarePlus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  ActivityStep,
  BlockedWorkspaceRef,
  ExecutionReceipt,
  ReviewItem,
  Workspace,
} from "@/types/polywork";
import {
  cleanPlainEnglish,
  createFrontendStep,
  formatPriorityClass,
  formatPriorityLabel,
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
}

export function ReviewCard({
  item,
  workspace,
  siblingWorkspaces,
  onLogSteps,
  onItemApproved,
  onItemRevised,
}: ReviewCardProps) {
  const [draftText, setDraftText] = useState(item.draftContent);
  const [showWhy, setShowWhy] = useState(true);
  const [showChangeBox, setShowChangeBox] = useState(false);
  const [changeNote, setChangeNote] = useState("");
  const [isRevising, setIsRevising] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [blockedTokens, setBlockedTokens] = useState<string[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [learnedNotice, setLearnedNotice] = useState<string | null>(null);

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
    // Remove the test PS line if present
    cleaned = cleaned.replace(/\n\nPS: Also sharing the latest update from .*$/m, "");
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

      const data = await res.json();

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
      setLearnedNotice(`Saved to "What It Learned About You" for ${workspace.name}.`);
    } catch {
      setErrorMessage("Network issue while updating the draft. Please retry.");
    } finally {
      setIsRevising(false);
    }
  };

  const handleApproveAndSend = async () => {
    if (isSending || !draftText.trim()) return;

    setIsSending(true);
    setErrorMessage(null);
    setBlockedTokens(null);

    onLogSteps([
      createFrontendStep(
        "WRITE",
        "WRITE · Approved by You",
        `Clicked Approve & Send for "${item.title}" via ${targetApp} (${accountUsed}).`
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
        }),
      });

      const data = await res.json();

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
      className={`rounded-2xl border bg-white p-5 transition ${
        isSent
          ? "border-emerald-200 bg-emerald-50/20"
          : blockedTokens
            ? "border-rose-300 ring-1 ring-rose-200"
            : "border-slate-200 shadow-2xs"
      }`}
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${formatPriorityClass(
                item.priority
              )}`}
            >
              {formatPriorityLabel(item.priority)}
            </span>
            <span className="text-xs text-slate-500">{item.routineTrigger}</span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-400">{item.createdAt}</span>
          </div>
          <h3 className="mt-1.5 text-base font-semibold text-slate-900">
            {item.title}
          </h3>
        </div>

        {isSent ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Sent
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
            Waiting for your click
          </span>
        )}
      </div>

      {/* Destination strip */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
          <Mail className="h-3.5 w-3.5 text-slate-400" />
          {targetApp}
        </span>
        <span>
          To: <strong className="font-medium text-slate-800">{recipient}</strong>
        </span>
        <span>
          From:{" "}
          <strong className="font-medium text-slate-800">{accountUsed}</strong>
        </span>
      </div>

      {/* Why Your Assistant Wrote This */}
      <div className="mt-3.5 rounded-xl border border-slate-200/80 bg-slate-50/60">
        <button
          type="button"
          onClick={() => setShowWhy((prev) => !prev)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 transition hover:text-slate-900"
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            Why Your Assistant Wrote This
          </span>
          {showWhy ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showWhy && (
          <div className="space-y-3 border-t border-slate-200/70 px-3.5 py-3 text-xs">
            {item.reasoning.riskFlag && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>{cleanPlainEnglish(item.reasoning.riskFlag)}</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="font-semibold text-slate-700">Rules Followed</p>
                <ul className="mt-1.5 space-y-1 text-slate-600">
                  {item.reasoning.sopApplied.map((rule, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      <span>{cleanPlainEnglish(rule)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="font-semibold text-slate-700">Checked Items</p>
                <ul className="mt-1.5 space-y-1 text-slate-600">
                  {item.reasoning.evidenceChecked.map((ev, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500" />
                      <span>{cleanPlainEnglish(ev)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Cross-Job Mix-Up Blocked Banner (409) */}
      {blockedTokens && (
        <div className="mt-4 rounded-xl border border-rose-300 bg-rose-50 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-rose-900">
                Cross-Job Mix-Up Blocked
              </p>
              <p className="mt-1 text-xs leading-relaxed text-rose-800">
                Nothing was sent. Privacy Shield caught a reference to another
                job (
                <strong className="font-semibold">
                  {blockedTokens.join(", ")}
                </strong>
                ) inside your {workspace.name} draft. Edit the text below or
                remove it, then click Approve &amp; Send again.
              </p>
              <button
                type="button"
                onClick={handleRemoveBlockedTokens}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
              >
                Remove Mix-Up &amp; Clean Draft
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Learned Habit Notice */}
      {learnedNotice && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>{learnedNotice}</span>
        </div>
      )}

      {/* Generic Error */}
      {errorMessage && (
        <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
          {errorMessage}
        </div>
      )}

      {/* Editable Draft */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor={`draft-${item.id}`}
            className="text-xs font-semibold text-slate-700"
          >
            {isSent ? "Sent Message" : "Draft Message (Edit Freely)"}
          </label>
          {!isSent && siblingWorkspaces.length > 0 && (
            <button
              type="button"
              onClick={handleTestMixUpShield}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 underline decoration-slate-300 underline-offset-2 transition hover:text-rose-600 hover:decoration-rose-300"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Test Mix-Up Shield
            </button>
          )}
        </div>
        <textarea
          id={`draft-${item.id}`}
          rows={5}
          value={draftText}
          disabled={isSent || isRevising || isSending}
          onChange={(e) => {
            setDraftText(e.target.value);
            if (blockedTokens) setBlockedTokens(null);
          }}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-800 transition focus:border-slate-400 focus:outline-none disabled:bg-slate-50 disabled:text-slate-600"
        />
      </div>

      {/* Send Receipt (when approved & sent) */}
      {isSent && item.executionReceipt ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/90 p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-emerald-900">
                  Send Receipt
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                  <ShieldCheck className="h-3 w-3" />
                  Privacy Shield Passed
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-800">
                {item.executionReceipt.summary}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-emerald-700">
                <span>App: {item.executionReceipt.targetApp}</span>
                <span>Email Used: {item.executionReceipt.accountUsed}</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Action Footer */
        <div className="mt-4 space-y-3">
          {showChangeBox && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <label
                htmlFor={`change-${item.id}`}
                className="block text-xs font-semibold text-slate-700"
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
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAskForChanges}
                  disabled={isRevising || !changeNote.trim()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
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
              <p className="mt-1.5 text-[11px] text-slate-500">
                Your assistant will also remember this preference under{" "}
                <strong className="font-medium text-slate-700">
                  What It Learned About You
                </strong>
                .
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setShowChangeBox((prev) => !prev)}
              disabled={isSending || isRevising}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              Ask for Changes
            </button>

            <button
              type="button"
              onClick={handleApproveAndSend}
              disabled={isSending || isRevising || !draftText.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Checking Privacy &amp; Sending...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Approve &amp; Send
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
