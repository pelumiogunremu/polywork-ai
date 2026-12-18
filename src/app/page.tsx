"use client";

import React, { useState } from "react";
import { Columns2, Maximize2 } from "lucide-react";
import {
  INITIAL_GIGS,
  INITIAL_REVIEW_ITEMS,
  INITIAL_WORKSPACES,
} from "@/data/seed";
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
import { NavSection, Sidebar } from "@/components/Sidebar";
import { WorkDesk } from "@/components/WorkDesk";
import { NextGigTab } from "@/components/NextGigTab";
import { NewUserOnboarding } from "@/components/NewUserOnboarding";
import { LiveStepMapper } from "@/components/LiveStepMapper";
import {
  createFrontendStep,
  getSiblingWorkspaces,
} from "@/components/ui-helpers";

const INITIAL_ACTIVITY_STEPS: ActivityStep[] = [
  {
    id: "welcome-1",
    actor: "FRONTEND",
    actionType: "READ",
    badge: "READ · 4 Jobs Loaded",
    summary:
      "Opened PolyWork with 4 separate jobs ready: Ops & Engineering, Marketing & Growth, Data & ML Instructor, and Freelance Dev & Design.",
    timestamp: "09:00:00",
  },
  {
    id: "welcome-2",
    actor: "BACKEND",
    actionType: "LOCK",
    badge: "LOCK · Privacy Shield",
    summary:
      "Privacy Shield is active on Ops & Engineering (ops@novastack.example). Your other 3 jobs are kept completely separate.",
    timestamp: "09:00:01",
  },
];

export default function PolyWorkPage() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>("desk");
  const [workspaces, setWorkspaces] = useState<Workspace[]>(INITIAL_WORKSPACES);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(
    INITIAL_WORKSPACES[0].id
  );
  const [reviewItems, setReviewItems] =
    useState<ReviewItem[]>(INITIAL_REVIEW_ITEMS);
  const [gigs, setGigs] = useState<GigOpportunity[]>(INITIAL_GIGS);
  const [activitySteps, setActivitySteps] = useState<ActivityStep[]>(
    INITIAL_ACTIVITY_STEPS
  );
  const [resetKey, setResetKey] = useState(0);
  const [onboardingStartStep, setOnboardingStartStep] = useState<1 | 2>(1);

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const siblingWorkspaces = getSiblingWorkspaces(workspaces, activeWorkspace.id);
  const workspaceItems = reviewItems.filter(
    (item) => item.workspaceId === activeWorkspace.id
  );

  const appendSteps = (newSteps: ActivityStep[]) => {
    if (!newSteps || newSteps.length === 0) return;
    setActivitySteps((prev) => [...prev, ...newSteps]);
  };

  // Log outside React state updater to avoid duplicate StrictMode logs
  const handleSetFullScreen = (next: boolean) => {
    if (next === isFullScreen) return;
    setIsFullScreen(next);
    appendSteps([
      createFrontendStep(
        "READ",
        next ? "READ · Full Screen View" : "READ · Split View",
        next
          ? "Expanded the Work Desk to full width."
          : "Restored Split View with Live Activity beside your Work Desk."
      ),
    ]);
  };

  const handleSelectSection = (section: NavSection) => {
    if (section === activeSection && !(section === "onboarding" && onboardingStartStep !== 1)) {
      return;
    }
    setActiveSection(section);
    if (section === "onboarding") {
      setOnboardingStartStep(1);
      setResetKey((k) => k + 1);
      appendSteps([
        createFrontendStep(
          "READ",
          "READ · New User Flow Started",
          "Opened the 4-step New User onboarding from Step 1 (Sign In)."
        ),
      ]);
    } else if (section === "gigs") {
      appendSteps([
        createFrontendStep(
          "READ",
          "READ · Next Gig Opened",
          `Viewing ${gigs.length} opportunities matched across your ${workspaces.length} jobs.`
        ),
      ]);
    } else {
      appendSteps([
        createFrontendStep(
          "READ",
          "READ · Work Desk Opened",
          `Viewing ${activeWorkspace.name} (${activeWorkspace.accountIdentity}).`
        ),
      ]);
    }
  };

  const handleSelectWorkspace = (ws: Workspace) => {
    const changedJob = ws.id !== activeWorkspaceId;
    setActiveWorkspaceId(ws.id);
    setActiveSection("desk");
    if (changedJob) {
      const otherCount = Math.max(0, workspaces.length - 1);
      appendSteps([
        createFrontendStep(
          "LOCK",
          "LOCK · Privacy Shield",
          `Switched to ${ws.name} (${ws.accountIdentity}). Kept ${otherCount} other ${
            otherCount === 1 ? "job" : "jobs"
          } completely separate.`
        ),
      ]);
    }
  };

  const handleAddJobClick = () => {
    setOnboardingStartStep(2);
    setActiveSection("onboarding");
    setResetKey((k) => k + 1);
    appendSteps([
      createFrontendStep(
        "READ",
        "READ · Add Another Job",
        "Skipped sign-in and opened Quick Job Setup to add a new private workspace."
      ),
    ]);
  };

  const handleResetDemo = () => {
    setWorkspaces(INITIAL_WORKSPACES);
    setActiveWorkspaceId(INITIAL_WORKSPACES[0].id);
    setReviewItems(INITIAL_REVIEW_ITEMS);
    setGigs(INITIAL_GIGS);
    setActiveSection("desk");
    setResetKey((k) => k + 1);
    setActivitySteps([
      ...INITIAL_ACTIVITY_STEPS,
      createFrontendStep(
        "READ",
        "READ · Demo Reset",
        "Reset all 4 jobs, drafts, and receipts back to a fresh starting state."
      ),
    ]);
  };

  const handleUpdateWorkspace = (updated: Workspace) => {
    setWorkspaces((prev) =>
      prev.map((w) => (w.id === updated.id ? updated : w))
    );
  };

  const handleAddWorkspace = (ws: Workspace, initialItem?: ReviewItem) => {
    setWorkspaces((prev) =>
      prev.some((existing) => existing.id === ws.id) ? prev : [...prev, ws]
    );
    if (initialItem) {
      setReviewItems((prev) => [initialItem, ...prev]);
    }
  };

  const handleAddReviewItem = (item: ReviewItem) => {
    setReviewItems((prev) => [item, ...prev]);
  };

  const handleItemApproved = (
    itemId: string,
    finalContent: string,
    receipt: ExecutionReceipt
  ) => {
    const item = reviewItems.find((i) => i.id === itemId);
    setReviewItems((prev) =>
      prev.map((i) =>
        i.id === itemId
          ? {
              ...i,
              status: "approved",
              draftContent: finalContent,
              executionReceipt: receipt,
            }
          : i
      )
    );

    if (item) {
      const delta = deriveMemoryDelta("approve", item, finalContent);
      if (delta) {
        const updatedWs = applyMemoryDeltaToWorkspace(activeWorkspace, delta);
        handleUpdateWorkspace(updatedWs);
      }
    }
  };

  const handleItemRevised = (
    itemId: string,
    updated: Partial<ReviewItem>,
    revisionNote: string
  ) => {
    const item = reviewItems.find((i) => i.id === itemId);
    setReviewItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, ...updated } : i))
    );

    if (item) {
      const delta = deriveMemoryDelta("revise", item, undefined, revisionNote);
      if (delta) {
        const updatedWs = applyMemoryDeltaToWorkspace(activeWorkspace, delta);
        handleUpdateWorkspace(updatedWs);
      }
    }
  };

  const handleAddGig = (gig: GigOpportunity) => {
    setGigs((prev) => [gig, ...prev]);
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

    setReviewItems((prev) => [newItem, ...prev]);
    setGigs((prev) =>
      prev.map((g) => (g.id === gig.id ? { ...g, pitched: true } : g))
    );
    setActiveWorkspaceId(targetWs.id);
    setActiveSection("desk");

    appendSteps([
      createFrontendStep(
        "WRITE",
        "WRITE · Application Drafted",
        `Prepared application for "${gig.title}" inside your ${targetWs.name} Work Desk. Review & approve before sending.`
      ),
    ]);
  };

  // Consistent Kipsy Header copy per section
  const headerTitle =
    activeSection === "desk"
      ? activeWorkspace.name
      : activeSection === "gigs"
        ? "Find Next Gig"
        : onboardingStartStep === 2
          ? "Add Another Job"
          : "New User Setup";

  const headerSubtitle =
    activeSection === "desk"
      ? `${activeWorkspace.org} · ${activeWorkspace.accountIdentity} · Kept Separate`
      : activeSection === "gigs"
        ? `Matched across your ${workspaces.length} active jobs · Zero cross-job leaks`
        : onboardingStartStep === 2
          ? "Create a new private job desk — kept separate from your other jobs"
          : "Experience the full 4-step new user onboarding from scratch";

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-[#171717] lg:flex-row">
      {/* Zone 1: Collapsible Kipsy-Style Left Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspace.id}
        onSelectWorkspace={handleSelectWorkspace}
        reviewItems={reviewItems}
        gigsCount={gigs.length}
        onAddJobClick={handleAddJobClick}
        onResetDemo={handleResetDemo}
      />

      {/* Zone 2: Spacious Cool-Paper Main Canvas */}
      <main className="min-w-0 flex-1 bg-[#F6F8FB] px-6 py-7 lg:px-9">
        <div
          className={`mx-auto w-full transition-all duration-200 ${
            isFullScreen ? "max-w-[920px]" : "max-w-[820px]"
          }`}
        >
          {/* Consistent Kipsy Header Rhythm */}
          <header className="mb-7 flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE3ED] pb-5">
            <div className="min-w-0">
              <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-[#171717] sm:text-[32px]">
                {headerTitle}
              </h1>
              <p className="mt-1 text-[13.5px] text-[#64748B]">
                {headerSubtitle}
              </p>
            </div>

            {/* Compact #E3E9F2 Segmented Pill Toggle: Split View | Full Screen */}
            <div
              role="group"
              aria-label="Layout Mode"
              className="inline-flex shrink-0 items-center rounded-full bg-[#E3E9F2] p-1"
            >
              <button
                type="button"
                onClick={() => handleSetFullScreen(false)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition active:scale-[0.98] ${
                  !isFullScreen
                    ? "bg-[#171717] text-white"
                    : "text-[#475569] hover:text-[#171717]"
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                Split View
              </button>
              <button
                type="button"
                onClick={() => handleSetFullScreen(true)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition active:scale-[0.98] ${
                  isFullScreen
                    ? "bg-[#171717] text-white"
                    : "text-[#475569] hover:text-[#171717]"
                }`}
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Full Screen
              </button>
            </div>
          </header>

          {/* Active Canvas Content */}
          {activeSection === "desk" && (
            <WorkDesk
              workspace={activeWorkspace}
              siblingWorkspaces={siblingWorkspaces}
              items={workspaceItems}
              onLogSteps={appendSteps}
              onAddReviewItem={handleAddReviewItem}
              onItemApproved={handleItemApproved}
              onItemRevised={handleItemRevised}
            />
          )}

          {activeSection === "gigs" && (
            <NextGigTab
              workspaces={workspaces}
              gigs={gigs}
              onLogSteps={appendSteps}
              onAddGig={(gig) => handleAddGig(gig)}
              onWriteApplication={handleWriteApplication}
            />
          )}

          {activeSection === "onboarding" && (
            <NewUserOnboarding
              key={`${resetKey}-${onboardingStartStep}`}
              initialStep={onboardingStartStep}
              onLogSteps={appendSteps}
              onWorkspaceCreated={handleAddWorkspace}
              onSwitchToDemo={() => handleSelectSection("desk")}
            />
          )}
        </div>
      </main>

      {/* Zone 3: Sticky Right Inspector (360px–380px in Split View, hidden in Full Screen) */}
      {!isFullScreen && (
        <div className="w-full shrink-0 border-t border-[#DCE3ED] lg:sticky lg:top-0 lg:h-screen lg:w-[360px] lg:border-l lg:border-t-0 xl:w-[380px]">
          <LiveStepMapper
            steps={activitySteps}
            onClear={() => setActivitySteps([])}
          />
        </div>
      )}
    </div>
  );
}
