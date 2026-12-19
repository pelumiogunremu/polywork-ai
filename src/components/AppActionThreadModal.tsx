"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  Clock,
  Paperclip,
  RefreshCw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  ActivityStep,
  ExecutedAppAction,
  Workspace,
} from "@/types/polywork";
import { AppBrandLogo } from "./AppLogos";
import { nowTimeLabel } from "./ui-helpers";

interface ThreadEntry {
  id: string;
  author: string;
  role: string;
  time: string;
  kind: "you" | "reply" | "upload";
  body: string;
  attachment?: string;
}

interface AppActionThreadModalProps {
  action: ExecutedAppAction;
  workspace: Workspace;
  taskTitle: string;
  recipient: string;
  accountUsed: string;
  onClose: () => void;
  onLogSteps?: (steps: ActivityStep[]) => void;
}

const REALISTIC_TEAM: Record<
  string,
  { lead: string; leadRole: string; eng: string; product: string; ops: string }
> = {
  ops: {
    lead: "Tunde Adeyemi",
    leadRole: "Managing Director",
    eng: "Chidi Okonkwo",
    product: "Amina Bello",
    ops: "Seyi Ogunleye",
  },
  marketing: {
    lead: "Funke Balogun",
    leadRole: "Commercial Partner",
    eng: "Kemi Okafor",
    product: "Zainab Yusuf",
    ops: "Ibrahim Musa",
  },
  instructor: {
    lead: "Dr. Ngozi Eze",
    leadRole: "Program Director",
    eng: "Damilola Ajayi",
    product: "Samuel Ojo",
    ops: "Halima Danjuma",
  },
  freelance: {
    lead: "Daniel Brooks",
    leadRole: "Client Founder",
    eng: "Maya Patel",
    product: "Femi Daramola",
    ops: "Rachel Kim",
  },
};

function getTeamRoster(workspace: Workspace) {
  const hay = `${workspace.id} ${workspace.role} ${workspace.org}`.toLowerCase();
  if (/market|growth|media|crestline|brightpath/.test(hay)) {
    return REALISTIC_TEAM.marketing;
  }
  if (/teach|instruct|data|ml|skillbridge|deltatech/.test(hay)) {
    return REALISTIC_TEAM.instructor;
  }
  if (/design|figma|freelance|pixelforge|client/.test(hay)) {
    return REALISTIC_TEAM.freelance;
  }
  return REALISTIC_TEAM.ops;
}

function buildTailoredAppThread(
  action: ExecutedAppAction,
  workspace: Workspace,
  taskTitle: string,
  recipient: string,
  accountUsed: string
): ThreadEntry[] {
  const lower = action.appName.toLowerCase();
  const now = nowTimeLabel();
  const team = getTeamRoster(workspace);
  const displayRecipient =
    /lead|team/i.test(recipient) ? team.lead : recipient;

  if (/slack/.test(lower)) {
    return [
      {
        id: "t_0",
        author: "You",
        role: accountUsed,
        time: now,
        kind: "you",
        body: `Posted in #eng-standup: ${action.resultDetail}`,
      },
      {
        id: "t_1",
        author: team.eng,
        role: "Engineering Lead",
        time: "2m later",
        kind: "reply",
        body: "Saw this — assigning an owner right now and pushing the webhook test screenshot shortly.",
      },
    ];
  }

  if (/linear/.test(lower)) {
    return [
      {
        id: "t_0",
        author: "You",
        role: action.mcpMethod,
        time: now,
        kind: "you",
        body: `${action.actionTitle}: ${action.resultDetail}`,
      },
      {
        id: "t_1",
        author: team.product,
        role: "Product Lead",
        time: "4m later",
        kind: "upload",
        body: "Attached latest QA checklist and tagged owner for verification before demo.",
        attachment: "qa-webhook-check.pdf",
      },
    ];
  }

  if (/mail|gmail|email/.test(lower)) {
    return [
      {
        id: "t_0",
        author: "You",
        role: `To: ${displayRecipient}`,
        time: now,
        kind: "you",
        body: `Subject: ${taskTitle}\n\n${action.resultDetail}`,
      },
      {
        id: "t_1",
        author: displayRecipient,
        role: team.leadRole,
        time: "6m later",
        kind: "reply",
        body: "Thanks for keeping this clear. Hold kickoff until proof is attached and update me at 3 PM.",
      },
    ];
  }

  return [
    {
      id: "t_0",
      author: "You",
      role: action.mcpMethod,
      time: now,
      kind: "you",
      body: `${action.actionTitle} — ${action.resultDetail}`,
    },
    {
      id: "t_1",
      author: team.ops,
      role: workspace.org,
      time: "3m later",
      kind: "reply",
      body: `Confirmed update inside ${action.appName}. Will flag if anything blocks the deadline.`,
    },
  ];
}

export function AppActionThreadModal({
  action,
  workspace,
  taskTitle,
  recipient,
  accountUsed,
  onClose,
  onLogSteps,
}: AppActionThreadModalProps) {
  const [thread, setThread] = useState<ThreadEntry[]>(() =>
    buildTailoredAppThread(action, workspace, taskTitle, recipient, accountUsed)
  );
  const [replyText, setReplyText] = useState("");
  const [cronActive, setCronActive] = useState(true);
  const [countdown, setCountdown] = useState(12);

  const syncCountRef = React.useRef(0);

  const pushSimulatedSync = () => {
    const uniq = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const team = getTeamRoster(workspace);
    const people = [
      { name: team.eng, role: "Engineering Lead", msg: "Staging check is green now — please confirm if I can move this forward." },
      { name: team.product, role: "Product Lead", msg: "Updated the timeline notes and tagged everyone ahead of tomorrow's call." },
      { name: team.ops, role: workspace.org, msg: "Logged the proof link inside our tracker so leadership has full visibility." },
    ];
    const pick = people[syncCountRef.current % people.length];
    syncCountRef.current += 1;

    const incoming: ThreadEntry = {
      id: `sync_${uniq}`,
      author: pick.name,
      role: pick.role,
      time: nowTimeLabel(),
      kind: "reply",
      body: pick.msg,
    };
    setThread((prev) => [...prev, incoming]);
    onLogSteps?.([
      {
        id: `cron_${uniq}`,
        actor: "BACKEND",
        actionType: "READ",
        agentName: "Thread Sync Cron · MCP",
        badge: `${action.appName} · New Reply Synced`,
        summary: `Pulled teammate update on "${action.actionTitle}" via scheduled MCP sync.`,
        timestamp: nowTimeLabel(),
        appName: action.appName,
        protocol: "MCP",
        latencyMs: 68,
      },
    ]);
  };

  const countdownRef = React.useRef(12);
  const syncFnRef = React.useRef(pushSimulatedSync);
  syncFnRef.current = pushSimulatedSync;

  useEffect(() => {
    if (!cronActive) return;
    countdownRef.current = 12;
    setCountdown(12);
    const id = window.setInterval(() => {
      countdownRef.current -= 1;
      if (countdownRef.current <= 0) {
        countdownRef.current = 12;
        setCountdown(12);
        syncFnRef.current();
      } else {
        setCountdown(countdownRef.current);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [cronActive]);

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = replyText.trim();
    if (!clean) return;
    const uniq = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setThread((prev) => [
      ...prev,
      {
        id: `you_${uniq}`,
        author: "You (via PolyWork MCP)",
        role: accountUsed,
        time: nowTimeLabel(),
        kind: "you",
        body: clean,
      },
    ]);
    onLogSteps?.([
      {
        id: `reply_${uniq}`,
        actor: "BACKEND",
        actionType: "SENT",
        agentName: "Comms Sub-Agent · MCP",
        badge: `${action.appName} · Reply Posted`,
        summary: `Replied inside ${action.appName} thread without leaving PolyWork.`,
        timestamp: nowTimeLabel(),
        appName: action.appName,
        protocol: "MCP",
        latencyMs: 79,
      },
    ]);
    setReplyText("");
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-slide-fade flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-[#DCE3ED] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E6ECF4] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DCE3ED] bg-[#F8FAFC] [&>svg]:h-5 [&>svg]:w-5">
              <AppBrandLogo appName={action.appName} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-[15px] font-semibold text-[#171717]">
                  {action.appName}
                </h4>
                <span className="rounded bg-[#EDF1F7] px-1.5 py-0.5 font-mono text-[10.5px] text-[#475569]">
                  {action.mcpMethod}
                </span>
              </div>
              <p className="text-[11.5px] text-[#64748B]">
                {action.actionTitle} · {action.latencyMs}ms
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCronActive((prev) => !prev)}
              title={cronActive ? "Click to pause auto-sync" : "Click to resume auto-sync"}
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium tabular-nums transition ${
                cronActive
                  ? "bg-[#E6F6EE] text-[#147A4B]"
                  : "bg-[#EDF1F7] text-[#64748B]"
              }`}
            >
              <Clock className="h-3 w-3 shrink-0" />
              <span>{cronActive ? `${countdown}s` : "Off"}</span>
            </button>
            <button
              type="button"
              onClick={pushSimulatedSync}
              title="Sync thread now"
              aria-label="Sync thread now"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#DCE3ED] bg-white text-[#475569] transition hover:text-[#171717]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close app thread"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#64748B] transition hover:bg-[#EDF1F7] hover:text-[#171717]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Twitter/X-Style Connected Vertical Thread */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <div className="relative pl-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-4 left-[8px] top-4 w-[1.5px] bg-[#DCE3ED]"
            />
            <div className="space-y-4">
              {thread.map((entry) => (
                <div key={entry.id} className="relative animate-slide-fade">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-6 top-1.5 z-10 h-4 w-4 rounded-full ring-2 ring-white ${
                      entry.kind === "you"
                        ? "bg-[#171717]"
                        : entry.kind === "upload"
                          ? "bg-[#147A4B]"
                          : "bg-[#94A3B8]"
                    }`}
                  />
                  <div className="rounded-xl border border-[#DCE3ED] bg-[#F8FAFC] px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-[#171717]">
                          {entry.author}
                        </span>
                        <span className="text-[#64748B]">{entry.role}</span>
                      </div>
                      <span className="font-mono text-[10.5px] text-[#94A3B8]">
                        {entry.time}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#1E293B]">
                      {entry.body}
                    </p>
                    {entry.attachment && (
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#DCE3ED] bg-white px-2.5 py-1 text-[11px] font-medium text-[#334155]">
                        <Paperclip className="h-3 w-3 text-[#64748B]" />
                        {entry.attachment}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Inline Reply Box + Launch Link */}
        <div className="border-t border-[#E6ECF4] px-5 py-3.5 space-y-2.5">
          <form onSubmit={handleSendReply} className="flex gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to this ${action.appName} thread...`}
              className="min-w-0 flex-1 rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB] px-3 py-2 text-[12.5px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#171717] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!replyText.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] bg-[#171717] px-3.5 py-2 text-[12px] font-medium text-white transition hover:bg-[#292929] disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              Reply
            </button>
          </form>

          <div className="flex items-center justify-between text-[11px] text-[#64748B]">
            <span className="inline-flex items-center gap-1 text-[#147A4B]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Scoped strictly to {workspace.org}
            </span>
            {action.deepLink && (
              <a
                href={action.deepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#475569] hover:text-[#171717]"
              >
                Open {action.appName}
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(modalContent, document.body);
}
