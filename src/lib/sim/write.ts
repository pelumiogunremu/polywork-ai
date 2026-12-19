import { Workspace } from "@/types/polywork";
import { getMcpAppProfile } from "@/lib/mcp-catalog";
import {
  APP_LABEL,
  appDisplayName,
  canonicalApp,
  connectedApps,
  TICKET_ID_RE,
} from "./apps";
import { simLatency } from "./read";
import {
  SimActionResult,
  SimAppId,
  SimGateResult,
  SimIntent,
  SimRecord,
  SimWorld,
} from "./types";

export interface WriteContext {
  ws: Pick<
    Workspace,
    "org" | "accountIdentity" | "connectedTools" | "gates" | "people"
  >;
  world: SimWorld;
  title: string;
  content: string;
  targetApp: string;
  recipient: string;
  now: string;
}

export interface WriteOutcome {
  intents: SimIntent[];
  gates: SimGateResult[];
  results: SimActionResult[];
  world: SimWorld;
}

const WRITE_METHOD: Record<SimAppId, string> = {
  linear: "issues.update",
  github: "issues.comment",
  slack: "messages.post",
  email: "messages.send",
  sheets: "rows.append",
  calendar: "events.update",
  buffer: "posts.schedule",
  classroom: "grades.post",
  whatsapp: "messages.send",
  paystack: "invoices.update",
  figma: "frames.update",
  notion: "pages.update",
  trello: "cards.move",
  attio: "notes.create",
};

const DEEP_LINK: Record<SimAppId, string> = {
  linear: "https://linear.app",
  github: "https://github.com",
  slack: "https://app.slack.com/client",
  email: "https://mail.google.com",
  sheets: "https://docs.google.com/spreadsheets",
  calendar: "https://calendar.google.com",
  buffer: "https://publish.buffer.com",
  classroom: "https://classroom.google.com",
  whatsapp: "https://web.whatsapp.com",
  paystack: "https://dashboard.paystack.com",
  figma: "https://www.figma.com/files/recents",
  notion: "https://www.notion.so",
  trello: "https://trello.com",
  attio: "https://app.attio.com",
};

function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

function uniq<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

function words(text: string): string[] {
  return uniq(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 4)
  );
}

function overlap(a: string, b: string): number {
  const wb = new Set(words(b));
  return words(a).filter((w) => wb.has(w)).length;
}

function find(world: SimWorld, app: SimAppId, id: string): SimRecord | undefined {
  return (world.apps[app] || []).find((r) => r.id.toLowerCase() === id.toLowerCase());
}

/* ------------------------------------------------------------------ */
/* 1. Plan: turn an approved deliverable into concrete tool calls      */
/* ------------------------------------------------------------------ */

export function planWrites(ctx: WriteContext): SimIntent[] {
  const { ws, world, title, content, targetApp } = ctx;
  const text = `${title}\n${content}`;
  const connected = connectedApps(ws);
  const targetApps = targetApp
    .split(/\s*(?:\+|&|,)\s*/)
    .map((p) => canonicalApp(p))
    .filter((a): a is SimAppId => Boolean(a));

  const intents: SimIntent[] = [];
  const add = (
    app: SimAppId,
    targetId: string | undefined,
    note: string,
    required: boolean
  ) => {
    if (!connected.has(app) && !required) return;
    if (intents.some((i) => i.app === app && i.targetId === targetId)) return;
    intents.push({ app, method: WRITE_METHOD[app], targetId, note });
  };
  const isTarget = (a: SimAppId) => targetApps.includes(a);

  // Email — outbound messages
  if (
    isTarget("email") ||
    /\b(e-?mail|send|reply to|brief for|follow[- ]up)\b/i.test(text)
  ) {
    const thread = (world.apps.email || [])
      .map((r) => ({ r, s: overlap(r.title, text) }))
      .sort((a, b) => b.s - a.s)[0];
    add("email", thread && thread.s >= 2 ? thread.r.id : undefined, "send", isTarget("email"));
  }

  // Linear — every ticket id mentioned
  const ticketIds = uniq(text.match(TICKET_ID_RE) || []);
  for (const id of ticketIds) add("linear", id, "update", isTarget("linear"));
  if (ticketIds.length === 0 && isTarget("linear")) add("linear", undefined, "update", true);

  // Paystack — invoice ids, or the open invoice when payment is discussed
  const invoiceIds = uniq(text.match(/\bINV-\d+\b/g) || []);
  for (const id of invoiceIds) add("paystack", id, "update", isTarget("paystack"));
  if (invoiceIds.length === 0 && (isTarget("paystack") || /\b(invoice|deposit|payment)\b/i.test(text))) {
    const open = (world.apps.paystack || []).find((r) => r.fields.status !== "Paid");
    if (open || isTarget("paystack")) add("paystack", open?.id, "update", isTarget("paystack"));
  }

  // GitHub — #PR numbers
  const prIds = uniq(text.match(/#\d{1,5}\b/g) || []);
  for (const id of prIds) add("github", id, "comment", isTarget("github"));
  if (prIds.length === 0 && isTarget("github")) {
    const open = (world.apps.github || []).find((r) => r.flag && !r.handled);
    add("github", open?.id, "comment", true);
  }

  // Slack — only when we are actually posting
  if (
    isTarget("slack") ||
    /\b(post|reply|notify|message|escalate|send|announce)\b[^.\n]{0,40}(slack|#[a-z][\w-]+)/i.test(text)
  ) {
    const mentioned = (text.match(/#[a-z][\w-]+/gi) || []).map((c) => c.toLowerCase());
    const channels = world.apps.slack || [];
    const phrase = text.match(
      /\b(?:post|reply|notify|message|escalate|send|announce)\b[^.\n]{0,40}?(#[a-z][\w-]+)/i
    );
    const phrased = phrase?.[1]?.toLowerCase();
    const known =
      channels.find((c) => c.id.toLowerCase() === phrased) ||
      channels.find((c) => mentioned.includes(c.id.toLowerCase()));
    const target = known?.id || phrased || mentioned[0] || channels[0]?.id;
    add("slack", target, "post", isTarget("slack"));
  }

  // Calendar
  if (
    isTarget("calendar") ||
    /\b(attach|update|tag|add|schedule|move|reschedule|block|reroute|route|remove|cancel|decline|checklist)\b[^.\n]{0,50}\b(calendar|invite|event|meeting|demo|call|slot)\b/i.test(text)
  ) {
    const best = (world.apps.calendar || [])
      .map((r) => ({ r, s: overlap(r.title, text) }))
      .sort((a, b) => b.s - a.s)[0];
    add("calendar", best && best.s >= 1 ? best.r.id : undefined, "update", isTarget("calendar"));
  }

  // Buffer
  if (isTarget("buffer") || /\b(buffer|post queue|scheduled post|hold the .{0,20}post)\b/i.test(text)) {
    const best = (world.apps.buffer || [])
      .map((r) => ({ r, s: overlap(r.title, text) + (r.flag && !r.handled ? 1 : 0) }))
      .sort((a, b) => b.s - a.s)[0];
    add("buffer", best && best.s >= 1 ? best.r.id : undefined, "schedule", isTarget("buffer"));
  }

  // Sheets
  if (
    isTarget("sheets") ||
    /\b(update|append|log|record|add|write)\b[^.\n]{0,30}\b(sheets?|tracker|crm|scorecard)\b/i.test(text)
  ) {
    add("sheets", undefined, "append", isTarget("sheets"));
  }

  // Classroom — trainee ids
  const traineeIds = uniq(text.match(/\bTR-\d+\b/g) || []);
  for (const id of traineeIds) add("classroom", id, "post", isTarget("classroom"));
  if (traineeIds.length === 0 && isTarget("classroom")) add("classroom", undefined, "post", true);

  // WhatsApp
  if (isTarget("whatsapp") || /\bwhatsapp\b/i.test(text)) {
    const chat = world.apps.whatsapp?.[0];
    add("whatsapp", chat?.id, "send", isTarget("whatsapp"));
  }

  // Figma
  if (isTarget("figma") || (/\bfigma\b/i.test(text) && /\b(design|frames?|states?|screens?)\b/i.test(text))) {
    add("figma", world.apps.figma?.[0]?.id, "update", isTarget("figma"));
  }

  for (const generic of ["notion", "trello", "attio"] as SimAppId[]) {
    if (isTarget(generic)) add(generic, undefined, "update", true);
  }

  // Nothing recognisable: act on the primary target app (or fail honestly).
  if (intents.length === 0) {
    const fallback = targetApps[0];
    if (fallback) add(fallback, undefined, "update", true);
  }

  return intents;
}

/* ------------------------------------------------------------------ */
/* 2. Gates: real checks against world state                           */
/* ------------------------------------------------------------------ */

export function evaluateGates(
  ctx: WriteContext,
  intents: SimIntent[]
): { gates: SimGateResult[]; blocked: Map<number, string> } {
  const { ws, world, title, content } = ctx;
  const text = `${title}\n${content}`;
  const blocked = new Map<number, string>();
  const gates: SimGateResult[] = [];
  const indexOf = (apps: SimAppId[]) =>
    intents.map((i, idx) => (apps.includes(i.app) ? idx : -1)).filter((i) => i >= 0);

  const gateDefs = ws.gates && ws.gates.length > 0 ? ws.gates : [];
  for (const g of gateDefs) {
    const name = g.name;
    let passed = true;
    let reason = "Nothing in this action conflicts with the gate.";

    if (/kickoff/i.test(name)) {
      const clearing =
        /(clear|approve|green-?light|proceed|start|begin|go ahead)\b.{0,40}kickoff|kickoff.{0,40}(cleared|approved|confirmed|go ahead|starts?)/i.test(text) &&
        !/\b(hold|block|pending|withhold|not (yet )?(clear|approved)|until)\b/i.test(text);
      const unpaid = (world.apps.paystack || []).find((r) => r.fields.status !== "Paid");
      if (clearing && unpaid) {
        passed = false;
        reason = `${unpaid.id} is still ${unpaid.fields.status} — kickoff cannot be cleared.`;
        indexOf(["linear", "email", "github"]).forEach((i) => blocked.set(i, `${name}: ${reason}`));
      } else {
        reason = unpaid
          ? `Kickoff is not being cleared; ${unpaid.id} still ${unpaid.fields.status}.`
          : "Deposit proof on file.";
      }
    } else if (/creative|pre-publish/i.test(name)) {
      const bad = (world.apps.buffer || []).find((r) => r.fields.qa === "fail" && !r.handled);
      const publishing =
        /\b(publish|go live|schedule|approve)\b/i.test(text) &&
        !/\b(hold|pause|fix|correct|block)\w*\b/i.test(text);
      if (bad && publishing) {
        passed = false;
        reason = `"${bad.title}" fails creative QA (wrong date / missing UTM).`;
        indexOf(["buffer"]).forEach((i) => blocked.set(i, `${name}: ${reason}`));
      } else {
        reason = bad ? `"${bad.title}" is being held or fixed, not published.` : "Queue passes creative QA.";
      }
    } else if (/lead qualification/i.test(name)) {
      const risky = (world.apps.calendar || []).find(
        (r) => r.fields.leadQualified === false && Number(r.fields.noticeHours) < 72 && !r.handled
      );
      const confirming = /\b(confirm|keep|accept|approve)\b[^.\n]{0,40}\b(booking|call|slot)\b/i.test(text);
      if (risky && confirming) {
        passed = false;
        reason = `"${risky.title}" is unqualified with ${risky.fields.noticeHours}h notice (72h required).`;
        indexOf(["calendar", "email"]).forEach((i) => blocked.set(i, `${name}: ${reason}`));
      } else {
        reason = risky ? "Unqualified booking is being rerouted, not confirmed." : "No unqualified bookings.";
      }
    } else if (/classroom/i.test(name)) {
      const zero = /\b(automatic(ally)? (0|zero)|score of 0|0\/100|give (them )?a zero)\b/i.test(text);
      if (zero) {
        passed = false;
        reason = "Wrong-file uploads must get a resubmission window, not an automatic zero.";
        indexOf(["classroom"]).forEach((i) => blocked.set(i, `${name}: ${reason}`));
      } else {
        reason = "No automatic zeros; resubmission offered where needed.";
      }
    } else if (/scope/i.test(name)) {
      const freebie =
        /\b(include|add|build)\b[^.\n]{0,60}\b(at no (extra )?(cost|charge)|for free|same (price|milestone)|within (the )?\$?\d+)/i.test(text) &&
        !/\b(phase 2|add-on|quote|extra)\b/i.test(text);
      if (freebie) {
        passed = false;
        reason = "Drafts agrees to extra scope for free — quote it as a Phase 2 add-on.";
        indexOf(["whatsapp", "email"]).forEach((i) => blocked.set(i, `${name}: ${reason}`));
      } else {
        reason = "Extra requests are quoted as Phase 2, not absorbed.";
      }
    } else if (/sprint readiness/i.test(name)) {
      const addsToSprint =
        /\b(add|move|include|pull)\b[^.\n]{0,40}\bsprint\b/i.test(text) &&
        !/\b(lock|locked|hold|block|not)\b/i.test(text);
      if (addsToSprint) {
        passed = false;
        reason = "Unapproved scope cannot enter the sprint before spec approval.";
        indexOf(["linear", "slack"]).forEach((i) => blocked.set(i, `${name}: ${reason}`));
      } else {
        reason = "Sprint stays locked until specs are approved.";
      }
    } else {
      reason = "Approved by you before anything was sent.";
    }

    gates.push({ id: g.id, name, passed, reason });
  }

  return { gates, blocked };
}

/* ------------------------------------------------------------------ */
/* 3. Apply: mutate the world and return honest per-app results        */
/* ------------------------------------------------------------------ */

function addLabel(r: SimRecord, label: string): void {
  const cur = String(r.fields.labels ?? "none");
  r.fields.labels = cur === "none" ? label : cur.includes(label) ? cur : `${cur}, ${label}`;
}

export function executeWrites(ctx: WriteContext): WriteOutcome {
  const world: SimWorld = JSON.parse(JSON.stringify(ctx.world));
  const { ws, title, content, recipient, now } = ctx;
  const text = `${title}\n${content}`;
  const lower = text.toLowerCase();
  const connected = connectedApps(ws);

  const intents = planWrites({ ...ctx, world });
  const { gates, blocked } = evaluateGates({ ...ctx, world }, intents);
  const results: SimActionResult[] = [];

  intents.forEach((intent, idx) => {
    const appName = appDisplayName(ws, intent.app);
    const profile = getMcpAppProfile(appName);
    const latencyMs =
      profile.handshakeMs + 20 + (hash(`${intent.app}:${intent.targetId}:${world.rev}`) % 90);
    const base = {
      app: intent.app,
      appName,
      method: intent.method,
      targetId: intent.targetId,
      latencyMs,
      deepLink: DEEP_LINK[intent.app],
    };
    const fail = (actionTitle: string, detail: string, isBlocked = false) => {
      results.push({
        ...base,
        ok: false,
        blocked: isBlocked,
        actionTitle,
        resultDetail: detail,
      });
      world.writes.push({
        id: `w_${world.writes.length + 1}`,
        app: intent.app,
        method: intent.method,
        targetId: intent.targetId,
        at: now,
        ok: false,
        detail,
      });
    };
    const succeed = (actionTitle: string, detail: string, mutated = true) => {
      results.push({ ...base, ok: true, blocked: false, actionTitle, resultDetail: detail });
      if (mutated) world.rev += 1;
      world.writes.push({
        id: `w_${world.writes.length + 1}`,
        app: intent.app,
        method: intent.method,
        targetId: intent.targetId,
        at: now,
        ok: true,
        detail,
      });
    };

    if (!connected.has(intent.app)) {
      return fail(
        `${APP_LABEL[intent.app]} not connected`,
        `${APP_LABEL[intent.app]} is not connected to ${ws.org}, so nothing was written. Connect it and approve again.`
      );
    }
    const gateReason = blocked.get(idx);
    if (gateReason) {
      return fail(`Blocked by gate · ${appName}`, gateReason, true);
    }

    const records = world.apps[intent.app] || (world.apps[intent.app] = []);
    const target = intent.targetId ? find(world, intent.app, intent.targetId) : undefined;

    switch (intent.app) {
      case "email": {
        const msgId = `msg-${world.rev + 1}`;
        records.push({
          id: msgId,
          kind: "sent",
          title,
          fields: {
            from: ws.accountIdentity,
            to: recipient,
            subject: title,
            characters: content.length,
          },
        });
        let extra = "";
        if (target) {
          target.fields.replied = true;
          target.handled = true;
          extra = ` Marked thread "${target.title}" as replied.`;
        }
        return succeed(
          `Sent to ${recipient}`,
          `Sent "${title}" from ${ws.accountIdentity} to ${recipient} (${msgId}).${extra}`
        );
      }

      case "linear": {
        if (!target) {
          return fail(
            "Issue not found",
            intent.targetId
              ? `Linear returned "issue ${intent.targetId} not found" in ${ws.org}. Nothing was changed.`
              : "No Linear issue could be identified in the deliverable, so nothing was changed."
          );
        }
        const changes: string[] = [];
        if (target.fields.assignee === "none" && /\b(assign|owner)\b/i.test(lower)) {
          target.fields.assignee = "Engineering Lead";
          changes.push("assigned to Engineering Lead");
        }
        if (/\b(block|hold|escalat\w*|verif\w*)\b/i.test(lower) && target.fields.status !== "Done") {
          addLabel(target, "blocked-pending-verification");
          changes.push('label "blocked-pending-verification"');
        }
        if (target.fields.qaSignoff === "none" && /\bqa\b/i.test(lower)) {
          target.fields.qaSignoff = "requested";
          addLabel(target, "needs-qa");
          changes.push("QA sign-off requested");
        }
        target.fields.comments = Number(target.fields.comments || 0) + 1;
        changes.push("comment added");
        target.handled = true;
        return succeed(
          `Updated ${target.id}`,
          `${target.id} "${target.title}": ${changes.join(", ")}. Status remains ${target.fields.status}.`
        );
      }

      case "paystack": {
        if (!target) {
          return fail(
            "Invoice not found",
            intent.targetId
              ? `Paystack found no invoice ${intent.targetId}. Nothing was changed.`
              : "No open invoice exists to update."
          );
        }
        const status = String(target.fields.status);
        if (status === "Paid") {
          target.handled = true;
          return succeed(
            `Checked ${target.id}`,
            `${target.id} is already Paid — no reminder was needed, so no hold was placed.`,
            false
          );
        }
        target.fields.reminders = Number(target.fields.reminders || 0) + 1;
        const hold = /\b(hold|kickoff|pending)\b/i.test(lower);
        if (hold) target.fields.kickoffHold = true;
        target.handled = true;
        return succeed(
          `Updated ${target.id}`,
          `${target.id} (${target.fields.amount}) is ${status}${
            target.fields.overdueDays ? `, ${target.fields.overdueDays} days overdue` : ""
          }. Reminder #${target.fields.reminders} queued${hold ? "; kickoff hold placed" : ""}.`
        );
      }

      case "github": {
        if (!target) {
          return fail(
            "PR not found",
            intent.targetId
              ? `GitHub found no pull request or issue ${intent.targetId}. Nothing was posted.`
              : "No pull request could be identified in the deliverable."
          );
        }
        target.fields.comments = Number(target.fields.comments || 0) + 1;
        if (/\breview/i.test(lower)) target.fields.reviewers = Math.max(1, Number(target.fields.reviewers || 0));
        target.handled = true;
        return succeed(
          `Commented on ${target.id}`,
          `Comment posted on ${target.id} "${target.title}" (checks: ${target.fields.checks}${
            /\breview/i.test(lower) ? "; reviewer requested" : ""
          }).`
        );
      }

      case "slack": {
        if (!target) {
          return fail(
            "Channel not found",
            `Slack returned channel_not_found${intent.targetId ? ` for ${intent.targetId}` : ""}. Nothing was posted.`
          );
        }
        target.fields.posts = Number(target.fields.posts || 0) + 1;
        target.fields.lastMessage = `[PolyWork · ${ws.accountIdentity}] ${title}`;
        target.handled = true;
        return succeed(`Posted in ${target.id}`, `Posted "${title}" to ${target.id} as ${ws.accountIdentity}.`);
      }

      case "calendar": {
        if (!target) {
          return fail("Event not found", "No matching calendar event was found to update.");
        }
        const reroute = /\b(reroute|route|move|cancel|decline|remove)\b/i.test(lower);
        if (reroute && target.fields.leadQualified === false) {
          target.fields.status = "rerouted to Starter Bundle clinic";
          target.fields.notes = "3-question brief requested";
          target.handled = true;
          return succeed(
            `Rerouted ${target.id}`,
            `"${target.title}" removed from ${target.fields.with}'s calendar; lead rerouted to the Starter Bundle clinic.`
          );
        }
        target.fields.notes = "Pre-flight checklist attached";
        target.handled = true;
        return succeed(
          `Updated ${target.id}`,
          `Notes attached to "${target.title}" (${target.fields.when} ${target.fields.time}).`
        );
      }

      case "buffer": {
        if (!target) return fail("Post not found", "No scheduled post matched the deliverable.");
        const changes: string[] = [];
        if (/\b(hold|pause)\w*\b/i.test(lower)) {
          target.fields.status = "held";
          changes.push("held from publishing");
        }
        if (/\bdec(ember)?\.?\s*19\b|\b(correct|fix)\w*\b[^.\n]{0,20}\bdate\b/i.test(lower)) {
          target.fields.eventDateInPost = String(target.fields.expectedEventDate);
          changes.push(`event date corrected to ${target.fields.expectedEventDate}`);
        }
        if (/\butm\b/i.test(lower)) {
          target.fields.utm = "ok";
          changes.push("UTM tags added");
        }
        if (target.fields.eventDateInPost === target.fields.expectedEventDate && target.fields.utm === "ok") {
          target.fields.qa = "pass";
        }
        if (changes.length === 0) {
          return succeed(
            `Reviewed ${target.id}`,
            `No change made to "${target.title}" — the deliverable did not specify a fix.`,
            false
          );
        }
        target.handled = target.fields.status === "held" || target.fields.qa === "pass";
        return succeed(`Updated ${target.id}`, `"${target.title}": ${changes.join(", ")}.`);
      }

      case "sheets": {
        const rowId = `row-${world.rev + 1}`;
        records.push({
          id: rowId,
          kind: "row",
          title,
          fields: { addedBy: "PolyWork", summary: content.replace(/\s+/g, " ").slice(0, 120) },
        });
        const related = records.filter((r) => r.flag && !r.handled && r.id !== rowId && overlap(r.title, text) >= 2);
        related.forEach((r) => (r.handled = true));
        return succeed(
          `Appended ${rowId}`,
          `Row ${rowId} added to the tracker${related.length ? `; resolved "${related.map((r) => r.title).join('", "')}"` : ""}.`
        );
      }

      case "classroom": {
        if (!target) {
          return fail(
            "Submission not found",
            intent.targetId
              ? `Classroom found no submission for ${intent.targetId}. Nothing was posted.`
              : "No trainee could be identified in the deliverable."
          );
        }
        target.fields.feedback = "posted";
        if (/\b(re-?upload|resubmi\w*)\b/i.test(lower)) target.fields.resubmission = "requested (24h)";
        target.handled = true;
        return succeed(
          `Posted feedback to ${target.id}`,
          `Feedback posted on ${target.id} (${target.fields.file})${
            target.fields.resubmission ? "; resubmission window opened — no automatic zero" : ""
          }.`
        );
      }

      case "whatsapp": {
        if (!target) return fail("Chat not found", "No WhatsApp chat is synced for this job.");
        target.fields.replied = true;
        target.handled = true;
        return succeed(`Replied in ${target.title}`, `Message sent to "${target.title}" from ${ws.accountIdentity}.`);
      }

      case "figma": {
        if (!target) return fail("File not found", "No Figma file is connected to this job.");
        target.fields.notes = Number(target.fields.notes || 0) + 1;
        target.handled = true;
        return succeed(
          `Updated ${target.title}`,
          `Spec notes added to "${target.title}" (${target.fields.frames} frames; ${target.fields.missing} documented).`
        );
      }

      default: {
        const id = `act-${world.rev + 1}`;
        records.push({ id, kind: "action", title, fields: { by: "PolyWork" } });
        return succeed(`Updated ${appName}`, `Recorded "${title}" in ${appName} (${id}).`);
      }
    }
  });

  return { intents, gates, results, world };
}

export { simLatency };
