import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;
import { runIsolatedAgentPipeline } from "@/lib/pipeline";
import { BlockedWorkspaceRef, Workspace } from "@/types/polywork";

interface AgentRequestBody {
  workspace: Workspace;
  siblingWorkspaces?: BlockedWorkspaceRef[];
  input: string;
  revisionNote?: string;
  previousDraft?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AgentRequestBody;
    const { workspace, siblingWorkspaces = [], input, revisionNote, previousDraft } =
      body;

    if (!workspace?.id || !input?.trim()) {
      return NextResponse.json(
        { error: "Workspace and input are required." },
        { status: 400 }
      );
    }

    const pipelineOutput = await runIsolatedAgentPipeline({
      workspace,
      siblingWorkspaces,
      input,
      revisionNote,
      previousDraft,
    });

    return NextResponse.json(pipelineOutput);
  } catch {
    return NextResponse.json(
      { error: "Failed to execute isolated workspace pipeline." },
      { status: 500 }
    );
  }
}
