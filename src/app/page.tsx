"use client";

import { useEffect, useState } from "react";
import {
  INITIAL_GIGS,
  INITIAL_REVIEW_ITEMS,
  INITIAL_WORKSPACES,
} from "@/data/seed";
import {
  AccentColor,
  GigOpportunity,
  PipelineTrace,
  ReviewItem,
  Workspace,
} from "@/types/polywork";
import {
  applyMemoryDeltaToWorkspace,
  deriveMemoryDelta,
} from "@/lib/memory/routine-learner";
import { WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { ReviewQueue } from "@/components/ReviewQueue";
import { LiveRunner } from "@/components/LiveRunner";
import { GigRadar } from "@/components/GigRadar";
import {
  CheckSquare,
  Clock,
  Compass,
  Layers,
  MessageSquarePlus,
  RefreshCw,
  X,
} from "lucide-react";

type ActiveTab = "queue" | "runner" | "radar";

const STORAGE_KEY = "polywork_ai_state_v1";

export default function PolyWorkDashboard() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>(INITIAL_WORKSPACES);
  const [reviewItems, setReviewItems] =
    useState<ReviewItem[]>(INITIAL_REVIEW_ITEMS);
  const [gigs, setGigs] = useState<GigOpportunity[]>(INITIAL_GIGS);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<ActiveTab>("queue");
  const [hydrated, setHydrated] = useState(false);

  const [showNewWsModal, setShowNewWsModal] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [newWsOrg, setNewWsOrg] = useState("");
  const [newWsRole, setNewWsRole] = useState("");
  const [newWsValue, setNewWsValue] = useState("$600 / mo");
  const [newWsSop, setNewWsSop] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.workspaces) setWorkspaces(parsed.workspaces);
        if (parsed.reviewItems) setReviewItems(parsed.reviewItems);
        if (parsed.gigs) setGigs(parsed.gigs);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ workspaces, reviewItems, gigs })
      );
    } catch {
      // Ignore storage errors
    }
  }, [workspaces, reviewItems, gigs, hydrated]);

  const activeWorkspace =
    workspaces.find((w) => w.id === selectedWorkspaceId) || workspaces[0];

  const filteredQueue =
    selectedWorkspaceId === "all"
      ? reviewItems
      : reviewItems.filter((item) => item.workspaceId === selectedWorkspaceId);

  const pendingCount = reviewItems.filter((i) => i.status === "pending").length;
  const totalTimeSaved = reviewItems.reduce(
    (sum, i) => sum + (i.status === "approved" ? i.reasoning.timeSavedMins : 0),
    0
  );

  const handleResetDemo = () => {
    setWorkspaces(INITIAL_WORKSPACES);
    setReviewItems(INITIAL_REVIEW_ITEMS);
    setGigs(INITIAL_GIGS);
    setSelectedWorkspaceId("all");
    setActiveTab("queue");
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleApprove = (id: string, editedContent: string) => {
    const target = reviewItems.find((i) => i.id === id);
    const delta = target
      ? deriveMemoryDelta("approve", target, editedContent)
      : undefined;
    const humanEdited = target
      ? editedContent.trim() !== target.draftContent.trim()
      : false;

    setReviewItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "approved",
              draftContent: editedContent,
              telemetry: item.telemetry
                ? {
                    ...item.telemetry,
                    layer3: {
                      gateStatus: "approved",
                      reviewedAt: new Date().toISOString(),
                      humanEdited,
                      memoryDelta: delta,
                    },
                  }
                : undefined,
            }
          : item
      )
    );

    if (target && delta) {
      setWorkspaces((prev) =>
        prev.map((ws) =>
          ws.id === target.workspaceId
            ? applyMemoryDeltaToWorkspace(ws, delta)
            : ws
        )
      );
    }
  };

  const handleReject = (id: string) => {
    setReviewItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: "rejected",
              telemetry: item.telemetry
                ? {
                    ...item.telemetry,
                    layer3: {
                      ...item.telemetry.layer3,
                      gateStatus: "rejected",
                      reviewedAt: new Date().toISOString(),
                    },
                  }
                : undefined,
            }
          : item
      )
    );
  };

  const handleRevise = async (id: string, note: string) => {
    const target = reviewItems.find((i) => i.id === id);
    if (!target) return;
    const ws =
      workspaces.find((w) => w.id === target.workspaceId) || workspaces[0];
    const delta = deriveMemoryDelta("revise", target, undefined, note);
    const updatedWs = applyMemoryDeltaToWorkspace(ws, delta);

    const siblingWorkspaces = workspaces
      .filter((w) => w.id !== ws.id)
      .map((w) => ({ id: w.id, name: w.name, org: w.org }));

    const res = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace: updatedWs,
        siblingWorkspaces,
        input: target.title,
        revisionNote: note,
        previousDraft: target.draftContent,
      }),
    });

    if (!res.ok) return;
    const data = await res.json();
    const out = data.result;
    const trace = data.telemetry as PipelineTrace | undefined;

    if (delta) {
      setWorkspaces((prev) =>
        prev.map((w) => (w.id === ws.id ? updatedWs : w))
      );
    }

    setReviewItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              title: out.title,
              priority: out.priority,
              confidence: out.confidence,
              draftContent: out.draftContent,
              createdAt: "Just updated",
              reasoning: {
                sopApplied: out.sopApplied,
                evidenceChecked: out.evidenceChecked,
                riskFlag: out.riskFlag,
                timeSavedMins: out.timeSavedMins,
              },
              telemetry: trace
                ? {
                    ...trace,
                    layer3: {
                      gateStatus: "pending",
                      humanEdited: true,
                      memoryDelta: delta,
                    },
                  }
                : undefined,
            }
          : item
      )
    );
  };

  const handleRunAgent = async (workspace: Workspace, input: string) => {
    const siblingWorkspaces = workspaces
      .filter((w) => w.id !== workspace.id)
      .map((w) => ({ id: w.id, name: w.name, org: w.org }));

    const res = await fetch("/api/agent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspace, siblingWorkspaces, input }),
    });

    const data = await res.json();
    const out = data.result;
    const trace = data.telemetry as PipelineTrace | undefined;

    const newItem: ReviewItem = {
      id: `rev-${Date.now()}`,
      workspaceId: workspace.id,
      title: out.title,
      routineTrigger: "Drafted on Request",
      priority: out.priority,
      status: "pending",
      createdAt: "Just now",
      confidence: out.confidence,
      draftContent: out.draftContent,
      reasoning: {
        sopApplied: out.sopApplied,
        evidenceChecked: out.evidenceChecked,
        riskFlag: out.riskFlag,
        timeSavedMins: out.timeSavedMins,
      },
      telemetry: trace,
    };

    setReviewItems((prev) => [newItem, ...prev]);
    setSelectedWorkspaceId(workspace.id);
    setActiveTab("queue");
    return { mode: data.mode, telemetry: trace };
  };

  const handleDraftPitch = (gig: GigOpportunity) => {
    const ws =
      workspaces.find((w) => w.id === gig.matchedWorkspaceId) || workspaces[0];
    const newItem: ReviewItem = {
      id: `rev-pitch-${Date.now()}`,
      workspaceId: ws.id,
      title: `Application Draft: ${gig.title} (${gig.client})`,
      routineTrigger: "Next Gig Match",
      priority: "P1",
      status: "pending",
      createdAt: "Just now",
      confidence: gig.fitScore,
      draftContent: `TO: ${gig.client}\nSUBJECT: ${gig.title} — ${ws.role}\n\nHi Team,\n\nYour ${gig.title} role fits my current ${ws.name} work at ${ws.org}, where I manage ${ws.routineCadence.toLowerCase()} using ${ws.connectedTools.join(", ")}.\n\n${gig.whyItFits}\n\nI’d love to share a quick 2-minute walkthrough of how I can help this week.\n\nBest regards,\nTalent Operator`,
      reasoning: {
        sopApplied: [
          "Match new gigs to the skills you already use",
          "Lead with real experience instead of generic templates",
        ],
        evidenceChecked: [
          `Match Score: ${gig.fitScore}%`,
          `Matched Job: ${ws.name} (${ws.role})`,
        ],
        timeSavedMins: 25,
      },
    };

    setReviewItems((prev) => [newItem, ...prev]);
    setGigs((prev) =>
      prev.map((g) => (g.id === gig.id ? { ...g, pitched: true } : g))
    );
    setSelectedWorkspaceId("all");
    setActiveTab("queue");
  };

  const handleAnalyzeNewGig = async (gigText: string) => {
    const res = await fetch("/api/gig-radar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gigText, workspaces }),
    });
    if (!res.ok) return;
    const data = await res.json();
    const g = data.result;

    const newGig: GigOpportunity = {
      id: `gig-${Date.now()}`,
      title: g.title,
      client: g.client,
      location: g.location,
      compensation: g.compensation,
      type: g.type,
      matchedWorkspaceId: g.matchedWorkspaceId,
      fitScore: g.fitScore,
      whyItFits: g.whyItFits,
      skills: g.skills,
      postedAgo: "Just matched",
    };

    setGigs((prev) => [newGig, ...prev]);
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim() || !newWsRole.trim()) return;

    const accents: AccentColor[] = [
      "rose",
      "blue",
      "emerald",
      "amber",
      "violet",
    ];
    const ws: Workspace = {
      id: `ws-${Date.now()}`,
      name: newWsName.trim(),
      org: newWsOrg.trim() || "Client Account",
      role: newWsRole.trim(),
      workMode: "Hybrid",
      accountIdentity: `${newWsName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "")}@workspace.example`,
      accent: accents[workspaces.length % accents.length],
      monthlyValue: newWsValue.trim() || "$600 / mo",
      routineCadence: "Daily Check-In · Weekly Summary",
      mandate: {
        outcomeX: `Deliver reliable outcomes for ${newWsOrg.trim() || newWsName.trim()}.`,
        measuredByY: "100% on-time deliverables · 0 client mix-ups",
      },
      people: {
        reportsTo: "Client / Lead",
        collaboratesWith: ["Core Team"],
      },
      connectedTools: ["Email", "Docs", "Tasks"],
      gates: [
        {
          id: `gate-${Date.now()}`,
          name: "Pre-Delivery Check",
          rule: "Verify deliverable meets client scope before sending.",
        },
      ],
      sopRules: newWsSop.trim()
        ? newWsSop
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
        : ["Check every draft against client goals before sending."],
      neverDoRules: [
        "Never mix data or names from any other job into this workspace.",
      ],
      learnedPatterns: ["New workspace — learning your review preferences."],
      routines: [
        {
          id: `routine-${Date.now()}`,
          name: "Daily Progress Check",
          cadence: "Daily · 5:00 PM",
          primitive: "truth_vs_claims",
          description: "Review open updates and draft a concise status brief.",
          targetApp: "Email",
          recipient: "Client / Lead",
          sampleSignals: [
            `Status update for ${newWsName.trim()}: 2 tasks completed, 1 item awaiting client feedback.`,
          ],
        },
      ],
      sampleInput: `Update for ${newWsName.trim()}: Client asked for a quick progress summary and next steps before 5 PM today.`,
      agentPersona: `Dedicated ${newWsRole.trim()} assistant for ${newWsOrg.trim() || newWsName.trim()}.`,
    };

    setWorkspaces((prev) => [...prev, ws]);
    setSelectedWorkspaceId(ws.id);
    setActiveTab("runner");
    setShowNewWsModal(false);
    setNewWsName("");
    setNewWsOrg("");
    setNewWsRole("");
    setNewWsSop("");
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Clean Minimalist Top Bar */}
      <header className="border-b border-slate-200 bg-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-xs">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900">
                PolyWork AI
              </h1>
              <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
                Multi-Gig Workspace
              </span>
            </div>
            <p className="text-xs text-slate-500">
              One calm place for all your gigs — separate assistants, simple
              approvals, zero mix-ups.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
            <span className="text-slate-500">Active Jobs: </span>
            <span className="font-semibold text-slate-900">
              {workspaces.length}
            </span>
          </div>
          <div className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5">
            <span className="text-amber-800">To Approve: </span>
            <span className="font-semibold text-amber-900">{pendingCount}</span>
          </div>
          <div className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            <span className="text-emerald-800">Saved: </span>
            <span className="font-semibold text-emerald-900">
              {totalTimeSaved}m
            </span>
          </div>

          <button
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex flex-col lg:flex-row">
        <WorkspaceSidebar
          workspaces={workspaces}
          selectedWorkspaceId={selectedWorkspaceId}
          reviewItems={reviewItems}
          onSelectWorkspace={(id) => setSelectedWorkspaceId(id)}
          onOpenNewWorkspace={() => setShowNewWsModal(true)}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-5">
          {/* Friendly Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveTab("queue")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
                  activeTab === "queue"
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <CheckSquare className="w-4 h-4" />
                Ready to Approve (
                {filteredQueue.filter((i) => i.status === "pending").length})
              </button>

              <button
                onClick={() => setActiveTab("runner")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
                  activeTab === "runner"
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <MessageSquarePlus className="w-4 h-4" />
                Try an Assistant
              </button>

              <button
                onClick={() => setActiveTab("radar")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium transition ${
                  activeTab === "radar"
                    ? "bg-violet-600 text-white shadow-xs"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Compass className="w-4 h-4" />
                Find Next Gig ({gigs.length})
              </button>
            </div>

            {selectedWorkspaceId !== "all" && (
              <div className="text-xs text-slate-500">
                Viewing:{" "}
                <span className="text-slate-900 font-semibold">
                  {activeWorkspace.name}
                </span>
              </div>
            )}
          </div>

          {activeTab === "queue" && (
            <ReviewQueue
              items={filteredQueue}
              workspaces={workspaces}
              onApprove={handleApprove}
              onReject={handleReject}
              onRevise={handleRevise}
            />
          )}

          {activeTab === "runner" && (
            <LiveRunner
              key={activeWorkspace.id}
              workspace={activeWorkspace}
              onRunAgent={handleRunAgent}
            />
          )}

          {activeTab === "radar" && (
            <GigRadar
              gigs={gigs}
              workspaces={workspaces}
              onDraftPitch={handleDraftPitch}
              onAnalyzeNewGig={handleAnalyzeNewGig}
            />
          )}
        </main>
      </div>

      {/* Add Another Job Modal */}
      {showNewWsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Add Another Job or Gig
              </h3>
              <button
                onClick={() => setShowNewWsModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkspace} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Job / Workspace Name *
                </label>
                <input
                  required
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="e.g., Community Growth"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Client or Company
                  </label>
                  <input
                    value={newWsOrg}
                    onChange={(e) => setNewWsOrg(e.target.value)}
                    placeholder="e.g., ZestPay"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Monthly Pay
                  </label>
                  <input
                    value={newWsValue}
                    onChange={(e) => setNewWsValue(e.target.value)}
                    placeholder="$600 / mo"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Your Role *
                </label>
                <input
                  required
                  value={newWsRole}
                  onChange={(e) => setNewWsRole(e.target.value)}
                  placeholder="e.g., Growth Manager"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Your Rules for This Job (one per line)
                </label>
                <textarea
                  rows={3}
                  value={newWsSop}
                  onChange={(e) => setNewWsSop(e.target.value)}
                  placeholder="Keep weekly reports under 5 bullets&#10;Flag any unanswered customer question over 12 hours"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700 transition"
              >
                Create Separate Workspace
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
