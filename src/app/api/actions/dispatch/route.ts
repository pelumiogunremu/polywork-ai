import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;
import { getMcpAppProfile } from "@/lib/mcp-catalog";
import { buildIsolationManifest, verifyNoContextBleed } from "@/lib/context-engine";
import {
  listExecutionReceipts,
  recordExecutionReceipt,
} from "@/lib/store/execution-log";
import {
  ActivityStep,
  BlockedWorkspaceRef,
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

    // Final pre-dispatch privacy check right before write execution
    const manifest = buildIsolationManifest(
      workspace,
      siblingWorkspaces,
      "initial_execution"
    );
    const audit = verifyNoContextBleed(`${title}\n${finalContent}`, manifest);

    const now = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

    if (!audit.bleedCheckPassed) {
      const blockedSteps: ActivityStep[] = [
        {
          id: `step_blocked_${Date.now()}`,
          actor: "BACKEND",
          actionType: "BLOCKED",
          badge: "BLOCKED · Mix-Up Shield",
          summary: `Blocked MCP write to ${targetApp || workspace.connectedTools[0] || "Work Email"}! Caught reference to another job (${audit.flaggedTokens.join(", ")}) inside ${workspace.org}.`,
          timestamp: now,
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

    const app = targetApp || workspace.connectedTools[0] || "Work Email";
    const to = recipient || workspace.people?.reportsTo || "Team";
    const activeWebhook = (
      body.webhookUrl ||
      workspace.connectors?.webhookUrl ||
      process.env.DEMO_WEBHOOK_URL ||
      ""
    ).trim();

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
        if (hookRes.ok) {
          liveDelivery = {
            mode: "webhook",
            httpStatus: hookRes.status,
          };
        } else {
          liveDelivery = {
            mode: "sandbox",
            httpStatus: hookRes.status,
          };
        }
      } catch {
        liveDelivery = {
          mode: "sandbox",
        };
      }
    }

    const isExecute = body.actionKind === "execute";
    const receipt: ExecutionReceipt = {
      receiptId: `exec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      workspaceId: workspace.id,
      reviewItemId,
      targetApp: app,
      recipient: to,
      accountUsed: workspace.accountIdentity,
      dispatchedAt: new Date().toISOString(),
      status: "executed",
      summary:
        liveDelivery.mode === "webhook"
          ? `Delivered live via MCP Webhook (HTTP ${liveDelivery.httpStatus}) for ${workspace.org} (${workspace.accountIdentity}).`
          : isExecute
            ? `Executed "${title}" in ${app} via MCP (${workspace.accountIdentity}).`
            : `Sent "${title}" to ${to} via ${app} MCP (${workspace.accountIdentity}).`,
      privacyVerified: true,
      liveDelivery,
    };

    recordExecutionReceipt(receipt);

    const appProfile = getMcpAppProfile(app);
    const sentSteps: ActivityStep[] = [
      {
        id: `step_lock_final_${Date.now()}`,
        actor: "BACKEND",
        actionType: "LOCK",
        badge: "Privacy Shield · Verified",
        summary: `Final scan passed for ${workspace.org} — zero cross-job references before MCP write.`,
        timestamp: now,
        protocol: "SHIELD",
      },
      {
        id: `step_sent_${Date.now() + 1}`,
        actor: "BACKEND",
        actionType: "SENT",
        badge:
          liveDelivery.mode === "webhook"
            ? `MCP → ${app} · ${appProfile.writeMethod} (Live ${liveDelivery.httpStatus})`
            : `MCP → ${app} · ${appProfile.writeMethod}`,
        summary: receipt.summary,
        timestamp: now,
        appName: app,
        protocol: "MCP",
        latencyMs: appProfile.handshakeMs,
      },
    ];

    return NextResponse.json({
      ok: true,
      receipt,
      activitySteps: sentSteps,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to dispatch approved workspace action." },
      { status: 500 }
    );
  }
}
