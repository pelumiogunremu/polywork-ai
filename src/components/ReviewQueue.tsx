"use client";

import { useState } from "react";
import { AccentColor, PriorityLevel, ReviewItem, Workspace } from "@/types/polywork";
import { PipelineTelemetryInspector } from "@/components/PipelineTelemetryInspector";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";

interface ReviewQueueProps {
  items: ReviewItem[];
  workspaces: Workspace[];
  onApprove: (id: string, editedContent: string) => void;
  onReject: (id: string) => void;
  onRevise: (id: string, note: string) => Promise<void>;
}

const ACCENT_BADGE: Record<AccentColor, string> = {
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  violet: "bg-violet-50 text-violet-700 border-violet-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
};

const PRIORITY_META: Record<
  PriorityLevel,
  { label: string; style: string }
> = {
  P0: {
    label: "Urgent",
    style: "bg-rose-50 text-rose-700 border-rose-200",
  },
  P1: {
    label: "Important",
    style: "bg-amber-50 text-amber-800 border-amber-200",
  },
  Standard: {
    label: "Normal",
    style: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export function ReviewQueue({
  items,
  workspaces,
  onApprove,
  onReject,
  onRevise,
}: ReviewQueueProps) {
  const [expandedReasoning, setExpandedReasoning] = useState<
    Record<string, boolean>
  >({});
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [revisingId, setRevisingId] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState("");
  const [loadingRevisionId, setLoadingRevisionId] = useState<string | null>(
    null
  );
  const [showCompleted, setShowCompleted] = useState(false);

  const visibleItems = items.filter((item) =>
    showCompleted ? true : item.status === "pending"
  );

  const getWorkspace = (id: string) =>
    workspaces.find((w) => w.id === id) || workspaces[0];

  const handleRevisionSubmit = async (id: string) => {
    if (!revisionNote.trim()) return;
    setLoadingRevisionId(id);
    try {
      await onRevise(id, revisionNote.trim());
      setRevisingId(null);
      setRevisionNote("");
    } finally {
      setLoadingRevisionId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Ready for Your Approval
          </h2>
          <p className="text-xs text-slate-500">
            Your assistants prepared these drafts using each job’s own rules.
            Review, edit if needed, and click Approve.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Show completed items
        </label>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Sparkles className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-900">
            You’re All Caught Up!
          </p>
          <p className="text-xs text-slate-500 mt-1">
            All drafts for this view are handled. Use “Try an Assistant” or
            “Find Next Gig” to test a new task.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => {
            const ws = getWorkspace(item.workspaceId);
            const currentDraft = draftEdits[item.id] ?? item.draftContent;
            const isReasoningOpen = expandedReasoning[item.id] ?? false;
            const priorityMeta = PRIORITY_META[item.priority];

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-5 transition shadow-xs ${
                  item.status === "approved"
                    ? "border-emerald-200 bg-emerald-50/30"
                    : item.status === "rejected"
                      ? "border-slate-200 bg-slate-50 opacity-65"
                      : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${ACCENT_BADGE[ws.accent]}`}
                    >
                      {ws.name}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${priorityMeta.style}`}
                    >
                      {priorityMeta.label}
                    </span>
                    <span className="text-xs text-slate-500">
                      {item.routineTrigger}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      Saves ~{item.reasoning.timeSavedMins} mins
                    </span>
                    <span>{item.createdAt}</span>
                  </div>
                </div>

                <h3 className="mt-2.5 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>

                {item.reasoning.riskFlag && (
                  <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{item.reasoning.riskFlag}</span>
                  </div>
                )}

                <div className="mt-3">
                  <textarea
                    value={currentDraft}
                    disabled={item.status !== "pending"}
                    onChange={(e) =>
                      setDraftEdits((prev) => ({
                        ...prev,
                        [item.id]: e.target.value,
                      }))
                    }
                    rows={8}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed focus:bg-white focus:border-indigo-400 focus:outline-none disabled:opacity-75"
                  />
                </div>

                {/* Plain-English Reasoning Drawer */}
                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70">
                  <button
                    onClick={() =>
                      setExpandedReasoning((prev) => ({
                        ...prev,
                        [item.id]: !isReasoningOpen,
                      }))
                    }
                    className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-medium text-slate-700 hover:text-slate-900"
                  >
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-indigo-600" />
                      Why Your Assistant Wrote This
                    </span>
                    {isReasoningOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </button>

                  {isReasoningOpen && (
                    <div className="border-t border-slate-200 px-3.5 py-3 grid sm:grid-cols-2 gap-4 text-xs bg-white rounded-b-xl">
                      <div>
                        <p className="font-semibold text-slate-800 mb-1.5">
                          Your Rules Followed
                        </p>
                        <ul className="space-y-1 text-slate-600 list-disc list-inside">
                          {item.reasoning.sopApplied.map((sop, idx) => (
                            <li key={idx}>{sop}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 mb-1.5">
                          What It Checked
                        </p>
                        <ul className="space-y-1 text-slate-600 list-disc list-inside">
                          {item.reasoning.evidenceChecked.map((ev, idx) => (
                            <li key={idx}>{ev}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>

                <PipelineTelemetryInspector trace={item.telemetry} />

                {item.status === "pending" ? (
                  <div className="mt-4 space-y-2.5">
                    {revisingId === item.id && (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={revisionNote}
                          onChange={(e) => setRevisionNote(e.target.value)}
                          placeholder="Tell your assistant what to change (e.g. 'Make it shorter and firmer')..."
                          className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          onClick={() => handleRevisionSubmit(item.id)}
                          disabled={loadingRevisionId === item.id}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {loadingRevisionId === item.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          Update Draft
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => onApprove(item.id, currentDraft)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve &amp; Send
                      </button>

                      <button
                        onClick={() =>
                          setRevisingId(revisingId === item.id ? null : item.id)
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Ask for Changes
                      </button>

                      <button
                        onClick={() => onReject(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition ml-auto"
                      >
                        <X className="w-3.5 h-3.5" />
                        Dismiss
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 text-xs font-semibold text-slate-500">
                    Status:{" "}
                    <span
                      className={
                        item.status === "approved"
                          ? "text-emerald-700"
                          : "text-rose-600"
                      }
                    >
                      {item.status === "approved" ? "Approved ✓" : "Dismissed"}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
