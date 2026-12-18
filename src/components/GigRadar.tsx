"use client";

import { useState } from "react";
import { GigOpportunity, Workspace } from "@/types/polywork";
import {
  Briefcase,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Send,
  Sparkles,
} from "lucide-react";

interface GigRadarProps {
  gigs: GigOpportunity[];
  workspaces: Workspace[];
  onDraftPitch: (gig: GigOpportunity) => void;
  onAnalyzeNewGig: (gigText: string) => Promise<void>;
}

export function GigRadar({
  gigs,
  workspaces,
  onDraftPitch,
  onAnalyzeNewGig,
}: GigRadarProps) {
  const [gigInput, setGigInput] = useState("");
  const [isScanning, setIsScanning] = useState(false);

  const handleScan = async () => {
    if (!gigInput.trim()) return;
    setIsScanning(true);
    try {
      await onAnalyzeNewGig(gigInput.trim());
      setGigInput("");
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Compass className="w-5 h-5 text-violet-600" />
          Find Next Gig — Never Run Out of Work
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Matches new remote contracts to the skills you already use across your
          jobs, and writes a ready-to-approve application for you.
        </p>

        <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <textarea
            value={gigInput}
            onChange={(e) => setGigInput(e.target.value)}
            rows={2}
            placeholder="Paste any job or gig post here to check how well it fits your current work..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-violet-400 focus:outline-none"
          />
          <button
            onClick={handleScan}
            disabled={isScanning || !gigInput.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50 shrink-0 shadow-xs"
          >
            {isScanning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Check Fit
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {gigs.map((gig) => {
          const ws =
            workspaces.find((w) => w.id === gig.matchedWorkspaceId) ||
            workspaces[0];

          return (
            <div
              key={gig.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-violet-50 border border-violet-200 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                    {gig.fitScore}% Match
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {gig.postedAgo}
                  </span>
                </div>

                <h3 className="mt-2.5 text-sm font-semibold text-slate-900">
                  {gig.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{gig.client}</p>

                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <Briefcase className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-emerald-700">
                      {gig.compensation}
                    </span>
                    <span className="text-slate-400">· {gig.type}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-500">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{gig.location}</span>
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <span className="text-indigo-700 font-semibold">
                    Fits your {ws.name} work:{" "}
                  </span>
                  {gig.whyItFits}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {gig.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() => onDraftPitch(gig)}
                disabled={gig.pitched}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                  gig.pitched
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {gig.pitched ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Application Ready to Approve
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Write Application for Review
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
