import { Workspace } from "@/types/polywork";
import { SimAppId } from "./types";

export const APP_LABEL: Record<SimAppId, string> = {
  linear: "Linear",
  github: "GitHub",
  slack: "Slack",
  email: "Email",
  sheets: "Google Sheets",
  calendar: "Calendar",
  buffer: "Buffer",
  classroom: "Google Classroom",
  whatsapp: "WhatsApp",
  paystack: "Paystack",
  figma: "Figma",
  notion: "Notion",
  trello: "Trello",
  attio: "Attio",
};

export const ALL_APPS = Object.keys(APP_LABEL) as SimAppId[];

/** Map any tool name a user may have connected ("Work Webmail", "Master CRM Sheet"…) to a sim app. */
export function canonicalApp(name: string): SimAppId | null {
  const n = name.toLowerCase();
  if (/linear/.test(n)) return "linear";
  if (/github/.test(n)) return "github";
  if (/slack/.test(n)) return "slack";
  if (/attio/.test(n)) return "attio";
  if (/mail|gmail/.test(n)) return "email";
  if (/sheet|crm|tracker|spreadsheet/.test(n)) return "sheets";
  if (/calendar/.test(n)) return "calendar";
  if (/buffer/.test(n)) return "buffer";
  if (/classroom/.test(n)) return "classroom";
  if (/whatsapp/.test(n)) return "whatsapp";
  if (/paystack/.test(n)) return "paystack";
  if (/figma/.test(n)) return "figma";
  if (/notion/.test(n)) return "notion";
  if (/trello/.test(n)) return "trello";
  return null;
}

/** Apps this job is actually connected to. A Zapier MCP bridge counts as "everything". */
export function connectedApps(ws: Pick<Workspace, "connectedTools">): Set<SimAppId> {
  const set = new Set<SimAppId>();
  for (const tool of ws.connectedTools || []) {
    if (/zapier/i.test(tool)) {
      ALL_APPS.forEach((a) => set.add(a));
      continue;
    }
    const id = canonicalApp(tool);
    if (id) set.add(id);
  }
  return set;
}

/** The name this job uses for an app (keeps brand logos + wording consistent with the user's setup). */
export function appDisplayName(
  ws: Pick<Workspace, "connectedTools">,
  id: SimAppId
): string {
  const own = (ws.connectedTools || []).find((t) => canonicalApp(t) === id);
  return own || APP_LABEL[id];
}

/** Linear-style ticket id (ENG-214) that is NOT a trainee (TR-04) or invoice (INV-208) id. */
export const TICKET_ID_RE = /\b(?!TR-|INV-|SOP-|RED-|MEM-)[A-Z]{2,6}-\d{2,5}\b/g;

const KEYWORDS: [SimAppId, RegExp][] = [
  ["figma", /\b(figma|wireframe|mockup|prototype|ui\/ux|screens?|frames?)\b/i],
  ["slack", /\b(slack|standup|stand-up|channel)\b|#[a-z][\w-]+/i],
  ["linear", /\b(linear|tickets?|sprint|backlog|carryover)\b/i],
  ["github", /\b(github|repo|commits?|pull requests?|prs?|branch)\b|#\d{1,5}\b/i],
  ["buffer", /\b(buffer|linkedin|instagram|social|campaign|utm|scheduled post)\b/i],
  ["paystack", /\b(paystack|deposit|invoice|payment|INV-\d+)\b/i],
  ["sheets", /\b(sheets?|crm|tracker|spreadsheet|scorecard|average|cohort average)\b/i],
  ["calendar", /\b(calendar|demo|meeting|booking|invite|office hours|rehearsal)\b/i],
  ["email", /\b(e-?mail|gmail|webmail|inbox|md|managing director|ceo|director)\b/i],
  ["classroom", /\b(classroom|students?|lab|grade|grading|rubric|notebook|cohort|TR-\d+)\b/i],
  ["whatsapp", /\b(whatsapp|wa chat|client chat)\b/i],
  ["notion", /\b(notion)\b/i],
  ["trello", /\b(trello)\b/i],
  ["attio", /\b(attio)\b/i],
];

/** Which apps does this text talk about? (Order = detection order.) */
export function appsInText(text: string): SimAppId[] {
  const found: SimAppId[] = [];
  for (const [id, re] of KEYWORDS) {
    if (re.test(text) && !found.includes(id)) found.push(id);
  }
  if (new RegExp(TICKET_ID_RE.source).test(text) && !found.includes("linear")) {
    found.push("linear");
  }
  return found;
}
