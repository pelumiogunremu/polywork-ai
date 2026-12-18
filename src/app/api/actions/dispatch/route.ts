import { NextRequest, NextResponse } from "next/server";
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
    });

    if (!audit.bleedCheckPassed) {
      const blockedSteps: ActivityStep[] = [
        {
          id: `step_blocked_${Date.now()}`,
          actor: "BACKEND",
          actionType: "BLOCKED",
          badge: "BLOCKED · Mix-Up Prevented",
          summary: `Stopped sending! Caught a reference to another job (${audit.flaggedTokens.join(", ")}) inside your ${workspace.name} draft.`,
          timestamp: now,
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

    const receipt: ExecutionReceipt = {
      receiptId: `exec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      workspaceId: workspace.id,
      reviewItemId,
      targetApp: app,
      recipient: to,
      accountUsed: workspace.accountIdentity,
      dispatchedAt: new Date().toISOString(),
      status: "executed",
      summary: `Sent "${title}" via ${app} (${workspace.accountIdentity}) to ${to}.`,
      privacyVerified: true,
    };

    recordExecutionReceipt(receipt);

    const sentSteps: ActivityStep[] = [
      {
        id: `step_lock_final_${Date.now()}`,
        actor: "BACKEND",
        actionType: "LOCK",
        badge: "LOCK · Privacy Shield",
        summary: `Final mix-up check passed — zero references to your other jobs.`,
        timestamp: now,
      },
      {
        id: `step_sent_${Date.now() + 1}`,
        actor: "BACKEND",
        actionType: "SENT",
        badge: "SENT · Receipt Issued",
        summary: receipt.summary,
        timestamp: now,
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
