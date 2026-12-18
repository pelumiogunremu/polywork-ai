export type AccentColor = "blue" | "emerald" | "amber" | "violet" | "rose";

export type PriorityLevel = "P0" | "P1" | "Standard";

export type ReviewStatus =
  | "pending"
  | "approved"
  | "revision_requested"
  | "rejected";

export interface Workspace {
  id: string;
  name: string;
  org: string;
  role: string;
  accent: AccentColor;
  monthlyValue: string;
  routineCadence: string;
  connectedTools: string[];
  sopRules: string[];
  learnedPatterns: string[];
  sampleInput: string;
  agentPersona: string;
}

export interface AgentReasoning {
  sopApplied: string[];
  evidenceChecked: string[];
  riskFlag?: string;
  timeSavedMins: number;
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
