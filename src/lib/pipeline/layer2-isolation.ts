import { buildIsolationManifest } from "@/lib/context-engine";
import {
  BlockedWorkspaceRef,
  ContextIsolationManifest,
  ExecutionMode,
  Workspace,
} from "@/types/polywork";

/**
 * Layer 2A — Context Isolation Gate:
 * Loads ONLY the target workspace's SOPs, memory, and tools,
 * and explicitly records every blocked sibling workspace.
 */
export function runIsolationGate(params: {
  workspace: Workspace;
  siblingWorkspaces: BlockedWorkspaceRef[];
  mode: ExecutionMode;
}): ContextIsolationManifest {
  return buildIsolationManifest(
    params.workspace,
    params.siblingWorkspaces,
    params.mode
  );
}
