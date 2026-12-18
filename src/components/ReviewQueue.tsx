"use client";

import { useState } from "react";
import { AccentColor, ReviewItem, Workspace } from "@/types/polywork";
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
  blue: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  amber: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  violet: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  rose: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

const PRIORITY_STYLE: Record<string, string> = {
  P0: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  P1: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  Standard: "bg-slate-800 text-slate-300 border-slate-700",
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
          <h2 className="text-lg font-semibold text-white">
            Human-on-the-Loop Review Queue
          </h2>
          <p className="text-xs text-slate-400">
            Each workspace agent prepares deliverables using its isolated SOPs.
            You only review, tweak, and approve.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="rounded border-slate-700 bg-slate-900 text-indigo-500"
          />
          Show approved / rejected
        </label>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
          <Sparkles className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-200">
            Review Queue Clear
          </p>
          <p className="text-xs text-slate-400 mt-1">
            All agent-drafted tasks for this view are handled. Use the Live
            Agent Runner or Gig Radar to generate new work.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => {
            const ws = getWorkspace(item.workspaceId);
            const currentDraft = draftEdits[item.id] ?? item.draftContent;
            const isReasoningOpen = expandedReasoning[item.id] ?? true;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 sm:p-5 transition ${
                  item.status === "approved"
                    ? "border-emerald-500/30 bg-emerald-950/10"
                    : item.status === "rejected"
                      ? "border-slate-800 bg-slate-900/30 opacity-60"
                      : "border-slate-800 bg-slate-900/80"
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
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_STYLE[item.priority]}`}
                    >
                      {item.priority}
                    </span>
                    <span className="text-xs text-slate-400">
                      {item.routineTrigger}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                      <Clock className="w-3.5 h-3.5" />~
                      {item.reasoning.timeSavedMins}m saved
                    </span>
                    <span>{item.confidence}% conf.</span>
                    <span>{item.createdAt}</span>
                  </div>
                </div>

                <h3 className="mt-2.5 text-base font-semibold text-slate-100">
                  {item.title}
                </h3>

                {item.reasoning.riskFlag && (
                  <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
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
                    rows={6}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/90 p-3 text-xs sm:text-sm font-mono text-slate-200 focus:border-indigo-500 focus:outline-none disabled:opacity-70"
                  />
                </div>

                {/* Glass-Box Reasoning Drawer */}
                <div className="mt-3 rounded-xl border border-slate-800/90 bg-slate-950/60">
                  <button
                    onClick={() =>
                      setExpandedReasoning((prev) => ({
                        ...prev,
                        [item.id]: !isReasoningOpen,
                      }))
                    }
                    className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-slate-300 hover:text-white"
                  >
                    <span className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-indigo-400" />
                      Glass-Box Agent Reasoning (SOPs & Evidence Checked)
                    </span>
                    {isReasoningOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {isReasoningOpen && (
                    <div className="border-t border-slate-800/80 px-3 py-2.5 grid sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-indigo-300 mb-1">
                          SOP Rules Enforced
                        </p>
                        <ul className="space-y-1 text-slate-400 list-disc list-inside">
                          {item.reasoning.sopApplied.map((sop, idx) => (
                            <li key={idx}>{sop}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-emerald-300 mb-1">
                          Evidence Checked
                        </p>
                        <ul className="space-y-1 text-slate-400 list-disc list-inside">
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
                  <div className="mt-3.5 space-y-2.5">
                    {revisingId === item.id && (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={revisionNote}
                          onChange={(e) => setRevisionNote(e.target.value)}
                          placeholder="Tell the workspace agent what to adjust..."
                          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          onClick={() => handleRevisionSubmit(item.id)}
                          disabled={loadingRevisionId === item.id}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                        >
                          {loadingRevisionId === item.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          Regenerate
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => onApprove(item.id, currentDraft)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 transition"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve & Execute
                      </button>

                      <button
                        onClick={() =>
                          setRevisingId(revisingId === item.id ? null : item.id)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Request Revision
                      </button>

                      <button
                        onClick={() => onReject(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 px-3 py-2 text-xs font-medium text-slate-400 hover:text-rose-300 hover:border-rose-500/40 transition ml-auto"
                      >
                        <X className="w-3.5 h-3.5" />
                        Dismiss
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Status:{" "}
                    <span
                      className={
                        item.status === "approved"
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }
                    >
                      {item.status}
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
