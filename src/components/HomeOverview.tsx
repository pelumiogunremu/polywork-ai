"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Play,
  ShieldCheck,
  X,
} from "lucide-react";
import { ReviewItem, Workspace, WorkspaceRoutine } from "@/types/polywork";
import {
  ACCENT_DOT,
  formatPriorityClass,
  formatPriorityLabel,
} from "./ui-helpers";

interface HomeOverviewProps {
  workspaces: Workspace[];
  reviewItems: ReviewItem[];
  isDemoUser: boolean;
  onQuickOpenJob: (ws: Workspace) => void;
}

const HEATMAP_COLORS = [
  "#EDF1F7", // 0
  "#CBEAD9", // 1
  "#74C99E", // 2
  "#1E8E5A", // 3
  "#115E3B", // 4+
];

function levelColor(count: number): string {
  if (count <= 0) return HEATMAP_COLORS[0];
  if (count === 1) return HEATMAP_COLORS[1];
  if (count === 2) return HEATMAP_COLORS[2];
  if (count === 3) return HEATMAP_COLORS[3];
  return HEATMAP_COLORS[4];
}

export function HomeOverview({
  workspaces,
  reviewItems,
  isDemoUser,
  onQuickOpenJob,
}: HomeOverviewProps) {
  const [selectedBrief, setSelectedBrief] = useState<{
    workspace: Workspace;
    routine: WorkspaceRoutine;
  } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedBrief) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedBrief(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedBrief]);

  const pendingItems = reviewItems.filter((i) => i.status !== "approved");
  const completedItems = reviewItems.filter((i) => i.status === "approved");

  // Truthful streak: demo user has established history; new user starts at 0 and earns Day 1 live
  const baseStreak = isDemoUser ? 12 : 0;
  const currentStreak =
    completedItems.length > 0 ? baseStreak + 1 : baseStreak;

  // 36 weeks x 7 days = 252 cells filling the card cleanly like GitHub
  const WEEK_COUNT = 36;
  const { weeks, totalActions } = useMemo(() => {
    const today = new Date();
    const totalDays = WEEK_COUNT * 7;
    const days: { dateLabel: string; count: number; isToday: boolean }[] = [];
    let sum = 0;

    for (let offset = totalDays - 1; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const dateLabel = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      let count = 0;
      if (offset === 0) {
        count = completedItems.length;
      } else if (isDemoUser) {
        if (offset <= baseStreak) {
          count = ((offset * 7 + 3) % 3) + 1;
        } else {
          const hash = (offset * 31 + 17) % 11;
          count = hash < 3 ? 0 : hash < 6 ? 1 : hash < 8 ? 2 : hash < 10 ? 3 : 4;
        }
      }

      sum += count;
      days.push({ dateLabel, count, isToday: offset === 0 });
    }

    const groupedWeeks: (typeof days)[] = [];
    for (let w = 0; w < WEEK_COUNT; w++) {
      groupedWeeks.push(days.slice(w * 7, w * 7 + 7));
    }

    return { weeks: groupedWeeks, totalActions: sum };
  }, [completedItems.length, isDemoUser, baseStreak]);

  // Aggregate all routines across all workspaces
  const allRoutines = useMemo(() => {
    return workspaces.flatMap((ws) =>
      ws.routines.map((routine) => ({
        workspace: ws,
        routine,
      }))
    );
  }, [workspaces]);

  const workspaceMap = useMemo(() => {
    const map = new Map<string, Workspace>();
    for (const ws of workspaces) map.set(ws.id, ws);
    return map;
  }, [workspaces]);

  return (
    <div className="animate-slide-fade space-y-7">
      {/* 1. Single Hairline-Divided 4-Metric Strip */}
      <section className="grid grid-cols-2 overflow-hidden rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-5 py-4">
          <p className="text-[12px] font-medium text-[#64748B]">Active Jobs</p>
          <p className="mt-1.5 font-serif text-[26px] font-medium tabular-nums leading-none text-[#171717]">
            {workspaces.length}
          </p>
        </div>

        <div className="px-5 py-4">
          <p className="text-[12px] font-medium text-[#64748B]">
            Waiting for Approval
          </p>
          <p className="mt-1.5 font-serif text-[26px] font-medium tabular-nums leading-none text-[#171717]">
            {pendingItems.length}
          </p>
        </div>

        <div className="px-5 py-4">
          <p className="text-[12px] font-medium text-[#64748B]">Completed</p>
          <p className="mt-1.5 font-serif text-[26px] font-medium tabular-nums leading-none text-[#147A4B]">
            {completedItems.length}
          </p>
        </div>

        <div className="px-5 py-4">
          <p className="text-[12px] font-medium text-[#64748B]">
            Current Streak
          </p>
          <p className="mt-1.5 inline-flex items-baseline gap-1.5 font-serif text-[26px] font-medium tabular-nums leading-none text-[#171717]">
            <span>{currentStreak}</span>
            <span className="font-sans text-[12.5px] font-normal text-[#64748B]">
              days
            </span>
          </p>
        </div>
      </section>

      {/* 2. GitHub-Style Consistency Grid (Activity Streak) */}
      <section className="rounded-xl border border-[#DCE3ED] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
            Activity Streak
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6EE] px-3 py-1 text-[12px] font-medium tabular-nums text-[#147A4B]">
            <Flame className="h-3.5 w-3.5" />
            {currentStreak}-day streak · {totalActions} actions
          </span>
        </div>

        {/* Full-width 36-week x 7-day GitHub-style grid */}
        <div className="mt-4 overflow-x-auto pb-1">
          <div className="flex w-full items-start justify-between gap-[4px] min-w-[540px]">
            <div className="mr-1.5 flex flex-col justify-between gap-[4px] pt-[1px] text-[10px] leading-[12px] text-[#94A3B8] select-none">
              <span className="h-[12px]">Mon</span>
              <span className="h-[12px]" />
              <span className="h-[12px]">Wed</span>
              <span className="h-[12px]" />
              <span className="h-[12px]">Fri</span>
              <span className="h-[12px]" />
              <span className="h-[12px]" />
            </div>
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-1 flex-col gap-[4px]">
                {week.map((day, dIdx) => (
                  <div
                    key={`${wIdx}-${dIdx}`}
                    title={`${day.dateLabel} · ${day.count} completed`}
                    style={{ backgroundColor: levelColor(day.count) }}
                    className={`aspect-square w-full max-w-[13px] min-w-[10px] rounded-[3px] transition-transform duration-150 hover:scale-125 ${
                      day.isToday ? "ring-1 ring-[#171717] ring-offset-1" : ""
                    }`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#64748B]">
          <span>Last 36 weeks across all your jobs</span>
          <div className="flex items-center gap-1.5">
            <span>Less</span>
            {HEATMAP_COLORS.map((color) => (
              <span
                key={color}
                style={{ backgroundColor: color }}
                className="inline-block h-[10px] w-[10px] rounded-[2.5px]"
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </section>

      {/* 3. Cross-Job Routines & Deadlines */}
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
            Daily Briefs
          </h2>
          <span className="tabular-nums text-[12px] text-[#64748B]">
            {allRoutines.length} scheduled
          </span>
        </div>

        {allRoutines.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-7 text-center text-[13px] text-[#64748B]">
            No daily briefs scheduled yet. Open any job and save a routine or
            set your Daily Brief time.
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4]">
            {allRoutines.map(({ workspace, routine }) => {
              const dotClass =
                ACCENT_DOT[workspace.accent] || ACCENT_DOT.blue;
              return (
                <div
                  key={`${workspace.id}-${routine.id}`}
                  className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-[#F6F8FB]/60 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`}
                      />
                      <span className="text-[12px] font-semibold text-[#475569]">
                        {workspace.org}
                      </span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="inline-flex items-center gap-1 text-[12px] text-[#64748B]">
                        <Clock className="h-3 w-3" />
                        {routine.cadence}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[14px] font-medium text-[#171717]">
                      {routine.name}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedBrief({ workspace, routine })}
                    className="inline-flex shrink-0 items-center justify-center rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#171717] transition hover:border-[#171717] hover:bg-[#F6F8FB] active:scale-[0.98]"
                  >
                    Open
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Two-Column Bottom Split: Pending Tasks + Completed Activities */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Left: Pending Tasks Across All Jobs */}
        <div className="flex flex-col">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
              Pending Tasks
            </h2>
            <span className="tabular-nums text-[12px] text-[#64748B]">
              {pendingItems.length} waiting
            </span>
          </div>

          {pendingItems.length === 0 ? (
            <div className="flex h-[268px] flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-5 py-6 text-center">
              <ShieldCheck className="h-6 w-6 text-[#147A4B]" />
              <p className="mt-2 text-[13.5px] font-medium text-[#171717]">
                All caught up
              </p>
              <p className="mt-1 text-[12px] text-[#64748B]">
                Zero pending drafts waiting for your approval.
              </p>
            </div>
          ) : (
            <div className="h-[268px] overflow-y-auto rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4]">
              {pendingItems.map((item) => {
                const ws = workspaceMap.get(item.workspaceId);
                return (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 px-4 py-3.5 transition hover:bg-[#F6F8FB]/60"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${formatPriorityClass(
                            item.priority
                          )}`}
                        >
                          {formatPriorityLabel(item.priority)}
                        </span>
                        {ws && (
                          <span className="text-[12px] font-medium text-[#64748B]">
                            {ws.org}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[13.5px] font-medium leading-snug text-[#171717]">
                        {item.title}
                      </p>
                    </div>

                    {ws && (
                      <button
                        type="button"
                        onClick={() => onQuickOpenJob(ws)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
                      >
                        Review
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Completed Activities */}
        <div className="flex flex-col">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
              Completed Tasks
            </h2>
            <span className="tabular-nums text-[12px] text-[#64748B]">
              {completedItems.length} done
            </span>
          </div>

          {completedItems.length === 0 ? (
            <div className="flex h-[268px] flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-5 py-6 text-center">
              <CheckCircle2 className="h-6 w-6 text-[#94A3B8]" />
              <p className="mt-2 text-[13px] text-[#64748B]">
                Approve your first draft to log completed activity here
              </p>
            </div>
          ) : (
            <div className="h-[268px] overflow-y-auto rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4]">
              {completedItems.map((item) => {
                const ws = workspaceMap.get(item.workspaceId);
                const receipt = item.executionReceipt;
                const timeStr = receipt?.dispatchedAt
                  ? new Date(receipt.dispatchedAt).toLocaleTimeString("en-GB", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    })
                  : "Just now";

                return (
                  <div key={item.id} className="px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#147A4B]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {ws?.org || "Workspace"} ·{" "}
                        {receipt?.targetApp || item.dispatchTarget?.app || "App"}
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-[#64748B]">
                        {timeStr}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] font-medium text-[#171717]">
                      {item.title}
                    </p>
                    {receipt?.summary && (
                      <p className="mt-1 text-[12px] text-[#64748B]">
                        {receipt.summary}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Daily Brief Pop-up Modal */}
      {selectedBrief &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px] animate-slide-fade"
            role="dialog"
            aria-modal="true"
            aria-label={selectedBrief.routine.name}
            onClick={() => setSelectedBrief(null)}
          >
            <div
              className="w-full max-w-[520px] overflow-hidden rounded-2xl border border-[#DCE3ED] bg-white shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-[#E6ECF4] px-5 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#64748B]">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        ACCENT_DOT[selectedBrief.workspace.accent] ||
                        ACCENT_DOT.blue
                      }`}
                    />
                    <span className="font-semibold text-[#334155]">
                      {selectedBrief.workspace.org}
                    </span>
                    <span className="text-[#CBD5E1]">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {selectedBrief.routine.cadence}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-serif text-[20px] font-medium leading-snug text-[#171717]">
                    {selectedBrief.routine.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBrief(null)}
                  aria-label="Close"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DCE3ED] text-[#475569] transition hover:border-[#171717] hover:text-[#171717]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Body */}
              <div className="space-y-4 px-5 py-4">
                <p className="text-[13.5px] leading-relaxed text-[#475569]">
                  {selectedBrief.routine.description}
                </p>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E6ECF4] bg-[#F6F8FB] p-3 text-[12px]">
                  <div>
                    <p className="text-[#64748B]">Target App</p>
                    <p className="mt-0.5 font-medium text-[#171717]">
                      {selectedBrief.routine.targetApp}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Recipient</p>
                    <p className="mt-0.5 truncate font-medium text-[#171717]">
                      {selectedBrief.routine.recipient}
                    </p>
                  </div>
                </div>

                {selectedBrief.routine.sampleSignals.length > 0 && (
                  <div>
                    <p className="mb-2 text-[11.5px] font-medium uppercase tracking-wide text-[#64748B]">
                      Signals Checked
                    </p>
                    <ul className="space-y-1.5">
                      {selectedBrief.routine.sampleSignals.map((signal, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-[12.5px] text-[#334155]"
                        >
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#147A4B]" />
                          <span>{signal}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between gap-3 border-t border-[#E6ECF4] bg-[#F6F8FB] px-5 py-3">
                <span
                  className="inline-flex items-center gap-1.5 text-[11.5px] text-[#147A4B]"
                  title={`Scoped strictly to ${selectedBrief.workspace.org}`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Isolated to {selectedBrief.workspace.org}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedBrief(null)}
                    className="rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#475569] transition hover:text-[#171717]"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedBrief.workspace;
                      setSelectedBrief(null);
                      onQuickOpenJob(target);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#171717] px-4 py-1.5 text-[12.5px] font-medium text-white transition hover:bg-[#334155] active:scale-[0.98]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Run
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
