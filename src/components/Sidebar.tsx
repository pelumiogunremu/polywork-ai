"use client";

import React from "react";
import {
  Briefcase,
  Compass,
  Home,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { ReviewItem, Workspace } from "@/types/polywork";
import { ACCENT_DOT } from "./ui-helpers";

export type NavSection = "home" | "desk" | "gigs" | "add_job";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  workspaces: Workspace[];
  activeWorkspaceId: string;
  onSelectWorkspace: (ws: Workspace) => void;
  onDeleteWorkspace?: (wsId: string) => void;
  reviewItems: ReviewItem[];
  gigsCount: number;
  userEmail: string;
  isDemoUser: boolean;
  onAddJobClick: () => void;
  onResetDemo: () => void;
  onSignOut: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  activeSection,
  onSelectSection,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onDeleteWorkspace,
  reviewItems,
  gigsCount,
  userEmail,
  isDemoUser,
  onAddJobClick,
  onResetDemo,
  onSignOut,
}: SidebarProps) {
  const totalPending = reviewItems.filter(
    (item) => item.status !== "approved"
  ).length;

  return (
    <aside
      className={`shrink-0 border-b border-[#DCE3ED] bg-[#EDF1F7] transition-[width] duration-300 ease-out lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r ${
        collapsed ? "lg:w-[64px]" : "lg:w-[244px]"
      }`}
    >
      {/* Brand Row */}
      <div
        className={`flex h-[56px] items-center justify-between border-b border-[#DCE3ED] px-4 ${
          collapsed ? "lg:justify-center lg:px-2" : "lg:justify-between lg:px-4"
        }`}
      >
        <button
          type="button"
          onClick={() => onSelectSection("home")}
          disabled={workspaces.length === 0}
          aria-label="Go to Home"
          title="Home"
          className="flex items-center gap-2.5 rounded-[8px] transition hover:opacity-80 active:scale-[0.98] disabled:pointer-events-none lg:hidden"
        >
          <img
            src="/polywork-icon.svg"
            alt="PolyWork AI"
            className="h-6 w-6 rounded-[6px]"
          />
          <span className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
            PolyWork
          </span>
        </button>
        {!collapsed && (
          <button
            type="button"
            onClick={() => onSelectSection("home")}
            disabled={workspaces.length === 0}
            aria-label="Go to Home"
            title="Home"
            className="hidden items-center gap-2.5 rounded-[8px] transition hover:opacity-80 active:scale-[0.98] disabled:pointer-events-none lg:flex"
          >
            <img
              src="/polywork-icon.svg"
              alt="PolyWork AI"
              className="h-6 w-6 rounded-[6px]"
            />
            <span className="font-serif text-[21px] font-medium tracking-[-0.02em] text-[#171717]">
              PolyWork
            </span>
          </button>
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

        {/* Mobile & Tablet compact actions */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={onAddJobClick}
            className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[#171717] px-3 text-xs font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Work</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#CBD5E1] bg-white text-[#475569] transition hover:border-[#171717] hover:text-[#171717]"
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Primary CTA (+ Add Job) */}
      <div
        className={`hidden lg:block ${
          collapsed ? "px-2.5 pt-3" : "px-3 pt-3.5"
        }`}
      >
        <button
          type="button"
          onClick={onAddJobClick}
          title="Add Work"
          className={`flex h-[42px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#171717] text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] ${
            collapsed ? "px-0" : "px-3.5"
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Add Work</span>}
        </button>
      </div>

      {/* Scrollable Nav + MY JOBS */}
      <div className="flex flex-1 flex-col overflow-y-auto px-3 py-3 lg:py-4">
        {/* Core Nav */}
        <nav
          aria-label="Primary Navigation"
          className="flex flex-row gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0"
        >
          <button
            type="button"
            onClick={() => onSelectSection("home")}
            disabled={workspaces.length === 0}
            title="Home"
            className={`flex h-[34px] shrink-0 items-center gap-2 rounded-[8px] px-3 text-[13px] font-medium transition disabled:opacity-40 ${
              collapsed
                ? "lg:w-full lg:justify-center lg:px-0"
                : "lg:justify-between lg:px-2.5"
            } ${
              activeSection === "home"
                ? "bg-[#171717] text-white"
                : "text-[#334155] hover:bg-[#E3E9F2] hover:text-[#171717]"
            }`}
          >
            <span className="flex items-center gap-2">
              <Home className="h-4 w-4 shrink-0" />
              <span className={collapsed ? "lg:hidden" : ""}>Home</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection("desk")}
            disabled={workspaces.length === 0}
            title="Work Desk"
            className={`flex h-[34px] shrink-0 items-center justify-between gap-2 rounded-[8px] px-3 text-[13px] font-medium transition disabled:opacity-40 ${
              collapsed
                ? "lg:w-full lg:justify-center lg:px-0"
                : "lg:justify-between lg:px-2.5"
            } ${
              activeSection === "desk"
                ? "bg-[#171717] text-white"
                : "text-[#334155] hover:bg-[#E3E9F2] hover:text-[#171717]"
            }`}
          >
            <span className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 shrink-0" />
              <span className={collapsed ? "lg:hidden" : ""}>Work Desk</span>
            </span>
            <span
              className={`tabular-nums text-[12px] ${
                collapsed ? "lg:hidden" : ""
              } ${
                activeSection === "desk" ? "text-white/75" : "text-[#64748B]"
              }`}
            >
              {totalPending}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectSection("gigs")}
            disabled={workspaces.length === 0}
            title="Next Work"
            className={`flex h-[34px] shrink-0 items-center justify-between gap-2 rounded-[8px] px-3 text-[13px] font-medium transition disabled:opacity-40 ${
              collapsed
                ? "lg:w-full lg:justify-center lg:px-0"
                : "lg:justify-between lg:px-2.5"
            } ${
              activeSection === "gigs"
                ? "bg-[#171717] text-white"
                : "text-[#334155] hover:bg-[#E3E9F2] hover:text-[#171717]"
            }`}
          >
            <span className="flex items-center gap-2">
              <Compass className="h-4 w-4 shrink-0" />
              <span className={collapsed ? "lg:hidden" : ""}>Next Work</span>
            </span>
            <span
              className={`tabular-nums text-[12px] ${
                collapsed ? "lg:hidden" : ""
              } ${
                activeSection === "gigs" ? "text-white/75" : "text-[#64748B]"
              }`}
            >
              {gigsCount}
            </span>
          </button>
        </nav>

        {/* MY WORK Section (Partitioned by Company / Client Name, Role underneath) */}
        <div className="mt-2.5 border-t border-[#DCE3ED] pt-2.5 lg:mt-5 lg:pt-4">
          <p
            className={`mb-1.5 px-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#64748B] lg:px-2.5 lg:text-[11px] ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            My Work
          </p>

          {workspaces.length === 0 ? (
            <p
              className={`px-2.5 py-2 text-[12px] text-[#64748B] ${
                collapsed ? "lg:hidden" : ""
              }`}
            >
              No jobs yet. Add your first company or client above.
            </p>
          ) : (
            <div className="flex flex-row gap-1.5 overflow-x-auto pb-0.5 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
              {workspaces.map((ws) => {
                const isSelected =
                  ws.id === activeWorkspaceId && activeSection === "desk";
                const pendingForJob = reviewItems.filter(
                  (i) => i.workspaceId === ws.id && i.status !== "approved"
                ).length;
                const dotClass = ACCENT_DOT[ws.accent] || ACCENT_DOT.blue;

                return (
                  <div
                    key={ws.id}
                    className={`group flex shrink-0 items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 transition ${
                      collapsed
                        ? "lg:h-[36px] lg:w-full lg:justify-center lg:px-0 lg:py-0"
                        : "lg:justify-between lg:gap-1 lg:px-2.5 lg:py-1.5"
                    } ${
                      isSelected
                        ? "bg-white text-[#171717] ring-1 ring-[#DCE3ED]"
                        : "bg-white/60 text-[#334155] hover:bg-[#E3E9F2] hover:text-[#171717] lg:bg-transparent"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectWorkspace(ws)}
                      title={`${ws.org} — ${ws.role}`}
                      className={`flex min-w-0 flex-1 items-center gap-2 text-left lg:items-start lg:gap-2.5 ${
                        collapsed ? "lg:justify-center" : ""
                      }`}
                    >
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full lg:mt-1.5 ${dotClass}`}
                      />
                      <span
                        className={`min-w-0 ${collapsed ? "lg:hidden" : ""}`}
                      >
                        <span
                          className={`block truncate text-[12.5px] leading-tight lg:text-[13px] ${
                            isSelected ? "font-semibold" : "font-medium"
                          }`}
                        >
                          {ws.org}
                        </span>
                        <span className="mt-0.5 hidden truncate text-[11px] text-[#64748B] lg:block">
                          {ws.role}
                        </span>
                      </span>
                    </button>
                    <div
                      className={`flex shrink-0 items-center gap-1 ${
                        collapsed ? "lg:hidden" : ""
                      }`}
                    >
                      {pendingForJob > 0 && (
                        <span className="tabular-nums text-[11.5px] text-[#64748B] lg:text-[12px]">
                          {pendingForJob}
                        </span>
                      )}
                      {onDeleteWorkspace && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteWorkspace(ws.id);
                          }}
                          title={`Remove ${ws.org}`}
                          aria-label={`Remove ${ws.org}`}
                          className="hidden h-6 w-6 items-center justify-center rounded-[6px] text-[#94A3B8] opacity-0 transition hover:bg-[#FEECEC] hover:text-[#B91C1C] group-hover:opacity-100 focus:opacity-100 lg:inline-flex"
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
        </div>
      </div>

      {/* Bottom-Anchored Account & Sign Out Footer (Desktop) */}
      <div
        className={`hidden border-t border-[#DCE3ED] lg:block ${
          collapsed ? "px-2 py-3 text-center" : "px-4 py-3.5"
        }`}
      >
        {collapsed ? (
          <div className="flex flex-col items-center gap-2.5">
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#E6F6EE] text-[#147A4B]"
              title={`Privacy Shield Active · ${userEmail}`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
            <button
              type="button"
              onClick={onSignOut}
              title={`Sign out (${userEmail})`}
              aria-label="Sign out"
              className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#64748B] transition hover:bg-[#E3E9F2] hover:text-[#171717]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <p
              title={userEmail}
              className="min-w-0 flex-1 truncate text-[12px] font-medium text-[#334155]"
            >
              {userEmail}
            </p>
            <div className="flex shrink-0 items-center gap-1">
              <span
                title="Privacy Shield Active"
                aria-label="Privacy Shield Active"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#E6F6EE] text-[#147A4B]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
              {isDemoUser && (
                <button
                  type="button"
                  onClick={onResetDemo}
                  title="Reset demo"
                  aria-label="Reset demo"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-[#64748B] transition hover:bg-[#E3E9F2] hover:text-[#171717]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-[#64748B] transition hover:bg-[#FEECEC] hover:text-[#B91C1C]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
