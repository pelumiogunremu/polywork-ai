"use client";

import React from "react";
import {
  Activity,
  CheckCircle2,
  Cpu,
  PenLine,
  Plug,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { ActivityActionType, ActivityStep } from "@/types/polywork";
import { AppBrandLogo } from "./AppLogos";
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
    icon: Plug,
    badgeClass: "bg-[#EDF1F7] text-[#1E293B]",
  },
  LOCK: {
    icon: ShieldCheck,
    badgeClass: "bg-[#E6F6EE] text-[#147A4B]",
  },
  THINK: {
    icon: Cpu,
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

function formatLatency(ms?: number): string | null {
  if (!ms || ms <= 0) return null;
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)}s`;
  return `${ms}ms`;
}

export function LiveStepMapper({ steps, onClear }: LiveStepMapperProps) {
  // Show chronological flow within the feed, with the latest step clearly highlighted at bottom/top:
  // Reversing keeps the newest MCP step immediately visible without scrolling.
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

      {/* Single-Line MCP Execution Sub-header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#DCE3ED] px-4 py-2 text-[11.5px] text-[#64748B]">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <span className="inline-flex items-center rounded bg-[#171717] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
            MCP
          </span>
          <span>Live App Interactions</span>
        </div>
        <span className="tabular-nums whitespace-nowrap">
          {steps.length} {steps.length === 1 ? "event" : "events"}
        </span>
      </div>

      {/* Connected Vertical MCP Flow Timeline */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {orderedSteps.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white/75 px-5 py-12 text-center">
            <Activity className="h-6 w-6 text-[#94A3B8]" />
            <p className="mt-2.5 text-[13px] font-medium text-[#171717]">
              Ready for your next task
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#64748B]">
              Enter a task or run a routine to watch your assistant connect to
              Slack, Linear, GitHub, Figma, and Mail via MCP in real time.
            </p>
          </div>
        ) : (
          <div className="relative pl-6">
            {/* Continuous 1.5px cool-slate connector rail */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-[4.25px] top-3 w-[1.5px] bg-[#CBD5E1]"
            />

            <div className="space-y-3">
              {orderedSteps.map((step, index) => {
                const cfg =
                  ACTION_CONFIG[step.actionType] || ACTION_CONFIG.READ;
                const Icon = cfg.icon;
                const isLatest = index === 0;
                const isBlocked = step.actionType === "BLOCKED";
                const isMcp = step.protocol === "MCP" || Boolean(step.appName);
                const latencyLabel = formatLatency(step.latencyMs);

                const dotClass = isBlocked
                  ? "bg-[#DC2626]"
                  : isLatest
                    ? "bg-[#171717] animate-ink-dot"
                    : "bg-[#94A3B8]";

                return (
                  <div key={step.id} className="animate-step-in relative">
                    {/* 10px Connected Flow Node Dot */}
                    <span
                      aria-hidden="true"
                      className={`absolute -left-6 top-4 z-10 h-[10px] w-[10px] rounded-full ring-2 ring-[#EDF1F7] ${dotClass}`}
                    />

                    {/* MCP Step Card */}
                    <div
                      className={`rounded-xl border bg-white p-3.5 transition-all duration-150 hover:shadow-2xs ${
                        isBlocked
                          ? "border-[#FCA5A5] bg-[#FEF2F2]/60"
                          : isLatest
                            ? "border-[#94A3B8]"
                            : "border-[#DCE3ED] hover:border-[#94A3B8]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                          {step.appName ? (
                            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[#DCE3ED] bg-[#F8FAFC] [&>svg]:h-3.5 [&>svg]:w-3.5">
                              <AppBrandLogo appName={step.appName} />
                            </span>
                          ) : (
                            <span
                              className={`inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                                isBlocked
                                  ? "bg-[#DC2626] text-white"
                                  : isMcp
                                    ? "bg-[#171717] text-white"
                                    : "bg-[#EDF1F7] text-[#475569]"
                              }`}
                            >
                              {step.protocol === "SHIELD"
                                ? "Shield"
                                : step.protocol === "AI"
                                  ? "AI"
                                  : "MCP"}
                            </span>
                          )}

                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${cfg.badgeClass}`}
                          >
                            {!step.appName && (
                              <Icon className="h-3 w-3 shrink-0" />
                            )}
                            <span className="truncate">{step.badge}</span>
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 font-mono tabular-nums text-[10.5px] text-[#64748B]">
                          {latencyLabel && (
                            <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] text-[#475569]">
                              {latencyLabel}
                            </span>
                          )}
                          <span>{normalizeTimestamp24(step.timestamp)}</span>
                        </div>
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
