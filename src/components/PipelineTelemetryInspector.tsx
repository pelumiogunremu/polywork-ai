"use client";

import { useState } from "react";
import { PipelineTrace } from "@/types/polywork";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Inbox,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

interface PipelineTelemetryInspectorProps {
  trace?: PipelineTrace;
}

export function PipelineTelemetryInspector({
  trace,
}: PipelineTelemetryInspectorProps) {
  const [open, setOpen] = useState(false);

  if (!trace) return null;

  const { layer1, layer2, layer3 } = trace;
  const blockedCount = layer2.isolationGate.blockedWorkspaces.length;
  const engineLabel =
    layer2.router.engine === "deepseek-chat"
      ? "Smart AI (DeepSeek)"
      : layer2.router.engine === "gemini-2.5-flash"
        ? "Smart AI (Gemini)"
        : "Instant Rule Helper";

  return (
    <div className="mt-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs text-slate-700 hover:text-slate-900"
      >
        <span className="flex items-center gap-1.5 font-semibold text-indigo-900">
          <ShieldCheck className="w-4 h-4 text-indigo-600" />
          How Your Assistant Handled This (3 Simple Steps)
        </span>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 font-medium text-slate-700">
            {engineLabel}
          </span>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-emerald-700 font-medium flex items-center gap-1">
            <Lock className="w-3 h-3" />
            {blockedCount} other {blockedCount === 1 ? "job" : "jobs"} locked out
          </span>
          {layer3.memoryDelta && (
            <span className="rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-violet-700 font-medium flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Learned Preference
            </span>
          )}
          {open ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </div>
      </button>

      {open && (
        <div className="border-t border-indigo-100 p-3.5 grid md:grid-cols-3 gap-3 text-xs">
          {/* Step 1 */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Inbox className="w-3.5 h-3.5 text-blue-600" />
              1. What Came In
            </div>
            <p className="text-slate-600 leading-relaxed">
              Received your{" "}
              {layer1.triggerType === "human_revision"
                ? "change request"
                : "task update"}{" "}
              strictly for{" "}
              <span className="font-semibold text-slate-800">
                {layer2.isolationGate.loadedWorkspaceName}
              </span>
              .
            </p>
            <p className="text-[11px] text-slate-400">
              Cleaned &amp; checked ({layer1.normalizedInputChars} characters)
            </p>
          </div>

          {/* Step 2 */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-600" />
              2. Kept Private &amp; Followed Rules
            </div>
            <p className="text-slate-600 leading-relaxed">
              Checked{" "}
              <span className="font-semibold text-slate-800">
                {layer2.isolationGate.sopRulesLoaded} of your rules
              </span>{" "}
              and{" "}
              <span className="font-semibold text-slate-800">
                {layer2.isolationGate.learnedPatternsLoaded} saved habits
              </span>
              .
            </p>
            <p className="text-[11px] text-emerald-700 font-medium">
              {layer2.isolationGate.bleedCheckPassed
                ? "✓ Privacy check passed — zero client mix-ups"
                : "⚠ Flagged a possible client name overlap"}
            </p>
            {blockedCount > 0 && (
              <p className="text-[11px] text-slate-400">
                Locked out:{" "}
                {layer2.isolationGate.blockedWorkspaces
                  .map((b) => b.name)
                  .join(", ")}
              </p>
            )}
          </div>

          {/* Step 3 */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-violet-600" />
              3. Your Decision &amp; Learning
            </div>
            <p className="text-slate-600 leading-relaxed">
              Status:{" "}
              <span className="font-semibold text-slate-800 capitalize">
                {layer3.gateStatus === "pending"
                  ? "Waiting for your OK"
                  : layer3.gateStatus}
              </span>
            </p>
            {layer3.memoryDelta ? (
              <div className="rounded-lg bg-violet-50 border border-violet-200 p-2 text-[11px] text-violet-800">
                <span className="font-semibold">Saved for next time:</span>{" "}
                {layer3.memoryDelta}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">
                Nothing is sent without your click. Any edit teaches this job’s
                assistant.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
