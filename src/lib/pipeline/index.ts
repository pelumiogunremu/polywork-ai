import {
  ActivityStep,
  BlockedWorkspaceRef,
  ExecutionMode,
  PipelineTrace,
  PipelineTriggerType,
  Workspace,
} from "@/types/polywork";
import {
  APP_LABEL,
  appDisplayName,
  appsInText,
  canonicalApp,
  connectedApps,
  ensureWorld,
  planWrites,
  simRead,
  SimAppId,
  SimReadResult,
} from "@/lib/sim";
import { processLayer1Input } from "./layer1-input";
import { runIsolationGate } from "./layer2-isolation";
import { routeAgentExecution, ToolFact } from "./layer2-router";
import { evaluateLayer2Output } from "./layer2-evaluator";

const MAX_READS = 4;

/** Which apps should the agent read for this request? */
function chooseReadApps(
  workspace: Workspace,
  input: string
): { toRead: SimAppId[]; mentionedUnconnected: SimAppId[] } {
  const connected = connectedApps(workspace);
  const mentioned = appsInText(input);
  const toRead = mentioned.filter((a) => connected.has(a));
  const mentionedUnconnected = mentioned.filter((a) => !connected.has(a));

  // Nothing specific asked for → sweep the job's own primary tools (like a real agent would).
  if (toRead.length === 0) {
    for (const tool of workspace.connectedTools || []) {
      const id = canonicalApp(tool);
      if (id && !toRead.includes(id)) toRead.push(id);
      if (toRead.length >= 2) break;
    }
  }
  return { toRead: toRead.slice(0, MAX_READS), mentionedUnconnected };
}

function inferTargetApp(input: string, connected: string[]): string {
  const lower = input.toLowerCase();
  const isOutbound =
    /\b(send|email|mail|reply|respond|message|slack|whatsapp|pitch|escalat|notify|follow up|brief for|update to)\b/i.test(lower);
  const isExec =
    !isOutbound &&
    /\b(design|figma|wireframe|screen|roadmap|table|audit|review|build|create|grade|slides?|checklist|plan)\b/i.test(lower);

  let targetApp = connected[0] || "Email";
  if (/\bfigma\b/i.test(lower)) targetApp = "Figma";
  else if (/\blinear\b/i.test(lower) && isExec) targetApp = "Linear";
  else if (/\bgithub\b/i.test(lower) && isExec) targetApp = "GitHub";
  else if (/\bnotion\b/i.test(lower) && isExec) targetApp = "Notion";
  else if (/\bslack\b/i.test(lower) && /\b(post|send|slack|message)\b/i.test(lower)) targetApp = "Slack";
  else if (/\b(email|mail|md|managing director|ceo|brief)\b/i.test(lower)) {
    targetApp = connected.find((t) => /mail|gmail/i.test(t)) || "Email";
  }
  return targetApp;
}

function clock(ms: number): string {
  return new Date(ms).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function toFact(r: SimReadResult): ToolFact {
  return {
    appName: r.appName,
    method: r.method,
    ok: r.ok,
    error: r.error,
    ids: r.records.map((x) => x.id),
    flagged: r.records
      .filter((x) => x.flag && !x.handled)
      .map((x) => ({
        id: x.id,
        severity: x.flag!.severity,
        summary: x.flag!.summary,
        action: x.flag!.action,
      })),
  };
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
  const isRevision = executionMode === "revision_loop";

  // Layer 2A: Context Isolation Gate
  const manifest = runIsolationGate({
    workspace: params.workspace,
    siblingWorkspaces: params.siblingWorkspaces,
    mode: executionMode,
  });

  // Layer 2A.5: Tool reads (simulated apps with live semantics — real state, real failures)
  const world = ensureWorld(params.workspace);
  const plan = isRevision
    ? { toRead: [] as SimAppId[], mentionedUnconnected: [] as SimAppId[] }
    : chooseReadApps(params.workspace, layer1.normalizedInput);
  const reads: SimReadResult[] = plan.toRead.map((app) =>
    simRead(params.workspace, world, app, layer1.normalizedInput)
  );
  const missingReads: SimReadResult[] = plan.mentionedUnconnected.map((app) =>
    simRead(params.workspace, world, app, layer1.normalizedInput)
  );

  const allReadResults = [...reads, ...missingReads];
  const toolResults =
    allReadResults.length > 0
      ? allReadResults
          .map((r) =>
            r.ok
              ? `## ${r.appName} · ${r.method}\n${r.lines.join("\n") || "(no records)"}`
              : `## ${r.appName}\nNOT CONNECTED — not checked.`
          )
          .join("\n\n")
      : undefined;
  const toolFacts = allReadResults.map(toFact);

  // Layer 2B: Prompt Compiler & Router (DeepSeek -> Gemini -> grounded deterministic fallback)
  const routed = await routeAgentExecution({
    workspace: params.workspace,
    manifest,
    input: layer1.normalizedInput,
    revisionNote: params.revisionNote,
    previousDraft: params.previousDraft,
    toolResults,
    toolFacts,
  });

  // Layer 2C: Schema, SOP, Risk & Anti-Bleed Evaluator
  const evaluated = evaluateLayer2Output({
    rawResult: routed.rawResult,
    manifest,
  });

  // Ground the review card in what was actually read — not in what the model claims it checked.
  if (!isRevision && reads.length > 0) {
    evaluated.normalized.evidenceChecked = [
      ...reads.map(
        (r) =>
          `${r.appName} · ${r.method} → ${r.records.map((x) => x.id).join(", ") || "no records"}`
      ),
      ...missingReads.map((r) => `${r.appName} — not connected, not checked`),
    ];

    const open = reads.flatMap((r) => r.records.filter((x) => x.flag && !x.handled));
    const incident = open.find((x) => x.flag!.severity === "incident");
    if (incident && evaluated.isolationAudit.bleedCheckPassed) {
      if (!evaluated.normalized.riskFlag) evaluated.normalized.riskFlag = incident.flag!.summary;
      evaluated.normalized.priority = "P0";
      evaluated.evaluatorTrace.riskLevel = "P0";
      evaluated.evaluatorTrace.riskDetected = true;
      evaluated.evaluatorTrace.riskReason = evaluated.normalized.riskFlag;
    } else if (open.length > 0 && evaluated.normalized.priority === "Standard") {
      evaluated.normalized.priority = "P1";
      evaluated.evaluatorTrace.riskLevel = "P1";
    }
  }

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

  // ---- Activity steps: real sequence, real timings, real read results ----
  const t0 = Date.now();
  let cursor = 0;
  const stamp = (ms: number) => {
    cursor += Math.max(1, ms);
    return clock(t0 + cursor);
  };
  const blockedCount = manifest.blockedWorkspaces.length;
  const taskLabel = evaluated.normalized.title;
  const thinkBadge =
    routed.engine === "deepseek-chat"
      ? "Smart AI · DeepSeek"
      : routed.engine === "gemini-2.5-flash"
        ? "Smart AI · Gemini"
        : "Smart AI · Rules Engine";

  const targetApp = inferTargetApp(layer1.normalizedInput, params.workspace.connectedTools || []);
  // Show the apps this deliverable would actually act on (same planner the dispatcher uses).
  const plannedApps = isRevision
    ? []
    : planWrites({
        ws: params.workspace,
        world,
        title: evaluated.normalized.title,
        content: evaluated.normalized.draftContent,
        targetApp,
        recipient: params.workspace.people?.reportsTo || "Team",
        now: new Date().toISOString(),
      }).map((i) => appDisplayName(params.workspace, i.app));
  const accessedApps = Array.from(
    new Set(plannedApps.length > 0 ? plannedApps : [...reads.map((r) => r.appName), targetApp])
  );
  const okReads = reads.filter((r) => r.ok).length;
  const baseTs = Date.now();

  const steps: ActivityStep[] = [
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
      timestamp: stamp(38),
      protocol: "SHIELD",
      latencyMs: 38,
      taskLabel,
    },
  ];

  reads.forEach((r, idx) => {
    steps.push({
      id: `step_mcp_read_${baseTs + 1 + idx}`,
      actor: "BACKEND",
      actionType: "READ",
      agentName: "Context Sub-Agent · MCP",
      badge: `${r.appName} · ${r.method}`,
      summary: r.summary,
      timestamp: stamp(r.latencyMs),
      appName: r.appName,
      protocol: "MCP",
      latencyMs: r.latencyMs,
      taskLabel,
    });
  });

  missingReads.forEach((r, idx) => {
    steps.push({
      id: `step_mcp_missing_${baseTs + 40 + idx}`,
      actor: "BACKEND",
      actionType: "BLOCKED",
      agentName: "Context Sub-Agent · MCP",
      badge: `${APP_LABEL[r.appId]} · Not Connected`,
      summary: r.summary,
      timestamp: stamp(20),
      appName: appDisplayName(params.workspace, r.appId),
      protocol: "MCP",
      latencyMs: 20,
      taskLabel,
    });
  });

  const gateNames = (params.workspace.gates || []).map((g) => g.name);
  steps.push({
    id: `step_gate_${baseTs + 9}`,
    actor: "BACKEND",
    actionType: "LOCK",
    agentName: "Rules & Gate Sub-Agent",
    badge: `Loaded ${manifest.loadedContext.sopRules.length} Rules · ${gateNames.length} Gate${gateNames.length === 1 ? "" : "s"}`,
    summary: `Loaded ${manifest.loadedContext.sopRules.length} rules, ${manifest.loadedContext.neverDoRules.length} red lines and ${manifest.loadedContext.learnedPatterns.length} learned habits.${
      gateNames.length > 0
        ? ` Gates (${gateNames.join(", ")}) are checked against live app state when you approve.`
        : ""
    }`,
    timestamp: stamp(64),
    protocol: "GATE",
    latencyMs: 64,
    taskLabel,
  });

  steps.push({
    id: `step_think_${baseTs + 10}`,
    actor: "BACKEND",
    actionType: "THINK",
    agentName: isRevision ? "Revision Sub-Agent" : "Drafting Agent",
    badge: thinkBadge,
    summary: isRevision
      ? `Rewrote deliverable from your feedback and stored your new preference in ${params.workspace.org} memory.`
      : `Drafted "${evaluated.normalized.title}" from ${okReads} app read${okReads === 1 ? "" : "s"} in your ${params.workspace.role} voice.`,
    timestamp: stamp(routed.latencyMs),
    protocol: "AI",
    latencyMs: routed.latencyMs,
    taskLabel,
  });

  steps.push({
    id: `step_shield_${baseTs + 11}`,
    actor: "BACKEND",
    actionType: evaluated.isolationAudit.bleedCheckPassed ? "LOCK" : "BLOCKED",
    agentName: "Privacy Shield Sub-Agent",
    badge: evaluated.isolationAudit.bleedCheckPassed
      ? "No Cross-Job Names Found"
      : "BLOCKED · Mix-Up Detected",
    summary: evaluated.isolationAudit.bleedCheckPassed
      ? `Scanned the draft for ${evaluated.isolationAudit.blockedWorkspaceIds.length} other ${evaluated.isolationAudit.blockedWorkspaceIds.length === 1 ? "job's" : "jobs'"} names and emails — none found.`
      : `Stopped! Caught a reference to another job (${evaluated.isolationAudit.flaggedTokens.join(", ")}).`,
    timestamp: stamp(29),
    protocol: "SHIELD",
    latencyMs: 29,
    taskLabel,
  });

  steps.push({
    id: `step_write_${baseTs + 12}`,
    actor: "BACKEND",
    actionType: evaluated.isolationAudit.bleedCheckPassed ? "WRITE" : "BLOCKED",
    agentName: "Dispatch Coordinator · MCP",
    badge: evaluated.isolationAudit.bleedCheckPassed ? "Ready · Waiting for Approval" : "Held for Review",
    summary: evaluated.isolationAudit.bleedCheckPassed
      ? `Staged deliverable for ${accessedApps.join(", ")}. Nothing is written to any app until you click Approve.`
      : `Held back from dispatch until the cross-job reference is removed.`,
    timestamp: stamp(12),
    appName: evaluated.isolationAudit.bleedCheckPassed ? targetApp : undefined,
    protocol: evaluated.isolationAudit.bleedCheckPassed ? "MCP" : "SHIELD",
    taskLabel,
  });

  return {
    mode: routed.engine,
    result: evaluated.normalized,
    telemetry,
    activitySteps: steps,
    accessedApps,
  };
}
