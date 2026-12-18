"use client";

import React from "react";
import {
  BookOpen,
  CheckCircle2,
  PenLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { ActivityActionType, ActivityStep } from "@/types/polywork";

interface LiveStepMapperProps {
  steps: ActivityStep[];
  onClear: () => void;
}

const ACTION_CONFIG: Record<
  ActivityActionType,
  {
    icon: React.ComponentType<{ className?: string }>;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    cardAccent: string;
  }
> = {
  READ: {
    icon: BookOpen,
    badgeBg: "bg-sky-50",
    badgeText: "text-sky-700",
    badgeBorder: "border-sky-200",
    cardAccent: "border-l-sky-400",
  },
  LOCK: {
    icon: ShieldCheck,
    badgeBg: "bg-emerald-50",
    badgeText: "text-emerald-700",
    badgeBorder: "border-emerald-200",
    cardAccent: "border-l-emerald-500",
  },
  THINK: {
    icon: Sparkles,
    badgeBg: "bg-indigo-50",
    badgeText: "text-indigo-700",
    badgeBorder: "border-indigo-200",
    cardAccent: "border-l-indigo-400",
  },
  WRITE: {
    icon: PenLine,
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-800",
    badgeBorder: "border-amber-200",
    cardAccent: "border-l-amber-400",
  },
  SENT: {
    icon: CheckCircle2,
    badgeBg: "bg-emerald-50",
    badgeText: "text-emerald-800",
    badgeBorder: "border-emerald-300",
    cardAccent: "border-l-emerald-600",
  },
  BLOCKED: {
    icon: ShieldAlert,
    badgeBg: "bg-rose-50",
    badgeText: "text-rose-700",
    badgeBorder: "border-rose-300",
    cardAccent: "border-l-rose-500",
  },
};

export function LiveStepMapper({ steps, onClear }: LiveStepMapperProps) {
  // Display newest steps first so judges immediately see live feedback at the top
  const orderedSteps = [...steps].reverse();

  return (
    <aside className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            <h2 className="truncate text-sm font-semibold text-slate-900">
              What&apos;s Going On at Every Step
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Frontend &amp; Backend Live
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {steps.length} {steps.length === 1 ? "step" : "steps"}
          </span>
          <button
            type="button"
            onClick={onClear}
            disabled={steps.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Legend strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100/80 px-2 py-0.5 font-semibold text-sky-700">
          FRONTEND
        </span>
        <span>Your clicks &amp; screen switches</span>
        <span className="text-slate-300">·</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100/80 px-2 py-0.5 font-semibold text-indigo-700">
          BACKEND
        </span>
        <span>Server checks, AI &amp; receipts</span>
      </div>

      {/* Scrollable Timeline */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {orderedSteps.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
            <ShieldCheck className="h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-700">
              Waiting for your next click
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Switch jobs, run a check, or approve a draft on the left to watch
              every step live.
            </p>
          </div>
        ) : (
          orderedSteps.map((step) => {
            const cfg = ACTION_CONFIG[step.actionType] || ACTION_CONFIG.READ;
            const Icon = cfg.icon;
            const isFrontend = step.actor === "FRONTEND";

            return (
              <div
                key={step.id}
                className={`rounded-xl border border-slate-200 border-l-[3px] ${cfg.cardAccent} bg-white p-3.5 transition hover:border-slate-300`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
                        isFrontend
                          ? "bg-sky-100 text-sky-800"
                          : step.actionType === "SENT"
                            ? "bg-emerald-100 text-emerald-800"
                            : step.actionType === "BLOCKED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-indigo-100 text-indigo-800"
                      }`}
                    >
                      {step.actor}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${cfg.badgeBg} ${cfg.badgeText} ${cfg.badgeBorder}`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span>{step.badge}</span>
                    </span>
                  </div>

                  <span className="font-mono text-[11px] text-slate-400">
                    {step.timestamp}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                  {step.summary}
                </p>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
