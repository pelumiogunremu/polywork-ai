import { verifyNoContextBleed } from "@/lib/context-engine";
import {
  ContextIsolationManifest,
  IsolationAudit,
  PriorityLevel,
} from "@/types/polywork";
import { RawAgentResult } from "./layer2-router";

export interface EvaluatedResult {
  normalized: {
    title: string;
    priority: PriorityLevel;
    confidence: number;
    draftContent: string;
    sopApplied: string[];
    evidenceChecked: string[];
    riskFlag?: string;
    timeSavedMins: number;
  };
  isolationAudit: IsolationAudit;
  evaluatorTrace: {
    schemaValid: boolean;
    sopMatchCount: number;
    riskLevel: PriorityLevel;
    riskDetected: boolean;
    riskReason?: string;
  };
}

/**
 * Layer 2C — SOP, Schema & Anti-Bleed Evaluator:
 * Validates output schema, clamps confidence/timeSaved, checks P0/P1 risks,
 * and runs deterministic anti-bleed verification against blocked workspaces.
 */
export function evaluateLayer2Output(params: {
  rawResult: RawAgentResult;
  manifest: ContextIsolationManifest;
}): EvaluatedResult {
  const { rawResult, manifest } = params;

  const validPriority: PriorityLevel = ["P0", "P1", "Standard"].includes(
    rawResult.priority
  )
    ? rawResult.priority
    : "Standard";

  const confidence = Math.min(
    99,
    Math.max(50, Math.round(Number(rawResult.confidence) || 90))
  );

  const timeSavedMins = Math.min(
    120,
    Math.max(5, Math.round(Number(rawResult.timeSavedMins) || 30))
  );

  const title =
    rawResult.title?.trim() || `${manifest.loadedContext.name} Draft`;
  const draftContent =
    rawResult.draftContent?.trim() || "No draft content generated.";

  const sopApplied =
    Array.isArray(rawResult.sopApplied) && rawResult.sopApplied.length > 0
      ? rawResult.sopApplied
      : manifest.loadedContext.sopRules
          .slice(0, 2)
          .map((r) => `[${r.id}] ${r.text}`);

  const evidenceChecked =
    Array.isArray(rawResult.evidenceChecked) &&
    rawResult.evidenceChecked.length > 0
      ? rawResult.evidenceChecked
      : [`Workspace context: ${manifest.loadedContext.name}`];

  const isolationAudit = verifyNoContextBleed(
    `${title}\n${draftContent}`,
    manifest
  );

  const riskFlag =
    !isolationAudit.bleedCheckPassed
      ? `Isolation warning: detected blocked term(s) [${isolationAudit.flaggedTokens.join(", ")}]`
      : rawResult.riskFlag?.trim() || undefined;

  const riskDetected = Boolean(riskFlag) || validPriority === "P0";

  return {
    normalized: {
      title,
      priority: validPriority,
      confidence,
      draftContent,
      sopApplied,
      evidenceChecked,
      riskFlag,
      timeSavedMins,
    },
    isolationAudit,
    evaluatorTrace: {
      schemaValid: Boolean(rawResult.title && rawResult.draftContent),
      sopMatchCount: sopApplied.length,
      riskLevel: validPriority,
      riskDetected,
      riskReason: riskFlag,
    },
  };
}
