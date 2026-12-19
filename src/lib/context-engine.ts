import {
  BlockedWorkspaceRef,
  ContextIsolationManifest,
  ExecutionMode,
  IsolationAudit,
  Workspace,
} from "@/types/polywork";

/**
 * Builds an immutable Context Isolation Manifest for a single workspace,
 * indexing SOP rules, red-line boundaries, and learned patterns while explicitly
 * blocking all sibling workspaces.
 */
export function buildIsolationManifest(
  active: Workspace,
  siblingWorkspaces: BlockedWorkspaceRef[],
  mode: ExecutionMode
): ContextIsolationManifest {
  const createdAt = new Date().toISOString();
  const manifestId = `iso_${active.id}_${Date.now()}`;

  const blockedWorkspaces = siblingWorkspaces.filter((w) => w.id !== active.id);
  const activeLower = `${active.name} ${active.org}`.toLowerCase();

  const forbiddenTermsSet = new Set<string>();
  for (const bw of blockedWorkspaces) {
    const candidates = [bw.org, bw.name];
    for (const phrase of candidates) {
      const cleaned = phrase.trim();
      if (cleaned.length >= 4 && !activeLower.includes(cleaned.toLowerCase())) {
        forbiddenTermsSet.add(cleaned);
      }
    }
  }

  return {
    manifestId,
    createdAt,
    mode,
    loadedContext: {
      workspaceId: active.id,
      name: active.name,
      org: active.org,
      role: active.role,
      workMode: active.workMode,
      accountIdentity: active.accountIdentity,
      agentPersona: active.agentPersona,
      routineCadence: active.routineCadence,
      connectedTools: active.connectedTools,
      sopRules: active.sopRules.map((text, idx) => ({
        id: `SOP-${String(idx + 1).padStart(2, "0")}`,
        text,
      })),
      neverDoRules: active.neverDoRules ?? [],
      learnedPatterns: active.learnedPatterns.map((pattern, idx) => ({
        id: `MEM-${String(idx + 1).padStart(2, "0")}`,
        pattern,
      })),
    },
    blockedWorkspaces,
    antiBleedPolicy: {
      forbiddenTerms: Array.from(forbiddenTermsSet),
      enforceZeroCrossWorkspaceRefs: true,
    },
  };
}

/**
 * Compiles an XML-bounded prompt separating trusted workspace policy,
 * account scope, and red-line boundaries from untrusted input.
 */
export function buildStructuredPrompt(
  manifest: ContextIsolationManifest,
  params: {
    input: string;
    revisionNote?: string;
    previousDraft?: string;
  }
): string {
  const { loadedContext: loaded, blockedWorkspaces, antiBleedPolicy } = manifest;

  const boundaryBlock = `<workspace_boundary id="${loaded.workspaceId}" manifest="${manifest.manifestId}">
  <identity>
    <name>${loaded.name}</name>
    <org>${loaded.org}</org>
    <role>${loaded.role} (${loaded.workMode} Mode)</role>
    <account_scope>${loaded.accountIdentity}</account_scope>
    <persona>${loaded.agentPersona}</persona>
    <cadence>${loaded.routineCadence}</cadence>
    <connected_tools>${loaded.connectedTools.join(", ")}</connected_tools>
  </identity>
  <anti_bleed_guard>
    STRICT ISOLATION: Operate ONLY for "${loaded.name}" (${loaded.org}) under account ${loaded.accountIdentity}.
    BLOCKED WORKSPACES (NEVER reference, leak, or infer from):
${blockedWorkspaces.length > 0 ? blockedWorkspaces.map((b) => `    - ${b.name} (${b.org}) [${b.id}]`).join("\n") : "    - None"}
    FORBIDDEN TERMS: ${antiBleedPolicy.forbiddenTerms.join(" | ") || "None"}
  </anti_bleed_guard>
</workspace_boundary>`;

  const sopBlock = `<sop_guardrails>
${loaded.sopRules.map((r) => `  <rule id="${r.id}">${r.text}</rule>`).join("\n")}
</sop_guardrails>`;

  const redLinesBlock = `<red_line_boundaries>
${loaded.neverDoRules.length > 0 ? loaded.neverDoRules.map((r, i) => `  <never id="RED-${i + 1}">${r}</never>`).join("\n") : "  <never id=\"RED-1\">Never mix data or names from another job.</never>"}
</red_line_boundaries>`;

  const memoryBlock = `<routine_memory>
${loaded.learnedPatterns.map((m) => `  <memory id="${m.id}">${m.pattern}</memory>`).join("\n")}
</routine_memory>`;

  const taskBlock = params.revisionNote
    ? `<task_input mode="revision_loop">
  <original_input>${params.input}</original_input>
  <previous_draft>${params.previousDraft ?? ""}</previous_draft>
  <human_feedback>${params.revisionNote}</human_feedback>
  <instruction>Revise previous_draft to satisfy human_feedback while obeying all sop_guardrails and red_line_boundaries.</instruction>
</task_input>`
    : `<task_input mode="initial_execution">
  <raw_input>${params.input}</raw_input>
  <instruction>
    First, determine the intent of raw_input:
    - If the user is giving YOU (their personal workspace assistant) a direct execution task (e.g. "I want to design a screen on Figma", "Audit this repo", "Build a roadmap", "Grade this lab", "Review Linear tickets"), DO NOT write a reply email or say "Thanks for flagging this." Instead, act as their hands-on assistant and produce a concrete, actionable Execution Plan / Working Deliverable (exact screens, wireframe sections, components, steps, or audit findings ready to execute in that tool).
    - ONLY write an outbound email, Slack message, or WhatsApp reply when the user explicitly asks to email, message, reply to, follow up with, pitch, or escalate to another person.
    Always operate strictly through the ${loaded.role} lens, obey all sop_guardrails and red_line_boundaries, and keep output crisp and plain English.
  </instruction>
</task_input>`;

  const outputContract = `<output_contract>
Respond ONLY with valid JSON (no markdown fences):
{
  "title": "concise 6-10 word deliverable title",
  "priority": "P0 | P1 | Standard",
  "confidence": 85,
  "draftContent": "clear, ready-to-send or ready-to-execute deliverable in plain English",
  "sopApplied": ["plain-English rule applied"],
  "evidenceChecked": ["specific detail checked from input or connected tools"],
  "riskFlag": "optional short plain-English warning if a blocker, leak, or boundary violation exists, else empty string",
  "timeSavedMins": 30
}
</output_contract>`;

  return [
    boundaryBlock,
    sopBlock,
    redLinesBlock,
    memoryBlock,
    taskBlock,
    outputContract,
  ].join("\n\n");
}

/**
 * Deterministic post-generation audit verifying zero cross-workspace context bleed.
 */
export function verifyNoContextBleed(
  outputText: string,
  manifest: ContextIsolationManifest
): IsolationAudit {
  const lower = outputText.toLowerCase();
  const flaggedTokens = manifest.antiBleedPolicy.forbiddenTerms.filter((term) =>
    lower.includes(term.toLowerCase())
  );

  return {
    manifestId: manifest.manifestId,
    activeWorkspaceId: manifest.loadedContext.workspaceId,
    blockedWorkspaceIds: manifest.blockedWorkspaces.map((b) => b.id),
    bleedCheckPassed: flaggedTokens.length === 0,
    flaggedTokens,
  };
}
