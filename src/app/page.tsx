"use client";

import React, { useState } from "react";
import { Columns2, Maximize2, RotateCcw, ShieldCheck } from "lucide-react";
import {
  INITIAL_GIGS,
  INITIAL_REVIEW_ITEMS,
  INITIAL_WORKSPACES,
} from "@/data/seed";
import {
  ActivityStep,
  GigOpportunity,
  ReviewItem,
  Workspace,
} from "@/types/polywork";
import { MiniApp, UserFlowMode } from "@/components/MiniApp";
import { LiveStepMapper } from "@/components/LiveStepMapper";
import { createFrontendStep } from "@/components/ui-helpers";

const INITIAL_ACTIVITY_STEPS: ActivityStep[] = [
  {
    id: "welcome-1",
    actor: "FRONTEND",
    actionType: "READ",
    badge: "READ · 4 Jobs Loaded",
    summary:
      "Opened PolyWork AI with 4 separate jobs ready: Ops & Engineering, Marketing & Growth, Data & ML Instructor, and Freelance Dev & Design.",
    timestamp: "Ready",
  },
  {
    id: "welcome-2",
    actor: "BACKEND",
    actionType: "LOCK",
    badge: "LOCK · Privacy Shield",
    summary:
      "Privacy Shield is active on Ops & Engineering (ops@novastack.example). Your other 3 jobs are kept completely separate.",
    timestamp: "Ready",
  },
];

export default function PolyWorkPage() {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [flowMode, setFlowMode] = useState<UserFlowMode>("existing");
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

  const appendSteps = (newSteps: ActivityStep[]) => {
    if (!newSteps || newSteps.length === 0) return;
    setActivitySteps((prev) => [...prev, ...newSteps]);
  };

  const handleResetDemo = () => {
    setWorkspaces(INITIAL_WORKSPACES);
    setActiveWorkspaceId(INITIAL_WORKSPACES[0].id);
    setReviewItems(INITIAL_REVIEW_ITEMS);
    setGigs(INITIAL_GIGS);
    setFlowMode("existing");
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

  const handleToggleFullScreen = () => {
    setIsFullScreen((prev) => {
      const next = !prev;
      appendSteps([
        createFrontendStep(
          "READ",
          next ? "READ · Full Screen View" : "READ · Split View",
          next
            ? "Expanded the Work Desk to full width."
            : "Restored Split View with the Live Step Mapper beside your Work Desk."
        ),
      ]);
      return next;
    });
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

  const handleUpdateReviewItem = (id: string, patch: Partial<ReviewItem>) => {
    setReviewItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleAddGig = (gig: GigOpportunity) => {
    setGigs((prev) => [gig, ...prev]);
  };

  const handleMarkGigPitched = (gigId: string) => {
    setGigs((prev) =>
      prev.map((g) => (g.id === gigId ? { ...g, pitched: true } : g))
    );
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Slim Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-xs">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
                  PolyWork AI
                </h1>
                <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:inline-flex">
                  Privacy Shield On
                </span>
              </div>
              <p className="truncate text-xs text-slate-500">
                One desk for all your jobs. Zero mix-ups.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleFullScreen}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
              {isFullScreen ? (
                <>
                  <Columns2 className="h-3.5 w-3.5" />
                  Split View
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Expand to Full Screen
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800"
              title="Reset demo state"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>
      </header>

      {/* Expandable 2-Panel Shell */}
      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:items-start">
        {/* Left Panel: Interactive Mini-App (60% in Split View, 100% in Full Screen) */}
        <section
          className={`transition-all duration-300 ease-out ${
            isFullScreen
              ? "w-full mx-auto max-w-5xl"
              : "w-full lg:w-[60%]"
          }`}
        >
          <MiniApp
            key={resetKey}
            flowMode={flowMode}
            onFlowModeChange={setFlowMode}
            workspaces={workspaces}
            activeWorkspaceId={activeWorkspaceId}
            onSelectWorkspace={setActiveWorkspaceId}
            reviewItems={reviewItems}
            gigs={gigs}
            onUpdateWorkspace={handleUpdateWorkspace}
            onAddWorkspace={handleAddWorkspace}
            onAddReviewItem={handleAddReviewItem}
            onUpdateReviewItem={handleUpdateReviewItem}
            onAddGig={handleAddGig}
            onMarkGigPitched={handleMarkGigPitched}
            onLogSteps={appendSteps}
          />
        </section>

        {/* Right Panel: Live Step Mapper (40% in Split View, hidden in Full Screen) */}
        {!isFullScreen && (
          <section className="w-full lg:sticky lg:top-[73px] lg:h-[calc(100vh-96px)] lg:w-[40%]">
            <LiveStepMapper
              steps={activitySteps}
              onClear={() => setActivitySteps([])}
            />
          </section>
        )}
      </main>
    </div>
  );
}
