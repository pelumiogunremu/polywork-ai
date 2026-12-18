"use client";

import { useState } from "react";
import { PipelineTrace } from "@/types/polywork";
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Database,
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

  return (
    <div className="mt-2.5 rounded-xl border border-indigo-500/25 bg-indigo-950/20">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs text-indigo-200 hover:text-white"
      >
        <span className="flex items-center gap-1.5 font-medium">
          <Activity className="w-3.5 h-3.5 text-indigo-400" />
          Glass-Box System Trace (L1 → L2 → L3)
        </span>

        <div className="flex items-center gap-2 text-[11px]">
          <span className="rounded-md bg-slate-900/90 border border-slate-700 px-2 py-0.5 font-mono text-emerald-300">
            {layer2.router.engine}
          </span>
          <span className="rounded-md bg-slate-900/90 border border-slate-700 px-2 py-0.5 text-slate-300">
            {layer2.router.latencyMs}ms
          </span>
          <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-emerald-300 flex items-center gap-1">
            <Lock className="w-3 h-3" />
            {layer2.isolationGate.blockedWorkspaces.length} blocked
          </span>
          {layer3.memoryDelta && (
            <span className="rounded-md bg-violet-500/20 border border-violet-500/40 px-2 py-0.5 text-violet-200 flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Memory +1
            </span>
          )}
          {open ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </div>
      </button>

      {open && (
        <div className="border-t border-indigo-500/20 p-3 grid md:grid-cols-3 gap-3 text-[11px]">
          {/* Layer 1 */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 space-y-1.5">
            <div className="font-semibold text-sky-300 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              L1 · Input & Boundary
            </div>
            <div className="text-slate-400 space-y-0.5 font-mono">
              <div>traceId: {layer1.traceId}</div>
              <div>trigger: {layer1.triggerType}</div>
              <div>
                chars: {layer1.rawInputChars} → {layer1.normalizedInputChars}
              </div>
              <div>workspace: {layer1.workspaceId}</div>
            </div>
          </div>

          {/* Layer 2 */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 space-y-1.5">
            <div className="font-semibold text-indigo-300 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              L2 · Isolated Processing
            </div>
            <div className="text-slate-400 space-y-1">
              <div className="flex items-center gap-1 text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Bleed Check:{" "}
                  {layer2.isolationGate.bleedCheckPassed ? "PASSED" : "FLAGGED"}
                </span>
              </div>
              <div>
                Loaded: {layer2.isolationGate.sopRulesLoaded} SOPs,{" "}
                {layer2.isolationGate.learnedPatternsLoaded} Memories
              </div>
              <div>
                Blocked Siblings:{" "}
                {layer2.isolationGate.blockedWorkspaces
                  .map((b) => b.name)
                  .join(", ") || "None"}
              </div>
              <div className="font-mono text-slate-300">
                tokens: ~{layer2.router.estimatedPromptTokens}/
                {layer2.router.budgetMaxTokens} · schema:{" "}
                {layer2.evaluator.schemaValid ? "valid" : "repaired"}
              </div>
            </div>
          </div>

          {/* Layer 3 */}
          <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 space-y-1.5">
            <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              L3 · Human Gate & Memory
            </div>
            <div className="text-slate-400 space-y-1">
              <div>
                Gate Status:{" "}
                <span className="text-slate-200 font-semibold uppercase">
                  {layer3.gateStatus}
                </span>
              </div>
              <div>Human Edited: {layer3.humanEdited ? "Yes" : "No"}</div>
              {layer3.memoryDelta ? (
                <div className="rounded bg-violet-500/10 border border-violet-500/30 p-1.5 text-violet-200">
                  Learned: {layer3.memoryDelta}
                </div>
              ) : (
                <div className="text-slate-500">
                  Awaiting approval or revision to update workspace memory.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
