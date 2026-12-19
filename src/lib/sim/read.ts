import { Workspace } from "@/types/polywork";
import { getMcpAppProfile } from "@/lib/mcp-catalog";
import { appDisplayName, APP_LABEL, connectedApps } from "./apps";
import { SimAppId, SimReadResult, SimRecord, SimWorld } from "./types";

const READ_METHOD: Record<SimAppId, string> = {
  linear: "issues.search",
  github: "pulls.list",
  slack: "channels.history",
  email: "threads.list",
  sheets: "sheets.readRange",
  calendar: "events.list",
  buffer: "queue.list",
  classroom: "submissions.list",
  whatsapp: "chats.recent",
  paystack: "invoices.list",
  figma: "files.get",
  notion: "pages.search",
  trello: "cards.get",
  attio: "deals.list",
};

export function readMethodFor(app: SimAppId): string {
  return READ_METHOD[app];
}

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

/** Deterministic, realistic-looking latency (same input → same ms, varies by app/state). */
export function simLatency(app: SimAppId, name: string, rev: number, salt = ""): number {
  const profile = getMcpAppProfile(name);
  return profile.discoverMs + 30 + (hash(`${app}:${rev}:${salt}`) % 70);
}

function tokens(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .split(/[^a-z0-9#\-.]+/)
        .filter((t) => t.length >= 4)
    )
  );
}

function fieldBlob(r: SimRecord): string {
  return `${r.id} ${r.title} ${Object.values(r.fields).join(" ")}`.toLowerCase();
}

function describe(r: SimRecord): string {
  const fields = Object.entries(r.fields)
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  const status = r.handled
    ? " ✓ handled by an earlier approved action"
    : r.flag
      ? ` ⚠ ${r.flag.summary}`
      : "";
  return `${r.id} "${r.title}" [${fields}]${status}`;
}

/**
 * Read from a connected app. Behaves like a live MCP read:
 *  - fails if the app isn't connected to this job,
 *  - returns only records relevant to the request (+ anything flagged and still open),
 *  - reflects every earlier approved write.
 */
export function simRead(
  ws: Pick<Workspace, "connectedTools" | "org">,
  world: SimWorld,
  app: SimAppId,
  requestText: string
): SimReadResult {
  const appName = appDisplayName(ws, app);
  const method = READ_METHOD[app];

  if (!connectedApps(ws).has(app)) {
    return {
      appId: app,
      appName,
      method,
      ok: false,
      error: `${APP_LABEL[app]} is not connected to ${ws.org}.`,
      records: [],
      total: 0,
      flagged: 0,
      summary: `${APP_LABEL[app]} is not connected to ${ws.org} — connect it first, then run this again.`,
      lines: [],
      latencyMs: 0,
    };
  }

  const all = world.apps[app] || [];
  const toks = tokens(requestText);
  const lowerReq = requestText.toLowerCase();

  const scored = all
    .map((r) => {
      const blob = fieldBlob(r);
      let score = lowerReq.includes(r.id.toLowerCase()) ? 6 : 0;
      for (const t of toks) if (blob.includes(t)) score += 1;
      return { r, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.r);

  const open = all.filter((r) => r.flag && !r.handled);
  const picked: SimRecord[] = [];
  for (const r of [...scored, ...open]) {
    if (!picked.includes(r)) picked.push(r);
    if (picked.length >= 6) break;
  }
  // A board/list read returns a useful slice even when nothing matches the keywords exactly.
  for (const r of all) {
    if (picked.length >= Math.min(4, all.length)) break;
    if (!picked.includes(r)) picked.push(r);
  }

  const flagged = picked.filter((r) => r.flag && !r.handled).length;
  const latencyMs = simLatency(app, appName, world.rev, requestText.slice(0, 24));

  const summary =
    all.length === 0
      ? `${method} returned 0 records — nothing synced for ${ws.org} in ${appName} yet.`
      : `${method} → read ${picked.length} of ${all.length} records (${picked
          .map((r) => r.id)
          .join(", ")})${flagged ? ` · ${flagged} ${flagged === 1 ? "needs" : "need"} attention` : " · nothing needs attention"}.`;

  return {
    appId: app,
    appName,
    method,
    ok: true,
    records: picked,
    total: all.length,
    flagged,
    summary,
    lines: picked.map((r) => `[${app}:${r.id}] ${describe(r)}`),
    latencyMs,
  };
}

/** Open (unhandled, flagged) items across every connected app — what a sweep surfaces. */
export function openFlags(
  ws: Pick<Workspace, "connectedTools">,
  world: SimWorld
): { app: SimAppId; record: SimRecord }[] {
  const connected = connectedApps(ws);
  const out: { app: SimAppId; record: SimRecord }[] = [];
  for (const [app, records] of Object.entries(world.apps) as [SimAppId, SimRecord[]][]) {
    if (!connected.has(app)) continue;
    for (const record of records || []) {
      if (record.flag && !record.handled) out.push({ app, record });
    }
  }
  const rank = { incident: 0, action: 1, fyi: 2 } as const;
  return out.sort((a, b) => rank[a.record.flag!.severity] - rank[b.record.flag!.severity]);
}
