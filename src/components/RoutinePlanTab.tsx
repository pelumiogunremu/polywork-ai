"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bot,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import {
  ActivityStep,
  Workspace,
  WorkspaceRoutine,
} from "@/types/polywork";
import { nowTimeLabel } from "./ui-helpers";
import { ensureWorld, simRead } from "@/lib/sim";
import type { SimRecord } from "@/lib/sim/types";

export type SpecialistAgent =
  | "Orchestrator"
  | "Context & MCP Agent"
  | "Rules & Gate Agent"
  | "Execution Agent"
  | "Comms Agent"
  | "Privacy & QA Agent"
  | "Memory & CV Agent";

const SPECIALIST_OPTIONS: SpecialistAgent[] = [
  "Orchestrator",
  "Context & MCP Agent",
  "Rules & Gate Agent",
  "Execution Agent",
  "Comms Agent",
  "Privacy & QA Agent",
  "Memory & CV Agent",
];

interface TodoItem {
  id: string;
  text: string;
  time?: string;
  source: "manual" | "calendar";
  agent: SpecialistAgent;
  done: boolean;
}

interface RoutineMapNode {
  id: string;
  title: string;
  detail: string;
  agent: SpecialistAgent;
  enabled: boolean;
}

interface RoutinePlanTabProps {
  workspace: Workspace;
  runningRoutineId: string | null;
  cronCountdowns: Record<string, number>;
  onToggleRoutineCron: (routine: WorkspaceRoutine) => void;
  onRunRoutine: (routine: WorkspaceRoutine) => void;
  onDeleteRoutine?: (routineId: string) => void;
  onRunTodoWithAgent: (taskText: string, agent: SpecialistAgent) => void;
  onLogSteps: (steps: ActivityStep[]) => void;
  onFocusLiveActivity?: () => void;
}

function inferSpecialist(text: string): SpecialistAgent {
  const lower = text.toLowerCase();
  if (/\b(mail|email|slack|whatsapp|send|reply|message|brief|md|ceo|update)\b/.test(lower)) {
    return "Comms Agent";
  }
  if (/\b(figma|design|build|code|github|roadmap|table|deck|wireframe|grade|lab)\b/.test(lower)) {
    return "Execution Agent";
  }
  if (/\b(check|audit|verify|gate|deposit|invoice|review|ticket|linear|rule)\b/.test(lower)) {
    return "Rules & Gate Agent";
  }
  if (/\b(sync|calendar|meeting|pull|read|research|find)\b/.test(lower)) {
    return "Context & MCP Agent";
  }
  return "Orchestrator";
}

function defaultMapForWorkspace(workspace: Workspace): RoutineMapNode[] {
  return [
    {
      id: "node_intake",
      title: "Calendar & Inbox Sync",
      detail: `Pull today's events, threads & signals for ${workspace.org}`,
      agent: "Context & MCP Agent",
      enabled: true,
    },
    {
      id: "node_gates",
      title: "Verify Rules & Gates",
      detail: `Check ${workspace.sopRules.length} rules & ${workspace.neverDoRules.length} red lines`,
      agent: "Rules & Gate Agent",
      enabled: true,
    },
    {
      id: "node_execute",
      title:
        workspace.workMode === "Execute"
          ? "Draft Deliverable & Plan"
          : "Draft Update & Action Plan",
      detail: `Synthesize work strictly in your ${workspace.role} voice`,
      agent:
        workspace.workMode === "Execute" ? "Execution Agent" : "Comms Agent",
      enabled: true,
    },
    {
      id: "node_privacy",
      title: "Cross-Job Privacy Scan",
      detail: "Block any mention of sibling jobs or foreign emails",
      agent: "Privacy & QA Agent",
      enabled: true,
    },
    {
      id: "node_memory",
      title: "Approve, Learn & Sync CV",
      detail: "Log verified output, update habits & grow Live CV",
      agent: "Memory & CV Agent",
      enabled: true,
    },
  ];
}

function calendarTodosFromRead(
  workspace: Workspace,
  records: SimRecord[]
): TodoItem[] {
  const base = Date.now();
  return records.map((r, idx) => ({
    id: `cal_${base}_${idx}`,
    text: r.flag && !r.handled ? `${r.title} — ${r.flag.action}` : r.title,
    time: typeof r.fields.time === "string" ? r.fields.time : undefined,
    source: "calendar" as const,
    agent: inferSpecialist(`${r.title} ${r.flag?.action ?? ""}`),
    done: false,
  }));
}
export function RoutinePlanTab({
  workspace,
  runningRoutineId,
  cronCountdowns,
  onToggleRoutineCron,
  onRunRoutine,
  onDeleteRoutine,
  onRunTodoWithAgent,
  onLogSteps,
  onFocusLiveActivity,
}: RoutinePlanTabProps) {
  const todosKey = `polywork_todos_${workspace.id}`;
  const mapKey = `polywork_routinemap_${workspace.id}`;

  const [todos, setTodos] = useState<TodoItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(todosKey);
        if (raw) return JSON.parse(raw) as TodoItem[];
      } catch {
        // ignore storage errors
      }
    }
    return [];
  });

  const [mapNodes, setMapNodes] = useState<RoutineMapNode[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(mapKey);
        if (raw) {
          const parsed = JSON.parse(raw) as RoutineMapNode[];
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {
        // ignore storage errors
      }
    }
    return defaultMapForWorkspace(workspace);
  });

  const [todoInput, setTodoInput] = useState("");
  const [todoTime, setTodoTime] = useState("");
  const [syncingCalendar, setSyncingCalendar] = useState(false);
  const [calendarSynced, setCalendarSynced] = useState(false);
  const [newNodeTitle, setNewNodeTitle] = useState("");
  const [openAgentNodeId, setOpenAgentNodeId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(todosKey, JSON.stringify(todos));
    } catch {
      // ignore storage errors
    }
  }, [todos, todosKey]);

  useEffect(() => {
    try {
      localStorage.setItem(mapKey, JSON.stringify(mapNodes));
    } catch {
      // ignore storage errors
    }
  }, [mapNodes, mapKey]);

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = todoInput.trim();
    if (!clean) return;
    const assigned = inferSpecialist(clean);
    const nextTodo: TodoItem = {
      id: `todo_${Date.now()}`,
      text: clean,
      time: todoTime || undefined,
      source: "manual",
      agent: assigned,
      done: false,
    };
    setTodos((prev) => [nextTodo, ...prev]);
    setTodoInput("");
    setTodoTime("");
  };

  const handleSyncCalendar = () => {
    if (syncingCalendar) return;
    setSyncingCalendar(true);
    onFocusLiveActivity?.();

    const read = simRead(workspace, ensureWorld(workspace), "calendar", "upcoming events today tomorrow");
    if (!read.ok) {
      onLogSteps([
        {
          id: `cal_mcp_${Date.now()}`,
          actor: "BACKEND",
          actionType: "BLOCKED",
          agentName: "Context & MCP Agent",
          badge: "Calendar · Not Connected",
          summary: read.summary,
          timestamp: nowTimeLabel(),
          appName: "Calendar",
          protocol: "MCP",
          latencyMs: 20,
        },
      ]);
      setSyncingCalendar(false);
      return;
    }
    const imported = calendarTodosFromRead(workspace, read.records);
    onLogSteps([
      {
        id: `cal_mcp_${Date.now()}`,
        actor: "BACKEND",
        actionType: "READ",
        agentName: "Context & MCP Agent",
        badge: `${read.appName} · ${read.method}`,
        summary: `${read.summary} Imported ${imported.length} into Today's To-Dos.`,
        timestamp: nowTimeLabel(),
        appName: read.appName,
        protocol: "MCP",
        latencyMs: read.latencyMs,
      },
      {
        id: `cal_orch_${Date.now() + 1}`,
        actor: "BACKEND",
        actionType: "THINK",
        agentName: "Orchestrator",
        badge: "Specialists Assigned",
        summary: `Mapped each calendar item to the right specialist agent inside ${workspace.org}.`,
        timestamp: nowTimeLabel(),
        protocol: "AI",
        latencyMs: 42,
      },
    ]);

    window.setTimeout(() => {
      setTodos((prev) => {
        const existingTexts = new Set(prev.map((t) => t.text.toLowerCase()));
        const unique = imported.filter(
          (item) => !existingTexts.has(item.text.toLowerCase())
        );
        return [...unique, ...prev];
      });
      setCalendarSynced(true);
      setSyncingCalendar(false);
    }, 650);
  };

  const moveNode = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= mapNodes.length) return;
    setMapNodes((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newNodeTitle.trim();
    if (!clean) return;
    setMapNodes((prev) => [
      ...prev,
      {
        id: `node_${Date.now()}`,
        title: clean,
        detail: `Custom step added to ${workspace.org}'s routine map`,
        agent: inferSpecialist(clean),
        enabled: true,
      },
    ]);
    setNewNodeTitle("");
  };

  return (
    <div className="animate-slide-fade space-y-6">
      {/* 1. To Dos + Calendar Sync */}
      <section className="rounded-xl border border-[#DCE3ED] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
              To Dos
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#64748B]">
              Add personal tasks or sync your calendar. Incidents found by your
              Daily Brief can also be sent right into Tasks.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSyncCalendar}
            disabled={syncingCalendar}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.97] disabled:opacity-60"
          >
            {syncingCalendar ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Syncing Calendar…
              </>
            ) : calendarSynced ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 text-[#147A4B]" />
                Calendar Synced
              </>
            ) : (
              <>
                <Calendar className="h-3.5 w-3.5 text-[#475569]" />
                Sync Calendar
              </>
            )}
          </button>
        </div>

        {/* Add To-Do Form */}
        <form onSubmit={handleAddTodo} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={todoInput}
            onChange={(e) => setTodoInput(e.target.value)}
            placeholder="Add a task for today..."
            className="min-w-0 flex-1 rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB] px-3 py-2 text-[13px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#171717] focus:bg-white focus:outline-none"
          />
          <input
            type="time"
            aria-label="Task time"
            value={todoTime}
            onChange={(e) => setTodoTime(e.target.value)}
            className="rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB] px-2.5 py-2 font-mono text-[12px] text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!todoInput.trim()}
            className="inline-flex shrink-0 items-center justify-center gap-1 rounded-[8px] bg-[#171717] px-3.5 py-2 text-[12.5px] font-medium text-white transition hover:bg-[#292929] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </form>

        {/* To-Do List */}
        {todos.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#CBD5E1] bg-[#F6F8FB]/70 px-4 py-6 text-center text-[12.5px] text-[#64748B]">
            No to-dos yet. Add one above or click{" "}
            <strong className="font-medium text-[#171717]">Sync Calendar</strong>{" "}
            to pull today&apos;s meetings and deadlines.
          </div>
        ) : (
          <div className="divide-y divide-[#E6ECF4] overflow-hidden rounded-lg border border-[#DCE3ED]">
            {todos.map((todo) => (
              <div
                key={todo.id}
                className="flex flex-wrap items-center justify-between gap-2.5 bg-white px-3.5 py-2.5 transition hover:bg-[#F6F8FB]/60"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    aria-label={todo.done ? "Mark incomplete" : "Mark done"}
                    onClick={() =>
                      setTodos((prev) =>
                        prev.map((t) =>
                          t.id === todo.id ? { ...t, done: !t.done } : t
                        )
                      )
                    }
                    className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition ${
                      todo.done
                        ? "border-[#147A4B] bg-[#147A4B] text-white"
                        : "border-[#CBD5E1] bg-white hover:border-[#171717]"
                    }`}
                  >
                    {todo.done && <Check className="h-3 w-3" />}
                  </button>

                  <div className="min-w-0">
                    <p
                      className={`text-[13px] font-medium ${
                        todo.done
                          ? "text-[#94A3B8] line-through"
                          : "text-[#171717]"
                      }`}
                    >
                      {todo.text}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                      {todo.time && (
                        <span className="font-mono text-[#475569]">
                          {todo.time}
                        </span>
                      )}
                      {todo.source === "calendar" && (
                        <span className="rounded bg-[#EBF2FE] px-1.5 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
                          Calendar
                        </span>
                      )}
                      <span className="rounded bg-[#EDF1F7] px-1.5 py-0.5 text-[10px] font-medium text-[#475569]">
                        {todo.agent}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {!todo.done && (
                    <button
                      type="button"
                      onClick={() => onRunTodoWithAgent(todo.text, todo.agent)}
                      className="inline-flex items-center gap-1 rounded-[7px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#171717] transition hover:bg-[#F6F8FB]"
                    >
                      Run
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Remove to-do"
                    onClick={() =>
                      setTodos((prev) => prev.filter((t) => t.id !== todo.id))
                    }
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] text-[#94A3B8] transition hover:bg-[#FEECEC] hover:text-[#B91C1C]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Readjustable Routine Flow Map */}
      <section className="rounded-xl border border-[#DCE3ED] bg-white p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
              Routine Flow
            </h2>
            <p className="mt-0.5 text-[12.5px] text-[#64748B]">
              Learned from how you work in {workspace.org}. Reorder steps, swap
              helpers, or toggle any step on or off.
            </p>
          </div>
          <span className="shrink-0 tabular-nums rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[11px] font-medium text-[#147A4B]">
            {mapNodes.filter((n) => n.enabled).length} active
          </span>
        </div>

        {/* Connected Adjustable Node Chain */}
        <div className="relative pl-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-5 left-[9px] top-5 w-[1.5px] bg-[#CBD5E1]"
          />
          <div className="space-y-2.5">
            {mapNodes.map((node, idx) => (
              <div key={node.id} className="relative flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className={`absolute -left-6 top-4 z-10 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ring-2 ring-white ${
                    node.enabled
                      ? "bg-[#171717] text-white"
                      : "bg-[#CBD5E1] text-[#64748B]"
                  }`}
                >
                  {idx + 1}
                </span>

                <div
                  className={`flex flex-1 flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition ${
                    node.enabled
                      ? "border-[#DCE3ED] bg-[#F6F8FB]/70"
                      : "border-dashed border-[#CBD5E1] bg-white opacity-60"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-[#171717]">
                      {node.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#64748B]">
                      {node.detail}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <div className="relative">
                      <button
                        type="button"
                        aria-haspopup="menu"
                        aria-expanded={openAgentNodeId === node.id}
                        onClick={() =>
                          setOpenAgentNodeId((prev) =>
                            prev === node.id ? null : node.id
                          )
                        }
                        className="inline-flex h-7 items-center gap-1.5 rounded-[7px] border border-[#DCE3ED] bg-white px-2.5 text-[11px] font-medium text-[#334155] transition hover:border-[#94A3B8] hover:text-[#171717]"
                      >
                        <span className="whitespace-nowrap">{node.agent}</span>
                        <ChevronDown
                          className={`h-3 w-3 text-[#64748B] transition-transform ${
                            openAgentNodeId === node.id ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {openAgentNodeId === node.id && (
                        <>
                          <div
                            className="fixed inset-0 z-20"
                            onClick={() => setOpenAgentNodeId(null)}
                          />
                          <div
                            role="menu"
                            className="animate-slide-fade absolute right-0 z-30 mt-1.5 w-48 overflow-hidden rounded-xl border border-[#DCE3ED] bg-white p-1 shadow-lg"
                          >
                            {SPECIALIST_OPTIONS.map((opt) => {
                              const selected = node.agent === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setMapNodes((prev) =>
                                      prev.map((n) =>
                                        n.id === node.id
                                          ? { ...n, agent: opt }
                                          : n
                                      )
                                    );
                                    setOpenAgentNodeId(null);
                                  }}
                                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11.5px] font-medium transition ${
                                    selected
                                      ? "bg-[#EDF1F7] text-[#171717]"
                                      : "text-[#475569] hover:bg-[#F6F8FB] hover:text-[#171717]"
                                  }`}
                                >
                                  <span>{opt}</span>
                                  {selected && (
                                    <Check className="h-3.5 w-3.5 shrink-0 text-[#171717]" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => moveNode(idx, -1)}
                      disabled={idx === 0}
                      title="Move earlier"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border border-[#DCE3ED] bg-white text-[#475569] transition hover:text-[#171717] disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => moveNode(idx, 1)}
                      disabled={idx === mapNodes.length - 1}
                      title="Move later"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border border-[#DCE3ED] bg-white text-[#475569] transition hover:text-[#171717] disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setMapNodes((prev) =>
                          prev.map((n) =>
                            n.id === node.id ? { ...n, enabled: !n.enabled } : n
                          )
                        )
                      }
                      className={`rounded-[7px] px-2 py-1 text-[11px] font-medium transition ${
                        node.enabled
                          ? "bg-[#E6F6EE] text-[#147A4B]"
                          : "bg-[#EDF1F7] text-[#64748B]"
                      }`}
                    >
                      {node.enabled ? "On" : "Off"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add Custom Node */}
        <form onSubmit={handleAddNode} className="flex gap-2 pt-1">
          <input
            type="text"
            value={newNodeTitle}
            onChange={(e) => setNewNodeTitle(e.target.value)}
            placeholder="Add a custom step to this routine map..."
            className="min-w-0 flex-1 rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB] px-3 py-1.5 text-[12.5px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#171717] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newNodeTitle.trim()}
            className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] disabled:opacity-45"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Node
          </button>
        </form>
      </section>

      {/* 4. Saved Scheduled Routines */}
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
            Scheduled Routines
          </h2>
          <span className="tabular-nums text-[12px] text-[#64748B]">
            {workspace.routines.length}{" "}
            {workspace.routines.length === 1 ? "routine" : "routines"}
          </span>
        </div>

        {workspace.routines.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white/70 px-6 py-7 text-center">
            <p className="text-[13px] text-[#64748B]">
              No scheduled routines yet. Open any task in{" "}
              <strong className="font-medium text-[#171717]">Work</strong> and
              click{" "}
              <strong className="font-medium text-[#171717]">
                Save as Routine
              </strong>{" "}
              to schedule it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E6ECF4] overflow-hidden rounded-xl border border-[#DCE3ED] bg-white">
            {workspace.routines.map((routine) => {
              const isRunning = runningRoutineId === routine.id;
              const cronSeconds = cronCountdowns[routine.id];
              const isCronActive = typeof cronSeconds === "number";

              return (
                <div
                  key={routine.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-[#F6F8FB]/60 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-[#171717]">
                      {routine.name}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                      {routine.cadence} · {routine.targetApp} · To{" "}
                      {routine.recipient}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleRoutineCron(routine)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium tabular-nums transition active:scale-[0.97] ${
                        isCronActive
                          ? "bg-[#E6F6EE] text-[#147A4B]"
                          : "border border-[#DCE3ED] bg-[#F6F8FB] text-[#64748B] hover:border-[#CBD5E1] hover:text-[#171717]"
                      }`}
                    >
                      {isCronActive ? (
                        <>
                          <span className="animate-live-dot h-1.5 w-1.5 rounded-full bg-[#147A4B]" />
                          Auto-runs in {cronSeconds}s
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3" />
                          Auto-Run: Off
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRunRoutine(routine)}
                      disabled={Boolean(runningRoutineId)}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isRunning ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Running...
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-current" />
                          Run Now
                        </>
                      )}
                    </button>

                    {onDeleteRoutine && (
                      <button
                        type="button"
                        onClick={() => onDeleteRoutine(routine.id)}
                        title="Remove routine"
                        aria-label="Remove routine"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#94A3B8] transition hover:bg-[#FEECEC] hover:text-[#B91C1C]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
