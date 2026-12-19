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

  const safeStr = (v: unknown): string =>
    typeof v === "string" ? v.trim() : "";

  const title =
    safeStr(rawResult.title) || `${manifest.loadedContext.name} Draft`;
  const draftContent =
    safeStr(rawResult.draftContent) || "No draft content generated.";

  const cleanSop = Array.isArray(rawResult.sopApplied)
    ? rawResult.sopApplied
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .map((s) => s.trim())
    : [];
  const sopApplied =
    cleanSop.length > 0
      ? cleanSop
      : manifest.loadedContext.sopRules
          .slice(0, 2)
          .map((r) => `[${r.id}] ${r.text}`);

  const cleanEvidence = Array.isArray(rawResult.evidenceChecked)
    ? rawResult.evidenceChecked
        .filter((e): e is string => typeof e === "string" && e.trim().length > 0)
        .map((e) => e.trim())
    : [];
  const evidenceChecked =
    cleanEvidence.length > 0
      ? cleanEvidence
      : [`Workspace context: ${manifest.loadedContext.name}`];

  const isolationAudit = verifyNoContextBleed(
    `${title}\n${draftContent}`,
    manifest
  );

  const rawRiskFlag = safeStr(rawResult.riskFlag);
  const riskFlag =
    !isolationAudit.bleedCheckPassed
      ? `Isolation warning: detected blocked term(s) [${isolationAudit.flaggedTokens.join(", ")}]`
      : rawRiskFlag || undefined;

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
