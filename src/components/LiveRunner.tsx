"use client";

import { useState } from "react";
import { PipelineTrace, Workspace } from "@/types/polywork";
import { Brain, Cpu, Loader2, Play, Shield, Wrench } from "lucide-react";

interface LiveRunnerProps {
  workspace: Workspace;
  onRunAgent: (
    workspace: Workspace,
    input: string
  ) => Promise<{ mode: string; telemetry?: PipelineTrace }>;
}

export function LiveRunner({ workspace, onRunAgent }: LiveRunnerProps) {
  const [input, setInput] = useState(workspace.sampleInput);
  const [isRunning, setIsRunning] = useState(false);
  const [lastTrace, setLastTrace] = useState<PipelineTrace | null>(null);

  const handleRun = async () => {
    if (!input.trim()) return;
    setIsRunning(true);
    try {
      const res = await onRunAgent(workspace, input.trim());
      if (res.telemetry) setLastTrace(res.telemetry);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-5 gap-5">
      <div className="lg:col-span-3 space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Cpu className="w-4 h-4 text-indigo-400" />
                Run {workspace.name} Agent
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Paste any messy update, lab submission, or client brief. The
                agent applies only{" "}
                <span className="text-slate-200 font-medium">
                  {workspace.org}
                </span>{" "}
                SOPs and queues a deliverable for review.
              </p>
            </div>

            <button
              onClick={() => setInput(workspace.sampleInput)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700 transition"
            >
              Load Sample Input
            </button>
          </div>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={7}
            placeholder={`Paste a task or raw update for ${workspace.name}...`}
            className="mt-4 w-full rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-sm text-slate-100 focus:border-indigo-500 focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              {lastTrace && (
                <span>
                  Last run:{" "}
                  <span className="text-emerald-400 font-mono">
                    {lastTrace.layer2.router.engine}
                  </span>{" "}
                  ({lastTrace.layer2.router.latencyMs}ms ·{" "}
                  {lastTrace.layer2.isolationGate.blockedWorkspaces.length}{" "}
                  siblings blocked)
                </span>
              )}
            </div>

            <button
              onClick={handleRun}
              disabled={isRunning || !input.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition"
            >
              {isRunning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              {isRunning ? "Running Isolated Agent..." : "Run & Send to Review"}
            </button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-4">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              Isolated SOP Guardrails
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-300 list-disc list-inside">
              {workspace.sopRules.map((rule, i) => (
                <li key={i}>{rule}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-slate-800 pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5" />
              Learned Routine Memory
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-400 list-disc list-inside">
              {workspace.learnedPatterns.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-slate-800 pt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5" />
              Connected Workspace Tools
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {workspace.connectedTools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] text-slate-200"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
