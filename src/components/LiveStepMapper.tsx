"use client";

import React from "react";
import {
  BookOpen,
  CheckCircle2,
  PenLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ActivityActionType, ActivityStep } from "@/types/polywork";
import { normalizeTimestamp24 } from "./ui-helpers";

interface LiveStepMapperProps {
  steps: ActivityStep[];
  onClear: () => void;
}

const ACTION_CONFIG: Record<
  ActivityActionType,
  {
    icon: React.ComponentType<{ className?: string }>;
    badgeClass: string;
  }
> = {
  READ: {
    icon: BookOpen,
    badgeClass: "bg-[#EDF1F7] text-[#334155]",
  },
  LOCK: {
    icon: ShieldCheck,
    badgeClass: "bg-[#E6F6EE] text-[#147A4B]",
  },
  THINK: {
    icon: Sparkles,
    badgeClass: "bg-[#F1ECFD] text-[#6B3FC2]",
  },
  WRITE: {
    icon: PenLine,
    badgeClass: "bg-[#FEF3DC] text-[#92400E]",
  },
  SENT: {
    icon: CheckCircle2,
    badgeClass: "bg-[#E6F6EE] text-[#147A4B]",
  },
  BLOCKED: {
    icon: ShieldAlert,
    badgeClass: "bg-[#FEECEC] text-[#B91C1C]",
  },
};

export function LiveStepMapper({ steps, onClear }: LiveStepMapperProps) {
  const orderedSteps = [...steps].reverse();

  return (
    <aside className="flex h-full flex-col bg-[#EDF1F7]">
      {/* Header (56px height matching sidebar brand row) */}
      <div className="flex h-[56px] shrink-0 items-center justify-between gap-2 border-b border-[#DCE3ED] px-4">
        <div className="flex min-w-0 items-baseline gap-2">
          <h2 className="font-serif text-[19px] font-medium tracking-[-0.02em] text-[#171717] whitespace-nowrap">
            Live Activity
          </h2>
          <span className="truncate text-[12px] text-[#64748B]">
            Frontend &amp; Backend
          </span>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={steps.length === 0}
          className="shrink-0 rounded-[7px] px-2 py-1 text-[12px] font-medium text-[#64748B] transition hover:bg-[#E3E9F2] hover:text-[#171717] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Clear
        </button>
      </div>

      {/* Single-line Non-Wrapping Legend Row */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#DCE3ED] px-4 py-2.5 text-[11px]">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-flex items-center rounded-md bg-white px-2 py-0.5 font-semibold tracking-wide text-[#334155] ring-1 ring-[#DCE3ED]">
            FRONTEND
          </span>
          <span className="inline-flex items-center rounded-md bg-[#171717] px-2 py-0.5 font-semibold tracking-wide text-white">
            BACKEND
          </span>
        </div>
        <span className="tabular-nums whitespace-nowrap text-[#64748B]">
          {steps.length} {steps.length === 1 ? "step" : "steps"}
        </span>
      </div>

      {/* Scrollable Timeline */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
        {orderedSteps.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white/70 px-5 py-12 text-center">
            <ShieldCheck className="h-6 w-6 text-[#94A3B8]" />
            <p className="mt-2 text-[13px] font-medium text-[#171717]">
              Waiting for your next click
            </p>
            <p className="mt-1 text-[12px] text-[#64748B]">
              Switch jobs, run a routine, or approve a draft to watch every step
              live.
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
                className="rounded-xl border border-[#DCE3ED] bg-white p-3.5 transition hover:border-[#CBD5E1]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                        isFrontend
                          ? "bg-[#EDF1F7] text-[#334155]"
                          : "bg-[#171717] text-white"
                      }`}
                    >
                      {step.actor}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${cfg.badgeClass}`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                      <span className="truncate">{step.badge}</span>
                    </span>
                  </div>

                  <span className="shrink-0 font-mono tabular-nums text-[11px] text-[#64748B]">
                    {normalizeTimestamp24(step.timestamp)}
                  </span>
                </div>

                <p className="mt-2 text-[12.5px] leading-relaxed text-[#334155]">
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
