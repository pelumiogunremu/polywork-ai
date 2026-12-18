"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Loader2,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { ActivityStep, GigOpportunity, Workspace } from "@/types/polywork";
import {
  ACCENT_DOT,
  ACCENT_PILL,
  cleanPlainEnglish,
  createFrontendStep,
} from "./ui-helpers";

interface NextGigTabProps {
  workspaces: Workspace[];
  gigs: GigOpportunity[];
  onLogSteps: (steps: ActivityStep[]) => void;
  onAddGig: (gig: GigOpportunity, draftPitch?: string) => void;
  onWriteApplication: (gig: GigOpportunity, customPitch?: string) => void;
}

const SAMPLE_GIG_TEXT =
  "Fractional Growth & Content Ops Lead — Remote (10 hrs/wk, $1,000/mo). We need someone to audit our Buffer calendar, keep LinkedIn and Instagram reporting cleanly separated, and protect our founder's calendar from unqualified discovery calls.";

export function NextGigTab({
  workspaces,
  gigs,
  onLogSteps,
  onAddGig,
  onWriteApplication,
}: NextGigTabProps) {
  const [gigText, setGigText] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedPitches, setSavedPitches] = useState<Record<string, string>>({});

  const handleCheckFit = async () => {
    const trimmed = gigText.trim();
    if (!trimmed || isChecking) return;

    setIsChecking(true);
    setErrorMsg(null);

    onLogSteps([
      createFrontendStep(
        "READ",
        "READ · New Gig Pasted",
        `Checking how this gig fits across your ${workspaces.length} active jobs.`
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

      const data = await res.json();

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
        matchedWorkspaceId: data.result.matchedWorkspaceId || workspaces[0].id,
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
    <div className="space-y-8">
      {/* Paste Any Gig to Check Fit */}
      <section className="rounded-xl border border-[#DCE3ED] bg-white p-5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#F1ECFD] text-[#6B3FC2]">
            <Search className="h-3.5 w-3.5" />
          </span>
          <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717]">
            Paste Any Gig to Check Fit
          </h2>
        </div>
        <p className="mt-1 text-[13px] text-[#64748B]">
          Paste a job post or client brief. PolyWork matches it to your best job
          profile and prepares a tailored application.
        </p>

        <textarea
          rows={3}
          value={gigText}
          onChange={(e) => setGigText(e.target.value)}
          placeholder="Paste a LinkedIn post, remote contract brief, or client message..."
          className="mt-3.5 w-full rounded-[10px] border border-[#DCE3ED] bg-[#F6F8FB]/60 px-3.5 py-2.5 text-[13.5px] text-[#171717] placeholder:text-[#94A3B8] focus:border-[#94A3B8] focus:bg-white focus:outline-none"
        />

        {errorMsg && (
          <p className="mt-2 text-[12px] text-[#B91C1C]">{errorMsg}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setGigText(SAMPLE_GIG_TEXT)}
            className="text-[12.5px] font-medium text-[#64748B] underline decoration-[#CBD5E1] underline-offset-2 transition hover:text-[#171717]"
          >
            Try sample gig
          </button>

          <button
            type="button"
            onClick={handleCheckFit}
            disabled={isChecking || !gigText.trim()}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#171717] px-4 py-2 text-[13px] font-medium text-white transition hover:bg-[#292929] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isChecking ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Checking Fit...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Check Fit
              </>
            )}
          </button>
        </div>
      </section>

      {/* Matched Opportunities — Grouped Hairline Container */}
      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="font-serif text-[20px] font-medium tracking-[-0.02em] text-[#171717] sm:text-[22px]">
            Matched Opportunities
          </h2>
          <span className="tabular-nums text-[12px] text-[#64748B]">
            {gigs.length} matched
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#DCE3ED] bg-white divide-y divide-[#E6ECF4]">
          {gigs.map((gig) => {
            const matchedWs =
              workspaces.find((w) => w.id === gig.matchedWorkspaceId) ||
              workspaces[0];
            const dotClass =
              ACCENT_DOT[matchedWs?.accent || "blue"] || ACCENT_DOT.blue;
            const pillClass =
              ACCENT_PILL[matchedWs?.accent || "blue"] || ACCENT_PILL.blue;

            return (
              <article
                key={gig.id}
                className="p-5 transition hover:bg-[#F6F8FB]/50"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tabular-nums inline-flex items-center rounded-md bg-[#E6F6EE] px-2 py-0.5 text-[11.5px] font-semibold text-[#147A4B]">
                    {gig.fitScore}% Match
                  </span>
                  {matchedWs && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11.5px] font-medium ${pillClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
                      Best for {matchedWs.name}
                    </span>
                  )}
                  <span className="text-[12px] text-[#94A3B8]">
                    {gig.postedAgo}
                  </span>
                </div>

                <h3 className="mt-2 text-[15px] font-semibold text-[#171717]">
                  {gig.title}
                </h3>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#64748B]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#334155]">
                    <Briefcase className="h-3.5 w-3.5 text-[#94A3B8]" />
                    {gig.client}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#94A3B8]" />
                    {gig.location}
                  </span>
                  <span className="font-semibold text-[#171717]">
                    {gig.compensation}
                  </span>
                </div>

                <p className="mt-3 rounded-[8px] border border-[#E6ECF4] bg-[#F6F8FB] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#475569]">
                  <strong className="font-semibold text-[#171717]">
                    Why it fits:{" "}
                  </strong>
                  {cleanPlainEnglish(gig.whyItFits)}
                </p>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {gig.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md border border-[#DCE3ED] bg-white px-2.5 py-0.5 text-[11.5px] text-[#475569]"
                      >
                        {cleanPlainEnglish(skill)}
                      </span>
                    ))}
                  </div>

                  {gig.pitched ? (
                    <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#E6F6EE] px-3.5 py-1.5 text-[12.5px] font-medium text-[#147A4B]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Draft Added to Work Desk
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onWriteApplication(gig, savedPitches[gig.id])
                      }
                      className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#171717] transition hover:bg-[#171717] hover:border-[#171717] hover:text-white active:scale-[0.98]"
                    >
                      Write Application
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
  );
}
