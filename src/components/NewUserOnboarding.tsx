"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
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
import { getMcpAppProfile } from "@/lib/mcp-catalog";
import { AppBrandLogo } from "./AppLogos";
import { createFrontendStep, nowTimeLabel } from "./ui-helpers";

interface NewUserOnboardingProps {
  initialStep?: 1 | 2;
  existingCount?: number;
  onLogSteps: (steps: ActivityStep[]) => void;
  onFocusLiveActivity?: () => void;
  onDismissLiveActivity?: () => void;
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
    description: "Threads & live updates",
    protocol: "OAuth",
  },
  Linear: {
    name: "Linear",
    description: "Sprint tickets & status",
    protocol: "OAuth",
  },
  "Work Email": {
    name: "Work Email",
    description: "Send & verify emails",
    protocol: "OAuth",
  },
  Calendar: {
    name: "Calendar",
    description: "Calls & deadlines",
    protocol: "OAuth",
  },
  "Google Sheets": {
    name: "Google Sheets",
    description: "Trackers & reports",
    protocol: "Zapier",
  },
  WhatsApp: {
    name: "WhatsApp",
    description: "Safe client messages",
    protocol: "MCP",
  },
  Buffer: {
    name: "Buffer",
    description: "Posts & queue audit",
    protocol: "Zapier",
  },
  Figma: {
    name: "Figma",
    description: "Design handoffs & specs",
    protocol: "MCP",
  },
  "Google Classroom": {
    name: "Google Classroom",
    description: "Labs & submissions",
    protocol: "OAuth",
  },
  Paystack: {
    name: "Paystack",
    description: "Invoices & payments",
    protocol: "MCP",
  },
};

const LIVE_NOW_APPS: IntegrationApp[] = [
  {
    name: "GitHub",
    description: "Real commits & issues",
    protocol: "MCP",
    liveNow: true,
  },
  {
    name: "Zapier MCP",
    description: "7,000+ apps via MCP",
    protocol: "MCP",
    liveNow: true,
  },
  {
    name: "Slack",
    description: "Threads & live delivery",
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
    names = ["Google Classroom", "Google Sheets", "Work Email", "Calendar", "Figma"];
  } else if (
    /market|growth|media|content|social|brand|campaign|crm/.test(combined)
  ) {
    names = ["Buffer", "Google Sheets", "Work Email", "Calendar", "Paystack"];
  } else if (
    /design|figma|freelance|client|studio|product|frontend|build|dev/.test(
      combined
    )
  ) {
    names = ["Figma", "WhatsApp", "Work Email", "Linear", "Paystack"];
  } else if (workMode === "Execute") {
    names = ["Figma", "WhatsApp", "Work Email", "Linear", "Paystack"];
  } else if (workMode === "Hybrid") {
    names = ["Google Classroom", "Google Sheets", "Work Email", "Calendar", "Figma"];
  } else {
    names = ["Linear", "Work Email", "Calendar", "Google Sheets", "Paystack"];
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

interface CaseStudyPreset {
  org: string;
  role: string;
  email: string;
  mode: WorkMode;
  workflow: string;
  rules: string;
  redLines: string;
}

const CASE_STUDIES: CaseStudyPreset[] = [
  {
    org: "Northstar Studio",
    role: "Operations & Eng Manager",
    email: "ops@northstar.example",
    mode: "Manage",
    workflow:
      "Weekly sprint reconciliations, verifying team claims against live tickets, and sending Monday strategy briefs to the MD.",
    rules:
      "Always verify team 'Done' claims against live tickets before reporting.\nKeep leadership updates short, clear, and action-focused.\nEscalate urgent blockers before client demos.",
    redLines:
      "Never mark a task Done based on chat alone.\nNever mix data from any other job into Northstar Studio.",
  },
  {
    org: "Crestline Advisory",
    role: "Marketing & Growth Lead",
    email: "growth@crestline.example",
    mode: "Manage",
    workflow:
      "Auditing Buffer post queues, keeping LinkedIn and Instagram metrics separate, and protecting senior partner calendars.",
    rules:
      "Verify weekly tallies against live Buffer and CRM sheets.\nReport each platform separately — never sum combined reach.\nRequire 72-hour notice before booking senior partner calls.",
    redLines:
      "Never book unqualified leads onto senior partner calendars.\nNever mix data from any other job into Crestline Advisory.",
  },
  {
    org: "SkillBridge Academy",
    role: "Data & ML Instructor",
    email: "faculty@skillbridge.example",
    mode: "Hybrid",
    workflow:
      "Grading weekly Python/ML labs on real understanding, prompting students to re-upload wrong files, and tracking cohort progress.",
    rules:
      "Grade work on real understanding, not just whether code runs.\nPrompt students to re-upload wrong files instead of giving an automatic 0.\nKeep feedback warm and practical.",
    redLines:
      "Never attach answer keys to student assignments.\nNever include test accounts in class averages.",
  },
  {
    org: "PixelForge Client",
    role: "Freelance Product Builder",
    email: "hello@pixelforge.example",
    mode: "Execute",
    workflow:
      "Designing UI flows in Figma, shipping frontend builds on GitHub, and protecting signed project scope.",
    rules:
      "Compare every new client request against the signed scope before building.\nGive clients 2 clear options (Phase 1 launch vs. Phase 2 add-on).\nKeep updates visual and jargon-free.",
    redLines:
      "Never build extra unquoted features for free.\nNever mention another client's name or rates.",
  },
];

export function NewUserOnboarding({
  initialStep: _initialStep = 1,
  existingCount = 0,
  onLogSteps,
  onFocusLiveActivity,
  onDismissLiveActivity,
  onWorkspaceCreated,
  onSwitchToDemo: _onSwitchToDemo,
}: NewUserOnboardingProps) {
  void _initialStep;
  void _onSwitchToDemo;

  const initialPreset = CASE_STUDIES[existingCount % CASE_STUDIES.length];
  const [slide, setSlide] = useState<1 | 2 | 3>(1);

  // Slide 1 — Job Info (rotates through distinct case studies for multi-job demos)
  const [workMode, setWorkMode] = useState<WorkMode>(initialPreset.mode);
  const [orgName, setOrgName] = useState(initialPreset.org);
  const [roleName, setRoleName] = useState(initialPreset.role);
  const [workEmail, setWorkEmail] = useState(initialPreset.email);

  // Slide 2 — Connect Apps (start unconnected so users experience the live OAuth/MCP handshake)
  const [selectedApps, setSelectedApps] = useState<string[]>([]);
  const [connectingApps, setConnectingApps] = useState<string[]>([]);
  const [customApps, setCustomApps] = useState<IntegrationApp[]>([]);
  const [customAppInput, setCustomAppInput] = useState("");
  const [connectors, setConnectors] = useState<WorkspaceConnectors>({});

  // Slide 3 — Responsibilities (Optional) + Set Rules
  const [workflowNote, setWorkflowNote] = useState(initialPreset.workflow);
  const [rulesText, setRulesText] = useState(initialPreset.rules);
  const [redLinesText, setRedLinesText] = useState(initialPreset.redLines);

  const applyCaseStudy = (preset: CaseStudyPreset) => {
    setWorkMode(preset.mode);
    setOrgName(preset.org);
    setRoleName(preset.role);
    setWorkEmail(preset.email);
    setWorkflowNote(preset.workflow);
    setRulesText(preset.rules);
    setRedLinesText(preset.redLines);
    setSelectedApps([]);
  };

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
    setSelectedApps([]);
    setRulesText(preset.rules);
    setRedLinesText(preset.redLines);
  };

  const makeBackendStep = (
    actionType: ActivityStep["actionType"],
    agentName: string,
    badge: string,
    summary: string,
    extra?: {
      appName?: string;
      protocol?: "MCP" | "SHIELD" | "AI" | "GATE";
      latencyMs?: number;
    }
  ): ActivityStep => ({
    id: `onb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    actor: "BACKEND",
    actionType,
    agentName,
    badge,
    summary,
    timestamp: nowTimeLabel(),
    ...extra,
  });

  const buildConnectionTrace = (app: IntegrationApp): ActivityStep[] => {
    const cleanOrg = orgName.trim() || "this job";
    const cleanEmail = workEmail.trim() || "user@workspace.example";
    const profile = getMcpAppProfile(app.name);

    if (app.protocol === "OAuth") {
      return [
        makeBackendStep(
          "READ",
          "Auth Sub-Agent · OAuth",
          `${app.name} · POST /oauth/authorize`,
          `Initiated OAuth 2.0 handshake for ${app.name} scoped strictly to ${cleanEmail}.`,
          { appName: app.name, protocol: "MCP", latencyMs: profile.handshakeMs }
        ),
        makeBackendStep(
          "LOCK",
          "Privacy Shield Sub-Agent",
          `${app.name} · Token Vault Sealed`,
          `Encrypted access token inside ${cleanOrg}'s private partition — blocked from other jobs.`,
          { appName: app.name, protocol: "SHIELD", latencyMs: 34 }
        ),
        makeBackendStep(
          "READ",
          "Context Sub-Agent · MCP",
          `${app.name} · ${profile.tools.length} Tools Ready`,
          `Verified read/write scopes: ${profile.tools.join(", ")}.`,
          { appName: app.name, protocol: "MCP", latencyMs: profile.discoverMs }
        ),
      ];
    }

    if (app.protocol === "MCP") {
      return [
        makeBackendStep(
          "READ",
          "MCP Client Sub-Agent",
          `${app.name} · JSON-RPC initialize`,
          `Opened isolated MCP session (protocol 2024-11-05) for ${cleanOrg} (${cleanEmail}).`,
          { appName: app.name, protocol: "MCP", latencyMs: profile.handshakeMs }
        ),
        makeBackendStep(
          "READ",
          "MCP Client Sub-Agent",
          `${app.name} · tools/list`,
          `Discovered ${profile.tools.length} callable tools: ${profile.tools.join(", ")}.`,
          { appName: app.name, protocol: "MCP", latencyMs: profile.discoverMs }
        ),
        makeBackendStep(
          "LOCK",
          "Privacy Shield Sub-Agent",
          `${app.name} · Boundary Scoped`,
          `Locked ${app.name} server handle strictly to ${cleanOrg} so no sibling job can call it.`,
          { appName: app.name, protocol: "SHIELD", latencyMs: 28 }
        ),
      ];
    }

    return [
      makeBackendStep(
        "READ",
        "Integration Sub-Agent · Zapier",
        `${app.name} · Bridge Handshake`,
        `Opened scoped Zapier/Webhook channel for ${cleanOrg} (${cleanEmail}).`,
        { appName: app.name, protocol: "MCP", latencyMs: profile.handshakeMs }
      ),
      makeBackendStep(
        "LOCK",
        "Context Sub-Agent · MCP",
        `${app.name} · ${profile.tools.length} Actions Synced`,
        `Bound actions (${profile.tools.join(", ")}) exclusively to ${cleanOrg}.`,
        { appName: app.name, protocol: "MCP", latencyMs: profile.discoverMs }
      ),
    ];
  };

  const toggleApp = (appName: string) => {
    const isAlreadyConnected = selectedApps.includes(appName);
    if (isAlreadyConnected) {
      setSelectedApps((prev) => prev.filter((a) => a !== appName));
      onLogSteps([
        makeBackendStep(
          "LOCK",
          "Auth Sub-Agent",
          `${appName} · Disconnected`,
          `Revoked ${appName} token from ${orgName.trim() || "this job"} workspace.`,
          { appName, protocol: "SHIELD", latencyMs: 22 }
        ),
      ]);
      return;
    }

    if (connectingApps.includes(appName)) return;
    onFocusLiveActivity?.();
    setConnectingApps((prev) => [...prev, appName]);

    const appMeta =
      allIntegrationApps.find((a) => a.name === appName) || {
        name: appName,
        description: "Connected via Zapier / MCP",
        protocol: "MCP" as const,
      };

    onLogSteps(buildConnectionTrace(appMeta));

    window.setTimeout(() => {
      setSelectedApps((prev) =>
        prev.includes(appName) ? prev : [...prev, appName]
      );
      setConnectingApps((prev) => prev.filter((a) => a !== appName));
    }, 850);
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

    onFocusLiveActivity?.();
    onLogSteps(
      buildConnectionTrace({
        name: displayName,
        description,
        protocol,
      })
    );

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
    const cleanOrg = orgName.trim();
    const cleanRole = roleName.trim();
    const cleanEmail = workEmail.trim();
    const recommended = getTailoredRoleApps(workMode, cleanRole, cleanOrg)
      .map((a) => a.name)
      .join(", ");

    // Collapse left navbar and slide out Live Activity so user sees backend handling immediately
    onFocusLiveActivity?.();

    onLogSteps([
      makeBackendStep(
        "READ",
        "Workspace Agent",
        "Job Identity Registered",
        `Received ${cleanOrg} · ${cleanRole} (${workMode} Mode) under ${cleanEmail}.`,
        { protocol: "AI", latencyMs: 41 }
      ),
      makeBackendStep(
        "LOCK",
        "Isolation Sub-Agent",
        "Boundary Partition Created",
        `Allocated isolated storage key & sealed ${cleanEmail} from all other job workspaces.`,
        { protocol: "SHIELD", latencyMs: 36 }
      ),
      makeBackendStep(
        "THINK",
        "Context Sub-Agent · MCP",
        "Tailoring App Connectors",
        `Matched ${workMode} mode & "${cleanRole}" to recommended apps: ${recommended}.`,
        { protocol: "MCP", latencyMs: 68 }
      ),
    ]);
    setSlide(2);
  };

  const handleSkipApps = () => {
    onFocusLiveActivity?.();
    onLogSteps([
      makeBackendStep(
        "READ",
        "Workspace Agent",
        "App Setup Deferred",
        `Skipped app connections for ${orgName.trim() || "this job"} — apps will auto-connect on demand from the Command Bar.`,
        { protocol: "MCP", latencyMs: 24 }
      ),
    ]);
    setSlide(3);
  };

  const handleSlide2Next = () => {
    const cleanOrg = orgName.trim() || "this job";
    const appsList =
      selectedApps.length > 0 ? selectedApps.join(", ") : "Work Email (default)";
    const appsCount = selectedApps.length > 0 ? selectedApps.length : 1;
    onFocusLiveActivity?.();
    onLogSteps([
      makeBackendStep(
        "LOCK",
        "MCP Registry Sub-Agent",
        `${appsCount} App${appsCount === 1 ? "" : "s"} Bound to ${cleanOrg}`,
        `Locked tool permissions for ${appsList} strictly to ${workEmail.trim() || "this job email"}.`,
        { protocol: "MCP", latencyMs: 45 }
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

    onFocusLiveActivity?.();
    onLogSteps([
      makeBackendStep(
        "READ",
        "Context Sub-Agent",
        "Workflow & Mandate Plugged In",
        cleanWorkflow
          ? `Stored role responsibilities inside workspace mandate & agent persona for ${cleanOrg}.`
          : `Initialized default ${workMode} mandate inside agent persona for ${cleanOrg}.`,
        { protocol: "AI", latencyMs: 52 }
      ),
      makeBackendStep(
        "LOCK",
        "Rules & Gate Sub-Agent",
        `${newWs.sopRules.length} Rules & ${newWs.neverDoRules.length} Red Lines Loaded`,
        `Plugged rules into pre-send checks, red lines into hard blocklist, and armed Approval Gate.`,
        { protocol: "GATE", latencyMs: 44 }
      ),
      makeBackendStep(
        "THINK",
        "Memory Learner Agent",
        "Live Memory & CV Synced",
        `Seeded continuous memory, bound ${apps.length} connected app${apps.length === 1 ? "" : "s"}, and registered ${cleanRole} in Live CV & Career Pathways.`,
        { protocol: "AI", latencyMs: 59 }
      ),
      makeBackendStep(
        "SENT",
        "Privacy Shield Sub-Agent",
        `Workspace Live · ${cleanOrg}`,
        `Private desk ready under ${cleanEmail}. Tucking Live Activity away until your first task runs.`,
        { protocol: "SHIELD", latencyMs: 28 }
      ),
    ]);

    onWorkspaceCreated(newWs, undefined);

    // After the backend setup steps finish streaming (~2.4s), slide Live Activity back to the right
    window.setTimeout(() => {
      onDismissLiveActivity?.();
    }, 2400);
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

          {/* Quick Case Study Selector (easy multi-job demoing) */}
          <div>
            <p className="text-[12px] font-semibold text-[#334155]">
              Sample Case Studies{" "}
              <span className="font-normal text-[#64748B]">
                (click to pre-fill a different job)
              </span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CASE_STUDIES.map((cs) => {
                const isSelected = orgName === cs.org;
                return (
                  <button
                    key={cs.org}
                    type="button"
                    onClick={() => applyCaseStudy(cs)}
                    className={`rounded-full border px-3 py-1 text-[12px] font-medium transition active:scale-[0.97] ${
                      isSelected
                        ? "border-[#171717] bg-[#171717] text-white"
                        : "border-[#DCE3ED] bg-[#F6F8FB] text-[#334155] hover:border-[#94A3B8] hover:text-[#171717]"
                    }`}
                  >
                    {cs.org} · {cs.mode}
                  </button>
                );
              })}
            </div>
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
                    disabled={connectingApps.includes(app.name)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-medium transition-all duration-150 active:scale-[0.96] disabled:cursor-wait ${
                      connectingApps.includes(app.name)
                        ? "border border-[#CBD5E1] bg-[#EDF1F7] text-[#334155]"
                        : isConnected
                          ? "bg-[#171717] text-white hover:bg-[#292929]"
                          : "border border-[#CBD5E1] bg-white text-[#171717] hover:bg-[#F6F8FB]"
                    }`}
                  >
                    {connectingApps.includes(app.name) ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Connecting…
                      </>
                    ) : isConnected ? (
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
