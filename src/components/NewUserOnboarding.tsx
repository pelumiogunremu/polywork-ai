"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Mail,
  Play,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import {
  AccentColor,
  ActivityStep,
  ExecutionReceipt,
  ReviewItem,
  WorkMode,
  Workspace,
} from "@/types/polywork";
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

const APP_CHOICES = [
  "Work Email",
  "Slack",
  "Linear",
  "GitHub",
  "Calendar",
  "WhatsApp",
  "Google Sheets",
  "Buffer",
  "Figma",
  "Google Classroom",
];

const MODE_PRESETS: Record<
  WorkMode,
  {
    subtitle: string;
    defaultJobName: string;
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
    defaultJobName: "Operations Lead",
    defaultOrg: "Northstar Studio",
    defaultEmail: "ops@northstar.example",
    defaultApps: ["Slack", "Linear", "Work Email", "Calendar"],
    rules:
      "Always verify team 'Done' claims against live tickets before reporting.\nKeep leadership updates short, clear, and action-focused.",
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
    defaultJobName: "Freelance Product Builder",
    defaultOrg: "Independent Client Work",
    defaultEmail: "hello@myfreelance.example",
    defaultApps: ["GitHub", "Figma", "WhatsApp", "Work Email"],
    rules:
      "Compare every new client request against the signed scope before coding.\nGive clients 2 clear options (Phase 1 launch vs. Phase 2 add-on).",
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
    defaultJobName: "Part-Time Cohort Instructor",
    defaultOrg: "SkillBridge Academy",
    defaultEmail: "instructor@skillbridge.example",
    defaultApps: ["Google Classroom", "Work Email", "Google Sheets", "Calendar"],
    rules:
      "Grade work on real understanding, not just whether code runs.\nPrompt students to re-upload wrong files instead of giving an automatic 0.",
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
  initialStep = 1,
  onLogSteps,
  onWorkspaceCreated,
  onSwitchToDemo,
}: NewUserOnboardingProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(initialStep);

  const [userName, setUserName] = useState("Alex Morgan");
  const [userEmail, setUserEmail] = useState("alex@polywork.example");

  const [workMode, setWorkMode] = useState<WorkMode>("Manage");
  const [jobName, setJobName] = useState(MODE_PRESETS.Manage.defaultJobName);
  const [orgName, setOrgName] = useState(MODE_PRESETS.Manage.defaultOrg);
  const [workEmail, setWorkEmail] = useState(MODE_PRESETS.Manage.defaultEmail);
  const [selectedApps, setSelectedApps] = useState<string[]>(
    MODE_PRESETS.Manage.defaultApps
  );
  const [rulesText, setRulesText] = useState(MODE_PRESETS.Manage.rules);
  const [redLinesText, setRedLinesText] = useState(
    MODE_PRESETS.Manage.redLines
  );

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

  const applyModePreset = (mode: WorkMode) => {
    setWorkMode(mode);
    const preset = MODE_PRESETS[mode];
    setJobName(preset.defaultJobName);
    setOrgName(preset.defaultOrg);
    setWorkEmail(preset.defaultEmail);
    setSelectedApps(preset.defaultApps);
    setRulesText(preset.rules);
    setRedLinesText(preset.redLines);
  };

  const toggleApp = (app: string) => {
    setSelectedApps((prev) =>
      prev.includes(app) ? prev.filter((a) => a !== app) : [...prev, app]
    );
  };

  const handleContinueStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim() || !userEmail.trim()) return;
    onLogSteps([
      createFrontendStep(
        "READ",
        "READ · Welcome Signed In",
        `Signed in as ${userName.trim()} (${userEmail.trim()}). Ready to set up your first private job desk.`
      ),
    ]);
    setStep(2);
  };

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanJob = jobName.trim() || "My Job";
    const cleanOrg = orgName.trim() || cleanJob;
    const cleanEmail = workEmail.trim() || userEmail.trim();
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
      name: cleanJob,
      org: cleanOrg,
      role: cleanJob,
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
      learnedPatterns: [
        "Keep drafts concise, friendly, and easy to scan.",
      ],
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
      agentPersona: `Helpful, careful ${cleanJob} assistant for ${cleanOrg}.`,
    };

    setCreatedWorkspaces((prev) => [...prev, newWs]);
    setActiveWorkspace(newWs);
    setDraftItem(null);
    setReceipt(null);
    setErrorMsg(null);

    onLogSteps([
      createFrontendStep(
        "LOCK",
        "LOCK · Privacy Shield",
        `Created private desk for ${newWs.name} (${newWs.accountIdentity}) with ${apps.length} connected apps and ${newWs.sopRules.length} rules.`
      ),
    ]);

    setStep(3);
  };

  const handleRunFirstCheck = async () => {
    if (!activeWorkspace || isSyncing) return;
    const routine = activeWorkspace.routines[0];
    if (!routine) return;

    setIsSyncing(true);
    setErrorMsg(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        `READ · ${routine.name}`,
        `Running your first 1-click check for ${activeWorkspace.name} across ${activeWorkspace.connectedTools.join(", ")}.`
      ),
    ]);

    try {
      const siblingWorkspaces = getSiblingWorkspaces(
        createdWorkspaces,
        activeWorkspace.id
      );

      const res = await fetch("/api/routines/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace: activeWorkspace,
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
          data.error || "Could not run your first check. Please try again."
        );
        return;
      }

      const generated: ReviewItem = {
        id: `rev_onboard_${Date.now()}`,
        workspaceId: activeWorkspace.id,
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
          accountUsed: activeWorkspace.accountIdentity,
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
      onWorkspaceCreated(activeWorkspace, generated);
      setStep(4);
    } catch {
      setErrorMsg("Network issue while syncing. Please try again.");
    } finally {
      setIsSyncing(false);
    }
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
    setStep(2);
  };

  const stepsMeta = [
    { num: 1, label: "Sign In" },
    { num: 2, label: "Job Setup" },
    { num: 3, label: "1-Click Sync" },
    { num: 4, label: "Approve & Receipt" },
  ];

  return (
    <div className="space-y-6">
      {/* Calm Step Indicator */}
      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE3ED] bg-white px-4 py-3">
        {stepsMeta.map((s, idx) => {
          const isDone = step > s.num;
          const isCurrent = step === s.num;
          return (
            <React.Fragment key={s.num}>
              <div className="flex items-center gap-2">
                <span
                  className={`tabular-nums flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold ${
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
              {idx < stepsMeta.length - 1 && (
                <div className="h-px flex-1 bg-[#DCE3ED]" />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Screen 1: Welcome & Quick Sign-In */}
      {step === 1 && (
        <form
          onSubmit={handleContinueStep1}
          className="rounded-xl border border-[#DCE3ED] bg-white p-6 space-y-5"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[12px] font-medium text-[#147A4B]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Private by design
            </span>
            <h2 className="mt-3 font-serif text-[22px] font-medium tracking-[-0.02em] text-[#171717]">
              Welcome to PolyWork
            </h2>
            <p className="mt-1 text-[13.5px] text-[#64748B]">
              Set up your first job desk in under 60 seconds. Every job gets its
              own rules, apps, and Privacy Shield.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-semibold text-[#334155]">
                Your Name
              </label>
              <div className="relative mt-1.5">
                <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                <input
                  type="text"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full rounded-[8px] border border-[#DCE3ED] bg-white py-2 pl-9 pr-3 text-[13.5px] text-[#171717] focus:border-[#94A3B8] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#334155]">
                Your Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#94A3B8]" />
                <input
                  type="email"
                  required
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="w-full rounded-[8px] border border-[#DCE3ED] bg-white py-2 pl-9 pr-3 text-[13.5px] text-[#171717] focus:border-[#94A3B8] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onSwitchToDemo}
              className="text-[12.5px] font-medium text-[#64748B] transition hover:text-[#171717]"
            >
              Or explore the 4-job Work Desk first
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* Screen 2: Quick Job Setup */}
      {step === 2 && (
        <form
          onSubmit={handleCreateJob}
          className="rounded-xl border border-[#DCE3ED] bg-white p-6 space-y-5"
        >
          <div>
            <h2 className="font-serif text-[22px] font-medium tracking-[-0.02em] text-[#171717]">
              {createdWorkspaces.length === 0
                ? "Set Up Your First Job"
                : `Add Job #${createdWorkspaces.length + 1} (Kept Separate)`}
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Pick how you work in this role — we pre-fill smart starter rules
              that you can edit anytime.
            </p>
          </div>

          {/* Manage | Execute | Hybrid Selector */}
          <div>
            <label className="block text-[12px] font-semibold text-[#334155]">
              How do you work in this job?
            </label>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
              {(["Manage", "Execute", "Hybrid"] as WorkMode[]).map((mode) => {
                const active = workMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => applyModePreset(mode)}
                    className={`rounded-[10px] border p-3 text-left transition active:scale-[0.99] ${
                      active
                        ? "border-[#171717] bg-[#171717] text-white"
                        : "border-[#DCE3ED] bg-white text-[#171717] hover:bg-[#F6F8FB]"
                    }`}
                  >
                    <p className="text-[13px] font-semibold">{mode}</p>
                    <p
                      className={`mt-1 text-[11.5px] leading-snug ${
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

          {/* Job Name, Company, Work Email */}
          <div className="grid gap-3.5 sm:grid-cols-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#334155]">
                Job Name
              </label>
              <input
                type="text"
                required
                value={jobName}
                onChange={(e) => setJobName(e.target.value)}
                className="mt-1.5 w-full rounded-[8px] border border-[#DCE3ED] bg-white px-3 py-2 text-[13.5px] text-[#171717] focus:border-[#94A3B8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#334155]">
                Company / Client
              </label>
              <input
                type="text"
                required
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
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
                className="mt-1.5 w-full rounded-[8px] border border-[#DCE3ED] bg-white px-3 py-2 text-[13.5px] text-[#171717] focus:border-[#94A3B8] focus:outline-none"
              />
            </div>
          </div>

          {/* Clickable Connected Apps Chips */}
          <div>
            <label className="block text-[12px] font-semibold text-[#334155]">
              Connected Apps for This Job
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {APP_CHOICES.map((app) => {
                const selected = selectedApps.includes(app);
                return (
                  <button
                    key={app}
                    type="button"
                    onClick={() => toggleApp(app)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[12px] font-medium transition active:scale-[0.98] ${
                      selected
                        ? "bg-[#171717] text-white"
                        : "bg-[#E3E9F2] text-[#334155] hover:bg-[#DCE3ED]"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                    {app}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pre-filled Editable Rules & Red Lines */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12px] font-semibold text-[#334155]">
                Your Rules (1 per line)
              </label>
              <textarea
                rows={3}
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                className="mt-1.5 w-full rounded-[10px] border border-[#DCE3ED] bg-[#F6F8FB]/60 px-3 py-2 text-[12.5px] leading-relaxed text-[#171717] focus:border-[#94A3B8] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[#B91C1C]">
                Red Lines — Never Do (1 per line)
              </label>
              <textarea
                rows={3}
                value={redLinesText}
                onChange={(e) => setRedLinesText(e.target.value)}
                className="mt-1.5 w-full rounded-[10px] border border-[#FCA5A5]/70 bg-[#FEECEC]/40 px-3 py-2 text-[12.5px] leading-relaxed text-[#171717] focus:border-[#FCA5A5] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
            >
              Create Private Job Desk
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}

      {/* Screen 3: First 1-Click Routine Sync */}
      {step === 3 && activeWorkspace && (
        <div className="rounded-xl border border-[#DCE3ED] bg-white p-6 space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[12px] font-medium text-[#147A4B]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Kept Separate · {activeWorkspace.accountIdentity}
            </span>
            <h2 className="mt-2.5 font-serif text-[22px] font-medium tracking-[-0.02em] text-[#171717]">
              Ready for Your First 1-Click Check
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              No copy-pasting needed. Your assistant will read updates from your
              connected {activeWorkspace.name} apps and prepare your first
              draft.
            </p>
          </div>

          <div className="rounded-[10px] border border-[#E6ECF4] bg-[#F6F8FB] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[14px] font-semibold text-[#171717]">
                {activeWorkspace.routines[0]?.name}
              </p>
              <span className="rounded-md border border-[#DCE3ED] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#475569]">
                {activeWorkspace.workMode} Mode
              </span>
            </div>
            <p className="text-[12.5px] text-[#475569]">
              {activeWorkspace.routines[0]?.description}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {activeWorkspace.connectedTools.map((tool) => (
                <span
                  key={tool}
                  className="rounded-md border border-[#DCE3ED] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#334155]"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-[8px] bg-[#FEECEC] px-3.5 py-2 text-[12px] text-[#B91C1C]">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleRunFirstCheck}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-5 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:opacity-50"
            >
              {isSyncing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking Connected Apps...
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Run First Check
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Screen 4: Approve & Send + First Receipt */}
      {step === 4 && activeWorkspace && draftItem && (
        <div className="rounded-xl border border-[#DCE3ED] bg-white p-6 space-y-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1ECFD] px-2.5 py-0.5 text-[12px] font-medium text-[#6B3FC2]">
              <Sparkles className="h-3.5 w-3.5" />
              Draft Ready for Your Click
            </span>
            <h2 className="mt-2 font-serif text-[22px] font-medium tracking-[-0.02em] text-[#171717]">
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
            <div className="space-y-4">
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
                      Privacy Shield Passed · Sent from {receipt.accountUsed}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
                  Open 4-Job Work Desk
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end">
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
  );
}
