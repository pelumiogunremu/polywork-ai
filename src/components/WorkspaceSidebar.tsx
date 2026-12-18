"use client";

import { AccentColor, ReviewItem, Workspace } from "@/types/polywork";
import {
  Briefcase,
  CheckCircle2,
  Layers,
  Plus,
  ShieldCheck,
} from "lucide-react";

interface WorkspaceSidebarProps {
  workspaces: Workspace[];
  selectedWorkspaceId: string;
  reviewItems: ReviewItem[];
  onSelectWorkspace: (id: string) => void;
  onOpenNewWorkspace: () => void;
}

const ACCENT_DOT: Record<AccentColor, string> = {
  blue: "bg-blue-500",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  violet: "bg-violet-500",
  rose: "bg-rose-500",
};

export function WorkspaceSidebar({
  workspaces,
  selectedWorkspaceId,
  reviewItems,
  onSelectWorkspace,
  onOpenNewWorkspace,
}: WorkspaceSidebarProps) {
  const totalPending = reviewItems.filter((i) => i.status === "pending").length;

  return (
    <aside className="w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950/70 p-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Isolated Workspaces
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400 border border-emerald-500/20">
          <ShieldCheck className="w-3 h-3" />0 Context Bleed
        </span>
      </div>

      <button
        onClick={() => onSelectWorkspace("all")}
        className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
          selectedWorkspaceId === "all"
            ? "bg-indigo-600 text-white shadow-sm"
            : "bg-slate-900/70 text-slate-300 hover:bg-slate-800/80 border border-slate-800"
        }`}
      >
        <span className="flex items-center gap-2.5 font-medium">
          <Layers className="w-4 h-4" />
          All Workspaces
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            selectedWorkspaceId === "all"
              ? "bg-white/20 text-white"
              : "bg-slate-800 text-slate-300"
          }`}
        >
          {totalPending}
        </span>
      </button>

      <div className="space-y-2">
        {workspaces.map((ws) => {
          const pendingCount = reviewItems.filter(
            (i) => i.workspaceId === ws.id && i.status === "pending"
          ).length;
          const approvedCount = reviewItems.filter(
            (i) => i.workspaceId === ws.id && i.status === "approved"
          ).length;
          const isActive = selectedWorkspaceId === ws.id;

          return (
            <button
              key={ws.id}
              onClick={() => onSelectWorkspace(ws.id)}
              className={`w-full rounded-xl p-3 text-left transition border ${
                isActive
                  ? "bg-slate-800/90 border-indigo-500/60 shadow-sm"
                  : "bg-slate-900/40 border-slate-800/80 hover:bg-slate-900 hover:border-slate-700"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${ACCENT_DOT[ws.accent]}`}
                  />
                  <span className="font-semibold text-sm text-slate-100 truncate">
                    {ws.name}
                  </span>
                </div>
                {pendingCount > 0 ? (
                  <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    {pendingCount}
                  </span>
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
              </div>

              <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                <span className="truncate">{ws.org}</span>
                <span className="text-slate-300 font-medium shrink-0 ml-2">
                  {ws.monthlyValue}
                </span>
              </div>

              <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
                <Briefcase className="w-3 h-3 shrink-0" />
                <span className="truncate">{ws.role}</span>
                {approvedCount > 0 && (
                  <span className="ml-auto text-emerald-400">
                    {approvedCount} done
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <button
        onClick={onOpenNewWorkspace}
        className="mt-auto w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/30 px-3 py-2.5 text-xs font-medium text-slate-300 hover:border-indigo-500/60 hover:text-indigo-300 transition"
      >
        <Plus className="w-4 h-4" />
        Add Gig Workspace
      </button>
    </aside>
  );
}
