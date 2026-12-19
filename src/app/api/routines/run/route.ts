import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 30;
import { runIsolatedAgentPipeline } from "@/lib/pipeline";
import { BlockedWorkspaceRef, Workspace } from "@/types/polywork";

interface RunRoutineBody {
  workspace: Workspace;
  siblingWorkspaces?: BlockedWorkspaceRef[];
  routineId: string;
  customSignals?: string[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RunRoutineBody;
    const { workspace, siblingWorkspaces = [], routineId, customSignals } = body;

    if (!workspace?.id || !routineId) {
      return NextResponse.json(
        { error: "Workspace and routineId are required." },
        { status: 400 }
      );
    }

    const routine = workspace.routines?.find((r) => r.id === routineId);
    if (!routine) {
      return NextResponse.json(
        { error: `Routine '${routineId}' not found in workspace '${workspace.id}'.` },
        { status: 404 }
      );
    }

    const signals =
      Array.isArray(customSignals) && customSignals.length > 0
        ? customSignals
        : routine.sampleSignals;

    const compiledInput = [
      `SCHEDULED ROUTINE: ${routine.name} (${routine.cadence})`,
      `CHECK TYPE: ${routine.primitive}`,
      `TARGET APP: ${routine.targetApp} | RECIPIENT: ${routine.recipient}`,
      `INCOMING SIGNALS FROM ${workspace.name} CONNECTED TOOLS:`,
      ...signals.map((s, idx) => `${idx + 1}. ${s}`),
    ].join("\n");

    const pipelineOutput = await runIsolatedAgentPipeline({
      workspace,
      siblingWorkspaces,
      input: compiledInput,
      triggerOverride: "scheduled_routine",
    });

    return NextResponse.json({
      ...pipelineOutput,
      routine: {
        id: routine.id,
        name: routine.name,
        cadence: routine.cadence,
        primitive: routine.primitive,
      },
      dispatchTarget: {
        app: routine.targetApp,
        recipient: routine.recipient,
        accountUsed: workspace.accountIdentity,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to execute scheduled workspace routine." },
      { status: 500 }
    );
  }
}
