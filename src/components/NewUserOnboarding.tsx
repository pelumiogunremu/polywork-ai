"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Plus,
  ShieldBan,
  ShieldCheck,
} from "lucide-react";
import {
  AccentColor,
  ActivityStep,
  ReviewItem,
  WorkMode,
  Workspace,
  WorkspaceConnectors,
} from "@/types/polywork";
import { AppBrandLogo } from "./AppLogos";
import { createFrontendStep } from "./ui-helpers";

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
  liveNow?: boolean;
}

const APP_CATALOG: Record<string, IntegrationApp> = {
  Slack: {
    name: "Slack",
    description: "Read team updates & threads",
    protocol: "OAuth",
  },
  Linear: {
    name: "Linear",
    description: "Pull sprint tickets & status",
    protocol: "OAuth",
  },
  "Work Email": {
    name: "Work Email",
    description: "Send & verify job emails",
    protocol: "OAuth",
  },
  Calendar: {
    name: "Calendar",
    description: "Guard calls & check deadlines",
    protocol: "OAuth",
  },
  "Google Sheets": {
    name: "Google Sheets",
    description: "Sync trackers & weekly numbers",
    protocol: "Zapier",
  },
  WhatsApp: {
    name: "WhatsApp",
    description: "Review client messages safely",
    protocol: "MCP",
  },
  Buffer: {
    name: "Buffer",
    description: "Audit scheduled posts & dates",
    protocol: "Zapier",
  },
  Figma: {
    name: "Figma",
    description: "Check design handoffs & specs",
    protocol: "MCP",
  },
  "Google Classroom": {
    name: "Google Classroom",
    description: "Grade labs & check uploads",
    protocol: "OAuth",
  },
};

const LIVE_NOW_APPS: IntegrationApp[] = [
  {
    name: "GitHub",
    description: "Pull real commits & open issues",
    protocol: "MCP",
    liveNow: true,
  },
  {
    name: "Zapier MCP",
    description: "Connect 7,000+ apps via MCP",
    protocol: "MCP",
    liveNow: true,
  },
  {
    name: "Slack / Webhook",
    description: "Deliver approved drafts live",
    protocol: "Zapier",
    liveNow: true,
  },
];

function getTailoredRoleApps(
  workMode: WorkMode,
  roleName: string,
  orgName: string
): IntegrationApp[] {
  const combined = `${roleName} ${orgName}`.toLowerCase();
  let names: string[];

  if (
    /teach|instruct|cohort|academy|student|faculty|curriculum|tutor/.test(
      combined
    )
  ) {
    names = ["Google Classroom", "Google Sheets", "Work Email", "Calendar"];
  } else if (
    /market|growth|media|content|social|brand|campaign|crm/.test(combined)
  ) {
    names = ["Buffer", "Google Sheets", "Work Email", "Calendar"];
  } else if (
    /design|figma|freelance|client|studio|product|frontend|build|dev/.test(
      combined
    )
  ) {
    names = ["Figma", "WhatsApp", "Work Email", "Linear"];
  } else if (workMode === "Execute") {
    names = ["Figma", "WhatsApp", "Work Email", "Linear"];
  } else if (workMode === "Hybrid") {
    names = ["Google Classroom", "Google Sheets", "Work Email", "Calendar"];
  } else {
    names = ["Slack", "Linear", "Work Email", "Calendar"];
  }

  return names.map((n) => APP_CATALOG[n]).filter(Boolean);
}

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
  },
};

const ACCENT_ROTATION: AccentColor[] = ["blue", "emerald", "amber", "violet"];

export function NewUserOnboarding({
  initialStep: _initialStep = 1,
  onLogSteps,
  onWorkspaceCreated,
  onSwitchToDemo: _onSwitchToDemo,
}: NewUserOnboardingProps) {
  void _initialStep;
  void _onSwitchToDemo;

  const [slide, setSlide] = useState<1 | 2 | 3>(1);

  // Slide 1 — Job Info
  const [workMode, setWorkMode] = useState<WorkMode>("Manage");
  const [orgName, setOrgName] = useState(MODE_PRESETS.Manage.defaultOrg);
  const [roleName, setRoleName] = useState(MODE_PRESETS.Manage.defaultRole);
  const [workEmail, setWorkEmail] = useState(MODE_PRESETS.Manage.defaultEmail);

  // Slide 2 — Connect Apps + Custom Apps / Live URLs
  const [selectedApps, setSelectedApps] = useState<string[]>(
    MODE_PRESETS.Manage.defaultApps
  );
  const [customApps, setCustomApps] = useState<IntegrationApp[]>([]);
  const [customAppInput, setCustomAppInput] = useState("");
  const [connectors, setConnectors] = useState<WorkspaceConnectors>({});

  // Slide 3 — Responsibilities (Optional) + Set Rules
  const [workflowNote, setWorkflowNote] = useState("");
  const [rulesText, setRulesText] = useState(MODE_PRESETS.Manage.rules);
  const [redLinesText, setRedLinesText] = useState(
    MODE_PRESETS.Manage.redLines
  );

  const tailoredRoleApps = getTailoredRoleApps(workMode, roleName, orgName);
  const allIntegrationApps = [
    ...LIVE_NOW_APPS,
    ...tailoredRoleApps,
    ...customApps.filter(
      (c) =>
        !LIVE_NOW_APPS.some((l) => l.name.toLowerCase() === c.name.toLowerCase()) &&
        !tailoredRoleApps.some((r) => r.name.toLowerCase() === c.name.toLowerCase())
    ),
  ];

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

    const isUrl = /^https?:\/\//i.test(clean);
    const isZapierMcp = isUrl && /mcp\.zapier\.com|\/mcp\b/i.test(clean);
    const isWebhook = isUrl && !isZapierMcp;

    let displayName = clean;
    let description = "Connected via Zapier / MCP";
    let protocol: IntegrationApp["protocol"] = "Zapier / MCP";

    if (isZapierMcp) {
      displayName = "Zapier MCP";
      description = "Live MCP server (7,000+ apps)";
      protocol = "MCP";
      setConnectors((prev) => ({ ...prev, zapierMcpUrl: clean }));
    } else if (isWebhook) {
      displayName = /slack\.com/i.test(clean)
        ? "Slack Webhook"
        : "Outbound Webhook";
      description = "Live delivery on Approve & Send";
      protocol = "Zapier";
      setConnectors((prev) => ({ ...prev, webhookUrl: clean }));
    }

    const alreadyListed = allIntegrationApps.some(
      (a) => a.name.toLowerCase() === displayName.toLowerCase()
    );

    if (!alreadyListed) {
      setCustomApps((prev) => [
        ...prev,
        {
          name: displayName,
          description,
          protocol,
        },
      ]);
    }

    setSelectedApps((prev) =>
      prev.some((a) => a.toLowerCase() === displayName.toLowerCase())
        ? prev
        : [...prev, displayName]
    );
    setCustomAppInput("");

    onLogSteps([
      createFrontendStep(
        isUrl ? "LOCK" : "READ",
        isUrl ? `LOCK · ${displayName} Linked` : `READ · ${displayName} Connected`,
        isZapierMcp
          ? `Linked live Zapier MCP Server URL strictly to ${orgName || "this job"}. Verifying tools…`
          : isWebhook
            ? `Saved live outbound webhook strictly for ${orgName || "this job"}.`
            : `Linked custom app ${displayName} (Zapier / MCP) strictly to ${orgName || "this job"}.`
      ),
    ]);

    if (isZapierMcp) {
      void (async () => {
        try {
          const res = await fetch("/api/integrations/live", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              provider: "zapier_mcp",
              zapierMcpUrl: clean,
              workspace: {
                id: "onboarding_preview",
                name: roleName.trim() || "Workspace",
                org: orgName.trim() || "This Job",
                role: roleName.trim() || "Member",
                workMode,
                accountIdentity: workEmail.trim() || "user@workspace.example",
                accent: "blue",
                monthlyValue: "$800 / mo",
                routineCadence: "Daily",
                mandate: { outcomeX: "Delivery", measuredByY: "100%" },
                people: { reportsTo: "Lead", collaboratesWith: [] },
                connectedTools: ["Zapier MCP"],
                gates: [],
                sopRules: [],
                neverDoRules: [],
                learnedPatterns: [],
                routines: [],
                sampleInput: "",
                agentPersona: "",
              },
            }),
          });
          const data = await res.json();
          if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
            onLogSteps(data.activitySteps);
          } else if (!res.ok) {
            onLogSteps([
              createFrontendStep(
                "BLOCKED",
                "BLOCKED · Zapier MCP Check",
                data.error || "Could not verify Zapier MCP URL — saved for retry."
              ),
            ]);
          }
        } catch {
          // Non-blocking verification
        }
      })();
    }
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

  const handleSkipApps = () => {
    onLogSteps([
      createFrontendStep(
        "READ",
        "READ · Skipped App Setup",
        `Skipped connecting apps for ${orgName.trim() || "this job"} — you can connect any app later from the Command Bar.`
      ),
    ]);
    setSlide(3);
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
    const cleanWorkflow = workflowNote.trim();

    const newWs: Workspace = {
      id: `job_${Date.now()}`,
      name: cleanRole,
      org: cleanOrg,
      role: cleanRole,
      workMode,
      accountIdentity: cleanEmail,
      accent: ACCENT_ROTATION[Math.floor(Math.random() * ACCENT_ROTATION.length)],
      monthlyValue: "$1,000 / mo",
      routineCadence: "On Demand",
      mandate: {
        outcomeX: cleanWorkflow
          ? cleanWorkflow
          : `Keep ${cleanOrg} running smoothly with zero missed details.`,
        measuredByY: "Verified updates & zero cross-job mix-ups",
      },
      people: {
        reportsTo: `${cleanOrg} Lead`,
        collaboratesWith: ["Core Team"],
      },
      connectedTools: apps,
      connectors:
        connectors.zapierMcpUrl || connectors.webhookUrl
          ? connectors
          : undefined,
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
      routines: [],
      sampleInput: "",
      agentPersona: cleanWorkflow
        ? `Helpful, careful ${cleanRole} assistant for ${cleanOrg}. Core responsibilities: ${cleanWorkflow}`
        : `Helpful, careful ${cleanRole} assistant for ${cleanOrg}.`,
    };

    onLogSteps([
      createFrontendStep(
        "LOCK",
        "LOCK · Privacy Shield",
        `Created private desk for ${newWs.org} (${newWs.accountIdentity}) with ${apps.length} connected app${apps.length === 1 ? "" : "s"} and ${newWs.sopRules.length} rules.`
      ),
    ]);

    onWorkspaceCreated(newWs, undefined);
  };

  const progressSteps = [
    { num: 1 as const, label: "Job Info" },
    { num: 2 as const, label: "Connect Apps" },
    { num: 3 as const, label: "Set Rules" },
  ];

  return (
    <div className="space-y-6">
      {/* Crisp 3-Step Progress Bar */}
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
                        {app.liveNow ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E6F6EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#147A4B]">
                            <span className="h-1 w-1 rounded-full bg-[#147A4B]" />
                            Live
                          </span>
                        ) : (
                          <span className="shrink-0 rounded bg-[#EDF1F7] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                            {app.protocol}
                          </span>
                        )}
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
                  Using another app (Notion, Attio, Paystack) or a live URL?
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Paste an app name, Zapier MCP URL (https://mcp.zapier.com/...),
                  or Slack/Zapier Webhook URL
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
                  placeholder="App name or https://..."
                  className="w-full rounded-[8px] border border-[#DCE3ED] bg-white px-3 py-1.5 text-[12.5px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#94A3B8] focus:outline-none sm:w-52"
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6ECF4] pt-4">
            <button
              type="button"
              onClick={() => setSlide(1)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-4 py-2 text-[13px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSkipApps}
                className="rounded-[8px] px-3 py-2 text-[13px] font-medium text-[#64748B] transition hover:bg-[#EDF1F7] hover:text-[#171717]"
              >
                Skip for now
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
        </div>
      )}

      {/* SLIDE 3 — Set Rules (Optional Workflow Context + Rules & Red Lines) */}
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
                Your assistant follows these rules every time you work on{" "}
                <strong className="font-medium text-[#171717]">{orgName}</strong>{" "}
                — and never crosses your red lines.
              </p>
            </div>

            {/* Optional Responsibilities / Workflow Context */}
            <div className="rounded-[10px] border border-[#DCE3ED] bg-[#F6F8FB]/60 p-4">
              <label
                htmlFor="onboard-workflow"
                className="block text-[13px] font-semibold text-[#171717]"
              >
                What do you usually do here?{" "}
                <span className="font-normal text-[#64748B]">
                  (Optional — paste your responsibilities or workflow)
                </span>
              </label>
              <textarea
                id="onboard-workflow"
                rows={2}
                value={workflowNote}
                onChange={(e) => setWorkflowNote(e.target.value)}
                placeholder={`e.g. Weekly sprint check-ins, reviewing pull requests, and sending Friday summaries to the ${orgName} founder...`}
                className="mt-2 w-full rounded-[8px] border border-[#DCE3ED] bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-[#171717] placeholder:text-[#94A3B8] focus:border-[#94A3B8] focus:outline-none"
              />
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
    </div>
  );
}
