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
    dotColor: string;
  }
> = {
  READ: {
    icon: BookOpen,
    badgeClass: "bg-[#EDF1F7] text-[#334155]",
    dotColor: "bg-[#0284C7]",
  },
  LOCK: {
    icon: ShieldCheck,
    badgeClass: "bg-[#E6F6EE] text-[#147A4B]",
    dotColor: "bg-[#147A4B]",
  },
  THINK: {
    icon: Sparkles,
    badgeClass: "bg-[#F1ECFD] text-[#6B3FC2]",
    dotColor: "bg-[#6B3FC2]",
  },
  WRITE: {
    icon: PenLine,
    badgeClass: "bg-[#FEF3DC] text-[#92400E]",
    dotColor: "bg-[#171717]",
  },
  SENT: {
    icon: CheckCircle2,
    badgeClass: "bg-[#E6F6EE] text-[#147A4B]",
    dotColor: "bg-[#147A4B]",
  },
  BLOCKED: {
    icon: ShieldAlert,
    badgeClass: "bg-[#FEECEC] text-[#B91C1C]",
    dotColor: "bg-[#B91C1C]",
  },
};

export function LiveStepMapper({ steps, onClear }: LiveStepMapperProps) {
  const orderedSteps = [...steps].reverse();

  return (
    <aside className="flex h-full flex-col bg-[#EDF1F7]">
      {/* Header (56px height matching sidebar brand row) */}
      <div className="flex h-[56px] shrink-0 items-center justify-between gap-2 border-b border-[#DCE3ED] px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="animate-live-dot h-2 w-2 shrink-0 rounded-full bg-[#147A4B]"
          />
          <h2 className="font-serif text-[19px] font-medium tracking-[-0.02em] text-[#171717] whitespace-nowrap">
            Live Activity
          </h2>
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

      {/* Ultra-Minimal Single-Line Legend */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#DCE3ED] px-4 py-2 text-[11.5px] text-[#64748B]">
        <div className="flex items-center gap-3 whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#64748B]" />
            App
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#171717]" />
            Server
          </span>
        </div>
        <span className="tabular-nums whitespace-nowrap">
          {steps.length} {steps.length === 1 ? "step" : "steps"}
        </span>
      </div>

      {/* Connected Vertical Flow Timeline */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {orderedSteps.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white/70 px-5 py-12 text-center">
            <ShieldCheck className="h-6 w-6 text-[#94A3B8]" />
            <p className="mt-2 text-[13px] font-medium text-[#171717]">
              Waiting for your next click
            </p>
            <p className="mt-1 text-[12px] text-[#64748B]">
              Switch jobs, run a routine, or approve a draft to watch every step
              flow live.
            </p>
          </div>
        ) : (
          <div className="relative pl-6">
            {/* Continuous 2px vertical connector rail */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-[4px] top-3 w-[2px] bg-[#CBD5E1]"
            />

            <div className="space-y-3">
              {orderedSteps.map((step, index) => {
                const cfg =
                  ACTION_CONFIG[step.actionType] || ACTION_CONFIG.READ;
                const Icon = cfg.icon;
                const isLatest = index === 0;
                const isApp = step.actor === "FRONTEND";

                return (
                  <div
                    key={step.id}
                    className="animate-step-in relative"
                  >
                    {/* 10px Node Dot on the vertical rail */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-6 top-4 z-10 h-[10px] w-[10px] rounded-full ring-2 ring-[#EDF1F7] ${
                        cfg.dotColor
                      } ${isLatest ? "animate-live-dot" : ""}`}
                    />

                    {/* Step Card */}
                    <div className="rounded-xl border border-[#DCE3ED] bg-white p-3.5 transition-all duration-150 hover:border-[#94A3B8] hover:shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              isApp
                                ? "bg-[#EDF1F7] text-[#475569]"
                                : "bg-[#171717] text-white"
                            }`}
                          >
                            {isApp ? "App" : "Server"}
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
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
