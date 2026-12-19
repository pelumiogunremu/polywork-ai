"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  FileText,
  Globe,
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
  initialSubTab?: GrowthSubTab;
}

type GrowthSubTab = "matched" | "cv" | "portfolio" | "career";

const SAMPLE_WORK_TEXT =
  "Fractional Growth & Content Ops Lead — Remote (10 hrs/wk, $1,000/mo). We need someone to audit our Buffer calendar, keep LinkedIn and Instagram reporting cleanly separated, and protect our founder's calendar from unqualified discovery calls.";

export function NextGigTab({
  workspaces,
  reviewItems,
  displayName,
  gigs,
  onLogSteps,
  onAddGig,
  onWriteApplication,
  initialSubTab = "matched",
}: NextGigTabProps) {
  const [subTab, setSubTab] = useState<GrowthSubTab>(initialSubTab);
  const [gigText, setGigText] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedPitches, setSavedPitches] = useState<Record<string, string>>({});
  const [copiedCv, setCopiedCv] = useState(false);
  const [selectedCvWsId, setSelectedCvWsId] = useState<string>(
    workspaces[0]?.id || ""
  );
  const [selectedPortfolioWsId, setSelectedPortfolioWsId] = useState<string>(
    workspaces[0]?.id || ""
  );
  const activePortfolioWorkspace =
    workspaces.find((w) => w.id === selectedPortfolioWsId) || workspaces[0];
  const [portfolioUrls, setPortfolioUrls] = useState<Record<string, string>>(
    () => {
      if (typeof window !== "undefined") {
        const map: Record<string, string> = {};
        workspaces.forEach((w) => {
          try {
            const val = localStorage.getItem(`polywork_portfolio_url_${w.id}`);
            if (val) map[w.id] = val;
          } catch {
            // ignore
          }
        });
        return map;
      }
      return {};
    }
  );
  const portfolioUrl = activePortfolioWorkspace
    ? portfolioUrls[activePortfolioWorkspace.id] || ""
    : "";
  const [portfolioDraftUrl, setPortfolioDraftUrl] = useState(portfolioUrl);

  const completedItems = useMemo(
    () => reviewItems.filter((i) => i.status === "approved"),
    [reviewItems]
  );

  const portfolioCompletedItems = useMemo(
    () =>
      activePortfolioWorkspace
        ? completedItems.filter(
            (i) => i.workspaceId === activePortfolioWorkspace.id
          )
        : [],
    [completedItems, activePortfolioWorkspace]
  );

  const activeCvWorkspace =
    workspaces.find((w) => w.id === selectedCvWsId) || workspaces[0];

  const roleCompletedItems = useMemo(
    () =>
      activeCvWorkspace
        ? completedItems.filter((i) => i.workspaceId === activeCvWorkspace.id)
        : [],
    [completedItems, activeCvWorkspace]
  );

  const roleSkills = useMemo(() => {
    if (!activeCvWorkspace) return [];
    const set = new Set<string>();
    if (activeCvWorkspace.role) set.add(activeCvWorkspace.role);
    activeCvWorkspace.connectedTools.forEach((t) => set.add(t));
    roleCompletedItems.forEach((item) => {
      if (item.dispatchTarget?.app) set.add(item.dispatchTarget.app);
    });
    return Array.from(set).slice(0, 10);
  }, [activeCvWorkspace, roleCompletedItems]);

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
          "Verified kickoff gates, sprint reconciliations, and MD escalations directly match global fractional COO retainers.",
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
          "Clean per-platform attribution, CRM qualification gates, and content QA put you ahead of most remote growth leads.",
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
          "Companies are hiring practitioners who can both build agentic workflows and train teams to adopt them.",
        nextSkills: [
          "Context Engineering & Multi-Agent Evals",
          "Enterprise MCP Server Architecture",
          "Executive AI Adoption Workshops",
        ],
        courses: [
          {
            title: "DeepLearning.AI — Building Agentic AI Systems",
            duration: "2 wks · Certificate",
          },
          {
            title: "Model Context Protocol (MCP) Engineering Guide",
            duration: "4 hrs · Practical",
          },
        ],
      },
    ];
  }, [workspaces, completedItems.length]);

  const handleCopyRoleCv = () => {
    if (!activeCvWorkspace) return;
    const lines = [
      `${displayName.toUpperCase()} — ${activeCvWorkspace.role.toUpperCase()}`,
      `${activeCvWorkspace.org} · ${activeCvWorkspace.workMode} Mode`,
      "",
      "CORE MANDATE:",
      activeCvWorkspace.mandate.outcomeX,
      "",
      `VERIFIED DELIVERABLES (${roleCompletedItems.length}):`,
      ...(roleCompletedItems.length > 0
        ? roleCompletedItems.map(
            (i) =>
              `- ${i.title} (${i.executionReceipt?.summary || "Completed & verified"})`
          )
        : ["- Completed deliverables from this role automatically append here."]),
      "",
      `TOOLS & SKILLS: ${roleSkills.join(", ")}`,
    ];
    navigator.clipboard?.writeText(lines.join("\n"));
    setCopiedCv(true);
    window.setTimeout(() => setCopiedCv(false), 2000);
  };

  const handleSavePortfolioUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePortfolioWorkspace) return;
    const clean = portfolioDraftUrl.trim();
    const normalized =
      clean && !/^https?:\/\//i.test(clean) ? `https://${clean}` : clean;
    setPortfolioUrls((prev) => ({
      ...prev,
      [activePortfolioWorkspace.id]: normalized,
    }));
    setPortfolioDraftUrl(normalized);
    try {
      localStorage.setItem(
        `polywork_portfolio_url_${activePortfolioWorkspace.id}`,
        normalized
      );
    } catch {
      // ignore storage errors
    }
    if (normalized) {
      onLogSteps([
        createFrontendStep(
          "READ",
          `Portfolio Agent · ${activePortfolioWorkspace.role}`,
          `Linked ${normalized} strictly to ${activePortfolioWorkspace.org} — completed deliverables from this role sync here.`,
          { protocol: "AI" }
        ),
      ]);
    }
  };

  const handleCheckFit = async () => {
    const trimmed = gigText.trim();
    if (!trimmed || isChecking) return;

    setIsChecking(true);
    setErrorMsg(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        "Career Agent · Checking Fit",
        `Evaluating this role against your ${workspaces.length} active role CVs.`,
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
          data.error || "Could not check this role right now. Please try again."
        );
        return;
      }

      const newGig: GigOpportunity = {
        id: `gig_${Date.now()}`,
        title: data.result.title || "Matched Remote Role",
        client: data.result.client || "Remote Company",
        location: data.result.location || "Remote",
        compensation: data.result.compensation || "Competitive",
        type: data.result.type || "Part-Time Retainer",
        matchedWorkspaceId:
          data.result.matchedWorkspaceId || workspaces[0]?.id || "ops",
        fitScore: Number(data.result.fitScore) || 90,
        whyItFits:
          data.result.whyItFits ||
          "Matches your active role experience and completed deliverables.",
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
      setErrorMsg("Network issue while checking fit. Please try again.");
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 4 Clean Sub-Tabs: Matched | CV | Portfolio | Career */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          className="inline-flex rounded-xl bg-[#EDF1F7] p-1 text-[12.5px]"
        >
          {(
            [
              {
                id: "matched" as const,
                label: "Matched",
                icon: Briefcase,
                count: gigs.length,
              },
              {
                id: "cv" as const,
                label: "CV",
                icon: FileText,
                count: workspaces.length,
              },
              {
                id: "portfolio" as const,
                label: "Portfolio",
                icon: Globe,
                count: completedItems.length,
              },
              {
                id: "career" as const,
                label: "Career",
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
          Synced
        </span>
      </div>

      {/* TAB 1: MATCHED */}
      {subTab === "matched" && (
        <div className="space-y-6">
          <section className="rounded-xl border border-[#DCE3ED] bg-white p-5">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EDF1F7] text-[#171717]">
                <Search className="h-3.5 w-3.5" />
              </span>
              <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
                Search New Work
              </h2>
            </div>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Paste a job description or client brief to see how well it fits
              your role-specific CVs.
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
                onClick={() => setGigText(SAMPLE_WORK_TEXT)}
                className="text-[12px] font-medium text-[#64748B] underline decoration-[#CBD5E1] underline-offset-4 transition hover:text-[#171717]"
              >
                Use sample role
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
                    Checking...
                  </>
                ) : (
                  <>
                    Check Fit
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
                Matched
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
                            {gig.fitScore}% Fit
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
                          <span className="text-[#64748B]">CV used:</span>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium ${ACCENT_PILL[matchedWs.accent]}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${ACCENT_DOT[matchedWs.accent]}`}
                            />
                            {matchedWs.role}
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
                          Draft Ready
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onWriteApplication(gig, savedPitches[gig.id])
                          }
                          className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#171717] px-3.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
                        >
                          Apply
                          <ArrowRight className="h-3.5 w-3.5" />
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

      {/* TAB 2: PER-ROLE CV */}
      {subTab === "cv" && activeCvWorkspace && (
        <section className="animate-slide-fade space-y-5 rounded-xl border border-[#DCE3ED] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6ECF4] pb-4">
            <div className="flex flex-wrap gap-1.5">
              {workspaces.map((ws) => {
                const active = ws.id === activeCvWorkspace.id;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => setSelectedCvWsId(ws.id)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${
                      active
                        ? "bg-[#171717] text-white"
                        : "bg-[#EDF1F7] text-[#475569] hover:text-[#171717]"
                    }`}
                  >
                    {ws.role}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCopyRoleCv}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#171717] px-3.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98]"
            >
              {copiedCv ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy CV
                </>
              )}
            </button>
          </div>

          <div>
            <h2 className="font-serif text-[24px] font-medium tracking-[-0.02em] text-[#171717]">
              {displayName} — {activeCvWorkspace.role}
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              {activeCvWorkspace.org} · {activeCvWorkspace.workMode} Mode ·
              Updates automatically as you finish tasks in this workspace.
            </p>
          </div>

          <div className="rounded-xl border border-[#E6ECF4] bg-[#F6F8FB] p-4">
            <h3 className="text-[11.5px] font-semibold uppercase tracking-wide text-[#64748B]">
              Role Mandate
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#1E293B]">
              {activeCvWorkspace.mandate.outcomeX}
            </p>
          </div>

          <div>
            <h3 className="text-[11.5px] font-semibold uppercase tracking-wide text-[#64748B]">
              Verified Deliverables ({roleCompletedItems.length})
            </h3>
            {roleCompletedItems.length === 0 ? (
              <div className="mt-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F6F8FB] px-4 py-6 text-center text-[12.5px] text-[#64748B]">
                Complete a task inside {activeCvWorkspace.org} to append
                verified proof here.
              </div>
            ) : (
              <div className="mt-2 space-y-2">
                {roleCompletedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE3ED] bg-white px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#171717]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#64748B]">
                        {item.executionReceipt?.summary || "Verified delivery"}
                      </p>
                    </div>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#147A4B]" />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-[11.5px] font-semibold uppercase tracking-wide text-[#64748B]">
              Tools &amp; Skills
            </h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {roleSkills.map((skill) => (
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

      {/* TAB 3: PER-ROLE LIVE PORTFOLIO WEBSITE & PROOF OF WORK */}
      {subTab === "portfolio" && activePortfolioWorkspace && (
        <section className="animate-slide-fade space-y-5 rounded-xl border border-[#DCE3ED] bg-white p-6">
          <div className="flex flex-wrap gap-1.5 border-b border-[#E6ECF4] pb-4">
            {workspaces.map((ws) => {
              const active = ws.id === activePortfolioWorkspace.id;
              return (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    setSelectedPortfolioWsId(ws.id);
                    setPortfolioDraftUrl(portfolioUrls[ws.id] || "");
                  }}
                  className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${
                    active
                      ? "bg-[#171717] text-white"
                      : "bg-[#EDF1F7] text-[#475569] hover:text-[#171717]"
                  }`}
                >
                  {ws.role}
                </button>
              );
            })}
          </div>

          <div>
            <h2 className="font-serif text-[22px] font-medium tracking-[-0.02em] text-[#171717]">
              Portfolio — {activePortfolioWorkspace.role}
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Linked strictly to {activePortfolioWorkspace.org} — completed work
              here queues as publish-ready case studies.
            </p>
          </div>

          <form
            onSubmit={handleSavePortfolioUrl}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              value={portfolioDraftUrl}
              onChange={(e) => setPortfolioDraftUrl(e.target.value)}
              placeholder="https://yourportfolio.com"
              className="min-w-0 flex-1 rounded-[8px] border border-[#DCE3ED] bg-[#F6F8FB] px-3.5 py-2 text-[13px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#171717] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-[#171717] px-4 py-2 text-[12.5px] font-medium text-white transition hover:bg-[#292929]"
            >
              <Globe className="h-3.5 w-3.5" />
              Save Site
            </button>
          </form>

          {portfolioUrl && (
            <div className="overflow-hidden rounded-xl border border-[#DCE3ED] bg-[#F6F8FB]">
              <div className="flex items-center justify-between border-b border-[#E6ECF4] bg-white px-4 py-2 text-[12px]">
                <span className="truncate font-mono text-[#334155]">
                  {portfolioUrl}
                </span>
                <a
                  href={portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 font-medium text-[#171717] hover:underline"
                >
                  Open
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
              <iframe
                src={portfolioUrl}
                title="Portfolio Preview"
                className="h-80 w-full bg-white"
              />
            </div>
          )}

          <div>
            <h3 className="text-[11.5px] font-semibold uppercase tracking-wide text-[#64748B]">
              Case Studies from {activePortfolioWorkspace.org} (
              {portfolioCompletedItems.length})
            </h3>
            {portfolioCompletedItems.length === 0 ? (
              <div className="mt-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F6F8FB] px-4 py-6 text-center text-[12.5px] text-[#64748B]">
                Completed tasks inside {activePortfolioWorkspace.org} queue here
                as publish-ready case studies.
              </div>
            ) : (
              <div className="mt-2 space-y-2">
                {portfolioCompletedItems.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE3ED] bg-[#F6F8FB]/70 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#171717]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#64748B]">
                        {activePortfolioWorkspace.org} ·{" "}
                        {activePortfolioWorkspace.role}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#E6F6EE] px-2.5 py-0.5 text-[11px] font-medium text-[#147A4B]">
                      Ready
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 4: CAREER (UPSKILLING) */}
      {subTab === "career" && (
        <section className="animate-slide-fade space-y-4">
          <div className="rounded-xl border border-[#DCE3ED] bg-white p-5">
            <h2 className="font-serif text-[21px] font-medium tracking-[-0.02em] text-[#171717]">
              Career &amp; Upskilling
            </h2>
            <p className="mt-1 text-[13px] text-[#64748B]">
              Focused skills and trainings mapped from your active roles to help
              you qualify for higher-value work.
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

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF1F7]">
                  <div
                    className="h-full rounded-full bg-[#171717] transition-all duration-300"
                    style={{ width: `${path.readiness}%` }}
                  />
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#E6ECF4] bg-[#F6F8FB] p-3.5">
                    <p className="text-[11.5px] font-semibold uppercase tracking-wide text-[#475569]">
                      Next Skills to Build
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
