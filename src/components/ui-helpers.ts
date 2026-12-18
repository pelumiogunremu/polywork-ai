import {
  AccentColor,
  ActivityActionType,
  ActivityStep,
  BlockedWorkspaceRef,
  PriorityLevel,
  Workspace,
} from "@/types/polywork";

export const ACCENT_STYLES: Record<
  AccentColor,
  {
    dot: string;
    activeRing: string;
    softBg: string;
    softText: string;
    softBorder: string;
    pillBg: string;
  }
> = {
  blue: {
    dot: "bg-blue-500",
    activeRing: "border-blue-300 bg-blue-50/70 ring-1 ring-blue-200",
    softBg: "bg-blue-50",
    softText: "text-blue-700",
    softBorder: "border-blue-200",
    pillBg: "bg-blue-100/80 text-blue-800",
  },
  amber: {
    dot: "bg-amber-500",
    activeRing: "border-amber-300 bg-amber-50/70 ring-1 ring-amber-200",
    softBg: "bg-amber-50",
    softText: "text-amber-800",
    softBorder: "border-amber-200",
    pillBg: "bg-amber-100/80 text-amber-900",
  },
  emerald: {
    dot: "bg-emerald-500",
    activeRing: "border-emerald-300 bg-emerald-50/70 ring-1 ring-emerald-200",
    softBg: "bg-emerald-50",
    softText: "text-emerald-700",
    softBorder: "border-emerald-200",
    pillBg: "bg-emerald-100/80 text-emerald-800",
  },
  violet: {
    dot: "bg-violet-500",
    activeRing: "border-violet-300 bg-violet-50/70 ring-1 ring-violet-200",
    softBg: "bg-violet-50",
    softText: "text-violet-700",
    softBorder: "border-violet-200",
    pillBg: "bg-violet-100/80 text-violet-800",
  },
  rose: {
    dot: "bg-rose-500",
    activeRing: "border-rose-300 bg-rose-50/70 ring-1 ring-rose-200",
    softBg: "bg-rose-50",
    softText: "text-rose-700",
    softBorder: "border-rose-200",
    pillBg: "bg-rose-100/80 text-rose-800",
  },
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
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "P1":
      return "bg-amber-50 text-amber-800 border-amber-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

/**
 * Strips any internal rule prefixes (like "[SOP-1]") or jargon words
 * so all UI copy stays plain English.
 */
export function cleanPlainEnglish(text: string): string {
  return text
    .replace(/^\[[A-Z]+-\d+\]\s*/i, "")
    .replace(/\bSOPs?\b/g, "rules")
    .replace(/\bP0\b/g, "Urgent")
    .replace(/\bP1\b/g, "Important")
    .trim();
}

export function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function createFrontendStep(
  actionType: ActivityActionType,
  badge: string,
  summary: string
): ActivityStep {
  return {
    id: `fe_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    actor: "FRONTEND",
    actionType,
    badge,
    summary,
    timestamp: nowTimeLabel(),
  };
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
    }));
}
