import { Layer1Trace, PipelineTriggerType } from "@/types/polywork";

const MAX_INPUT_CHARS = 8000;

export interface NormalizedLayer1Input {
  normalizedInput: string;
  trace: Layer1Trace;
}

/**
 * Layer 1 — Input & Context Boundary:
 * Normalizes untrusted text, binds a single target workspaceId,
 * caps length to protect prompt budgets, and mints a traceId.
 */
export function processLayer1Input(params: {
  workspaceId: string;
  rawInput: string;
  hasRevisionNote: boolean;
  triggerOverride?: PipelineTriggerType;
}): NormalizedLayer1Input {
  const rawInputChars = params.rawInput.length;
  const cleaned = params.rawInput
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, MAX_INPUT_CHARS);

  const triggerType: PipelineTriggerType =
    params.triggerOverride ??
    (params.hasRevisionNote ? "human_revision" : "live_runner");

  const traceId = `tr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    normalizedInput: cleaned,
    trace: {
      traceId,
      receivedAt: new Date().toISOString(),
      workspaceId: params.workspaceId,
      triggerType,
      rawInputChars,
      normalizedInputChars: cleaned.length,
      normalizedPreview:
        cleaned.slice(0, 120) + (cleaned.length > 120 ? "..." : ""),
    },
  };
}
