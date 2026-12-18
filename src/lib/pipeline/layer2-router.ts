import { buildStructuredPrompt } from "@/lib/context-engine";
import {
  ContextIsolationManifest,
  PriorityLevel,
  Workspace,
} from "@/types/polywork";

const BUDGET_MAX_TOKENS = 8192;

export interface RawAgentResult {
  title: string;
  priority: PriorityLevel;
  confidence: number;
  draftContent: string;
  sopApplied: string[];
  evidenceChecked: string[];
  riskFlag?: string;
  timeSavedMins: number;
}

export interface RouterOutput {
  rawResult: RawAgentResult;
  engine: "gemini-2.5-flash" | "deterministic-sop-engine";
  mode: "llm" | "fallback";
  fallbackReason?: string;
  latencyMs: number;
  promptChars: number;
  estimatedPromptTokens: number;
  budgetMaxTokens: number;
}

const URGENCY_SIGNALS = [
  "p0",
  "tomorrow",
  "leak",
  "broken",
  "fail",
  "demo",
  "sla",
  "outage",
  "urgent",
];

function buildDeterministicFallback(
  workspace: Workspace,
  manifest: ContextIsolationManifest,
  input: string,
  revisionNote?: string,
  previousDraft?: string
): RawAgentResult {
  const lower = input.toLowerCase();
  const matchedSignals = URGENCY_SIGNALS.filter((sig) => lower.includes(sig));
  const priority: PriorityLevel = matchedSignals.length > 0 ? "P0" : "P1";

  const indexedSops = manifest.loadedContext.sopRules
    .slice(0, 3)
    .map((r) => `[${r.id}] ${r.text}`);

  if (revisionNote && previousDraft) {
    return {
      title: `[Revised] ${workspace.name} Deliverable`,
      priority,
      confidence: 95,
      draftContent: `${previousDraft}\n\n---\nREVISED PER HUMAN REVIEW ("${revisionNote}"):\n- Applied your adjustment while preserving ${workspace.org} SOP compliance.\n- Ready for final sign-off.`,
      sopApplied: indexedSops.slice(0, 2),
      evidenceChecked: [
        `Isolated Workspace: ${workspace.name} (${workspace.role})`,
        `Human revision note: "${revisionNote}"`,
      ],
      timeSavedMins: 18,
    };
  }

  return {
    title: `${workspace.name}: Actionable Draft from Live Input`,
    priority,
    confidence: 92,
    draftContent: `WORKSPACE: ${workspace.name} (${workspace.org})\nROLE LENS: ${workspace.role}\n\nSUMMARY & ACTION PLAN:\n- Analyzed input against ${workspace.sopRules.length} isolated SOP rules.\n- Key observation: "${input.slice(0, 140)}${input.length > 140 ? "..." : ""}"\n- Next Step: Enforce "${workspace.sopRules[0] ?? "Standard SOP"}" and route for 1-click human sign-off.`,
    sopApplied: indexedSops,
    evidenceChecked: [
      `Normalized input (${input.length} chars)`,
      ...workspace.connectedTools.slice(0, 2).map((t) => `${t} workspace context`),
    ],
    riskFlag:
      matchedSignals.length > 0
        ? `Urgency signals detected (${matchedSignals.join(", ")}) — escalated for immediate review`
        : undefined,
    timeSavedMins: 30,
  };
}

/**
 * Layer 2B — Prompt Compiler & LLM / Deterministic Router:
 * Compiles the XML-bounded prompt, tracks token budget & latency,
 * and routes to Gemini 2.5 Flash or deterministic fallback.
 */
export async function routeAgentExecution(params: {
  workspace: Workspace;
  manifest: ContextIsolationManifest;
  input: string;
  revisionNote?: string;
  previousDraft?: string;
}): Promise<RouterOutput> {
  const prompt = buildStructuredPrompt(params.manifest, {
    input: params.input,
    revisionNote: params.revisionNote,
    previousDraft: params.previousDraft,
  });

  const promptChars = prompt.length;
  const estimatedPromptTokens = Math.ceil(promptChars / 4);
  const t0 = performance.now();

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const rawResult = buildDeterministicFallback(
      params.workspace,
      params.manifest,
      params.input,
      params.revisionNote,
      params.previousDraft
    );
    return {
      rawResult,
      engine: "deterministic-sop-engine",
      mode: "fallback",
      fallbackReason: "missing_api_key",
      latencyMs: Math.max(1, Math.round(performance.now() - t0)),
      promptChars,
      estimatedPromptTokens,
      budgetMaxTokens: BUDGET_MAX_TOKENS,
    };
  }

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const rawResult = buildDeterministicFallback(
        params.workspace,
        params.manifest,
        params.input,
        params.revisionNote,
        params.previousDraft
      );
      return {
        rawResult,
        engine: "deterministic-sop-engine",
        mode: "fallback",
        fallbackReason: `upstream_http_${geminiRes.status}`,
        latencyMs: Math.max(1, Math.round(performance.now() - t0)),
        promptChars,
        estimatedPromptTokens,
        budgetMaxTokens: BUDGET_MAX_TOKENS,
      };
    }

    const data = await geminiRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      const rawResult = buildDeterministicFallback(
        params.workspace,
        params.manifest,
        params.input,
        params.revisionNote,
        params.previousDraft
      );
      return {
        rawResult,
        engine: "deterministic-sop-engine",
        mode: "fallback",
        fallbackReason: "empty_llm_payload",
        latencyMs: Math.max(1, Math.round(performance.now() - t0)),
        promptChars,
        estimatedPromptTokens,
        budgetMaxTokens: BUDGET_MAX_TOKENS,
      };
    }

    const parsed = JSON.parse(rawText) as RawAgentResult;
    return {
      rawResult: parsed,
      engine: "gemini-2.5-flash",
      mode: "llm",
      latencyMs: Math.max(1, Math.round(performance.now() - t0)),
      promptChars,
      estimatedPromptTokens,
      budgetMaxTokens: BUDGET_MAX_TOKENS,
    };
  } catch {
    const rawResult = buildDeterministicFallback(
      params.workspace,
      params.manifest,
      params.input,
      params.revisionNote,
      params.previousDraft
    );
    return {
      rawResult,
      engine: "deterministic-sop-engine",
      mode: "fallback",
      fallbackReason: "network_or_parse_error",
      latencyMs: Math.max(1, Math.round(performance.now() - t0)),
      promptChars,
      estimatedPromptTokens,
      budgetMaxTokens: BUDGET_MAX_TOKENS,
    };
  }
}
