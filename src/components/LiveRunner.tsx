"use client";

import { useState } from "react";
import { PipelineTrace, Workspace } from "@/types/polywork";
import {
  BookOpen,
  Link2,
  Loader2,
  MessageSquarePlus,
  Play,
  Sparkles,
} from "lucide-react";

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
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-indigo-600" />
                Try Your {workspace.name} Assistant
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Paste any work message, student lab, or client note. This
                assistant uses{" "}
                <span className="text-slate-800 font-medium">
                  {workspace.org}
                </span>{" "}
                rules only — your other jobs stay locked out.
              </p>
            </div>

            <button
              onClick={() => setInput(workspace.sampleInput)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
            >
              Load Example
            </button>
          </div>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={7}
            placeholder={`Paste a task or message for ${workspace.name}...`}
            className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-400 focus:outline-none"
          />

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-500">
              {lastTrace && (
                <span className="text-emerald-700 font-medium">
                  ✓ Draft sent for approval (
                  {lastTrace.layer2.isolationGate.blockedWorkspaces.length}{" "}
                  other jobs locked out)
                </span>
              )}
            </div>

            <button
              onClick={handleRun}
              disabled={isRunning || !input.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition shadow-xs"
            >
              {isRunning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              {isRunning ? "Drafting..." : "Prepare Draft for Approval"}
            </button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Your Rules for This Job
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-600 list-disc list-inside leading-relaxed">
              {workspace.sopRules.map((rule, i) => (
                <li key={i}>{rule}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-slate-100 pt-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              What It Learned About You
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-600 list-disc list-inside leading-relaxed">
              {workspace.learnedPatterns.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-slate-100 pt-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5" />
              Connected Apps
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {workspace.connectedTools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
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
