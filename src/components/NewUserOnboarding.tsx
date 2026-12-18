"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  Send,
  ShieldBan,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  AccentColor,
  ActivityStep,
  ExecutionReceipt,
  ReviewItem,
  WorkMode,
  Workspace,
} from "@/types/polywork";
import { AppBrandLogo } from "./AppLogos";
import {
  cleanPlainEnglish,
  createFrontendStep,
  getSiblingWorkspaces,
} from "./ui-helpers";

interface NewUserOnboardingProps {
  initialStep?: 1 | 2;
  onLogSteps: (steps: ActivityStep[]) => void;
  onWorkspaceCreated: (workspace: Workspace, initialItem?: ReviewItem) => void;
  onSwitchToDemo: () => void;
}

interface IntegrationApp {
  name: string;
  description: string;
  protocol: "OAuth" | "MCP" | "Zapier" | "Zapier / MCP";
}

const DEFAULT_INTEGRATION_APPS: IntegrationApp[] = [
  {
    name: "Slack",
    description: "Read team updates & threads",
    protocol: "OAuth",
  },
  {
    name: "Linear",
    description: "Pull sprint tickets & status",
    protocol: "OAuth",
  },
  {
    name: "Work Email",
    description: "Send & verify job emails",
    protocol: "OAuth",
  },
  {
    name: "Calendar",
    description: "Guard calls & check deadlines",
    protocol: "OAuth",
  },
  {
    name: "GitHub",
    description: "Verify commits & pull requests",
    protocol: "MCP",
  },
  {
    name: "Google Sheets",
    description: "Sync trackers & weekly numbers",
    protocol: "Zapier",
  },
  {
    name: "WhatsApp",
    description: "Review client messages safely",
    protocol: "MCP",
  },
  {
    name: "Buffer",
    description: "Audit scheduled posts & dates",
    protocol: "Zapier",
  },
  {
    name: "Figma",
    description: "Check design handoffs & specs",
    protocol: "MCP",
  },
  {
    name: "Google Classroom",
    description: "Grade labs & check uploads",
    protocol: "OAuth",
  },
];

const MODE_PRESETS: Record<
  WorkMode,
  {
    subtitle: string;
    defaultRole: string;
    defaultOrg: string;
    defaultEmail: string;
    defaultApps: string[];
    rules: string;
    redLines: string;
    routineName: string;
    routineDesc: string;
    signals: string[];
  }
> = {
  Manage: {
    subtitle: "Oversee teams, check deliverables, protect leadership time",
    defaultRole: "Operations Lead",
    defaultOrg: "Northstar Studio",
    defaultEmail: "ops@northstar.example",
    defaultApps: ["Slack", "Linear", "Work Email", "Calendar"],
    rules:
      "Always verify team 'Done' claims against live tickets before reporting.\nKeep leadership updates short, clear, and action-focused.\nEscalate urgent blockers before client demos.",
    redLines:
      "Never mark a task Done based on chat alone.\nNever mix data from any other job into Northstar Studio.",
    routineName: "Daily Status & Blocker Check",
    routineDesc:
      "Cross-check team updates against live tickets and prepare a crisp summary.",
    signals: [
      "Team chat: Backend developer says Checkout Fix (TASK-104) is complete.",
      "Linear board: TASK-104 is still 'In Review' with no QA approval yet.",
      "Calendar: Client preview is tomorrow morning at 10:00 AM.",
    ],
  },
  Execute: {
    subtitle: "Deliver client work, ship builds, protect scope & margins",
    defaultRole: "Freelance Product Builder",
    defaultOrg: "Independent Client Work",
    defaultEmail: "hello@myfreelance.example",
    defaultApps: ["GitHub", "Figma", "WhatsApp", "Work Email"],
    rules:
      "Compare every new client request against the signed scope before coding.\nGive clients 2 clear options (Phase 1 launch vs. Phase 2 add-on).\nKeep updates visual and jargon-free.",
    redLines:
      "Never build extra unquoted features for free.\nNever mention another client's name or rates.",
    routineName: "Client Request & Scope Check",
    routineDesc:
      "Review new client messages against agreed scope and draft a polite reply.",
    signals: [
      "Signed Milestone ($500): Redesign homepage + mobile checkout button by Friday.",
      "Client message: 'Looks awesome! Can we also add a full admin analytics dashboard before Friday for the same price?'",
    ],
  },
  Hybrid: {
    subtitle: "Teach, advise, or split time between hands-on work & people",
    defaultRole: "Part-Time Cohort Instructor",
    defaultOrg: "SkillBridge Academy",
    defaultEmail: "instructor@skillbridge.example",
    defaultApps: ["Google Classroom", "Work Email", "Google Sheets", "Calendar"],
    rules:
      "Grade work on real understanding, not just whether code runs.\nPrompt students to re-upload wrong files instead of giving an automatic 0.\nKeep feedback warm and practical.",
    redLines:
      "Never attach answer keys to student assignments.\nNever include test accounts in class averages.",
    routineName: "Evening Submission & Feedback Sweep",
    routineDesc:
      "Check turned-in assignments, catch misplaced files, and draft warm feedback.",
    signals: [
      "Student #4 submitted Lab 3 with high accuracy but forgot to split training and test data.",
      "Student #9 uploaded last week's file into this week's folder by mistake.",
    ],
  },
};

const ACCENT_ROTATION: AccentColor[] = ["blue", "emerald", "amber", "violet"];

export function NewUserOnboarding({
  initialStep: _initialStep = 1,
  onLogSteps,
  onWorkspaceCreated,
  onSwitchToDemo,
}: NewUserOnboardingProps) {
  void _initialStep;
  const [slide, setSlide] = useState<1 | 2 | 3 | 4>(1);

  // Slide 1 — Job Info
  const [workMode, setWorkMode] = useState<WorkMode>("Manage");
  const [orgName, setOrgName] = useState(MODE_PRESETS.Manage.defaultOrg);
  const [roleName, setRoleName] = useState(MODE_PRESETS.Manage.defaultRole);
  const [workEmail, setWorkEmail] = useState(MODE_PRESETS.Manage.defaultEmail);

  // Slide 2 — Connect Apps + Custom Apps
  const [selectedApps, setSelectedApps] = useState<string[]>(
    MODE_PRESETS.Manage.defaultApps
  );
  const [customApps, setCustomApps] = useState<IntegrationApp[]>([]);
  const [customAppInput, setCustomAppInput] = useState("");

  // Slide 3 — Set Rules
  const [rulesText, setRulesText] = useState(MODE_PRESETS.Manage.rules);
  const [redLinesText, setRedLinesText] = useState(
    MODE_PRESETS.Manage.redLines
  );

  // Slide 4 — Auto-Sync + Approve & Receipt
  const [createdWorkspaces, setCreatedWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(
    null
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [draftItem, setDraftItem] = useState<ReviewItem | null>(null);
  const [draftText, setDraftText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [receipt, setReceipt] = useState<ExecutionReceipt | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const allIntegrationApps = [...DEFAULT_INTEGRATION_APPS, ...customApps];

  const applyModePreset = (mode: WorkMode) => {
    setWorkMode(mode);
    const preset = MODE_PRESETS[mode];
    setOrgName(preset.defaultOrg);
    setRoleName(preset.defaultRole);
    setWorkEmail(preset.defaultEmail);
    setSelectedApps(preset.defaultApps);
    setRulesText(preset.rules);
    setRedLinesText(preset.redLines);
  };

  const toggleApp = (appName: string) => {
    setSelectedApps((prev) =>
      prev.includes(appName)
        ? prev.filter((a) => a !== appName)
        : [...prev, appName]
    );
  };

  const handleAddCustomApp = () => {
    const clean = customAppInput.trim();
    if (!clean) return;

    const alreadyListed = allIntegrationApps.some(
      (a) => a.name.toLowerCase() === clean.toLowerCase()
    );

    if (!alreadyListed) {
      setCustomApps((prev) => [
        ...prev,
        {
          name: clean,
          description: "Connected via Zapier / MCP",
          protocol: "Zapier / MCP",
        },
      ]);
    }

    setSelectedApps((prev) =>
      prev.some((a) => a.toLowerCase() === clean.toLowerCase())
        ? prev
        : [...prev, clean]
    );
    setCustomAppInput("");

    onLogSteps([
      createFrontendStep(
        "READ",
        `READ · ${clean} Connected`,
        `Linked custom app ${clean} (Zapier / MCP) strictly to ${orgName || "this job"}.`
      ),
    ]);
  };

  const handleSlide1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !roleName.trim() || !workEmail.trim()) return;
    onLogSteps([
      createFrontendStep(
        "READ",
        "READ · Job Info Saved",
        `Set up ${orgName.trim()} (${roleName.trim()}) using ${workEmail.trim()}.`
      ),
    ]);
    setSlide(2);
  };

  const handleSlide2Next = () => {
    const appsCount = selectedApps.length > 0 ? selectedApps.length : 1;
    onLogSteps([
      createFrontendStep(
        "READ",
        "READ · Apps Connected",
        `Connected ${appsCount} app${appsCount === 1 ? "" : "s"} strictly to ${orgName.trim()}.`
      ),
    ]);
    setSlide(3);
  };

  const runInitialSyncForWorkspace = async (
    ws: Workspace,
    allCreated: Workspace[]
  ) => {
    const routine = ws.routines[0];
    if (!routine) return;

    setIsSyncing(true);
    setErrorMsg(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        `READ · ${routine.name}`,
        `Auto-syncing ${ws.org} across ${ws.connectedTools.join(", ")} to prepare your first draft.`
      ),
    ]);

    try {
      const siblingWorkspaces = getSiblingWorkspaces(allCreated, ws.id);

      const res = await fetch("/api/routines/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace: ws,
          siblingWorkspaces,
          routineId: routine.id,
        }),
      });

      const data = await res.json();

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (!res.ok || !data.result) {
        setErrorMsg(
          data.error || "Could not sync your apps right now. Please try again."
        );
        return;
      }

      const generated: ReviewItem = {
        id: `rev_onboard_${Date.now()}`,
        workspaceId: ws.id,
        title: data.result.title,
        routineTrigger: `${routine.name} (First Sync)`,
        priority: data.result.priority,
        status: "pending",
        createdAt: "Just now",
        confidence: data.result.confidence,
        draftContent: data.result.draftContent,
        dispatchTarget: data.dispatchTarget || {
          app: routine.targetApp,
          recipient: routine.recipient,
          accountUsed: ws.accountIdentity,
        },
        reasoning: {
          sopApplied: data.result.sopApplied || [],
          evidenceChecked: data.result.evidenceChecked || [],
          riskFlag: data.result.riskFlag,
          timeSavedMins: data.result.timeSavedMins || 25,
        },
      };

      setDraftItem(generated);
      setDraftText(generated.draftContent);
      onWorkspaceCreated(ws, generated);
    } catch {
      setErrorMsg("Network issue while syncing. Please try again.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOrg = orgName.trim() || "My Company";
    const cleanRole = roleName.trim() || "Specialist";
    const cleanEmail = workEmail.trim() || "work@example.com";
    const apps = selectedApps.length > 0 ? selectedApps : ["Work Email"];
    const rules = rulesText
      .split("\n")
      .map((r) => r.trim())
      .filter(Boolean);
    const redLines = redLinesText
      .split("\n")
      .map((r) => r.trim())
      .filter(Boolean);
    const preset = MODE_PRESETS[workMode];

    const newWs: Workspace = {
      id: `job_${Date.now()}`,
      name: cleanRole,
      org: cleanOrg,
      role: cleanRole,
      workMode,
      accountIdentity: cleanEmail,
      accent: ACCENT_ROTATION[createdWorkspaces.length % ACCENT_ROTATION.length],
      monthlyValue: "$1,000 / mo",
      routineCadence: "Daily Check-In",
      mandate: {
        outcomeX: `Keep ${cleanOrg} running smoothly with zero missed details.`,
        measuredByY: "Verified updates & zero cross-job mix-ups",
      },
      people: {
        reportsTo: `${cleanOrg} Lead`,
        collaboratesWith: ["Core Team"],
      },
      connectedTools: apps,
      gates: [
        {
          id: `gate_${Date.now()}`,
          name: "Approval Gate",
          rule: "Always wait for your click before sending anything.",
        },
      ],
      sopRules:
        rules.length > 0
          ? rules
          : ["Verify facts before sending any update.", "Keep messages concise."],
      neverDoRules:
        redLines.length > 0
          ? redLines
          : [`Never mix data from any other job into ${cleanOrg}.`],
      learnedPatterns: ["Keep drafts concise, friendly, and easy to scan."],
      routines: [
        {
          id: `routine_${Date.now()}`,
          name: preset.routineName,
          cadence: "Daily Check",
          primitive:
            workMode === "Execute"
              ? "scope_guard"
              : workMode === "Hybrid"
                ? "exception_loop"
                : "truth_vs_claims",
          description: preset.routineDesc,
          targetApp: apps.slice(0, 2).join(" + "),
          recipient: `${cleanOrg} Team`,
          sampleSignals: preset.signals,
        },
      ],
      sampleInput: preset.signals.join(" "),
      agentPersona: `Helpful, careful ${cleanRole} assistant for ${cleanOrg}.`,
    };

    const nextCreated = [...createdWorkspaces, newWs];
    setCreatedWorkspaces(nextCreated);
    setActiveWorkspace(newWs);
    setDraftItem(null);
    setReceipt(null);
    setErrorMsg(null);

    onLogSteps([
      createFrontendStep(
        "LOCK",
        "LOCK · Privacy Shield",
        `Created private desk for ${newWs.org} (${newWs.accountIdentity}) with ${apps.length} connected apps and ${newWs.sopRules.length} rules.`
      ),
    ]);

    setSlide(4);
    void runInitialSyncForWorkspace(newWs, nextCreated);
  };

  const handleApproveFirstDraft = async () => {
    if (!activeWorkspace || !draftItem || isSending) return;

    setIsSending(true);
    setErrorMsg(null);

    const targetApp =
      draftItem.dispatchTarget?.app || activeWorkspace.connectedTools[0];
    const recipient =
      draftItem.dispatchTarget?.recipient || activeWorkspace.people.reportsTo;

    onLogSteps([
      createFrontendStep(
        "WRITE",
        "WRITE · Approved by You",
        `Clicked Approve & Send for "${draftItem.title}" via ${targetApp} (${activeWorkspace.accountIdentity}).`
      ),
    ]);

    try {
      const siblingWorkspaces = getSiblingWorkspaces(
        createdWorkspaces,
        activeWorkspace.id
      );

      const res = await fetch("/api/actions/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace: activeWorkspace,
          siblingWorkspaces,
          reviewItemId: draftItem.id,
          title: draftItem.title,
          finalContent: draftText,
          targetApp,
          recipient,
        }),
      });

      const data = await res.json();

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (!res.ok || !data.receipt) {
        setErrorMsg(data.error || "Could not send right now. Please try again.");
        return;
      }

      setReceipt(data.receipt as ExecutionReceipt);
    } catch {
      setErrorMsg("Network issue while sending. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  const handleAddAnotherJob = () => {
    const nextMode: WorkMode =
      workMode === "Manage"
        ? "Execute"
        : workMode === "Execute"
          ? "Hybrid"
          : "Manage";
    applyModePreset(nextMode);
    setDraftItem(null);
    setReceipt(null);
    setErrorMsg(null);
    onLogSteps([
      createFrontendStep(
        "READ",
        "READ · Add Another Job",
        `Starting setup for job #${createdWorkspaces.length + 1}. Your previous job stays completely separate.`
      ),
    ]);
    setSlide(1);
  };

  const progressSteps = [
    { num: 1 as const, label: "Job Info" },
    { num: 2 as const, label: "Connect Apps" },
    { num: 3 as const, label: "Set Rules" },
    { num: 4 as const, label: "Approve" },
  ];

  return (
    <div className="space-y-6">
      {/* Crisp 4-Step Progress Bar */}
      <div className="rounded-xl border border-[#DCE3ED] bg-white px-4 py-3.5">
        <div className="flex items-center justify-between gap-2">
          {progressSteps.map((s, idx) => {
            const isDone = slide > s.num;
            const isCurrent = slide === s.num;
            return (
              <React.Fragment key={s.num}>
                <div className="flex items-center gap-2">
                  <span
                    className={`tabular-nums flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold transition-colors ${
                      isDone
                        ? "bg-[#147A4B] text-white"
                        : isCurrent
                          ? "bg-[#171717] text-white"
                          : "bg-[#EDF1F7] text-[#64748B]"
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
                  </span>
                  <span
                    className={`hidden text-[12.5px] font-medium sm:inline ${
                      isCurrent
                        ? "text-[#171717]"
                        : isDone
                          ? "text-[#147A4B]"
                          : "text-[#64748B]"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {idx < progressSteps.length - 1 && (
                  <div
                    className={`h-[2px] flex-1 rounded-full transition-colors ${
                      slide > s.num ? "bg-[#147A4B]" : "bg-[#E6ECF4]"
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* SLIDE 1 — Job Info */}
      {slide === 1 && (
        <form
          key="slide-1"
          onSubmit={handleSlide1Next}
          className="animate-slide-fade rounded-xl border border-[#DCE3ED] bg-white p-6 space-y-6"
        >
          <div>
            <h2 className="font-serif text-[22px] font-medium tracking-[-0.02em] text-[#171717]">
              Tell us about this job
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Choose how you work in this role and we&apos;ll pre-fill smart
              defaults you can customize next.
            </p>
          </div>

          {/* Work Style Cards */}
          <div>
            <label className="block text-[12px] font-semibold text-[#334155]">
              Work Style
            </label>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {(["Manage", "Execute", "Hybrid"] as WorkMode[]).map((mode) => {
                const active = workMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => applyModePreset(mode)}
                    className={`rounded-[10px] border p-3.5 text-left transition active:scale-[0.98] ${
                      active
                        ? "border-[#171717] bg-[#171717] text-white"
                        : "border-[#DCE3ED] bg-white text-[#171717] hover:border-[#94A3B8] hover:bg-[#F6F8FB]"
                    }`}
                  >
                    <p className="text-[13.5px] font-semibold">{mode}</p>
                    <p
                      className={`mt-1 text-[12px] leading-snug ${
                        active ? "text-white/75" : "text-[#64748B]"
                      }`}
                    >
                      {MODE_PRESETS[mode].subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Company/Client, Role, Work Email */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#334155]">
                Company / Client Name
              </label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="e.g. Northstar Studio"
                className="mt-1.5 w-full rounded-[8px] border border-[#DCE3ED] bg-white px-3 py-2 text-[13.5px] text-[#171717] focus:border-[#94A3B8] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#334155]">
                Your Role
              </label>
              <input
                type="text"
                required
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="e.g. Operations Lead"
                className="mt-1.5 w-full rounded-[8px] border border-[#DCE3ED] bg-white px-3 py-2 text-[13.5px] text-[#171717] focus:border-[#94A3B8] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#334155]">
                Work Email for This Job
              </label>
              <input
                type="email"
                required
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder="ops@company.com"
                className="mt-1.5 w-full rounded-[8px] border border-[#DCE3ED] bg-white px-3 py-2 text-[13.5px] text-[#171717] focus:border-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-[#E6ECF4] pt-4">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
            >
              Next: Connect Apps
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* SLIDE 2 — Connect Apps (Brand SVG Marketplace Grid + Custom App Bar) */}
      {slide === 2 && (
        <div
          key="slide-2"
          className="animate-slide-fade rounded-xl border border-[#DCE3ED] bg-white p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif text-[22px] font-medium tracking-[-0.02em] text-[#171717]">
                Connect apps for {orgName || "this job"}
              </h2>
              <p className="mt-1 text-[13px] text-[#64748B]">
                Only these apps are linked to{" "}
                <strong className="font-medium text-[#171717]">
                  {workEmail}
                </strong>
                . Nothing is shared with your other jobs.
              </p>
            </div>
            <span className="tabular-nums rounded-full bg-[#EDF1F7] px-3 py-1 text-[12px] font-medium text-[#334155]">
              {selectedApps.length} connected
            </span>
          </div>

          {/* 2-Column Marketplace Grid with Authentic Brand SVG Logos */}
          <div className="grid gap-3 sm:grid-cols-2">
            {allIntegrationApps.map((app) => {
              const isConnected = selectedApps.includes(app.name);
              return (
                <div
                  key={app.name}
                  className={`flex items-center justify-between gap-3 rounded-[10px] border p-3.5 transition-all duration-150 ${
                    isConnected
                      ? "border-[#171717]/25 bg-[#F6F8FB]"
                      : "border-[#DCE3ED] bg-white hover:border-[#CBD5E1]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] border border-[#E2E8F0] bg-[#F8FAFC]">
                      <AppBrandLogo appName={app.name} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[13px] font-semibold text-[#171717]">
                          {app.name}
                        </p>
                        <span className="shrink-0 rounded bg-[#EDF1F7] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                          {app.protocol}
                        </span>
                      </div>
                      <p className="truncate text-[11.5px] text-[#64748B]">
                        {app.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleApp(app.name)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-medium transition-all duration-150 active:scale-[0.96] ${
                      isConnected
                        ? "bg-[#171717] text-white hover:bg-[#292929]"
                        : "border border-[#CBD5E1] bg-white text-[#171717] hover:bg-[#F6F8FB]"
                    }`}
                  >
                    {isConnected ? (
                      <>
                        <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                        Connected ✓
                      </>
                    ) : (
                      "Connect"
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Custom App Connector Bar */}
          <div className="rounded-[10px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[12.5px] font-medium text-[#334155]">
                  Using another app (e.g. Notion, Attio, Paystack, Trello)?
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Connect any tool via Zapier / MCP
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customAppInput}
                  onChange={(e) => setCustomAppInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddCustomApp();
                    }
                  }}
                  placeholder="App name..."
                  className="w-full rounded-[8px] border border-[#DCE3ED] bg-white px-3 py-1.5 text-[12.5px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#94A3B8] focus:outline-none sm:w-44"
                />
                <button
                  type="button"
                  onClick={handleAddCustomApp}
                  disabled={!customAppInput.trim()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12px] font-medium text-[#171717] transition hover:bg-[#EDF1F7] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Connect App
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#E6ECF4] pt-4">
            <button
              type="button"
              onClick={() => setSlide(1)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-4 py-2 text-[13px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            <button
              type="button"
              onClick={handleSlide2Next}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
            >
              Next: Set Rules
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* SLIDE 3 — Set Rules */}
      {slide === 3 && (
        <form
          key="slide-3"
          onSubmit={handleCreateWorkspace}
          className="animate-slide-fade space-y-5"
        >
          <div className="rounded-xl border border-[#DCE3ED] bg-white p-6 space-y-5">
            <div>
              <h2 className="font-serif text-[22px] font-medium tracking-[-0.02em] text-[#171717]">
                Set your rules &amp; red lines
              </h2>
              <p className="mt-1 text-[13px] text-[#64748B]">
                Your assistant follows these rules every time it checks{" "}
                <strong className="font-medium text-[#171717]">{orgName}</strong>{" "}
                — and never crosses your red lines.
              </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              {/* Your Rules Card */}
              <div className="rounded-[10px] border border-[#DCE3ED] bg-[#F6F8FB]/60 p-4">
                <label
                  htmlFor="onboard-rules"
                  className="flex items-center gap-1.5 text-[13px] font-semibold text-[#171717]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#147A4B]" />
                  Your Rules
                </label>
                <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                  One rule per line — what should always be checked?
                </p>
                <textarea
                  id="onboard-rules"
                  rows={5}
                  value={rulesText}
                  onChange={(e) => setRulesText(e.target.value)}
                  className="mt-2.5 w-full rounded-[8px] border border-[#DCE3ED] bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-[#171717] focus:border-[#94A3B8] focus:outline-none"
                />
              </div>

              {/* Red Lines Card */}
              <div className="rounded-[10px] border border-[#FCA5A5]/70 bg-[#FEECEC]/40 p-4">
                <label
                  htmlFor="onboard-redlines"
                  className="flex items-center gap-1.5 text-[13px] font-semibold text-[#B91C1C]"
                >
                  <ShieldBan className="h-4 w-4 text-[#B91C1C]" />
                  Red Lines — Never Do
                </label>
                <p className="mt-0.5 text-[11.5px] text-[#7F1D1D]/80">
                  One red line per line — hard boundaries to enforce.
                </p>
                <textarea
                  id="onboard-redlines"
                  rows={5}
                  value={redLinesText}
                  onChange={(e) => setRedLinesText(e.target.value)}
                  className="mt-2.5 w-full rounded-[8px] border border-[#FCA5A5]/70 bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-[#171717] focus:border-[#FCA5A5] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#E6ECF4] pt-4">
              <button
                type="button"
                onClick={() => setSlide(2)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-4 py-2 text-[13px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
              >
                Create Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      )}

      {/* SLIDE 4 — Auto-Sync & Approve */}
      {slide === 4 && activeWorkspace && (
        <div
          key="slide-4"
          className="animate-slide-fade rounded-xl border border-[#DCE3ED] bg-white p-6 space-y-5"
        >
          {!draftItem ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              {isSyncing ? (
                <>
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EDF1F7] text-[#171717]">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                  <h2 className="mt-4 font-serif text-[21px] font-medium tracking-[-0.02em] text-[#171717]">
                    Syncing your connected apps &amp; preparing your first
                    draft…
                  </h2>
                  <p className="mt-1.5 max-w-md text-[13px] text-[#64748B]">
                    Checking{" "}
                    <strong className="font-medium text-[#171717]">
                      {activeWorkspace.connectedTools.join(", ")}
                    </strong>{" "}
                    strictly inside {activeWorkspace.org} (
                    {activeWorkspace.accountIdentity}).
                  </p>
                </>
              ) : (
                <>
                  <p className="text-[13.5px] font-medium text-[#B91C1C]">
                    {errorMsg || "Sync paused before finishing."}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void runInitialSyncForWorkspace(
                        activeWorkspace,
                        createdWorkspaces
                      )
                    }
                    className="mt-4 inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
                  >
                    Retry Sync
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="animate-slide-fade space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1ECFD] px-2.5 py-0.5 text-[12px] font-medium text-[#6B3FC2]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Draft Ready for Your Click
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[11.5px] font-medium text-[#147A4B]">
                    <ShieldCheck className="h-3 w-3" />
                    Kept Separate · {activeWorkspace.accountIdentity}
                  </span>
                </div>
                <h2 className="mt-2.5 font-serif text-[22px] font-medium tracking-[-0.02em] text-[#171717]">
                  {draftItem.title}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                  Nothing leaves PolyWork until you click Approve &amp; Send.
                </p>
              </div>

              <div className="rounded-[10px] border border-[#E6ECF4] bg-[#F6F8FB] p-3.5 text-[12.5px]">
                <p className="font-semibold text-[#334155]">
                  Why Your Assistant Wrote This
                </p>
                <ul className="mt-1.5 space-y-1 text-[#475569]">
                  {draftItem.reasoning.sopApplied.map((rule, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#147A4B]" />
                      <span>{cleanPlainEnglish(rule)}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#334155]">
                  Review &amp; Edit Before Sending
                </label>
                <textarea
                  rows={5}
                  value={draftText}
                  disabled={Boolean(receipt) || isSending}
                  onChange={(e) => setDraftText(e.target.value)}
                  className="mt-1.5 w-full rounded-[10px] border border-[#DCE3ED] bg-white px-3.5 py-3 text-[13.5px] leading-relaxed text-[#171717] focus:border-[#94A3B8] focus:outline-none disabled:bg-[#F6F8FB]"
                />
              </div>

              {errorMsg && (
                <p className="rounded-[8px] bg-[#FEECEC] px-3.5 py-2 text-[12px] text-[#B91C1C]">
                  {errorMsg}
                </p>
              )}

              {receipt ? (
                <div className="animate-slide-fade space-y-4">
                  <div className="rounded-[10px] bg-[#E6F6EE] p-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#147A4B]" />
                      <div>
                        <p className="text-[13px] font-semibold text-[#147A4B]">
                          Send Receipt
                        </p>
                        <p className="mt-1 text-[12.5px] leading-relaxed text-[#14532D]">
                          {receipt.summary}
                        </p>
                        <p className="mt-1.5 text-[11.5px] text-[#166534]">
                          Privacy Shield Passed · Sent from{" "}
                          {receipt.accountUsed}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6ECF4] pt-4">
                    <button
                      type="button"
                      onClick={handleAddAnotherJob}
                      className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-4 py-2 text-[13px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Another Job
                    </button>

                    <button
                      type="button"
                      onClick={onSwitchToDemo}
                      className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#171717] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
                    >
                      Open Work Desk
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-end border-t border-[#E6ECF4] pt-4">
                  <button
                    type="button"
                    onClick={handleApproveFirstDraft}
                    disabled={isSending || !draftText.trim()}
                    className="inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:opacity-50"
                  >
                    {isSending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Checking Privacy &amp; Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Approve &amp; Send
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
