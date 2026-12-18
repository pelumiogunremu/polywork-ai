"use client";

import React from "react";
import {
  Briefcase,
  Compass,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  UserPlus,
} from "lucide-react";
import { ReviewItem, Workspace } from "@/types/polywork";
import { ACCENT_DOT } from "./ui-helpers";

export type NavSection = "desk" | "gigs" | "onboarding";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  workspaces: Workspace[];
  activeWorkspaceId: string;
  onSelectWorkspace: (ws: Workspace) => void;
  reviewItems: ReviewItem[];
  gigsCount: number;
  onAddJobClick: () => void;
  onResetDemo: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  activeSection,
  onSelectSection,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  reviewItems,
  gigsCount,
  onAddJobClick,
  onResetDemo,
}: SidebarProps) {
  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const totalPending = reviewItems.filter(
    (item) => item.status !== "approved"
  ).length;

  return (
    <aside
      className={`shrink-0 border-b border-[#DCE3ED] bg-[#EDF1F7] transition-[width] duration-200 ease-out lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r ${
        collapsed ? "lg:w-[64px]" : "lg:w-[232px]"
      }`}
    >
      {/* Brand Row */}
      <div
        className={`flex h-[56px] items-center border-b border-[#DCE3ED] ${
          collapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        {!collapsed && (
          <span className="font-serif text-[21px] font-medium tracking-[-0.02em] text-[#171717]">
            PolyWork
          </span>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden h-7 w-7 items-center justify-center rounded-[8px] text-[#64748B] transition hover:bg-[#E3E9F2] hover:text-[#171717] lg:inline-flex"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        {/* Mobile compact actions */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={onAddJobClick}
            className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-[#171717] px-3 text-xs font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Job
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#171717]"
            title="Reset Demo"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Primary CTA (+ Add Job) */}
      <div className={`hidden lg:block ${collapsed ? "px-2.5 pt-3" : "px-3 pt-3.5"}`}>
        <button
          type="button"
          onClick={onAddJobClick}
          title="Add Job"
          className={`flex h-[42px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#171717] text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] ${
            collapsed ? "px-0" : "px-3.5"
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Add Job</span>}
        </button>
      </div>

      {/* Scrollable Nav + MY JOBS */}
      <div className="flex flex-1 flex-col overflow-y-auto px-3 py-3 lg:py-4">
        {/* Core Nav */}
        <nav
          aria-label="Primary Navigation"
          className="flex flex-row gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          <button
            type="button"
            onClick={() => onSelectSection("desk")}
            title="Work Desk"
            className={`flex h-[34px] shrink-0 items-center rounded-[8px] text-[13px] font-medium transition ${
              collapsed ? "justify-center px-0 lg:w-full" : "justify-between px-2.5"
            } ${
              activeSection === "desk"
                ? "bg-[#171717] text-white"
                : "text-[#334155] hover:bg-[#E3E9F2] hover:text-[#171717]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Briefcase className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Work Desk</span>}
            </span>
            {!collapsed && (
              <span
                className={`tabular-nums text-[12px] ${
                  activeSection === "desk" ? "text-white/75" : "text-[#64748B]"
                }`}
              >
                {totalPending}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSection("gigs")}
            title="Next Gig"
            className={`flex h-[34px] shrink-0 items-center rounded-[8px] text-[13px] font-medium transition ${
              collapsed ? "justify-center px-0 lg:w-full" : "justify-between px-2.5"
            } ${
              activeSection === "gigs"
                ? "bg-[#171717] text-white"
                : "text-[#334155] hover:bg-[#E3E9F2] hover:text-[#171717]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Compass className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Next Gig</span>}
            </span>
            {!collapsed && (
              <span
                className={`tabular-nums text-[12px] ${
                  activeSection === "gigs" ? "text-white/75" : "text-[#64748B]"
                }`}
              >
                {gigsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectSection("onboarding")}
            title="New User Flow"
            className={`flex h-[34px] shrink-0 items-center rounded-[8px] text-[13px] font-medium transition ${
              collapsed ? "justify-center px-0 lg:w-full" : "justify-between px-2.5"
            } ${
              activeSection === "onboarding"
                ? "bg-[#171717] text-white"
                : "text-[#334155] hover:bg-[#E3E9F2] hover:text-[#171717]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <UserPlus className="h-4 w-4 shrink-0" />
              {!collapsed && <span>New User Flow</span>}
            </span>
          </button>
        </nav>

        {/* MY JOBS Section */}
        <div className="mt-3 border-t border-[#DCE3ED] pt-3 lg:mt-5 lg:pt-4">
          {!collapsed && (
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
              My Jobs
            </p>
          )}

          <div className="flex flex-row gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
            {workspaces.map((ws) => {
              const isSelected =
                ws.id === activeWorkspaceId && activeSection === "desk";
              const pendingForJob = reviewItems.filter(
                (i) => i.workspaceId === ws.id && i.status !== "approved"
              ).length;
              const dotClass = ACCENT_DOT[ws.accent] || ACCENT_DOT.blue;

              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => onSelectWorkspace(ws)}
                  title={`${ws.name} (${ws.accountIdentity})`}
                  className={`flex h-[34px] shrink-0 items-center rounded-[8px] text-[13px] transition ${
                    collapsed
                      ? "justify-center px-0 lg:w-full"
                      : "justify-between gap-2 px-2.5"
                  } ${
                    isSelected
                      ? "bg-white font-semibold text-[#171717] ring-1 ring-[#DCE3ED]"
                      : "font-medium text-[#334155] hover:bg-[#E3E9F2] hover:text-[#171717]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`}
                    />
                    {!collapsed && (
                      <span className="truncate">{ws.name}</span>
                    )}
                  </span>
                  {!collapsed && pendingForJob > 0 && (
                    <span className="tabular-nums text-[12px] text-[#64748B]">
                      {pendingForJob}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom-Anchored Footer (Desktop) */}
      <div
        className={`hidden border-t border-[#DCE3ED] lg:block ${
          collapsed ? "px-2 py-3 text-center" : "px-4 py-3.5"
        }`}
      >
        {collapsed ? (
          <div className="flex flex-col items-center gap-2.5">
            <span
              className="inline-flex h-2.5 w-2.5 rounded-full bg-[#147A4B]"
              title={`Privacy Shield Active · ${activeWorkspace.accountIdentity}`}
            />
            <button
              type="button"
              onClick={onResetDemo}
              title="Reset Demo"
              className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#64748B] transition hover:bg-[#E3E9F2] hover:text-[#171717]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#147A4B]" />
              <span className="text-[12px] font-medium text-[#147A4B]">
                Privacy Shield · Active
              </span>
            </div>
            <p className="truncate text-[12px] text-[#475569]">
              {activeWorkspace.accountIdentity}
            </p>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 pt-1 text-[12px] font-medium text-[#64748B] transition hover:text-[#171717]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Demo
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
