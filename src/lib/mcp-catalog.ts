export interface McpAppProfile {
  appName: string;
  tools: string[];
  readMethod: string;
  writeMethod: string;
  handshakeMs: number;
  discoverMs: number;
}

const MCP_PROFILES: Record<string, McpAppProfile> = {
  slack: {
    appName: "Slack",
    tools: ["channels.history", "threads.read", "messages.post"],
    readMethod: "channels.history",
    writeMethod: "messages.post",
    handshakeMs: 112,
    discoverMs: 74,
  },
  linear: {
    appName: "Linear",
    tools: ["issues.search", "issues.get", "issues.update"],
    readMethod: "issues.search",
    writeMethod: "issues.update",
    handshakeMs: 138,
    discoverMs: 82,
  },
  github: {
    appName: "GitHub",
    tools: ["commits.list", "pulls.list", "issues.list"],
    readMethod: "commits.list",
    writeMethod: "issues.comment",
    handshakeMs: 126,
    discoverMs: 79,
  },
  figma: {
    appName: "Figma",
    tools: ["files.get", "frames.inspect", "comments.post"],
    readMethod: "frames.inspect",
    writeMethod: "frames.update",
    handshakeMs: 144,
    discoverMs: 91,
  },
  paystack: {
    appName: "Paystack",
    tools: ["invoices.list", "transactions.verify", "webhooks.status"],
    readMethod: "transactions.verify",
    writeMethod: "invoices.update",
    handshakeMs: 118,
    discoverMs: 86,
  },
  "work mail": {
    appName: "Work Mail",
    tools: ["threads.list", "drafts.create", "messages.send"],
    readMethod: "threads.list",
    writeMethod: "messages.send",
    handshakeMs: 105,
    discoverMs: 68,
  },
  "work webmail": {
    appName: "Work Mail",
    tools: ["threads.list", "drafts.create", "messages.send"],
    readMethod: "threads.list",
    writeMethod: "messages.send",
    handshakeMs: 105,
    discoverMs: 68,
  },
  email: {
    appName: "Work Mail",
    tools: ["threads.list", "drafts.create", "messages.send"],
    readMethod: "threads.list",
    writeMethod: "messages.send",
    handshakeMs: 105,
    discoverMs: 68,
  },
  "work email": {
    appName: "Work Mail",
    tools: ["threads.list", "drafts.create", "messages.send"],
    readMethod: "threads.list",
    writeMethod: "messages.send",
    handshakeMs: 105,
    discoverMs: 68,
  },
  "brand webmail": {
    appName: "Work Mail",
    tools: ["threads.list", "drafts.create", "messages.send"],
    readMethod: "threads.list",
    writeMethod: "messages.send",
    handshakeMs: 109,
    discoverMs: 71,
  },
  buffer: {
    appName: "Buffer",
    tools: ["queue.list", "analytics.summary", "posts.schedule"],
    readMethod: "queue.list",
    writeMethod: "posts.schedule",
    handshakeMs: 119,
    discoverMs: 77,
  },
  "google sheets": {
    appName: "Google Sheets",
    tools: ["sheets.readRange", "rows.verify", "rows.append"],
    readMethod: "sheets.readRange",
    writeMethod: "rows.append",
    handshakeMs: 132,
    discoverMs: 84,
  },
  "master crm sheet": {
    appName: "Master CRM Sheet",
    tools: ["crm.readPipeline", "leads.verify", "leads.update"],
    readMethod: "crm.readPipeline",
    writeMethod: "leads.update",
    handshakeMs: 129,
    discoverMs: 81,
  },
  calendar: {
    appName: "Calendar",
    tools: ["events.list", "slots.check", "events.update"],
    readMethod: "events.list",
    writeMethod: "events.update",
    handshakeMs: 94,
    discoverMs: 63,
  },
  "google classroom": {
    appName: "Google Classroom",
    tools: ["submissions.list", "rubric.get", "grades.post"],
    readMethod: "submissions.list",
    writeMethod: "grades.post",
    handshakeMs: 141,
    discoverMs: 89,
  },
  whatsapp: {
    appName: "WhatsApp",
    tools: ["chats.recent", "messages.read", "messages.send"],
    readMethod: "chats.recent",
    writeMethod: "messages.send",
    handshakeMs: 108,
    discoverMs: 72,
  },
  "whatsapp business": {
    appName: "WhatsApp Business",
    tools: ["chats.recent", "messages.read", "messages.send"],
    readMethod: "chats.recent",
    writeMethod: "messages.send",
    handshakeMs: 108,
    discoverMs: 72,
  },
  notion: {
    appName: "Notion",
    tools: ["pages.search", "databases.query", "pages.update"],
    readMethod: "pages.search",
    writeMethod: "pages.update",
    handshakeMs: 121,
    discoverMs: 76,
  },
  attio: {
    appName: "Attio",
    tools: ["records.search", "deals.list", "notes.create"],
    readMethod: "deals.list",
    writeMethod: "notes.create",
    handshakeMs: 127,
    discoverMs: 80,
  },
  trello: {
    appName: "Trello",
    tools: ["boards.list", "cards.get", "cards.move"],
    readMethod: "cards.get",
    writeMethod: "cards.move",
    handshakeMs: 114,
    discoverMs: 73,
  },
};

export function getMcpAppProfile(appName: string): McpAppProfile {
  const key = appName.trim().toLowerCase();
  if (MCP_PROFILES[key]) return MCP_PROFILES[key];

  return {
    appName,
    tools: ["context.read", "items.list", "actions.execute"],
    readMethod: "context.read",
    writeMethod: "actions.execute",
    handshakeMs: 116,
    discoverMs: 78,
  };
}
