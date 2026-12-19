import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;
import { buildIsolationManifest, verifyNoContextBleed } from "@/lib/context-engine";
import {
  listExecutionReceipts,
  recordExecutionReceipt,
} from "@/lib/store/execution-log";
import { ensureWorld, executeWrites } from "@/lib/sim";
import {
  ActivityStep,
  BlockedWorkspaceRef,
  ExecutedAppAction,
  ExecutionReceipt,
  Workspace,
} from "@/types/polywork";

interface DispatchBody {
  workspace: Workspace;
  siblingWorkspaces?: BlockedWorkspaceRef[];
  reviewItemId: string;
  title: string;
  finalContent: string;
  targetApp?: string;
  recipient?: string;
  webhookUrl?: string;
  actionKind?: "execute" | "send";
}

export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get("workspaceId") || undefined;
  return NextResponse.json({
    receipts: listExecutionReceipts(workspaceId),
  });
}

function clock(ms: number): string {
  return new Date(ms).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as DispatchBody;
    const {
      workspace,
      siblingWorkspaces = [],
      reviewItemId,
      title,
      finalContent,
      targetApp,
      recipient,
    } = body;

    if (!workspace?.id || !reviewItemId || !finalContent?.trim()) {
      return NextResponse.json(
        { error: "workspace, reviewItemId, and finalContent are required." },
        { status: 400 }
      );
    }

    const t0 = Date.now();
    let cursor = 0;
    const stamp = (ms: number) => {
      cursor += Math.max(1, ms);
      return clock(t0 + cursor);
    };

    // Final pre-dispatch privacy check right before write execution
    const manifest = buildIsolationManifest(
      workspace,
      siblingWorkspaces,
      "initial_execution"
    );
    const audit = verifyNoContextBleed(`${title}\n${finalContent}`, manifest);

    if (!audit.bleedCheckPassed) {
      const blockedSteps: ActivityStep[] = [
        {
          id: `step_blocked_${Date.now()}`,
          actor: "BACKEND",
          actionType: "BLOCKED",
          badge: "BLOCKED · Mix-Up Shield",
          summary: `Blocked write to ${targetApp || workspace.connectedTools[0] || "Email"}! Caught reference to another job (${audit.flaggedTokens.join(", ")}) inside ${workspace.org}.`,
          timestamp: stamp(26),
          protocol: "SHIELD",
        },
      ];
      return NextResponse.json(
        {
          error: `Blocked write execution: found reference to another job (${audit.flaggedTokens.join(", ")}).`,
          flaggedTokens: audit.flaggedTokens,
          activitySteps: blockedSteps,
        },
        { status: 409 }
      );
    }

    const app = targetApp || workspace.connectedTools[0] || "Email";
    const to = recipient || workspace.people?.reportsTo || "Team";
    const activeWebhook = (
      body.webhookUrl ||
      workspace.connectors?.webhookUrl ||
      process.env.DEMO_WEBHOOK_URL ||
      ""
    ).trim();

    // ---- Execute against the job's app state (gates, validation, real mutations) ----
    const world = ensureWorld(workspace);
    const outcome = executeWrites({
      ws: workspace,
      world,
      title,
      content: finalContent,
      targetApp: app,
      recipient: to,
      now: new Date().toISOString(),
    });

    const okResults = outcome.results.filter((r) => r.ok);
    const gateBlocks = outcome.results.filter((r) => r.blocked);
    const baseTs = Date.now();

    const gateSteps: ActivityStep[] = outcome.gates.map((g, idx) => ({
      id: `step_gate_${baseTs + idx}`,
      actor: "BACKEND" as const,
      actionType: g.passed ? ("LOCK" as const) : ("BLOCKED" as const),
      agentName: "Rules & Gate Sub-Agent",
      badge: `${g.name} · ${g.passed ? "Passed" : "Blocked"}`,
      summary: g.reason,
      timestamp: stamp(24 + idx * 6),
      protocol: "GATE" as const,
      latencyMs: 24 + idx * 6,
    }));

    // Everything failed or was blocked → nothing happened; the item stays pending (like a live failure).
    if (outcome.results.length > 0 && okResults.length === 0) {
      const first = outcome.results[0];
      const failedSteps: ActivityStep[] = [
        ...gateSteps,
        ...outcome.results.map((r, idx) => ({
          id: `step_fail_${baseTs + 10 + idx}`,
          actor: "BACKEND" as const,
          actionType: "BLOCKED" as const,
          agentName: "Execution Sub-Agent · MCP",
          badge: `${r.appName} · ${r.method} (${r.blocked ? "Blocked" : "Failed"})`,
          summary: r.resultDetail,
          timestamp: stamp(r.latencyMs),
          appName: r.appName,
          protocol: "MCP" as const,
          latencyMs: r.latencyMs,
        })),
      ];
      return NextResponse.json(
        {
          error: gateBlocks.length > 0
            ? `Blocked: ${first.resultDetail}`
            : `Nothing was sent: ${first.resultDetail}`,
          activitySteps: failedSteps,
        },
        { status: 422 }
      );
    }

    // Optional real webhook delivery (primary action only)
    let liveDelivery: { mode: "webhook" | "sandbox"; httpStatus?: number } = {
      mode: "sandbox",
    };
    if (activeWebhook && /^https?:\/\//i.test(activeWebhook)) {
      try {
        const hookRes = await fetch(activeWebhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(5000),
          body: JSON.stringify({
            text: `*[${workspace.org} · ${workspace.role}]* ${title}\n\n${finalContent}\n\n_Sent via PolyWork AI (${workspace.accountIdentity}) → ${to}_`,
            title,
            content: finalContent,
            workspace: workspace.org,
            role: workspace.role,
            accountUsed: workspace.accountIdentity,
            targetApp: app,
            recipient: to,
            dispatchedAt: new Date().toISOString(),
          }),
        });
        liveDelivery = hookRes.ok
          ? { mode: "webhook", httpStatus: hookRes.status }
          : { mode: "sandbox", httpStatus: hookRes.status };
      } catch {
        liveDelivery = { mode: "sandbox" };
      }
    }

    const primaryIdx = outcome.results.findIndex(
      (r) => r.ok && (r.app === "email" || r.app === "slack")
    );
    const liveIdx = liveDelivery.mode === "webhook"
      ? primaryIdx >= 0
        ? primaryIdx
        : outcome.results.findIndex((r) => r.ok)
      : -1;

    const appActions: ExecutedAppAction[] = outcome.results.map((r, idx) => ({
      appName: r.appName,
      mcpMethod: r.method,
      actionTitle: r.actionTitle,
      resultDetail: r.resultDetail,
      status: r.blocked
        ? "blocked"
        : !r.ok
          ? "failed"
          : idx === liveIdx
            ? "live_webhook"
            : "completed",
      deepLink: r.deepLink,
      latencyMs: r.latencyMs,
    }));

    const failedCount = outcome.results.length - okResults.length;
    const summaryApps = okResults.map((r) => r.appName).join(", ");
    const receipt: ExecutionReceipt = {
      receiptId: `exec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      workspaceId: workspace.id,
      reviewItemId,
      targetApp: app,
      recipient: to,
      accountUsed: workspace.accountIdentity,
      dispatchedAt: new Date().toISOString(),
      status: failedCount > 0 ? "partial" : "executed",
      summary:
        outcome.results.length === 0
          ? `Approved and saved to ${workspace.org}. No app write was needed.`
          : failedCount > 0
            ? `${okResults.length} of ${outcome.results.length} actions completed (${summaryApps}); ${failedCount} did not go through — see details.`
            : liveDelivery.mode === "webhook"
              ? `Delivered live via webhook (HTTP ${liveDelivery.httpStatus}); ${okResults.length} ${okResults.length === 1 ? "action" : "actions"} completed in ${summaryApps}.`
              : `${okResults.length} ${okResults.length === 1 ? "action" : "actions"} completed in ${summaryApps} under ${workspace.accountIdentity}.`,
      privacyVerified: true,
      appActions,
      liveDelivery,
    };

    recordExecutionReceipt(receipt);

    const sentSteps: ActivityStep[] = [
      {
        id: `step_lock_final_${baseTs}`,
        actor: "BACKEND",
        actionType: "LOCK",
        agentName: "Privacy Shield Sub-Agent",
        badge: "Pre-Write Scan Passed",
        summary: `Scanned the final text for names of your other ${manifest.blockedWorkspaces.length} ${manifest.blockedWorkspaces.length === 1 ? "job" : "jobs"} before writing — none found.`,
        timestamp: stamp(26),
        protocol: "SHIELD",
        latencyMs: 26,
      },
      ...gateSteps,
      ...outcome.results.map((r, idx) => ({
        id: `step_sent_${baseTs + 1 + idx}`,
        actor: "BACKEND" as const,
        actionType: r.ok ? ("SENT" as const) : ("BLOCKED" as const),
        agentName: "Execution Sub-Agent · MCP",
        badge: `${r.appName} · ${r.method}${
          r.ok ? (idx === liveIdx ? " (Live)" : "") : r.blocked ? " (Blocked)" : " (Failed)"
        }`,
        summary: `${r.actionTitle} — ${r.resultDetail}`,
        timestamp: stamp(r.latencyMs),
        appName: r.appName,
        protocol: "MCP" as const,
        latencyMs: r.latencyMs,
      })),
      {
        id: `step_mem_${baseTs + 20}`,
        actor: "BACKEND",
        actionType: "THINK",
        agentName: "Memory Learner Agent",
        badge: "Execution Logged",
        summary: `Saved the receipt (${okResults.length} done${failedCount ? `, ${failedCount} not completed` : ""}) to ${workspace.org} history.`,
        timestamp: stamp(32),
        protocol: "AI",
        latencyMs: 32,
      },
    ];

    return NextResponse.json({
      ok: true,
      receipt,
      activitySteps: sentSteps,
      simWorld: outcome.world,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to dispatch approved workspace action." },
      { status: 500 }
    );
  }
}
