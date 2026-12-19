/**
 * Simulated app world.
 *
 * PolyWork is a prototype: the "connected apps" are simulated. This module gives the
 * simulation the same *behaviour contract* a live integration would have:
 *  - reads return real records from per-job state (not canned strings),
 *  - writes validate against that state (missing targets fail, gates block),
 *  - successful writes mutate the state, so later reads / briefs reflect them,
 *  - disconnected apps cannot be read or written.
 *
 * The world is plain JSON and lives on `workspace.simWorld`, so it is persisted by the
 * client with the rest of the workspace and travels with every request (server stays
 * stateless). To go live later, replace `read.ts` / `write.ts` with real MCP calls that
 * return the same result shapes.
 */

export type SimAppId =
  | "linear"
  | "github"
  | "slack"
  | "email"
  | "sheets"
  | "calendar"
  | "buffer"
  | "classroom"
  | "whatsapp"
  | "paystack"
  | "figma"
  | "notion"
  | "trello"
  | "attio";

export type SimArchetype =
  | "ops"
  | "marketing"
  | "instructor"
  | "freelance"
  | "generic";

export type SimSeverity = "incident" | "action" | "fyi";

export interface SimFlag {
  severity: SimSeverity;
  /** What is wrong, in plain English (this is what a sweep / read surfaces). */
  summary: string;
  /** What a sensible operator would do about it. */
  action: string;
}

export type SimFieldValue = string | number | boolean;

export interface SimRecord {
  id: string;
  kind: string;
  title: string;
  fields: Record<string, SimFieldValue>;
  flag?: SimFlag;
  /** Set when an approved write dealt with this record. */
  handled?: boolean;
}

export interface SimWriteLog {
  id: string;
  app: SimAppId;
  method: string;
  targetId?: string;
  at: string;
  ok: boolean;
  detail: string;
}

export interface SimWorld {
  v: 1;
  archetype: SimArchetype;
  /** Increments on every state-changing write. */
  rev: number;
  apps: Partial<Record<SimAppId, SimRecord[]>>;
  writes: SimWriteLog[];
}

export interface SimReadResult {
  appId: SimAppId;
  appName: string;
  method: string;
  ok: boolean;
  error?: string;
  records: SimRecord[];
  total: number;
  flagged: number;
  /** One-line, human summary (used in Live Activity). */
  summary: string;
  /** One line per record, used as grounding for the model. */
  lines: string[];
  latencyMs: number;
}

export interface SimIntent {
  app: SimAppId;
  method: string;
  targetId?: string;
  note: string;
}

export interface SimActionResult {
  app: SimAppId;
  appName: string;
  method: string;
  ok: boolean;
  blocked: boolean;
  targetId?: string;
  actionTitle: string;
  resultDetail: string;
  latencyMs: number;
  deepLink?: string;
}

export interface SimGateResult {
  id: string;
  name: string;
  passed: boolean;
  reason: string;
}
