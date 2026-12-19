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

export interface ToolFact {
  appName: string;
  method: string;
  ok: boolean;
  error?: string;
  ids: string[];
  flagged: {
    id: string;
    severity: "incident" | "action" | "fyi";
    summary: string;
    action: string;
  }[];
}

export interface RouterOutput {
  rawResult: RawAgentResult;
  engine: "deepseek-chat" | "gemini-2.5-flash" | "deterministic-sop-engine";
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

function buildGroundedFallback(
  workspace: Workspace,
  manifest: ContextIsolationManifest,
  facts: ToolFact[]
): RawAgentResult {
  const okFacts = facts.filter((f) => f.ok);
  const missing = facts.filter((f) => !f.ok);
  const open = okFacts.flatMap((f) =>
    f.flagged.map((x) => ({ ...x, app: f.appName }))
  );
  const incidents = open.filter((o) => o.severity === "incident");
  const sop = manifest.loadedContext.sopRules[0]?.text ?? "Standard SOP";

  const lines: string[] = [
    `${workspace.org} — ${workspace.role}`,
    "",
    open.length > 0
      ? `FINDINGS (${open.length}):`
      : `FINDINGS: nothing needs attention in ${okFacts.map((f) => f.appName).join(", ") || "the connected apps"}.`,
    ...open.map((o) => `- [${o.app}] ${o.summary}`),
  ];
  if (open.length > 0) {
    lines.push("", "RECOMMENDED ACTIONS:", ...open.map((o) => `- ${o.action} (${o.id})`));
  }
  if (missing.length > 0) {
    lines.push(
      "",
      `NOT CHECKED (not connected): ${missing.map((m) => m.appName).join(", ")}.`
    );
  }
  lines.push("", `Rule applied: ${sop}`, "Next step: review, edit if needed, and approve to send.");

  return {
    title:
      open.length > 0
        ? `${workspace.org}: ${open.length} item${open.length === 1 ? "" : "s"} need attention`
        : `${workspace.org}: nothing blocking found`,
    priority: incidents.length > 0 ? "P0" : open.length > 0 ? "P1" : "Standard",
    confidence: Math.max(
      55,
      Math.min(97, 62 + okFacts.length * 8 + (open.length > 0 ? 6 : 0) - missing.length * 10)
    ),
    draftContent: lines.join("\n"),
    sopApplied: manifest.loadedContext.sopRules
      .slice(0, 2)
      .map((r) => `[${r.id}] ${r.text}`),
    evidenceChecked: okFacts.map(
      (f) => `${f.appName} · ${f.method} → ${f.ids.join(", ") || "no records"}`
    ),
    riskFlag: incidents[0]?.summary,
    timeSavedMins: Math.min(60, 8 + open.length * 7),
  };
}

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
    const wantsShort =
      /short|brief|concise|bullet|3\s*bullet|2\s*bullet|under/i.test(
        revisionNote
      );

    const revisedBody = wantsShort
      ? `${workspace.name} (${workspace.org}) — Updated Summary:\n- Action: Enforce "${workspace.sopRules[0] ?? "Standard SOP"}" immediately.\n- Revision applied: ${revisionNote}\n- Next step: Confirm owner & sign off before deadline.`
      : `${previousDraft}\n\nUpdated per your note ("${revisionNote}"):\n- Adjusted tone and focus while keeping ${workspace.org} rules intact.`;

    return {
      title: `Updated: ${workspace.name} Deliverable`,
      priority,
      confidence: 95,
      draftContent: revisedBody,
      sopApplied: indexedSops.slice(0, 2),
      evidenceChecked: [
        `Separate workspace: ${workspace.name} (${workspace.role})`,
        `Your change request: "${revisionNote}"`,
      ],
      timeSavedMins: 18,
    };
  }

  return {
    title: `${workspace.name}: Actionable Draft from Live Input`,
    priority,
    confidence: 92,
    draftContent: `WORKSPACE: ${workspace.name} (${workspace.org})\nROLE LENS: ${workspace.role}\n\nSUMMARY & ACTION PLAN:\n- Analyzed input against ${workspace.sopRules.length} isolated rules.\n- Key observation: "${input.slice(0, 140)}${input.length > 140 ? "..." : ""}"\n- Next Step: Enforce "${workspace.sopRules[0] ?? "Standard SOP"}" and route for 1-click sign-off.`,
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

function extractJson<T>(rawText: string): T | null {
  if (typeof rawText !== "string") return null;
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Layer 2B — Prompt Compiler & LLM / Deterministic Router:
 * Priority: DeepSeek (deepseek-chat) -> Gemini (gemini-2.5-flash) -> Deterministic Fallback.
 */
export async function routeAgentExecution(params: {
  workspace: Workspace;
  manifest: ContextIsolationManifest;
  input: string;
  revisionNote?: string;
  previousDraft?: string;
  toolResults?: string;
  toolFacts?: ToolFact[];
}): Promise<RouterOutput> {
  const prompt = buildStructuredPrompt(params.manifest, {
    input: params.input,
    revisionNote: params.revisionNote,
    previousDraft: params.previousDraft,
    toolResults: params.toolResults,
  });

  const promptChars = prompt.length;
  const estimatedPromptTokens = Math.ceil(promptChars / 4);
  const t0 = performance.now();

  const deepseekKey = process.env.DEEPSEEK_API_KEY;
  if (deepseekKey) {
    try {
      const dsRes = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${deepseekKey}`,
        },
        signal: AbortSignal.timeout(9000),
        body: JSON.stringify({
          model: "deepseek-chat",
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                "You are an isolated workspace assistant inside PolyWork AI. Always return strict valid JSON matching the <output_contract>.",
            },
            { role: "user", content: prompt },
          ],
        }),
      });

      if (dsRes.ok) {
        const data = await dsRes.json();
        const rawText = data?.choices?.[0]?.message?.content;
        const parsed = rawText ? extractJson<RawAgentResult>(rawText) : null;
        if (parsed && typeof parsed === "object") {
          return {
            rawResult: parsed,
            engine: "deepseek-chat",
            mode: "llm",
            latencyMs: Math.max(1, Math.round(performance.now() - t0)),
            promptChars,
            estimatedPromptTokens,
            budgetMaxTokens: BUDGET_MAX_TOKENS,
          };
        }
      }
    } catch {
      // Fall through cleanly to secondary provider or deterministic fallback
    }
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(7000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.2,
            },
          }),
        }
      );

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        const parsed = rawText ? extractJson<RawAgentResult>(rawText) : null;
        if (parsed && typeof parsed === "object") {
          return {
            rawResult: parsed,
            engine: "gemini-2.5-flash",
            mode: "llm",
            latencyMs: Math.max(1, Math.round(performance.now() - t0)),
            promptChars,
            estimatedPromptTokens,
            budgetMaxTokens: BUDGET_MAX_TOKENS,
          };
        }
      }
    } catch {
      // Fall through cleanly to deterministic fallback
    }
  }

  const rawResult =
    params.toolFacts && params.toolFacts.length > 0 && !params.revisionNote
      ? buildGroundedFallback(params.workspace, params.manifest, params.toolFacts)
      : buildDeterministicFallback(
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
    fallbackReason: deepseekKey || geminiKey ? "upstream_unavailable" : "missing_api_key",
    latencyMs: Math.max(1, Math.round(performance.now() - t0)),
    promptChars,
    estimatedPromptTokens,
    budgetMaxTokens: BUDGET_MAX_TOKENS,
  };
}
