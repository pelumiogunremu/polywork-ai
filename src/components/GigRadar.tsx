"use client";

import { useState } from "react";
import { GigOpportunity, Workspace } from "@/types/polywork";
import {
  Briefcase,
  CheckCircle2,
  Loader2,
  MapPin,
  Radar,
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
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
        <div className="flex items-center gap-2 text-base font-semibold text-white">
          <Radar className="w-5 h-5 text-violet-400" />
          Gig Radar — Never Jobless Pipeline
        </div>
        <p className="text-xs text-slate-400 mt-1">
          Matches your active workspace routines to new remote retainers and
          contracts, and drafts tailored pitches straight into your Review
          Queue.
        </p>

        <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <textarea
            value={gigInput}
            onChange={(e) => setGigInput(e.target.value)}
            rows={2}
            placeholder="Paste any job/gig post to score fit across your workspaces and auto-draft a pitch..."
            className="flex-1 rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs sm:text-sm text-slate-100 focus:border-violet-500 focus:outline-none"
          />
          <button
            onClick={handleScan}
            disabled={isScanning || !gigInput.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50 shrink-0"
          >
            {isScanning ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            Match & Score Gig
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
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-violet-500/15 border border-violet-500/30 px-2.5 py-0.5 text-xs font-semibold text-violet-300">
                    {gig.fitScore}% Fit
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {gig.postedAgo}
                  </span>
                </div>

                <h3 className="mt-2.5 text-sm font-semibold text-white">
                  {gig.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">{gig.client}</p>

                <div className="mt-3 space-y-1 text-xs text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="font-medium text-emerald-300">
                      {gig.compensation}
                    </span>
                    <span className="text-slate-500">· {gig.type}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{gig.location}</span>
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-300 leading-relaxed bg-slate-950/60 rounded-lg p-2.5 border border-slate-800/80">
                  <span className="text-indigo-300 font-medium">
                    Aligned to {ws.name}:{" "}
                  </span>
                  {gig.whyItFits}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {gig.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() => onDraftPitch(gig)}
                disabled={gig.pitched}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  gig.pitched
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-default"
                    : "bg-indigo-600 text-white hover:bg-indigo-500"
                }`}
              >
                {gig.pitched ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Pitch Queued for Review
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    1-Click Draft Pitch to Queue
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
