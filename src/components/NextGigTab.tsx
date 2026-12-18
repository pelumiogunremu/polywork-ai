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
import { ACCENT_STYLES, cleanPlainEnglish, createFrontendStep } from "./ui-helpers";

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
    <div className="space-y-6">
      {/* Paste Any Gig to Check Fit */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-indigo-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Paste Any Gig to Check Fit
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Paste a job post or client brief. PolyWork matches it to your best job
          profile and prepares a tailored application.
        </p>

        <textarea
          rows={3}
          value={gigText}
          onChange={(e) => setGigText(e.target.value)}
          placeholder="Paste a LinkedIn post, remote contract brief, or client message..."
          className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:outline-none"
        />

        {errorMsg && (
          <p className="mt-2 text-xs text-rose-600">{errorMsg}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setGigText(SAMPLE_GIG_TEXT)}
            className="text-xs font-medium text-slate-500 underline decoration-slate-300 underline-offset-2 hover:text-slate-800"
          >
            Try sample gig
          </button>

          <button
            type="button"
            onClick={handleCheckFit}
            disabled={isChecking || !gigText.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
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

      {/* Matched Gigs List */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Matched Opportunities
          </h2>
          <span className="text-xs text-slate-500">
            {gigs.length} opportunities matched to your jobs
          </span>
        </div>

        <div className="space-y-3.5">
          {gigs.map((gig) => {
            const matchedWs =
              workspaces.find((w) => w.id === gig.matchedWorkspaceId) ||
              workspaces[0];
            const accent =
              ACCENT_STYLES[matchedWs?.accent || "blue"] || ACCENT_STYLES.blue;

            return (
              <article
                key={gig.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        {gig.fitScore}% Match
                      </span>
                      {matchedWs && (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${accent.softBg} ${accent.softText}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
                          Best for {matchedWs.name}
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        {gig.postedAgo}
                      </span>
                    </div>

                    <h3 className="mt-2 text-base font-semibold text-slate-900">
                      {gig.title}
                    </h3>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                        <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                        {gig.client}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {gig.location}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {gig.compensation}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="mt-3 rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-slate-600">
                  <strong className="font-semibold text-slate-800">
                    Why it fits:{" "}
                  </strong>
                  {cleanPlainEnglish(gig.whyItFits)}
                </p>

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {gig.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] text-slate-600"
                      >
                        {cleanPlainEnglish(skill)}
                      </span>
                    ))}
                  </div>

                  {gig.pitched ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Draft Added to Work Desk
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onWriteApplication(gig, savedPitches[gig.id])
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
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
