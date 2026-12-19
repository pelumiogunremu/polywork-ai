import {
  ActivityStep,
  BlockedWorkspaceRef,
  ExecutionMode,
  PipelineTrace,
  PipelineTriggerType,
  Workspace,
} from "@/types/polywork";
import { processLayer1Input } from "./layer1-input";
import { runIsolationGate } from "./layer2-isolation";
import { routeAgentExecution } from "./layer2-router";
import { evaluateLayer2Output } from "./layer2-evaluator";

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
  const appSource = params.workspace.connectedTools.slice(0, 2).join(" & ") || "Workspace";
  const blockedCount = manifest.blockedWorkspaces.length;
  const thinkBadge =
    routed.engine === "deepseek-chat"
      ? "THINK · Smart AI (DeepSeek)"
      : routed.engine === "gemini-2.5-flash"
        ? "THINK · Smart AI (Gemini)"
        : "THINK · Smart Check";

  const activitySteps: ActivityStep[] = [
    {
      id: `step_read_${Date.now()}`,
      actor: "BACKEND",
      actionType: "READ",
      badge: `READ · ${appSource}`,
      summary: `Checked updates from ${appSource} strictly for ${params.workspace.name} (${params.workspace.accountIdentity}).`,
      timestamp: now,
    },
    {
      id: `step_lock_${Date.now() + 1}`,
      actor: "BACKEND",
      actionType: "LOCK",
      badge: "LOCK · Privacy Shield",
      summary:
        blockedCount > 0
          ? `Kept ${blockedCount} other ${blockedCount === 1 ? "job" : "jobs"} completely separate so nothing can mix.`
          : `Private boundary active for ${params.workspace.name}.`,
      timestamp: now,
    },
    {
      id: `step_think_${Date.now() + 2}`,
      actor: "BACKEND",
      actionType: "THINK",
      badge: thinkBadge,
      summary: `Checked ${manifest.loadedContext.sopRules.length} rules, ${manifest.loadedContext.neverDoRules.length} red lines, and ${manifest.loadedContext.learnedPatterns.length} saved habits (${(routed.latencyMs / 1000).toFixed(1)}s).`,
      timestamp: now,
    },
    {
      id: `step_write_${Date.now() + 3}`,
      actor: "BACKEND",
      actionType: evaluated.isolationAudit.bleedCheckPassed ? "WRITE" : "BLOCKED",
      badge: evaluated.isolationAudit.bleedCheckPassed
        ? "WRITE · Ready for Your Click"
        : "BLOCKED · Mix-Up Prevented",
      summary: evaluated.isolationAudit.bleedCheckPassed
        ? `Draft prepared for your approval. Privacy check passed — nothing sent yet.`
        : `Flagged a possible mix-up with another job (${evaluated.isolationAudit.flaggedTokens.join(", ")}).`,
      timestamp: now,
    },
  ];

  return {
    mode: routed.engine,
    result: evaluated.normalized,
    telemetry,
    activitySteps,
  };
}
