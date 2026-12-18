import { ReviewItem, Workspace } from "@/types/polywork";

const PLACEHOLDER_MEMORY =
  "New workspace — learning your review preferences.";

/**
 * Distills a human gate action (Approve, Edit+Approve, or Request Revision)
 * into a concise learned routine pattern for that specific workspace.
 */
export function deriveMemoryDelta(
  action: "approve" | "revise",
  item: ReviewItem,
  editedContent?: string,
  revisionNote?: string
): string | undefined {
  if (action === "revise" && revisionNote?.trim()) {
    const cleanNote = revisionNote.trim().slice(0, 96);
    return `Revision rule: "${cleanNote}"`;
  }

  if (action === "approve") {
    const wasEdited =
      typeof editedContent === "string" &&
      editedContent.trim() !== item.draftContent.trim();

    if (wasEdited) {
      return `Refined output style on "${item.title.slice(0, 48)}" (human-edited before sign-off).`;
    }

    if (item.reasoning.sopApplied[0]) {
      return `Confirmed SOP preference: ${item.reasoning.sopApplied[0].slice(0, 88)}`;
    }
  }

  return undefined;
}

/**
 * Appends a new learned pattern to a workspace without duplicates,
 * capping at the 8 most recent patterns so prompt budgets stay lean.
 */
export function applyMemoryDeltaToWorkspace(
  workspace: Workspace,
  delta?: string
): Workspace {
  if (!delta) return workspace;

  const existing = workspace.learnedPatterns.filter(
    (p) => p !== PLACEHOLDER_MEMORY && p !== delta
  );

  return {
    ...workspace,
    learnedPatterns: [delta, ...existing].slice(0, 8),
  };
}
