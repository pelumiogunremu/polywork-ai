import type { SimWorld } from "@/lib/sim/types";

export type AccentColor = "blue" | "emerald" | "amber" | "violet" | "rose";

export type PriorityLevel = "P0" | "P1" | "Standard";

export type WorkMode = "Manage" | "Execute" | "Hybrid";

export type RoutinePrimitive =
  | "pre_flight_gate"
  | "truth_vs_claims"
  | "exception_loop"
  | "scope_guard";

export type ReviewStatus =
  | "pending"
  | "approved"
  | "revision_requested"
  | "rejected";

export type ExecutionMode =
  | "initial_execution"
  | "revision_loop"
  | "gig_radar_pitch";

export type PipelineTriggerType =
  | "live_runner"
  | "scheduled_routine"
  | "human_revision";

export interface WorkspaceGate {
  id: string;
  name: string;
  rule: string;
}

export interface WorkspaceRoutine {
  id: string;
  name: string;
  cadence: string;
  primitive: RoutinePrimitive;
  description: string;
  targetApp: string;
  recipient: string;
  sampleSignals: string[];
}

export interface WorkspaceConnectors {
  zapierMcpUrl?: string;
  webhookUrl?: string;
  githubRepo?: string;
}

export interface Workspace {
  id: string;
  name: string;
  org: string;
  role: string;
  workMode: WorkMode;
  accountIdentity: string;
  accent: AccentColor;
  monthlyValue: string;
  routineCadence: string;
  mandate: {
    outcomeX: string;
    measuredByY: string;
  };
  people: {
    reportsTo: string;
    collaboratesWith: string[];
  };
  connectedTools: string[];
  connectors?: WorkspaceConnectors;
  /** Simulated state of this job's connected apps (see src/lib/sim). Persisted with the workspace. */
  simWorld?: SimWorld;
  gates: WorkspaceGate[];
  sopRules: string[];
  neverDoRules: string[];
  learnedPatterns: string[];
  routines: WorkspaceRoutine[];
  sampleInput: string;
  agentPersona: string;
}

export interface AgentReasoning {
  sopApplied: string[];
  evidenceChecked: string[];
  riskFlag?: string;
  timeSavedMins: number;
}

export interface IndexedRule {
  id: string;
  text: string;
}

export interface IndexedMemory {
  id: string;
  pattern: string;
}

export interface BlockedWorkspaceRef {
  id: string;
  name: string;
  org: string;
  accountIdentity?: string;
}

export interface IsolationAudit {
  manifestId: string;
  activeWorkspaceId: string;
  blockedWorkspaceIds: string[];
  bleedCheckPassed: boolean;
  flaggedTokens: string[];
}

export interface ContextIsolationManifest {
  manifestId: string;
  createdAt: string;
  mode: ExecutionMode;
  loadedContext: {
    workspaceId: string;
    name: string;
    org: string;
    role: string;
    workMode: WorkMode;
    accountIdentity: string;
    agentPersona: string;
    routineCadence: string;
    connectedTools: string[];
    sopRules: IndexedRule[];
    neverDoRules: string[];
    learnedPatterns: IndexedMemory[];
  };
  blockedWorkspaces: BlockedWorkspaceRef[];
  antiBleedPolicy: {
    forbiddenTerms: string[];
    enforceZeroCrossWorkspaceRefs: true;
  };
}

export interface Layer1Trace {
  traceId: string;
  receivedAt: string;
  workspaceId: string;
  triggerType: PipelineTriggerType;
  rawInputChars: number;
  normalizedInputChars: number;
  normalizedPreview: string;
}

export interface Layer2Trace {
  isolationGate: {
    manifestId: string;
    loadedWorkspaceId: string;
    loadedWorkspaceName: string;
    sopRulesLoaded: number;
    learnedPatternsLoaded: number;
    blockedWorkspaces: BlockedWorkspaceRef[];
    bleedCheckPassed: boolean;
    flaggedTokens: string[];
  };
  router: {
    engine: "deepseek-chat" | "gemini-2.5-flash" | "deterministic-sop-engine";
    mode: "llm" | "fallback";
    fallbackReason?: string;
    latencyMs: number;
    promptChars: number;
    estimatedPromptTokens: number;
    budgetMaxTokens: number;
  };
  evaluator: {
    schemaValid: boolean;
    sopMatchCount: number;
    riskLevel: PriorityLevel;
    riskDetected: boolean;
    riskReason?: string;
  };
}

export interface Layer3Trace {
  gateStatus: ReviewStatus;
  reviewedAt?: string;
  humanEdited: boolean;
  memoryDelta?: string;
}

export interface PipelineTrace {
  layer1: Layer1Trace;
  layer2: Layer2Trace;
  layer3: Layer3Trace;
}

export interface DispatchTarget {
  app: string;
  apps?: string[];
  recipient: string;
  accountUsed: string;
}

export interface ExecutedAppAction {
  appName: string;
  mcpMethod: string;
  actionTitle: string;
  resultDetail: string;
  status: "completed" | "live_webhook" | "failed" | "blocked";
  deepLink?: string;
  latencyMs: number;
}

export interface ExecutionReceipt {
  receiptId: string;
  workspaceId: string;
  reviewItemId: string;
  targetApp: string;
  recipient: string;
  accountUsed: string;
  dispatchedAt: string;
  status: "executed" | "partial";
  summary: string;
  privacyVerified: boolean;
  appActions?: ExecutedAppAction[];
  liveDelivery?: {
    mode: "webhook" | "sandbox";
    httpStatus?: number;
  };
}

export type ActivityActionType =
  | "READ"
  | "LOCK"
  | "THINK"
  | "WRITE"
  | "SENT"
  | "BLOCKED";

export interface ActivityStep {
  id: string;
  actor: "FRONTEND" | "BACKEND";
  actionType: ActivityActionType;
  badge: string;
  summary: string;
  timestamp: string;
  agentName?: string;
  appName?: string;
  protocol?: "MCP" | "SHIELD" | "AI" | "GATE";
  latencyMs?: number;
  taskLabel?: string;
}

export interface ReviewItem {
  id: string;
  workspaceId: string;
  title: string;
  routineTrigger: string;
  priority: PriorityLevel;
  status: ReviewStatus;
  createdAt: string;
  confidence: number;
  draftContent: string;
  reasoning: AgentReasoning;
  revisionNote?: string;
  dispatchTarget?: DispatchTarget;
  executionReceipt?: ExecutionReceipt;
  telemetry?: PipelineTrace;
}

export interface GigOpportunity {
  id: string;
  title: string;
  client: string;
  location: string;
  compensation: string;
  type: "Contract" | "Part-Time Retainer" | "Freelance Sprint";
  matchedWorkspaceId: string;
  fitScore: number;
  whyItFits: string;
  skills: string[];
  postedAgo: string;
  pitched?: boolean;
}
