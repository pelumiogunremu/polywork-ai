"use client";

import React, { useMemo } from "react";
import { ArrowRight, CheckCircle2, Clock, Flame, ShieldCheck } from "lucide-react";
import { ReviewItem, Workspace } from "@/types/polywork";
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
            Routines Across All Jobs
          </h2>
          <span className="tabular-nums text-[12px] text-[#64748B]">
            {allRoutines.length} scheduled
          </span>
        </div>

        {allRoutines.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-7 text-center text-[13px] text-[#64748B]">
            No recurring routines saved yet. Open any job desk and run a task to
            save your first routine.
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
                    onClick={() => onQuickOpenJob(workspace)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
                  >
                    Open &amp; Run
                    <ArrowRight className="h-3.5 w-3.5" />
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
              Pending Tasks Across All Jobs
            </h2>
            <span className="tabular-nums text-[12px] text-[#64748B]">
              {pendingItems.length} waiting
            </span>
          </div>

          {pendingItems.length === 0 ? (
            <div className="flex min-h-[112px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-5 py-6 text-center">
              <ShieldCheck className="h-6 w-6 text-[#147A4B]" />
              <p className="mt-2 text-[13.5px] font-medium text-[#171717]">
                All caught up
              </p>
              <p className="mt-1 text-[12px] text-[#64748B]">
                Zero pending drafts waiting for your approval.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-hidden rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4]">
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
              Completed Activities
            </h2>
            <span className="tabular-nums text-[12px] text-[#64748B]">
              {completedItems.length} sent
            </span>
          </div>

          {completedItems.length === 0 ? (
            <div className="flex min-h-[112px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-5 py-6 text-center">
              <CheckCircle2 className="h-6 w-6 text-[#94A3B8]" />
              <p className="mt-2 text-[13px] text-[#64748B]">
                Approve your first draft to log completed activity here
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-hidden rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4]">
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
    </div>
  );
}
