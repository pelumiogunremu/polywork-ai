import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;
import { runIsolatedAgentPipeline } from "@/lib/pipeline";
import {
  ActivityStep,
  BlockedWorkspaceRef,
  Workspace,
} from "@/types/polywork";

function now24(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function parseMcpBody(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    // Handle SSE format: lines starting with "data: "
    const dataLines = trimmed
      .split(/\r?\n/)
      .filter((l) => l.startsWith("data:"))
      .map((l) => l.replace(/^data:\s*/, "").trim());
    for (let i = dataLines.length - 1; i >= 0; i--) {
      try {
        return JSON.parse(dataLines[i]) as Record<string, unknown>;
      } catch {
        // continue
      }
    }
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      provider: "zapier_mcp" | "github" | "url";
      workspace: Workspace;
      siblingWorkspaces?: BlockedWorkspaceRef[];
      zapierMcpUrl?: string;
      repo?: string;
      url?: string;
      instruction?: string;
    };

    const { provider, workspace, siblingWorkspaces = [] } = body;

    if (!provider || !workspace?.id) {
      return NextResponse.json(
        { error: "provider and workspace are required." },
        { status: 400 }
      );
    }

    // 1. REAL ZAPIER MCP JSON-RPC TOOL DISCOVERY
    if (provider === "zapier_mcp") {
      const mcpUrl = (
        body.zapierMcpUrl ||
        workspace.connectors?.zapierMcpUrl ||
        process.env.ZAPIER_MCP_URL ||
        ""
      ).trim();

      if (!mcpUrl || !/^https?:\/\//i.test(mcpUrl)) {
        return NextResponse.json(
          {
            error:
              "Paste your Zapier MCP Server URL (https://mcp.zapier.com/...) to connect 7,000+ apps.",
          },
          { status: 400 }
        );
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      };

      // Step A: MCP initialize
      const initRes = await fetch(mcpUrl, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2024-11-05",
            capabilities: {},
            clientInfo: { name: "PolyWork AI", version: "1.0.0" },
          },
        }),
      });

      if (!initRes.ok) {
        return NextResponse.json(
          {
            error: `Zapier MCP server responded with HTTP ${initRes.status}. Verify your Zapier MCP URL.`,
          },
          { status: 502 }
        );
      }

      const sessionId = initRes.headers.get("mcp-session-id");
      if (sessionId) {
        headers["mcp-session-id"] = sessionId;
      }

      // Step B: MCP tools/list
      const toolsRes = await fetch(mcpUrl, {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(6000),
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 2,
          method: "tools/list",
          params: {},
        }),
      });

      const rawText = await toolsRes.text();
      const parsed = parseMcpBody(rawText);
      const resultObj = (parsed?.result ?? {}) as {
        tools?: { name: string; description?: string }[];
      };
      const tools = Array.isArray(resultObj.tools)
        ? resultObj.tools.map((t) => ({
            name: t.name,
            description: t.description || "",
          }))
        : [];

      const steps: ActivityStep[] = [
        {
          id: `step_mcp_init_${Date.now()}`,
          actor: "BACKEND",
          actionType: "LOCK",
          badge: "LOCK · Zapier MCP Connected",
          summary: `Connected live Zapier MCP server strictly for ${workspace.org} (${tools.length} tools discovered).`,
          timestamp: now24(),
        },
      ];

      return NextResponse.json({
        ok: true,
        provider: "zapier_mcp",
        toolsCount: tools.length,
        tools: tools.slice(0, 15),
        activitySteps: steps,
      });
    }

    // 2. REAL LIVE GITHUB REPO PULL (api.github.com)
    if (provider === "github") {
      const repoSlug = (
        body.repo ||
        workspace.connectors?.githubRepo ||
        "pelumiogunremu/polywork-ai"
      )
        .replace(/^https?:\/\/github\.com\//i, "")
        .replace(/\.git$/i, "")
        .replace(/^\/+|\/+$/g, "");

      if (!repoSlug.includes("/")) {
        return NextResponse.json(
          { error: "Enter a GitHub repository in owner/repo format (e.g. pelumiogunremu/polywork-ai)." },
          { status: 400 }
        );
      }

      const ghHeaders = {
        Accept: "application/vnd.github+json",
        "User-Agent": "PolyWork-AI-Hackathon",
      };

      const [commitsRes, issuesRes] = await Promise.all([
        fetch(
          `https://api.github.com/repos/${repoSlug}/commits?per_page=5`,
          { headers: ghHeaders, signal: AbortSignal.timeout(6000) }
        ),
        fetch(
          `https://api.github.com/repos/${repoSlug}/issues?state=open&per_page=5`,
          { headers: ghHeaders, signal: AbortSignal.timeout(6000) }
        ),
      ]);

      if (!commitsRes.ok) {
        return NextResponse.json(
          {
            error: `Could not read GitHub repo "${repoSlug}" (HTTP ${commitsRes.status}). Make sure it is a public repository.`,
          },
          { status: 502 }
        );
      }

      const commitsData = (await commitsRes.json()) as {
        sha: string;
        commit: { message: string; author?: { name?: string; date?: string } };
      }[];
      const issuesData = issuesRes.ok
        ? ((await issuesRes.json()) as {
            number: number;
            title: string;
            state: string;
          }[])
        : [];

      const commitLines = commitsData
        .slice(0, 5)
        .map(
          (c) =>
            `- [${c.sha.slice(0, 7)}] ${c.commit.message.split("\n")[0]} (by ${c.commit.author?.name || "dev"})`
        );
      const issueLines = issuesData
        .slice(0, 5)
        .map((i) => `- #${i.number}: ${i.title} (${i.state})`);

      const liveContext = [
        `LIVE GITHUB REPO SYNC: ${repoSlug}`,
        `Recent Commits (${commitLines.length}):`,
        ...commitLines,
        `Open Issues (${issueLines.length}):`,
        ...(issueLines.length > 0 ? issueLines : ["- No open issues right now."]),
        body.instruction ? `User Goal: ${body.instruction}` : "Summarize recent engineering progress, spot risks, and draft a crisp update.",
      ].join("\n");

      const pipelineOutput = await runIsolatedAgentPipeline({
        workspace,
        siblingWorkspaces,
        input: liveContext,
        triggerOverride: "live_runner",
      });

      const liveReadStep: ActivityStep = {
        id: `step_gh_live_${Date.now()}`,
        actor: "BACKEND",
        actionType: "READ",
        badge: `MCP → GitHub (${repoSlug})`,
        summary: `Pulled ${commitLines.length} live commits and ${issueLines.length} open issues directly via GitHub MCP.`,
        timestamp: now24(),
        appName: "GitHub",
        protocol: "MCP",
      };

      return NextResponse.json({
        ...pipelineOutput,
        provider: "github",
        repo: repoSlug,
        activitySteps: [
          liveReadStep,
          ...(pipelineOutput.activitySteps || []).slice(1),
        ],
      });
    }

    // 3. REAL LIVE WEBSITE URL FETCH
    if (provider === "url") {
      const targetUrl = (body.url || "").trim();
      if (!/^https?:\/\//i.test(targetUrl)) {
        return NextResponse.json(
          { error: "Please provide a valid https:// website URL." },
          { status: 400 }
        );
      }

      const siteRes = await fetch(targetUrl, {
        headers: { "User-Agent": "PolyWork-AI-Auditor/1.0" },
        signal: AbortSignal.timeout(6000),
      });

      if (!siteRes.ok) {
        return NextResponse.json(
          { error: `Website returned HTTP ${siteRes.status}.` },
          { status: 502 }
        );
      }

      const html = await siteRes.text();
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const pageTitle = titleMatch ? titleMatch[1].trim() : targetUrl;
      const cleanText = html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 2200);

      const liveContext = [
        `LIVE WEBSITE FETCH: ${targetUrl}`,
        `Page Title: ${pageTitle}`,
        `Extracted Live Page Text: ${cleanText}`,
        body.instruction ? `User Request: ${body.instruction}` : "Review this live site strictly through this workspace's role and rules.",
      ].join("\n");

      const pipelineOutput = await runIsolatedAgentPipeline({
        workspace,
        siblingWorkspaces,
        input: liveContext,
        triggerOverride: "live_runner",
      });

      const liveUrlStep: ActivityStep = {
        id: `step_url_live_${Date.now()}`,
        actor: "BACKEND",
        actionType: "READ",
        badge: "READ · Live Website",
        summary: `Fetched live page "${pageTitle.slice(0, 48)}" (${cleanText.length} chars) from ${targetUrl}.`,
        timestamp: now24(),
      };

      return NextResponse.json({
        ...pipelineOutput,
        provider: "url",
        url: targetUrl,
        activitySteps: [
          liveUrlStep,
          ...(pipelineOutput.activitySteps || []).slice(1),
        ],
      });
    }

    return NextResponse.json(
      { error: "Unsupported integration provider." },
      { status: 400 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to run live integration sync." },
      { status: 500 }
    );
  }
}
