import { NextRequest, NextResponse } from "next/server";
import { Workspace } from "@/types/polywork";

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
          : lower.includes("student") || lower.includes("teach") || lower.includes("python") || lower.includes("curriculum")
            ? w.id === "instructor"
            : lower.includes("audit") || lower.includes("conversion") || lower.includes("store")
              ? w.id === "auditor"
              : false
      ) || workspaces[0];

    const fallback = {
      title: gigText.split("\n")[0].slice(0, 64) || "Matched Remote Gig",
      client: "Prospective Remote Client",
      location: "Remote · Async",
      compensation: "$900 – $1,200 / mo",
      type: "Part-Time Retainer" as const,
      matchedWorkspaceId: heuristicMatch.id,
      fitScore: 93,
      whyItFits: `Directly aligns with your ${heuristicMatch.name} workspace (${heuristicMatch.role}) and existing SOPs.`,
      skills: heuristicMatch.connectedTools.slice(0, 4),
      draftPitch: `Hi Team,\n\nI saw your opening and it maps directly to my current ${heuristicMatch.role} workflow at ${heuristicMatch.org}. I run structured ${heuristicMatch.routineCadence.toLowerCase()} with clear SOP gates and measurable delivery.\n\nHappy to share a 2-minute walkthrough of how I'd plug in this week.\n\nBest,\nTalent Operator`,
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ mode: "fallback", result: fallback });
    }

    const prompt = `You are the Gig Radar engine inside PolyWork AI.
Analyze this gig/job description and match it to the best workspace from the user's active roles:

GIG DESCRIPTION:
${gigText}

USER WORKSPACES:
${workspaces
  .map(
    (w) =>
      `- id: "${w.id}", name: "${w.name}", role: "${w.role}", tools: [${w.connectedTools.join(", ")}], SOPs: ${w.sopRules.join(" | ")}`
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
  "fitScore": 70-99,
  "whyItFits": "1-2 sentences explaining why it fits that workspace's routine",
  "skills": ["3-4 relevant skills"],
  "draftPitch": "concise, high-signal 70-100 word pitch tailored to this gig"
}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      return NextResponse.json({ mode: "fallback", result: fallback });
    }

    const data = await geminiRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return NextResponse.json({ mode: "fallback", result: fallback });
    }

    const parsed = JSON.parse(rawText);
    return NextResponse.json({
      mode: "gemini-2.5-flash",
      result: {
        ...fallback,
        ...parsed,
        matchedWorkspaceId: workspaces.some(
          (w) => w.id === parsed.matchedWorkspaceId
        )
          ? parsed.matchedWorkspaceId
          : heuristicMatch.id,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze gig opportunity." },
      { status: 500 }
    );
  }
}
