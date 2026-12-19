import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  if (typeof rawText !== "string") return null;
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function mergeGigResult<T extends Record<string, unknown>>(
  fallback: T,
  parsed: Record<string, unknown>,
  matchedId: string
): T {
  const merged: Record<string, unknown> = { ...fallback };
  for (const [k, v] of Object.entries(parsed)) {
    if (v === null || v === undefined) continue;
    if (typeof v === "string" && v.trim() === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    merged[k] = v;
  }
  merged.matchedWorkspaceId = matchedId;
  return merged as T;
}
import { ActivityStep, Workspace } from "@/types/polywork";

interface GigRadarRequest {
  gigText: string;
  workspaces: Workspace[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GigRadarRequest;
    const { gigText, workspaces } = body;

    if (!gigText?.trim() || !Array.isArray(workspaces) || workspaces.length === 0) {
      return NextResponse.json(
        { error: "Gig text and workspaces are required." },
        { status: 400 }
      );
    }

    const lower = gigText.toLowerCase();
    const heuristicMatch =
      workspaces.find((w) =>
        lower.includes("sprint") || lower.includes("ops") || lower.includes("linear")
          ? w.id === "ops"
          : lower.includes("marketing") || lower.includes("growth") || lower.includes("buffer") || lower.includes("crm") || lower.includes("linkedin") || lower.includes("campaign")
            ? w.id === "marketing"
            : lower.includes("student") || lower.includes("teach") || lower.includes("python") || lower.includes("curriculum") || lower.includes("data")
              ? w.id === "instructor"
              : lower.includes("audit") || lower.includes("conversion") || lower.includes("store") || lower.includes("whatsapp") || lower.includes("figma") || lower.includes("freelance") || lower.includes("landing")
                ? w.id === "freelance"
                : false
      ) || workspaces[0];

    const buildGigSteps = (engine: string, matchedWs: Workspace, fitScore: number): ActivityStep[] => {
      const now = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
      return [
        {
          id: `step_gig_read_${Date.now()}`,
          actor: "BACKEND",
          actionType: "READ",
          badge: "READ · Gig Details",
          summary: `Scanned new gig description against your ${workspaces.length} active jobs.`,
          timestamp: now,
        },
        {
          id: `step_gig_think_${Date.now() + 1}`,
          actor: "BACKEND",
          actionType: "THINK",
          badge: engine === "deepseek-chat" ? "THINK · Smart AI (DeepSeek)" : "THINK · Smart Check",
          summary: `Matched to ${matchedWs.name} with a ${fitScore}% fit score.`,
          timestamp: now,
        },
        {
          id: `step_gig_write_${Date.now() + 2}`,
          actor: "BACKEND",
          actionType: "WRITE",
          badge: "WRITE · Match & Pitch Ready",
          summary: `Added to Next Gig list — ready for 1-click application draft.`,
          timestamp: now,
        },
      ];
    };

    const fallback = {
      title: gigText.split("\n")[0].slice(0, 64) || "Matched Remote Gig",
      client: "Prospective Remote Client",
      location: "Remote · Async",
      compensation: "$900 – $1,200 / mo",
      type: "Part-Time Retainer" as const,
      matchedWorkspaceId: heuristicMatch.id,
      fitScore: 93,
      whyItFits: `Directly aligns with your ${heuristicMatch.name} workspace (${heuristicMatch.role}) and existing workflow.`,
      skills: heuristicMatch.connectedTools.slice(0, 4),
      draftPitch: `Hi Team,\n\nI saw your opening and it maps directly to my current ${heuristicMatch.role} workflow at ${heuristicMatch.org}. I run structured ${heuristicMatch.routineCadence.toLowerCase()} with clear checkpoints and measurable delivery.\n\nHappy to share a 2-minute walkthrough of how I'd plug in this week.\n\nBest,\nTalent Operator`,
    };

    const prompt = `You are the Gig Radar engine inside PolyWork AI.
Analyze this gig/job description and match it to the best workspace from the user's active roles:

GIG DESCRIPTION:
${gigText}

USER WORKSPACES:
${workspaces
  .map(
    (w) =>
      `- id: "${w.id}", name: "${w.name}", role: "${w.role}", tools: [${w.connectedTools.join(", ")}], rules: ${w.sopRules.join(" | ")}`
  )
  .join("\n")}

Respond ONLY with valid JSON:
{
  "title": "short role title",
  "client": "company or client name if mentioned, else 'Remote Client'",
  "location": "location/timezone",
  "compensation": "pay if mentioned, else 'Competitive Retainer'",
  "type": "Contract" | "Part-Time Retainer" | "Freelance Sprint",
  "matchedWorkspaceId": "exact id from USER WORKSPACES",
  "fitScore": 70,
  "whyItFits": "1-2 sentences explaining why it fits that workspace's routine",
  "skills": ["3-4 relevant skills"],
  "draftPitch": "concise, high-signal 70-100 word pitch tailored to this gig"
}`;

    const deepseekKey = process.env.DEEPSEEK_API_KEY;
    if (deepseekKey) {
      try {
        const dsRes = await fetch("https://api.deepseek.com/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${deepseekKey}`,
          },
          signal: AbortSignal.timeout(9000),
          body: JSON.stringify({
            model: "deepseek-chat",
            temperature: 0.3,
            response_format: { type: "json_object" },
            messages: [
              {
                role: "system",
                content:
                  "You match remote gigs to a user's active work workspaces. Always return strict valid JSON.",
              },
              { role: "user", content: prompt },
            ],
          }),
        });

        if (dsRes.ok) {
          const data = await dsRes.json();
          const rawText = data?.choices?.[0]?.message?.content;
          const parsed = rawText ? extractJsonObject(rawText) : null;
          if (parsed) {
            const matchedId = workspaces.some(
              (w) => w.id === parsed.matchedWorkspaceId
            )
              ? String(parsed.matchedWorkspaceId)
              : heuristicMatch.id;
            const matchedWs = workspaces.find((w) => w.id === matchedId) || heuristicMatch;
            const finalResult = mergeGigResult(fallback, parsed, matchedId);
            return NextResponse.json({
              mode: "deepseek-chat",
              result: finalResult,
              activitySteps: buildGigSteps("deepseek-chat", matchedWs, Number(finalResult.fitScore) || 78),
            });
          }
        }
      } catch {
        // Fall through to Gemini or fallback
      }
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(7000),
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.3,
              },
            }),
          }
        );

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          const parsed = rawText ? extractJsonObject(rawText) : null;
          if (parsed) {
            const matchedId = workspaces.some(
              (w) => w.id === parsed.matchedWorkspaceId
            )
              ? String(parsed.matchedWorkspaceId)
              : heuristicMatch.id;
            const matchedWs = workspaces.find((w) => w.id === matchedId) || heuristicMatch;
            const finalResult = mergeGigResult(fallback, parsed, matchedId);
            return NextResponse.json({
              mode: "gemini-2.5-flash",
              result: finalResult,
              activitySteps: buildGigSteps("gemini-2.5-flash", matchedWs, Number(finalResult.fitScore) || 78),
            });
          }
        }
      } catch {
        // Fall through to deterministic fallback
      }
    }

    return NextResponse.json({
      mode: "fallback",
      result: fallback,
      activitySteps: buildGigSteps("fallback", heuristicMatch, fallback.fitScore),
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze gig opportunity." },
      { status: 500 }
    );
  }
}
