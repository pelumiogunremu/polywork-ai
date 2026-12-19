"use client";

import React, { useEffect, useState } from "react";
import { Check, Columns2, Loader2, Maximize2, Pencil } from "lucide-react";
import {
  ActivityStep,
  ExecutionReceipt,
  GigOpportunity,
  ReviewItem,
  Workspace,
  WorkspaceRoutine,
} from "@/types/polywork";
import {
  INITIAL_GIGS,
  INITIAL_REVIEW_ITEMS,
  INITIAL_WORKSPACES,
} from "@/data/seed";
import {
  applyMemoryDeltaToWorkspace,
  deriveMemoryDelta,
} from "@/lib/memory/routine-learner";
import { AuthUser } from "@/lib/store/auth-store";
import { Sidebar, NavSection } from "@/components/Sidebar";
import { LiveStepMapper } from "@/components/LiveStepMapper";
import { HomeOverview } from "@/components/HomeOverview";
import { WorkDesk } from "@/components/WorkDesk";
import { NextGigTab } from "@/components/NextGigTab";
import { NewUserOnboarding } from "@/components/NewUserOnboarding";
import { AuthScreen } from "@/components/AuthScreen";
import {
  createFrontendStep,
  getSiblingWorkspaces,
} from "@/components/ui-helpers";

interface StoredUserState {
  displayName?: string;
  workspaces: Workspace[];
  reviewItems: ReviewItem[];
  gigs: GigOpportunity[];
}

function storageKeyFor(email: string): string {
  return `polywork_user_v2_${email.toLowerCase()}`;
}

function deriveDefaultName(email: string): string {
  const localPart = (email.split("@")[0] || "").trim();
  const rawFirst = localPart.split(/[._+-]/)[0] || "";
  if (!rawFirst || rawFirst.toLowerCase() === "demo") return "Alex";
  return rawFirst.charAt(0).toUpperCase() + rawFirst.slice(1).toLowerCase();
}

function buildHomeGreeting(displayName: string): {
  salutation: string;
  name: string;
  subtitle: string;
} {
  const now = new Date();
  const hour = now.getHours();
  const salutation =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  let timeZone = "Local Time";
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Local Time";
  } catch {
    // Fallback to Local Time
  }

  const dateLabel = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return {
    salutation,
    name: displayName || "there",
    subtitle: `${dateLabel} · ${timeZone}`,
  };
}

export default function HomePage() {
  const [authLoading, setAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  const [isFullScreen, setIsFullScreen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>("home");

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>("");
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);
  const [gigs, setGigs] = useState<GigOpportunity[]>(INITIAL_GIGS);
  const [activitySteps, setActivitySteps] = useState<ActivityStep[]>([]);
  const [resetKey, setResetKey] = useState(0);
  const [displayName, setDisplayName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  const hydrateUserWorkspace = (
    user: AuthUser,
    isNewUser: boolean,
    initialSteps: ActivityStep[] = []
  ) => {
    try {
      const raw = localStorage.getItem(storageKeyFor(user.email));
      if (raw) {
        const parsed = JSON.parse(raw) as StoredUserState;
        setDisplayName(parsed.displayName || deriveDefaultName(user.email));
        if (Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0) {
          setWorkspaces(parsed.workspaces);
          setActiveWorkspaceId(parsed.workspaces[0].id);
          setReviewItems(parsed.reviewItems || []);
          setGigs(parsed.gigs || INITIAL_GIGS);
          setActiveSection("home");
          setActivitySteps([
            ...initialSteps,
            createFrontendStep(
              "LOCK",
              "LOCK · Privacy Shield",
              `Loaded ${parsed.workspaces.length} separate job desk${parsed.workspaces.length === 1 ? "" : "s"} for ${user.email}.`
            ),
          ]);
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }

    if (user.isDemo) {
      setDisplayName("Alex");
      setWorkspaces(INITIAL_WORKSPACES);
      setActiveWorkspaceId(INITIAL_WORKSPACES[0].id);
      setReviewItems(INITIAL_REVIEW_ITEMS);
      setGigs(INITIAL_GIGS);
      setActiveSection("home");
      setActivitySteps([
        ...initialSteps,
        createFrontendStep(
          "LOCK",
          "LOCK · Privacy Shield",
          `Loaded 4 separate company desks for ${user.email}. Each job stays private.`
        ),
      ]);
    } else {
      // Brand new user — start clean on Add Your First Job (Step 2, no repeat sign-in!)
      setDisplayName((prev) => prev || deriveDefaultName(user.email));
      setWorkspaces([]);
      setActiveWorkspaceId("");
      setReviewItems([]);
      setGigs(INITIAL_GIGS);
      setActiveSection("add_job");
      setActivitySteps([
        ...initialSteps,
        createFrontendStep(
          "READ",
          "READ · Welcome New Account",
          isNewUser
            ? `Signed up as ${user.email}. Ready to create your first private job desk.`
            : `Signed in as ${user.email}. Add your first job desk to get started.`
        ),
      ]);
    }
  };

  // Check real HttpOnly session cookie on initial load
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await res.json();
        if (active && data.authenticated && data.user) {
          setCurrentUser(data.user);
          hydrateUserWorkspace(data.user, false, [
            createFrontendStep(
              "LOCK",
              "LOCK · Session Verified",
              `Verified secure session cookie for ${data.user.email}.`
            ),
          ]);
        }
      } catch {
        // Stay signed out on error
      } finally {
        if (active) setAuthLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist user's displayName, workspaces & items keyed by their email
  useEffect(() => {
    if (!currentUser) return;
    try {
      const payload: StoredUserState = {
        displayName,
        workspaces,
        reviewItems,
        gigs,
      };
      localStorage.setItem(
        storageKeyFor(currentUser.email),
        JSON.stringify(payload)
      );
    } catch {
      // Ignore storage errors
    }
  }, [currentUser, displayName, workspaces, reviewItems, gigs]);

  const appendSteps = (newSteps: ActivityStep[]) => {
    if (!newSteps || newSteps.length === 0) return;
    setActivitySteps((prev) => [...prev, ...newSteps]);
  };

  const handleSignedIn = (
    user: AuthUser,
    isNewUser: boolean,
    backendSteps: ActivityStep[]
  ) => {
    setCurrentUser(user);
    setResetKey((k) => k + 1);
    hydrateUserWorkspace(user, isNewUser, backendSteps);
  };

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } finally {
      setCurrentUser(null);
      setWorkspaces([]);
      setActiveWorkspaceId("");
      setReviewItems([]);
      setActivitySteps([]);
      setIsFullScreen(false);
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8FB] text-[#64748B]">
        <div className="inline-flex items-center gap-2 text-sm">
          <Loader2 className="h-4 w-4 animate-spin" />
          Checking your session…
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen onSignedIn={handleSignedIn} />;
  }

  const activeWorkspace =
    workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0];
  const siblingWorkspaces = activeWorkspace
    ? getSiblingWorkspaces(workspaces, activeWorkspace.id)
    : [];
  const workspaceItems = activeWorkspace
    ? reviewItems.filter((item) => item.workspaceId === activeWorkspace.id)
    : [];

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
    if (section === activeSection) return;
    setActiveSection(section);
    if (section === "home") {
      appendSteps([
        createFrontendStep(
          "READ",
          "READ · Home Overview",
          `Viewing overview across your ${workspaces.length} active jobs.`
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
    } else if (section === "desk" && activeWorkspace) {
      appendSteps([
        createFrontendStep(
          "READ",
          "READ · Work Desk Opened",
          `Viewing ${activeWorkspace.org} (${activeWorkspace.role}).`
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
          `Switched to ${ws.org} (${ws.role}). Kept ${otherCount} other ${
            otherCount === 1 ? "job" : "jobs"
          } completely separate.`
        ),
      ]);
    }
  };

  const handleAddJobClick = () => {
    setActiveSection("add_job");
    setResetKey((k) => k + 1);
    appendSteps([
      createFrontendStep(
        "READ",
        "READ · Add Job",
        "Opened Quick Job Setup to add a new company or client workspace."
      ),
    ]);
  };

  const handleResetDemo = () => {
    if (!currentUser.isDemo) return;
    localStorage.removeItem(storageKeyFor(currentUser.email));
    setWorkspaces(INITIAL_WORKSPACES);
    setActiveWorkspaceId(INITIAL_WORKSPACES[0].id);
    setReviewItems(INITIAL_REVIEW_ITEMS);
    setGigs(INITIAL_GIGS);
    setActiveSection("home");
    setResetKey((k) => k + 1);
    setActivitySteps([
      createFrontendStep(
        "READ",
        "READ · Demo Reset",
        "Reset all 4 demo jobs, drafts, and receipts back to a fresh starting state."
      ),
    ]);
  };

  const handleUpdateWorkspace = (updated: Workspace) => {
    setWorkspaces((prev) =>
      prev.map((w) => (w.id === updated.id ? updated : w))
    );
  };

  const handleAddWorkspace = (
    newWs: Workspace,
    initialItem?: ReviewItem
  ) => {
    setWorkspaces((prev) => [newWs, ...prev]);
    setActiveWorkspaceId(newWs.id);
    if (initialItem) {
      setReviewItems((prev) => [initialItem, ...prev]);
    }
    setActiveSection("desk");
  };

  const handleConnectApp = (appName: string) => {
    if (!activeWorkspace) return;
    const alreadyConnected = activeWorkspace.connectedTools.some(
      (tool) => tool.toLowerCase() === appName.toLowerCase()
    );
    if (alreadyConnected) return;
    handleUpdateWorkspace({
      ...activeWorkspace,
      connectedTools: [...activeWorkspace.connectedTools, appName],
    });
  };

  const handleSaveRoutine = (routine: WorkspaceRoutine) => {
    if (!activeWorkspace) return;
    handleUpdateWorkspace({
      ...activeWorkspace,
      routines: [routine, ...activeWorkspace.routines],
    });
  };

  const handleAddReviewItem = (item: ReviewItem) => {
    setReviewItems((prev) => [item, ...prev]);
  };

  const handleItemApproved = (
    itemId: string,
    finalContent: string,
    receipt: ExecutionReceipt
  ) => {
    const existing = reviewItems.find((i) => i.id === itemId);
    setReviewItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              status: "approved",
              draftContent: finalContent,
              executionReceipt: receipt,
            }
          : item
      )
    );

    if (existing && activeWorkspace) {
      const delta = deriveMemoryDelta("approve", existing, finalContent);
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
    setReviewItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, ...updated, revisionNote } : item
      )
    );

    const item = reviewItems.find((i) => i.id === itemId);
    if (item && activeWorkspace) {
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
      workspaces.find((w) => w.id === gig.matchedWorkspaceId) ||
      activeWorkspace;
    if (!targetWs) return;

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
          `Matched to your ${targetWs.org} profile (${gig.fitScore}% fit)`,
          "Kept pitch concise, practical, and free of other clients' private data",
        ],
        evidenceChecked: [
          `Gig brief: ${gig.title} (${gig.compensation})`,
          `Active job routine: ${targetWs.org} (${targetWs.role})`,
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
        `Prepared application for "${gig.title}" inside your ${targetWs.org} desk. Review & approve before sending.`
      ),
    ]);
  };

  // Timezone-aligned greeting for Home, company-first header for Work Desk
  const homeGreeting = buildHomeGreeting(
    displayName || deriveDefaultName(currentUser.email)
  );

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim();
    if (cleaned) {
      setDisplayName(cleaned);
    }
    setEditingName(false);
  };

  const headerTitle =
    activeSection === "home"
      ? `${homeGreeting.salutation}, ${homeGreeting.name}`
      : activeSection === "desk" && activeWorkspace
        ? activeWorkspace.org
        : activeSection === "gigs"
          ? "Find Next Gig"
          : workspaces.length === 0
            ? "Add Your First Job"
            : "Add Another Job";

  const headerSubtitle =
    activeSection === "home"
      ? homeGreeting.subtitle
      : activeSection === "desk" && activeWorkspace
        ? `${activeWorkspace.role} · ${activeWorkspace.accountIdentity}`
        : activeSection === "gigs"
          ? `Matched across your ${workspaces.length} active jobs · Zero cross-job leaks`
          : "Create a private company or client desk — kept completely separate from your other jobs";

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB] text-[#171717] lg:flex-row">
      {/* Zone 1: Collapsible Kipsy-Style Left Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspace?.id || ""}
        onSelectWorkspace={handleSelectWorkspace}
        onDeleteWorkspace={(wsId) => {
          const remaining = workspaces.filter((w) => w.id !== wsId);
          setWorkspaces(remaining);
          setReviewItems((prev) => prev.filter((i) => i.workspaceId !== wsId));
          if (activeWorkspaceId === wsId) {
            if (remaining.length > 0) {
              setActiveWorkspaceId(remaining[0].id);
            } else {
              setActiveWorkspaceId("");
              setActiveSection("add_job");
            }
          }
        }}
        reviewItems={reviewItems}
        gigsCount={gigs.length}
        userEmail={currentUser.email}
        isDemoUser={currentUser.isDemo}
        onAddJobClick={handleAddJobClick}
        onResetDemo={handleResetDemo}
        onSignOut={handleSignOut}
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
              {activeSection === "home" && editingName ? (
                <form
                  onSubmit={handleSaveName}
                  className="flex flex-wrap items-center gap-2"
                >
                  <span className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-[#171717] sm:text-[32px]">
                    {homeGreeting.salutation},
                  </span>
                  <input
                    autoFocus
                    type="text"
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Your name"
                    className="w-44 rounded-[8px] border border-[#171717] bg-white px-2.5 py-1 font-serif text-[24px] font-medium text-[#171717] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-[#171717] px-3 text-[12px] font-medium text-white hover:bg-[#292929]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="font-serif text-[28px] font-medium leading-tight tracking-[-0.02em] text-[#171717] sm:text-[32px]">
                    {headerTitle}
                  </h1>
                  {activeSection === "home" && (
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(homeGreeting.name);
                        setEditingName(true);
                      }}
                      title="Edit your display name"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] text-[#94A3B8] transition hover:bg-[#E3E9F2] hover:text-[#171717]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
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
          {activeSection === "home" && (
            <HomeOverview
              workspaces={workspaces}
              reviewItems={reviewItems}
              isDemoUser={currentUser.isDemo}
              onQuickOpenJob={handleSelectWorkspace}
            />
          )}

          {activeSection === "desk" && activeWorkspace && (
            <WorkDesk
              key={activeWorkspace.id}
              workspace={activeWorkspace}
              siblingWorkspaces={siblingWorkspaces}
              items={workspaceItems}
              onLogSteps={appendSteps}
              onAddReviewItem={handleAddReviewItem}
              onConnectApp={handleConnectApp}
              onUpdateConnectors={(connectors) =>
                handleUpdateWorkspace({
                  ...activeWorkspace,
                  connectors: {
                    ...activeWorkspace.connectors,
                    ...connectors,
                  },
                })
              }
              onSaveRoutine={handleSaveRoutine}
              onDeleteRoutine={(routineId) => {
                handleUpdateWorkspace({
                  ...activeWorkspace,
                  routines: activeWorkspace.routines.filter(
                    (r) => r.id !== routineId
                  ),
                });
              }}
              onDeleteItem={(itemId) => {
                setReviewItems((prev) => prev.filter((i) => i.id !== itemId));
              }}
              onClearItems={() => {
                setReviewItems((prev) =>
                  prev.filter((i) => i.workspaceId !== activeWorkspace.id)
                );
              }}
              onItemApproved={handleItemApproved}
              onItemRevised={handleItemRevised}
            />
          )}

          {activeSection === "gigs" && (
            <NextGigTab
              workspaces={workspaces}
              gigs={gigs}
              onLogSteps={appendSteps}
              onAddGig={handleAddGig}
              onWriteApplication={handleWriteApplication}
            />
          )}

          {activeSection === "add_job" && (
            <NewUserOnboarding
              key={resetKey}
              initialStep={2}
              onLogSteps={appendSteps}
              onWorkspaceCreated={handleAddWorkspace}
              onSwitchToDemo={() => {
                if (workspaces.length > 0) {
                  handleSelectSection("desk");
                }
              }}
            />
          )}
        </div>
      </main>

      {/* Zone 3: Sticky Right Inspector */}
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
