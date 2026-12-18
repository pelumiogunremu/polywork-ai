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
          if (rawText) {
            const parsed = JSON.parse(rawText);
            return NextResponse.json({
              mode: "deepseek-chat",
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
          if (rawText) {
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
          }
        }
      } catch {
        // Fall through to deterministic fallback
      }
    }

    return NextResponse.json({ mode: "fallback", result: fallback });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze gig opportunity." },
      { status: 500 }
    );
  }
}
