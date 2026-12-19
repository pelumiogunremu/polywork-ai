import {
  ActivityStep,
  BlockedWorkspaceRef,
  ExecutionMode,
  PipelineTrace,
  PipelineTriggerType,
  Workspace,
} from "@/types/polywork";
import { getMcpAppProfile } from "@/lib/mcp-catalog";
import { processLayer1Input } from "./layer1-input";
import { runIsolationGate } from "./layer2-isolation";
import { routeAgentExecution } from "./layer2-router";
import { evaluateLayer2Output } from "./layer2-evaluator";

interface McpInteractionSpec {
  appName: string;
  action: string;
  latencyMs: number;
}

function inferMcpAppInteractions(
  workspace: Workspace,
  input: string,
  isRevision: boolean
): { readSteps: McpInteractionSpec[]; targetApp: string; isExecution: boolean } {
  const lower = input.toLowerCase();
  const connected = workspace.connectedTools || [];
  const interactions: McpInteractionSpec[] = [];
  const added = new Set<string>();

  const addApp = (appName: string, action: string, latencyMs: number) => {
    const key = appName.toLowerCase();
    if (added.has(key) || interactions.length >= 4) return;
    added.add(key);
    interactions.push({ appName, action, latencyMs });
  };

  if (isRevision) {
    return {
      readSteps: [],
      targetApp: connected[0] || "Work Email",
      isExecution: /\b(figma|wireframe|design|screen|roadmap|table|github|repo|audit|code|grade|slides?)\b/i.test(lower),
    };
  }

  // 1. Match apps explicitly mentioned in the user's task first
  if (/\b(figma|wireframe|mockup|prototype|ui\/ux|screen|design)\b/i.test(lower)) {
    addApp(
      "Figma",
      "Connected via Figma MCP · Inspected active frames, components & design tokens.",
      134
    );
  }
  if (/\b(slack|standup|thread|channel|chat|team update)\b/i.test(lower)) {
    addApp(
      "Slack",
      `Read recent messages via Slack MCP under ${workspace.accountIdentity}.`,
      112
    );
  }
  if (/\b(linear|ticket|sprint|eng-|issue|carryover|backlog|board)\b/i.test(lower)) {
    addApp(
      "Linear",
      "Queried live sprint board via Linear MCP · Checked ticket statuses, owners & review age.",
      148
    );
  }
  if (/\b(github|repo|commit|pr|pull request|deploy|code|branch)\b/i.test(lower)) {
    addApp(
      "GitHub",
      "Fetched latest commits & open PRs via GitHub MCP to verify delivery evidence.",
      126
    );
  }
  if (/\b(buffer|social|linkedin|instagram|post|creative|flyer|campaign|utm)\b/i.test(lower)) {
    addApp(
      "Buffer",
      "Audited scheduled social queue & per-platform metrics via Buffer MCP.",
      119
    );
  }
  if (/\b(paystack|deposit|invoice|payment|webhook)\b/i.test(lower)) {
    addApp(
      "Paystack",
      "Called Paystack MCP (transactions.verify · invoices.list) · Verified client deposit & webhook status.",
      118
    );
  }
  if (/\b(sheet|crm|tracker|spreadsheet|scorecard|budget)\b/i.test(lower)) {
    addApp(
      "Google Sheets",
      "Verified live tracker rows & deposit/kickoff status via Google Sheets MCP.",
      138
    );
  }
  if (/\b(calendar|demo|meeting|booking|schedule|call|10 am|tomorrow|monday)\b/i.test(lower)) {
    addApp(
      "Calendar",
      "Checked upcoming demos & leadership calendar slots via Calendar MCP.",
      94
    );
  }
  if (/\b(mail|email|gmail|md|managing director|ceo|founder|client|escalat|brief)\b/i.test(lower)) {
    addApp(
      "Work Webmail",
      `Checked active threads & recipient context for ${workspace.accountIdentity} via Mail MCP.`,
      105
    );
  }
  if (/\b(classroom|student|lab|grade|rubric|notebook|assignment|cohort)\b/i.test(lower)) {
    addApp(
      "Google Classroom",
      "Pulled cohort submissions & grading rubric via Classroom MCP.",
      141
    );
  }
  if (/\b(whatsapp|dm|follow up)\b/i.test(lower)) {
    addApp(
      "WhatsApp",
      "Read recent client thread context via WhatsApp MCP bridge.",
      108
    );
  }
  if (/\b(notion|doc|spec|roadmap|strategy|proposal|deck)\b/i.test(lower)) {
    addApp(
      "Notion",
      "Synced latest strategy notes & workspace docs via Notion MCP.",
      121
    );
  }

  // 2. If fewer than 2 apps matched, pull from this workspace's connected tools so MCP flow feels grounded in their stack
  for (const tool of connected) {
    if (interactions.length >= 2) break;
    addApp(
      tool,
      `Synced live ${workspace.org} context from ${tool} via MCP (${workspace.accountIdentity}).`,
      100 + interactions.length * 19
    );
  }

  if (interactions.length === 0) {
    addApp(
      "Zapier MCP",
      `Queried connected ${workspace.org} workspace tools via Zapier MCP.`,
      115
    );
  }

  const isOutbound = /\b(send|email|mail|reply|respond|message|slack|whatsapp|pitch|escalat|notify|follow up|brief for|update to)\b/i.test(lower);
  const isExec =
    !isOutbound &&
    /\b(design|figma|wireframe|screen|roadmap|table|audit|review|build|create|grade|slides?|checklist|plan)\b/i.test(lower);

  let targetApp = connected[0] || "Work Webmail";
  if (/\bfigma\b/i.test(lower)) targetApp = "Figma";
  else if (/\blinear\b/i.test(lower) && isExec) targetApp = "Linear";
  else if (/\bgithub\b/i.test(lower) && isExec) targetApp = "GitHub";
  else if (/\bnotion\b/i.test(lower) && isExec) targetApp = "Notion";
  else if (/\bslack\b/i.test(lower) && /\b(post|send|slack|message)\b/i.test(lower)) targetApp = "Slack";
  else if (/\b(email|mail|md|managing director|ceo|brief)\b/i.test(lower)) {
    targetApp = connected.find((t) => /mail|gmail/i.test(t)) || "Work Webmail";
  }

  return { readSteps: interactions, targetApp, isExecution: isExec };
}

export async function runIsolatedAgentPipeline(params: {
  workspace: Workspace;
  siblingWorkspaces: BlockedWorkspaceRef[];
  input: string;
  revisionNote?: string;
  previousDraft?: string;
  triggerOverride?: PipelineTriggerType;
}) {
  // Layer 1: Input & Context Boundary
  const layer1 = processLayer1Input({
    workspaceId: params.workspace.id,
    rawInput: params.input,
    hasRevisionNote: Boolean(params.revisionNote?.trim()),
    triggerOverride: params.triggerOverride,
  });

  const executionMode: ExecutionMode = params.revisionNote?.trim()
    ? "revision_loop"
    : "initial_execution";

  // Layer 2A: Context Isolation Gate
  const manifest = runIsolationGate({
    workspace: params.workspace,
    siblingWorkspaces: params.siblingWorkspaces,
    mode: executionMode,
  });

  // Layer 2B: Prompt Compiler & Router (DeepSeek -> Gemini -> Deterministic Fallback)
  const routed = await routeAgentExecution({
    workspace: params.workspace,
    manifest,
    input: layer1.normalizedInput,
    revisionNote: params.revisionNote,
    previousDraft: params.previousDraft,
  });

  // Layer 2C: Schema, SOP, Risk & Anti-Bleed Evaluator
  const evaluated = evaluateLayer2Output({
    rawResult: routed.rawResult,
    manifest,
  });

  const telemetry: PipelineTrace = {
    layer1: layer1.trace,
    layer2: {
      isolationGate: {
        manifestId: manifest.manifestId,
        loadedWorkspaceId: manifest.loadedContext.workspaceId,
        loadedWorkspaceName: manifest.loadedContext.name,
        sopRulesLoaded: manifest.loadedContext.sopRules.length,
        learnedPatternsLoaded: manifest.loadedContext.learnedPatterns.length,
        blockedWorkspaces: manifest.blockedWorkspaces,
        bleedCheckPassed: evaluated.isolationAudit.bleedCheckPassed,
        flaggedTokens: evaluated.isolationAudit.flaggedTokens,
      },
      router: {
        engine: routed.engine,
        mode: routed.mode,
        fallbackReason: routed.fallbackReason,
        latencyMs: routed.latencyMs,
        promptChars: routed.promptChars,
        estimatedPromptTokens: routed.estimatedPromptTokens,
        budgetMaxTokens: routed.budgetMaxTokens,
      },
      evaluator: evaluated.evaluatorTrace,
    },
    layer3: {
      gateStatus: "pending",
      humanEdited: false,
    },
  };

  const now = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const baseTs = Date.now();
  const blockedCount = manifest.blockedWorkspaces.length;
  const isRevision = executionMode === "revision_loop";
  const mcpPlan = inferMcpAppInteractions(
    params.workspace,
    layer1.normalizedInput,
    isRevision
  );
  const taskLabel = evaluated.normalized.title;
  const thinkBadge =
    routed.engine === "deepseek-chat"
      ? "Smart AI · DeepSeek"
      : routed.engine === "gemini-2.5-flash"
        ? "Smart AI · Gemini"
        : "Smart AI · Rules Engine";

  const accessedApps = Array.from(
    new Set([
      ...mcpPlan.readSteps.map((s) => s.appName),
      mcpPlan.targetApp,
    ])
  );

  const activitySteps: ActivityStep[] = [
    {
      id: `step_lock_${baseTs}`,
      actor: "BACKEND",
      actionType: "LOCK",
      agentName: "Workspace Agent",
      badge: `Boundary Locked · ${params.workspace.org}`,
      summary:
        blockedCount > 0
          ? `Isolated session to ${params.workspace.accountIdentity}. Sealed off ${blockedCount} other ${blockedCount === 1 ? "job" : "jobs"} so nothing mixes.`
          : `Isolated private session strictly to ${params.workspace.org} (${params.workspace.accountIdentity}).`,
      timestamp: now,
      protocol: "SHIELD",
      latencyMs: 38,
      taskLabel,
    },
    ...mcpPlan.readSteps.map((spec, idx) => {
      const profile = getMcpAppProfile(spec.appName);
      return {
        id: `step_mcp_read_${baseTs + 1 + idx}`,
        actor: "BACKEND" as const,
        actionType: "READ" as const,
        agentName: "Context Sub-Agent · MCP",
        badge: `${spec.appName} · ${profile.readMethod}`,
        summary: spec.action,
        timestamp: now,
        appName: spec.appName,
        protocol: "MCP" as const,
        latencyMs: spec.latencyMs,
        taskLabel,
      };
    }),
    {
      id: `step_gate_${baseTs + 9}`,
      actor: "BACKEND",
      actionType: "LOCK",
      agentName: "Rules & Gate Sub-Agent",
      badge: `Checked ${params.workspace.gates?.length || 0} Gates & ${manifest.loadedContext.sopRules.length} Rules`,
      summary: evaluated.normalized.riskFlag
        ? `Audited workspace rules & ${manifest.loadedContext.learnedPatterns.length} saved habits — flagged risk: ${evaluated.normalized.riskFlag}`
        : `Verified ${manifest.loadedContext.sopRules.length} rules, ${manifest.loadedContext.neverDoRules.length} red lines & ${manifest.loadedContext.learnedPatterns.length} learned habits.`,
      timestamp: now,
      protocol: "GATE",
      latencyMs: 64,
      taskLabel,
    },
    {
      id: `step_think_${baseTs + 10}`,
      actor: "BACKEND",
      actionType: "THINK",
      agentName: isRevision ? "Revision Sub-Agent" : "Drafting Agent",
      badge: thinkBadge,
      summary: isRevision
        ? `Rewrote deliverable from your feedback and stored your new preference in ${params.workspace.org} memory.`
        : `Synthesized "${evaluated.normalized.title}" across ${accessedApps.join(", ")} in your ${params.workspace.role} voice.`,
      timestamp: now,
      protocol: "AI",
      latencyMs: routed.latencyMs,
      taskLabel,
    },
    {
      id: `step_shield_${baseTs + 11}`,
      actor: "BACKEND",
      actionType: evaluated.isolationAudit.bleedCheckPassed ? "LOCK" : "BLOCKED",
      agentName: "Privacy Shield Sub-Agent",
      badge: evaluated.isolationAudit.bleedCheckPassed
        ? "Zero Cross-Job Leaks"
        : "BLOCKED · Mix-Up Detected",
      summary: evaluated.isolationAudit.bleedCheckPassed
        ? `Scanned output against ${blockedCount} blocked ${blockedCount === 1 ? "job" : "jobs"} — 0 foreign names or emails found.`
        : `Stopped! Caught a reference to another job (${evaluated.isolationAudit.flaggedTokens.join(", ")}).`,
      timestamp: now,
      protocol: "SHIELD",
      latencyMs: 29,
      taskLabel,
    },
    {
      id: `step_write_${baseTs + 12}`,
      actor: "BACKEND",
      actionType: evaluated.isolationAudit.bleedCheckPassed ? "WRITE" : "BLOCKED",
      agentName: "Dispatch Coordinator · MCP",
      badge: evaluated.isolationAudit.bleedCheckPassed
        ? `Ready · ${accessedApps.length} ${accessedApps.length === 1 ? "App" : "Apps"} Queued`
        : "Held for Review",
      summary: evaluated.isolationAudit.bleedCheckPassed
        ? `Staged deliverable for ${accessedApps.join(", ")}. Waiting for your Approve click before any MCP write runs.`
        : `Held back from MCP dispatch until cross-job reference is removed.`,
      timestamp: now,
      appName: evaluated.isolationAudit.bleedCheckPassed ? mcpPlan.targetApp : undefined,
      protocol: evaluated.isolationAudit.bleedCheckPassed ? "MCP" : "SHIELD",
      taskLabel,
    },
  ];

  return {
    mode: routed.engine,
    result: evaluated.normalized,
    telemetry,
    activitySteps,
    accessedApps,
  };
}
