import {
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

  return {
    mode: routed.engine,
    result: evaluated.normalized,
    telemetry,
  };
}
