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
  Cpu,
  Layers,
  Radar,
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
              createdAt: "Just revised",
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
      routineTrigger: `Live Runner (${data.mode})`,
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
      title: `Gig Pitch: ${gig.title} (${gig.client})`,
      routineTrigger: "Gig Radar Auto-Pitch",
      priority: "P1",
      status: "pending",
      createdAt: "Just now",
      confidence: gig.fitScore,
      draftContent: `TO: ${gig.client}\nSUBJECT: ${gig.title} — ${ws.role}\n\nHi Team,\n\nYour ${gig.title} role aligns directly with my active ${ws.name} workflow at ${ws.org}, where I run ${ws.routineCadence.toLowerCase()} using ${ws.connectedTools.join(", ")}.\n\n${gig.whyItFits}\n\nHappy to share a 2-minute walkthrough of my operating system this week.\n\nBest regards,\nTalent Operator`,
      reasoning: {
        sopApplied: [
          "Match active workspace skills to remote/contract gigs",
          "Lead with concrete routine & tool evidence",
        ],
        evidenceChecked: [
          `Gig Radar Fit Score: ${gig.fitScore}%`,
          `Aligned Workspace: ${ws.name} (${ws.role})`,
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
      accent: accents[workspaces.length % accents.length],
      monthlyValue: newWsValue.trim() || "$600 / mo",
      routineCadence: "Daily Review · Weekly Summary",
      connectedTools: ["Email", "Docs", "Tracker"],
      sopRules: newWsSop.trim()
        ? newWsSop
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean)
        : ["Verify all deliverables against client acceptance criteria."],
      learnedPatterns: ["New workspace — learning your review preferences."],
      sampleInput: `Sample task update for ${newWsName.trim()}: Client requested an urgent status brief and next-step plan before 5 PM.`,
      agentPersona: `Dedicated ${newWsRole.trim()} agent for ${newWsOrg.trim() || newWsName.trim()}.`,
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Command Bar */}
      <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                PolyWork AI
              </h1>
              <span className="rounded-full bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                Multi-Gig OS
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Isolated agentic workspaces for multi-gig talent — review, approve,
              never context-bleed.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5">
            <span className="text-slate-400">Active Gigs: </span>
            <span className="font-semibold text-white">{workspaces.length}</span>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5">
            <span className="text-slate-400">Pending Review: </span>
            <span className="font-semibold text-amber-300">{pendingCount}</span>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-400">Saved: </span>
            <span className="font-semibold text-emerald-300">
              {totalTimeSaved}m
            </span>
          </div>

          <button
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="flex-1 flex flex-col lg:flex-row">
        <WorkspaceSidebar
          workspaces={workspaces}
          selectedWorkspaceId={selectedWorkspaceId}
          reviewItems={reviewItems}
          onSelectWorkspace={(id) => {
            setSelectedWorkspaceId(id);
          }}
          onOpenNewWorkspace={() => setShowNewWsModal(true)}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-5">
          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab("queue")}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition ${
                  activeTab === "queue"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <CheckSquare className="w-4 h-4" />
                Review Queue (
                {filteredQueue.filter((i) => i.status === "pending").length})
              </button>

              <button
                onClick={() => setActiveTab("runner")}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition ${
                  activeTab === "runner"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Cpu className="w-4 h-4" />
                Live Agent Runner
              </button>

              <button
                onClick={() => setActiveTab("radar")}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition ${
                  activeTab === "radar"
                    ? "bg-violet-600 text-white"
                    : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Radar className="w-4 h-4" />
                Gig Radar ({gigs.length})
              </button>
            </div>

            {selectedWorkspaceId !== "all" && (
              <div className="text-xs text-slate-400">
                Active Context:{" "}
                <span className="text-slate-100 font-semibold">
                  {activeWorkspace.name}
                </span>{" "}
                · {activeWorkspace.routineCadence}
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

      {/* New Workspace Modal */}
      {showNewWsModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Add Isolated Gig Workspace
              </h3>
              <button
                onClick={() => setShowNewWsModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkspace} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">
                  Workspace Name *
                </label>
                <input
                  required
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="e.g., Community Growth"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-300 mb-1">
                    Client / Org
                  </label>
                  <input
                    value={newWsOrg}
                    onChange={(e) => setNewWsOrg(e.target.value)}
                    placeholder="e.g., ZestPay"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">
                    Monthly Value
                  </label>
                  <input
                    value={newWsValue}
                    onChange={(e) => setNewWsValue(e.target.value)}
                    placeholder="$600 / mo"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Your Role *</label>
                <input
                  required
                  value={newWsRole}
                  onChange={(e) => setNewWsRole(e.target.value)}
                  placeholder="e.g., Fractional Growth Lead"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">
                  Isolated SOP Rules (one per line)
                </label>
                <textarea
                  rows={3}
                  value={newWsSop}
                  onChange={(e) => setNewWsSop(e.target.value)}
                  placeholder="Always include weekly retention metric&#10;Flag unanswered community questions > 12h"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-500 transition"
              >
                Create Isolated Workspace
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
