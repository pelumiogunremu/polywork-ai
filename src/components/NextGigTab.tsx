"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  FileText,
  Loader2,
  MapPin,
  Search,
  TrendingUp,
} from "lucide-react";
import {
  ActivityStep,
  GigOpportunity,
  ReviewItem,
  Workspace,
} from "@/types/polywork";
import {
  ACCENT_DOT,
  ACCENT_PILL,
  cleanPlainEnglish,
  createFrontendStep,
  safeJson,
} from "./ui-helpers";

interface NextGigTabProps {
  workspaces: Workspace[];
  reviewItems: ReviewItem[];
  displayName: string;
  gigs: GigOpportunity[];
  onLogSteps: (steps: ActivityStep[]) => void;
  onAddGig: (gig: GigOpportunity, draftPitch?: string) => void;
  onWriteApplication: (gig: GigOpportunity, customPitch?: string) => void;
}

type GrowthSubTab = "gigs" | "cv" | "pathways";

const SAMPLE_GIG_TEXT =
  "Fractional Growth & Content Ops Lead — Remote (10 hrs/wk, $1,000/mo). We need someone to audit our Buffer calendar, keep LinkedIn and Instagram reporting cleanly separated, and protect our founder's calendar from unqualified discovery calls.";

export function NextGigTab({
  workspaces,
  reviewItems,
  displayName,
  gigs,
  onLogSteps,
  onAddGig,
  onWriteApplication,
}: NextGigTabProps) {
  const [subTab, setSubTab] = useState<GrowthSubTab>("gigs");
  const [gigText, setGigText] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedPitches, setSavedPitches] = useState<Record<string, string>>({});
  const [copiedCv, setCopiedCv] = useState(false);

  const completedItems = useMemo(
    () => reviewItems.filter((i) => i.status === "approved"),
    [reviewItems]
  );

  // Real-time skill graph derived from active workspaces + completed deliverables
  const liveSkills = useMemo(() => {
    const set = new Set<string>();
    workspaces.forEach((ws) => {
      if (ws.role) set.add(ws.role);
      ws.connectedTools.slice(0, 3).forEach((t) => set.add(t));
    });
    completedItems.forEach((item) => {
      if (item.dispatchTarget?.app) set.add(item.dispatchTarget.app);
    });
    return Array.from(set).slice(0, 12);
  }, [workspaces, completedItems]);

  // Dynamic career pathways mapped from active roles + completed proof of work
  const careerPathways = useMemo(() => {
    const hasOps = workspaces.some((w) =>
      /ops|eng|manager|product|lead/i.test(`${w.role} ${w.name}`)
    );
    const hasMarketing = workspaces.some((w) =>
      /market|growth|media|brand/i.test(`${w.role} ${w.name}`)
    );
    const hasData = workspaces.some((w) =>
      /data|ml|instructor|ai|analytics/i.test(`${w.role} ${w.name}`)
    );

    const boost = Math.min(12, completedItems.length * 3);

    return [
      {
        id: "path-ops",
        title: "Fractional VP of Operations & Delivery",
        targetComp: "$2,500 – $4,000 / mo",
        readiness: Math.min(96, (hasOps ? 82 : 64) + boost),
        whyNow:
          "Your verified Pre-Flight Gates, sprint reconciliations, and MD escalations directly match global fractional COO retainers.",
        nextSkills: [
          "SOC 2 & Security Compliance Ops",
          "Multi-Team OKR & Margin Forecasting",
          "Automated Linear → Finance Reporting",
        ],
        courses: [
          {
            title: "Reforge — Scaling Product & Engineering Operations",
            duration: "4 wks · Self-paced",
          },
          {
            title: "Linear & MCP Workflow Automation Playbook",
            duration: "2 hrs · Practical Lab",
          },
        ],
      },
      {
        id: "path-growth",
        title: "AI-Native Growth & RevOps Lead",
        targetComp: "$2,000 – $3,200 / mo",
        readiness: Math.min(95, (hasMarketing ? 80 : 62) + boost),
        whyNow:
          "Combining clean per-platform attribution, CRM qualification gates, and AI content QA puts you in the top 5% of remote growth leads.",
        nextSkills: [
          "B2B Attribution & Pipeline SQL",
          "CRM Lifecycle Automation (Attio / HubSpot)",
          "Executive Thought-Leadership Funnels",
        ],
        courses: [
          {
            title: "CXL — B2B Growth & Attribution Analytics",
            duration: "3 wks · Certification",
          },
          {
            title: "RevOps Automation with MCP & Webhooks",
            duration: "3 hrs · Hands-On",
          },
        ],
      },
      {
        id: "path-ai",
        title: "Applied AI Systems & Workforce Trainer",
        targetComp: "$1,800 – $3,500 / mo",
        readiness: Math.min(94, (hasData ? 84 : 66) + boost),
        whyNow:
          "Organizations across Africa, Europe, and the US are hiring practitioners who can both build agentic workflows and train teams.",
        nextSkills: [
          "Context Engineering & Multi-Agent Evals",
          "Enterprise MCP Server Architecture",
          "Executive AI Adoption Workshops",
        ],
        courses: [
          {
            title: "DeepLearning.AI — Building Agentic AI Systems",
            duration: "2 wks · Free / Certificate",
          },
          {
            title: "Model Context Protocol (MCP) Engineering Guide",
            duration: "4 hrs · Practical",
          },
        ],
      },
    ];
  }, [workspaces, completedItems.length]);

  const handleCopyCv = () => {
    const lines = [
      `${displayName.toUpperCase()} — LIVE POLYWORK CV & PORTFOLIO`,
      `Verified across ${workspaces.length} active roles · ${completedItems.length} executed deliverables`,
      "",
      "ACTIVE ROLES:",
      ...workspaces.map(
        (w) =>
          `- ${w.role} at ${w.org} (${w.workMode} Mode) — ${w.mandate.outcomeX}`
      ),
      "",
      "VERIFIED PROOF OF WORK:",
      ...(completedItems.length > 0
        ? completedItems.map(
            (i) =>
              `- ${i.title} (${i.executionReceipt?.summary || "Verified via PolyWork MCP"})`
          )
        : ["- Live deliverables automatically append here on every approved task."]),
      "",
      `CORE SKILLS & TOOLS: ${liveSkills.join(", ")}`,
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopiedCv(true);
    window.setTimeout(() => setCopiedCv(false), 2000);
  };

  const handleCheckFit = async () => {
    const trimmed = gigText.trim();
    if (!trimmed || isChecking) return;

    setIsChecking(true);
    setErrorMsg(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        "Career Agent · Evaluating Fit",
        `Matching pasted opportunity against your live CV (${workspaces.length} roles, ${completedItems.length} verified deliverables).`,
        { protocol: "AI" }
      ),
    ]);

    try {
      const res = await fetch("/api/gig-radar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gigText: trimmed,
          workspaces,
        }),
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data = await safeJson<any>(res);

      if (Array.isArray(data.activitySteps) && data.activitySteps.length > 0) {
        onLogSteps(data.activitySteps);
      }

      if (!res.ok || !data.result) {
        setErrorMsg(
          data.error || "Could not check this gig right now. Please try again."
        );
        return;
      }

      const newGig: GigOpportunity = {
        id: `gig_${Date.now()}`,
        title: data.result.title || "Matched Remote Gig",
        client: data.result.client || "Remote Client",
        location: data.result.location || "Remote",
        compensation: data.result.compensation || "Competitive",
        type: data.result.type || "Part-Time Retainer",
        matchedWorkspaceId: data.result.matchedWorkspaceId || workspaces[0]?.id || "ops",
        fitScore: Number(data.result.fitScore) || 90,
        whyItFits:
          data.result.whyItFits ||
          "Matches your active job experience and weekly routines.",
        skills: Array.isArray(data.result.skills) ? data.result.skills : [],
        postedAgo: "Just checked",
      };

      if (data.result.draftPitch) {
        setSavedPitches((prev) => ({
          ...prev,
          [newGig.id]: data.result.draftPitch,
        }));
      }

      onAddGig(newGig, data.result.draftPitch);
      setGigText("");
    } catch {
      setErrorMsg("Network issue while checking gig fit. Please try again.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Closed-Loop Growth Navigation Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          className="inline-flex rounded-xl bg-[#EDF1F7] p-1 text-[12.5px]"
        >
          {(
            [
              {
                id: "gigs" as const,
                label: "Matched Gigs",
                icon: Briefcase,
                count: gigs.length,
              },
              {
                id: "cv" as const,
                label: "Live CV & Portfolio",
                icon: FileText,
                count: completedItems.length,
              },
              {
                id: "pathways" as const,
                label: "Career Pathways & Skills",
                icon: Compass,
                count: careerPathways.length,
              },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 font-medium transition ${
                  active
                    ? "bg-white text-[#171717] shadow-2xs"
                    : "text-[#64748B] hover:text-[#171717]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span className="tabular-nums rounded-full bg-[#EDF1F7] px-1.5 py-0.5 text-[10.5px] text-[#475569]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6EE] px-2.5 py-1 text-[11.5px] font-medium text-[#147A4B]">
          <TrendingUp className="h-3.5 w-3.5" />
          Auto-synced with your {workspaces.length} jobs
        </span>
      </div>

      {/* TAB 1: MATCHED GIGS (Research & 1-Click Approve Application) */}
      {subTab === "gigs" && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#DCE3ED] bg-white p-5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EDF1F7] text-[#171717]">
                <Search className="h-3.5 w-3.5" />
              </span>
              <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
                Check Any New Opportunity Against Your Live CV
              </h2>
            </div>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Paste a job post or client brief. Your Career Agent scores fit
              against your real-time portfolio and drafts a ready-to-approve
              application.
            </p>

            <textarea
              rows={3}
              value={gigText}
              onChange={(e) => setGigText(e.target.value)}
              placeholder="Paste a role or client brief here..."
              className="mt-3 w-full rounded-[10px] border border-[#DCE3ED] bg-[#F6F8FB] px-3.5 py-2.5 text-[13px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#94A3B8] focus:bg-white focus:outline-none"
            />

            {errorMsg && (
              <p className="mt-2 text-[12px] text-[#B91C1C]">{errorMsg}</p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setGigText(SAMPLE_GIG_TEXT)}
                className="text-[12px] font-medium text-[#64748B] underline decoration-[#CBD5E1] underline-offset-4 transition hover:text-[#171717]"
              >
                Use sample gig post
              </button>

              <button
                type="button"
                onClick={handleCheckFit}
                disabled={isChecking || !gigText.trim()}
                className="inline-flex items-center gap-2 rounded-[8px] bg-[#171717] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isChecking ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Evaluating with Live CV...
                  </>
                ) : (
                  <>
                    Check Fit &amp; Prepare Application
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
                Researched &amp; Ready for Your Approval
              </h2>
              <span className="tabular-nums text-[12px] text-[#64748B]">
                {gigs.length} opportunities
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {gigs.map((gig) => {
                const matchedWs =
                  workspaces.find((w) => w.id === gig.matchedWorkspaceId) ||
                  workspaces[0];

                return (
                  <article
                    key={gig.id}
                    className="flex flex-col justify-between rounded-xl border border-[#DCE3ED] bg-white p-5 transition-all duration-150 hover:border-[#94A3B8] hover:shadow-2xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 tabular-nums text-[11.5px] font-semibold text-[#147A4B]">
                            {gig.fitScore}% CV Match
                          </span>
                          <h3 className="mt-2 text-[15px] font-semibold tracking-[-0.01em] text-[#171717]">
                            {gig.title}
                          </h3>
                          <p className="mt-0.5 text-[12.5px] text-[#64748B]">
                            {gig.client} · {gig.type}
                          </p>
                        </div>
                        <span className="shrink-0 tabular-nums text-[12px] font-semibold text-[#171717]">
                          {gig.compensation}
                        </span>
                      </div>

                      <p className="mt-3 text-[12.5px] leading-relaxed text-[#475569]">
                        {cleanPlainEnglish(gig.whyItFits)}
                      </p>

                      {matchedWs && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]">
                          <span className="text-[#64748B]">Backed by:</span>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${ACCENT_PILL[matchedWs.accent]}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${ACCENT_DOT[matchedWs.accent]}`}
                            />
                            {matchedWs.org} ({matchedWs.role})
                          </span>
                        </div>
                      )}

                      {gig.skills.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {gig.skills.slice(0, 4).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-md bg-[#EDF1F7] px-2 py-0.5 text-[11px] font-medium text-[#475569]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E6ECF4] pt-3.5">
                      <span className="inline-flex items-center gap-1 text-[11.5px] text-[#64748B]">
                        <MapPin className="h-3.5 w-3.5" />
                        {gig.location}
                      </span>

                      {gig.pitched ? (
                        <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#147A4B]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Queued to Approve
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onWriteApplication(gig, savedPitches[gig.id])
                          }
                          className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-[12px] font-medium text-[#171717] transition hover:bg-[#F6F8FB] active:scale-[0.98]"
                        >
                          <Briefcase className="h-3.5 w-3.5 text-[#475569]" />
                          Review &amp; Apply
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: LIVE AUTO-UPDATING CV & PORTFOLIO */}
      {subTab === "cv" && (
        <section className="animate-slide-fade space-y-5 rounded-xl border border-[#DCE3ED] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6ECF4] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-[#147A4B]" />
                <span className="text-[11.5px] font-semibold uppercase tracking-wide text-[#147A4B]">
                  Live Auto-Updating Profile
                </span>
              </div>
              <h2 className="mt-1 font-serif text-[24px] font-medium tracking-[-0.02em] text-[#171717]">
                {displayName} — Verified Multi-Role CV &amp; Portfolio
              </h2>
              <p className="mt-1 text-[13px] text-[#64748B]">
                Every task you execute and approve updates your verified proof of
                work automatically — powering higher-accuracy gig matches.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyCv}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#171717] px-3.5 py-2 text-[12.5px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
            >
              {copiedCv ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied CV
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Live CV
                </>
              )}
            </button>
          </div>

          {/* Active Experience Track */}
          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
              Active Roles ({workspaces.length})
            </h3>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              {workspaces.map((ws) => (
                <div
                  key={ws.id}
                  className="rounded-xl border border-[#E6ECF4] bg-[#F6F8FB] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-semibold text-[#171717]">
                      {ws.role}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-medium text-[#475569] ring-1 ring-[#DCE3ED]">
                      {ws.workMode}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] font-medium text-[#475569]">
                    {ws.org}
                  </p>
                  <p className="mt-2 text-[12px] leading-relaxed text-[#64748B]">
                    {ws.mandate.outcomeX}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Real-Time Verified Proof of Work */}
          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
              Verified Deliverables Logged ({completedItems.length})
            </h3>
            {completedItems.length === 0 ? (
              <div className="mt-2.5 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F6F8FB] px-4 py-6 text-center text-[12.5px] text-[#64748B]">
                Approve any task in your Work Desk to automatically add verified
                proof of work to your live portfolio.
              </div>
            ) : (
              <div className="mt-2.5 space-y-2">
                {completedItems.slice(0, 6).map((item) => {
                  const ws = workspaces.find((w) => w.id === item.workspaceId);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE3ED] bg-white px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-[#171717]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#64748B]">
                          {ws ? `${ws.org} · ${ws.role}` : "Verified Delivery"}
                          {item.executionReceipt?.appActions?.length
                            ? ` · Executed across ${item.executionReceipt.appActions.length} apps`
                            : ""}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[11px] font-medium text-[#147A4B]">
                        <CheckCircle2 className="h-3 w-3" />
                        Verified
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Skills Matrix */}
          <div>
            <h3 className="text-[12px] font-semibold uppercase tracking-wide text-[#64748B]">
              Verified Skills &amp; Stack
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {liveSkills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-md border border-[#DCE3ED] bg-[#F6F8FB] px-2.5 py-1 text-[12px] font-medium text-[#171717]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: CAREER PATHWAYS, NEXT SKILLS & COURSES */}
      {subTab === "pathways" && (
        <section className="animate-slide-fade space-y-4">
          <div className="rounded-xl border border-[#DCE3ED] bg-white p-5">
            <h2 className="font-serif text-[21px] font-medium tracking-[-0.02em] text-[#171717]">
              Mapped Career Pathways &amp; Next Skills to Build
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Continuously updated from your active jobs, rules, and completed
              deliverables — showing how to level up into higher-value retainers.
            </p>
          </div>

          <div className="grid gap-4">
            {careerPathways.map((path) => (
              <article
                key={path.id}
                className="rounded-xl border border-[#DCE3ED] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-[#147A4B]" />
                      <h3 className="text-[15.5px] font-semibold text-[#171717]">
                        {path.title}
                      </h3>
                    </div>
                    <p className="mt-1 text-[12.5px] text-[#475569]">
                      {path.whyNow}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="inline-flex items-center rounded-full bg-[#E6F6EE] px-2.5 py-0.5 tabular-nums text-[12px] font-semibold text-[#147A4B]">
                      {path.readiness}% Ready
                    </span>
                    <p className="mt-1 tabular-nums text-[12px] font-semibold text-[#171717]">
                      {path.targetComp}
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF1F7]">
                  <div
                    className="h-full rounded-full bg-[#171717] transition-all duration-300"
                    style={{ width: `${path.readiness}%` }}
                  />
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {/* Next Skills to Build */}
                  <div className="rounded-lg border border-[#E6ECF4] bg-[#F6F8FB] p-3.5">
                    <p className="text-[11.5px] font-semibold uppercase tracking-wide text-[#475569]">
                      Next Skills to Unlock This Tier
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[12.5px] text-[#171717]">
                      {path.nextSkills.map((sk) => (
                        <li key={sk} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#171717]" />
                          {sk}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Recommended Courses & Trainings */}
                  <div className="rounded-lg border border-[#E6ECF4] bg-[#F6F8FB] p-3.5">
                    <p className="flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wide text-[#475569]">
                      <BookOpen className="h-3.5 w-3.5" />
                      Recommended Training
                    </p>
                    <ul className="mt-2 space-y-2 text-[12.5px]">
                      {path.courses.map((course) => (
                        <li key={course.title}>
                          <p className="font-medium text-[#171717]">
                            {course.title}
                          </p>
                          <p className="text-[11.5px] text-[#64748B]">
                            {course.duration}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
