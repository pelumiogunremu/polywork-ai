import {
  AccentColor,
  ActivityActionType,
  ActivityStep,
  BlockedWorkspaceRef,
  PriorityLevel,
  Workspace,
} from "@/types/polywork";

export const ACCENT_DOT: Record<AccentColor, string> = {
  blue: "bg-[#3B82F6]",
  amber: "bg-[#D97706]",
  emerald: "bg-[#147A4B]",
  violet: "bg-[#6B3FC2]",
  rose: "bg-[#B91C1C]",
};

export const ACCENT_PILL: Record<AccentColor, string> = {
  blue: "bg-[#EBF2FE] text-[#1D4ED8]",
  amber: "bg-[#FEF3DC] text-[#92400E]",
  emerald: "bg-[#E6F6EE] text-[#147A4B]",
  violet: "bg-[#F1ECFD] text-[#6B3FC2]",
  rose: "bg-[#FEECEC] text-[#B91C1C]",
};

export function formatPriorityLabel(priority: PriorityLevel): string {
  switch (priority) {
    case "P0":
      return "Urgent";
    case "P1":
      return "Important";
    default:
      return "Normal";
  }
}

export function formatPriorityClass(priority: PriorityLevel): string {
  switch (priority) {
    case "P0":
      return "bg-[#FEECEC] text-[#B91C1C]";
    case "P1":
      return "bg-[#FEF3DC] text-[#92400E]";
    default:
      return "bg-[#EDF1F7] text-[#475569]";
  }
}

/**
 * Strips internal rule prefixes (like "[SOP-1]") or jargon words
 * so all UI copy stays plain English.
 */
export function cleanPlainEnglish(text: string): string {
  return text
    .replace(/^\[[A-Z]+-\d+\]\s*/i, "")
    .replace(/^(?:rules|rule|sop|red|mem)-\d+\s*[:\-]\s*/i, "")
    .replace(/\bSOPs?\b/g, "rules")
    .replace(/\bP0\b/g, "Urgent")
    .replace(/\bP1\b/g, "Important")
    .trim();
}

/**
 * Consistent 24-hour HH:MM:SS timestamp for frontend steps.
 */
export function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/**
 * Normalizes 12-hour AM/PM timestamps (e.g. "09:15:04 PM") into
 * consistent 24-hour HH:MM:SS format so frontend & backend match 100%.
 */
export function normalizeTimestamp24(ts: string): string {
  const match = ts
    .trim()
    .match(/^(\d{1,2}):(\d{2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return ts;
  let hours = parseInt(match[1], 10);
  const mins = match[2];
  const secs = match[3];
  const period = match[4].toUpperCase();
  if (period === "PM" && hours < 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${mins}:${secs}`;
}

export function createFrontendStep(
  actionType: ActivityActionType,
  badge: string,
  summary: string,
  extra?: {
    appName?: string;
    protocol?: "MCP" | "SHIELD" | "AI" | "GATE";
    taskLabel?: string;
  }
): ActivityStep {
  return {
    id: `fe_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    actor: "FRONTEND",
    actionType,
    badge,
    summary,
    timestamp: nowTimeLabel(),
    ...extra,
  };
}

export async function safeJson<T = Record<string, unknown>>(
  res: Response
): Promise<T> {
  try {
    return (await res.json()) as T;
  } catch {
    return {} as T;
  }
}

export function getSiblingWorkspaces(
  workspaces: Workspace[],
  activeId: string
): BlockedWorkspaceRef[] {
  return workspaces
    .filter((w) => w.id !== activeId)
    .map((w) => ({
      id: w.id,
      name: w.name,
      org: w.org,
      accountIdentity: w.accountIdentity,
    }));
}
