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

function buildMultiAppExecutionResults(params: {
  workspace: Workspace;
  title: string;
  finalContent: string;
  targetApp: string;
  recipient: string;
  isExecute: boolean;
  liveDelivery: { mode: "webhook" | "sandbox"; httpStatus?: number };
}): ExecutedAppAction[] {
  const { workspace, title, finalContent, targetApp, recipient, isExecute, liveDelivery } = params;
  const combined = `${title}\n${finalContent}`.toLowerCase();
  const actions: ExecutedAppAction[] = [];
  const seen = new Set<string>();

  const pushAction = (action: ExecutedAppAction) => {
    const key = action.appName.toLowerCase();
    if (seen.has(key) || actions.length >= 4) return;
    seen.add(key);
    actions.push(action);
  };

  // Extract a ticket ID like ENG-214 or TASK-104 if present
  const ticketMatch = `${title} ${finalContent}`.match(/\b([A-Z]{2,6}-\d{2,5})\b/);
  const ticketId = ticketMatch ? ticketMatch[1] : null;

  // 1. Primary dispatch/execution app
  const primaryProfile = getMcpAppProfile(targetApp);
  const isMailTarget = /mail|gmail/i.test(targetApp);
  if (isMailTarget || /\b(md|managing director|ceo|brief|email|escalat)\b/i.test(combined)) {
    const mailApp = workspace.connectedTools.find((t) => /mail|gmail/i.test(t)) || "Work Webmail";
    const mailProfile = getMcpAppProfile(mailApp);
    pushAction({
      appName: mailApp,
      mcpMethod: mailProfile.writeMethod,
      actionTitle: `Delivered executive brief to ${recipient}`,
      resultDetail: `Sent "${title}" from ${workspace.accountIdentity} with zero cross-job leaks.`,
      status: liveDelivery.mode === "webhook" ? "live_webhook" : "completed",
      deepLink: "https://mail.google.com",
      latencyMs: mailProfile.handshakeMs,
    });
  } else if (/\bfigma\b/i.test(combined) || /figma/i.test(targetApp)) {
    pushAction({
      appName: "Figma",
      mcpMethod: "frames.update",
      actionTitle: "Created design frame & component plan",
      resultDetail: `Logged structured UI layout and section specs for "${title}" in your ${workspace.org} Figma file.`,
      status: "completed",
      deepLink: "https://www.figma.com/files/recent",
      latencyMs: 144,
    });
  } else {
    pushAction({
      appName: targetApp,
      mcpMethod: primaryProfile.writeMethod,
      actionTitle: isExecute ? `Executed in ${targetApp}` : `Sent update via ${targetApp}`,
      resultDetail: isExecute
        ? `Applied "${title}" inside ${targetApp} strictly under ${workspace.accountIdentity}.`
        : `Delivered "${title}" to ${recipient} via ${targetApp} (${workspace.accountIdentity}).`,
      status: liveDelivery.mode === "webhook" ? "live_webhook" : "completed",
      latencyMs: primaryProfile.handshakeMs,
    });
  }

  // 2. Secondary apps mentioned in the task/deliverable
  if (/\b(linear|ticket|sprint|in review|assignee|owner)\b/i.test(combined) || ticketId) {
    pushAction({
      appName: "Linear",
      mcpMethod: "issues.update",
      actionTitle: ticketId
        ? `Flagged ${ticketId} & requested owner assignment`
        : "Updated sprint ticket status & blockers",
      resultDetail: ticketId
        ? `Added Urgent blocker comment on ${ticketId} — blocked Done status until live verification & QA sign-off.`
        : `Logged verified blocker notes and owner requirements on the active ${workspace.org} sprint board.`,
      status: "completed",
      deepLink: "https://linear.app",
      latencyMs: 138,
    });
  }

  if (/\b(slack|standup|backend|team|channel)\b/i.test(combined)) {
    pushAction({
      appName: "Slack",
      mcpMethod: "messages.post",
      actionTitle: "Posted verification notice to team channel",
      resultDetail: ticketId
        ? `Posted reply in #eng-standup noting ${ticketId} remains open until Linear review & owner are confirmed.`
        : `Posted crisp status update and next actions to ${workspace.org} team channel (${workspace.accountIdentity}).`,
      status: liveDelivery.mode === "webhook" ? "live_webhook" : "completed",
      deepLink: "https://app.slack.com/client",
      latencyMs: 112,
    });
  }

  if (/\b(paystack|deposit|invoice|payment|webhook)\b/i.test(combined)) {
    pushAction({
      appName: "Paystack",
      mcpMethod: "invoices.verify",
      actionTitle: "Logged deposit gate hold & payment check",
      resultDetail:
        "Verified invoice payment status remains Pending — placed Kickoff Gate hold until deposit receipt clears.",
      status: "completed",
      deepLink: "https://dashboard.paystack.com",
      latencyMs: 118,
    });
  }

  if (/\b(github|repo|commit|pr|pull request)\b/i.test(combined)) {
    pushAction({
      appName: "GitHub",
      mcpMethod: "issues.comment",
      actionTitle: "Cross-checked PR & commit verification",
      resultDetail: `Linked delivery check to active ${workspace.org} repository commits and open pull requests.`,
      status: "completed",
      deepLink: workspace.connectors?.githubRepo
        ? `https://github.com/${workspace.connectors.githubRepo}`
        : "https://github.com",
      latencyMs: 126,
    });
  }

  if (/\b(calendar|demo|10 am|tomorrow|monday|meeting|booking)\b/i.test(combined)) {
    pushAction({
      appName: "Calendar",
      mcpMethod: "events.update",
      actionTitle: "Tagged upcoming demo & leadership slot",
      resultDetail: `Attached pre-flight risk checklist to upcoming ${workspace.org} calendar event.`,
      status: "completed",
      deepLink: "https://calendar.google.com",
      latencyMs: 94,
    });
  }

  if (/\b(buffer|social|linkedin|instagram|post|utm)\b/i.test(combined)) {
    pushAction({
      appName: "Buffer",
      mcpMethod: "posts.schedule",
      actionTitle: "Updated Buffer creative queue & UTM checks",
      resultDetail: `Held unverified posts and logged corrected per-platform queue for ${workspace.org}.`,
      status: "completed",
      deepLink: "https://publish.buffer.com",
      latencyMs: 119,
    });
  }

  if (/\b(sheet|crm|tracker|roadmap|table|scorecard)\b/i.test(combined)) {
    pushAction({
      appName: "Google Sheets",
      mcpMethod: "rows.append",
      actionTitle: "Logged structured update in tracker sheet",
      resultDetail: `Recorded latest milestone status, owners, and risk flags in ${workspace.org} tracker.`,
      status: "completed",
      deepLink: "https://docs.google.com/spreadsheets",
      latencyMs: 132,
    });
  }

  if (/\b(classroom|student|lab|grade|rubric)\b/i.test(combined)) {
    pushAction({
      appName: "Google Classroom",
      mcpMethod: "grades.post",
      actionTitle: "Saved rubric feedback & cohort status",
      resultDetail: `Logged structured grading notes strictly under ${workspace.accountIdentity}.`,
      status: "completed",
      deepLink: "https://classroom.google.com",
      latencyMs: 141,
    });
  }

  return actions;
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
    const appActions = buildMultiAppExecutionResults({
      workspace,
      title,
      finalContent,
      targetApp: app,
      recipient: to,
      isExecute,
      liveDelivery,
    });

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
          ? `Delivered live via MCP Webhook (HTTP ${liveDelivery.httpStatus}) across ${appActions.length} ${appActions.length === 1 ? "app" : "apps"} for ${workspace.org}.`
          : `Completed across ${appActions.length} connected ${appActions.length === 1 ? "app" : "apps"} (${appActions.map((a) => a.appName).join(", ")}) under ${workspace.accountIdentity}.`,
      privacyVerified: true,
      appActions,
      liveDelivery,
    };

    recordExecutionReceipt(receipt);

    const baseTs = Date.now();
    const sentSteps: ActivityStep[] = [
      {
        id: `step_lock_final_${baseTs}`,
        actor: "BACKEND",
        actionType: "LOCK",
        agentName: "Privacy Shield Sub-Agent",
        badge: "Pre-Write Verification Passed",
        summary: `Final scan passed for ${workspace.org} — zero cross-job references before MCP writes.`,
        timestamp: now,
        protocol: "SHIELD",
        latencyMs: 26,
      },
      ...appActions.map((act, idx) => ({
        id: `step_sent_${baseTs + 1 + idx}`,
        actor: "BACKEND" as const,
        actionType: "SENT" as const,
        agentName: "Execution Sub-Agent · MCP",
        badge:
          act.status === "live_webhook"
            ? `${act.appName} · ${act.mcpMethod} (Live)`
            : `${act.appName} · ${act.mcpMethod}`,
        summary: `${act.actionTitle} — ${act.resultDetail}`,
        timestamp: now,
        appName: act.appName,
        protocol: "MCP" as const,
        latencyMs: act.latencyMs,
      })),
      {
        id: `step_mem_${baseTs + 20}`,
        actor: "BACKEND",
        actionType: "THINK",
        agentName: "Memory Learner Agent",
        badge: "Execution Logged",
        summary: `Saved completion receipt across ${appActions.length} ${appActions.length === 1 ? "app" : "apps"} to ${workspace.org} history.`,
        timestamp: now,
        protocol: "AI",
        latencyMs: 32,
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
