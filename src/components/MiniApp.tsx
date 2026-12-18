"use client";

import React, { useState } from "react";
import {
  Briefcase,
  Compass,
  Layers,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import {
  ActivityStep,
  ExecutionReceipt,
  GigOpportunity,
  ReviewItem,
  Workspace,
} from "@/types/polywork";
import {
  applyMemoryDeltaToWorkspace,
  deriveMemoryDelta,
} from "@/lib/memory/routine-learner";
import { NewUserOnboarding } from "./NewUserOnboarding";
import { WorkDesk } from "./WorkDesk";
import { NextGigTab } from "./NextGigTab";
import {
  ACCENT_STYLES,
  createFrontendStep,
  getSiblingWorkspaces,
} from "./ui-helpers";

export type UserFlowMode = "existing" | "new";
type DeskTab = "desk" | "gigs";

interface MiniAppProps {
  flowMode: UserFlowMode;
  onFlowModeChange: (mode: UserFlowMode) => void;
  workspaces: Workspace[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  reviewItems: ReviewItem[];
  gigs: GigOpportunity[];
  onUpdateWorkspace: (updated: Workspace) => void;
  onAddWorkspace: (ws: Workspace, initialItem?: ReviewItem) => void;
  onAddReviewItem: (item: ReviewItem) => void;
  onUpdateReviewItem: (id: string, patch: Partial<ReviewItem>) => void;
  onAddGig: (gig: GigOpportunity) => void;
  onMarkGigPitched: (gigId: string) => void;
  onLogSteps: (steps: ActivityStep[]) => void;
}

export function MiniApp({
  flowMode,
  onFlowModeChange,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  reviewItems,
  gigs,
  onUpdateWorkspace,
  onAddWorkspace,
  onAddReviewItem,
  onUpdateReviewItem,
  onAddGig,
  onMarkGigPitched,
  onLogSteps,
}: MiniAppProps) {
  const [activeTab, setActiveTab] = useState<DeskTab>("desk");

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const siblingWorkspaces = getSiblingWorkspaces(workspaces, activeWorkspace.id);
  const workspaceItems = reviewItems.filter(
    (item) => item.workspaceId === activeWorkspace.id
  );

  const handleJobSwitch = (ws: Workspace) => {
    if (ws.id === activeWorkspace.id) return;
    onSelectWorkspace(ws.id);
    const otherCount = Math.max(0, workspaces.length - 1);
    onLogSteps([
      createFrontendStep(
        "LOCK",
        "LOCK · Privacy Shield",
        `Switched to ${ws.name} (${ws.accountIdentity}). Kept ${otherCount} other ${
          otherCount === 1 ? "job" : "jobs"
        } completely separate.`
      ),
    ]);
  };

  const handleItemApproved = (
    itemId: string,
    finalContent: string,
    receipt: ExecutionReceipt
  ) => {
    const item = reviewItems.find((i) => i.id === itemId);
    onUpdateReviewItem(itemId, {
      status: "approved",
      draftContent: finalContent,
      executionReceipt: receipt,
    });

    if (item) {
      const delta = deriveMemoryDelta("approve", item, finalContent);
      if (delta) {
        const updatedWs = applyMemoryDeltaToWorkspace(activeWorkspace, delta);
        onUpdateWorkspace(updatedWs);
      }
    }
  };

  const handleItemRevised = (
    itemId: string,
    updated: Partial<ReviewItem>,
    revisionNote: string
  ) => {
    const item = reviewItems.find((i) => i.id === itemId);
    onUpdateReviewItem(itemId, updated);

    if (item) {
      const delta = deriveMemoryDelta("revise", item, undefined, revisionNote);
      if (delta) {
        const updatedWs = applyMemoryDeltaToWorkspace(activeWorkspace, delta);
        onUpdateWorkspace(updatedWs);
      }
    }
  };

  const handleWriteApplication = (
    gig: GigOpportunity,
    customPitch?: string
  ) => {
    const targetWs =
      workspaces.find((w) => w.id === gig.matchedWorkspaceId) || activeWorkspace;

    const pitchContent =
      customPitch ||
      `Hi ${gig.client} Team,\n\nI saw your opening for ${gig.title} and it lines up directly with my ${targetWs.role} work (${targetWs.routineCadence}). I run clear checklists, keep weekly updates verified, and can plug in smoothly from day one.\n\nHappy to share a quick 2-minute overview of how I'd approach week one.\n\nBest regards,\n${targetWs.role}`;

    const newItem: ReviewItem = {
      id: `rev_gig_${Date.now()}`,
      workspaceId: targetWs.id,
      title: `Application Draft: ${gig.title} (${gig.client})`,
      routineTrigger: `Next Gig · ${gig.fitScore}% Match`,
      priority: "Standard",
      status: "pending",
      createdAt: "Just now",
      confidence: gig.fitScore,
      draftContent: pitchContent,
      dispatchTarget: {
        app: "Work Email",
        recipient: gig.client,
        accountUsed: targetWs.accountIdentity,
      },
      reasoning: {
        sopApplied: [
          `Matched to your ${targetWs.name} profile (${gig.fitScore}% fit)`,
          "Kept pitch concise, practical, and free of other clients' private data",
        ],
        evidenceChecked: [
          `Gig brief: ${gig.title} (${gig.compensation})`,
          `Active job routine: ${targetWs.name}`,
        ],
        timeSavedMins: 20,
      },
    };

    onAddReviewItem(newItem);
    onMarkGigPitched(gig.id);
    onSelectWorkspace(targetWs.id);
    setActiveTab("desk");

    onLogSteps([
      createFrontendStep(
        "WRITE",
        "WRITE · Application Drafted",
        `Prepared application for "${gig.title}" inside your ${targetWs.name} Work Desk. Review & approve before sending.`
      ),
    ]);
  };

  return (
    <div className="space-y-5">
      {/* Top Segmented Switcher: Existing User (4 Jobs) | New User */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Demo Mode"
          className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={flowMode === "existing"}
            onClick={() => {
              if (flowMode !== "existing") {
                onFlowModeChange("existing");
                onLogSteps([
                  createFrontendStep(
                    "READ",
                    "READ · 4-Job Desk Opened",
                    `Switched to Existing User view with ${workspaces.length} separate jobs ready.`
                  ),
                ]);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              flowMode === "existing"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Existing User ({workspaces.length} Jobs)
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={flowMode === "new"}
            onClick={() => {
              if (flowMode !== "new") {
                onFlowModeChange("new");
                onLogSteps([
                  createFrontendStep(
                    "READ",
                    "READ · Guided Setup Started",
                    "Opened the 4-step New User onboarding flow."
                  ),
                ]);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              flowMode === "new"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            New User
          </button>
        </div>

        {flowMode === "existing" && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab("desk")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "desk"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Work Desk
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("gigs")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "gigs"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              Next Gig
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                  activeTab === "gigs"
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {gigs.length}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Flow A: New User Guided Onboarding */}
      {flowMode === "new" ? (
        <NewUserOnboarding
          onLogSteps={onLogSteps}
          onWorkspaceCreated={(ws, item) => {
            onAddWorkspace(ws, item);
          }}
          onSwitchToDemo={() => {
            onFlowModeChange("existing");
            onLogSteps([
              createFrontendStep(
                "READ",
                "READ · Switched to 4-Job Demo",
                `Viewing your ${workspaces.length} isolated job desks.`
              ),
            ]);
          }}
        />
      ) : (
        /* Flow B: Existing User (4 Jobs) */
        <div className="space-y-5">
          {/* 1-Click Job Switcher Pills */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {workspaces.map((ws) => {
              const isActive = ws.id === activeWorkspace.id;
              const accent = ACCENT_STYLES[ws.accent] || ACCENT_STYLES.blue;
              const pendingCount = reviewItems.filter(
                (i) => i.workspaceId === ws.id && i.status !== "approved"
              ).length;

              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => handleJobSwitch(ws)}
                  className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                    isActive
                      ? `${accent.activeRing} shadow-2xs`
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${accent.dot}`}
                        />
                        <span className="truncate text-sm font-semibold text-slate-900">
                          {ws.name}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate pl-4 text-[11px] text-slate-500">
                        {ws.accountIdentity}
                      </p>
                    </div>

                    {pendingCount > 0 && (
                      <span className="shrink-0 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                        {pendingCount} ready
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pl-4">
                    <span className="text-[11px] text-slate-500">
                      {ws.connectedTools.length} connected apps
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                      <ShieldCheck className="h-3 w-3" />
                      Kept Separate
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Tab View */}
          {activeTab === "desk" ? (
            <WorkDesk
              workspace={activeWorkspace}
              siblingWorkspaces={siblingWorkspaces}
              items={workspaceItems}
              onLogSteps={onLogSteps}
              onAddReviewItem={onAddReviewItem}
              onItemApproved={handleItemApproved}
              onItemRevised={handleItemRevised}
            />
          ) : (
            <NextGigTab
              workspaces={workspaces}
              gigs={gigs}
              onLogSteps={onLogSteps}
              onAddGig={(gig) => onAddGig(gig)}
              onWriteApplication={handleWriteApplication}
            />
          )}
        </div>
      )}
    </div>
  );
}
