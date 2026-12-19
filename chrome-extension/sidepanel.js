const WORKSPACES = {
  ops: {
    id: "ops",
    name: "Ops & Engineering",
    org: "NovaStack Digital",
    role: "Operations & Eng Manager",
    workMode: "Manage",
    accountIdentity: "ops@novastack.example",
    accent: "blue",
    monthlyValue: "$1,100 / mo",
    routineCadence: "Daily 9:15 AM & 5:30 PM",
    mandate: { outcomeX: "Autonomous delivery", measuredByY: "100% verified reports" },
    people: { reportsTo: "Managing Director", collaboratesWith: ["Engineering Lead"] },
    connectedTools: ["Linear", "GitHub", "Slack", "Work Webmail"],
    gates: [],
    sopRules: ["Truth over claims: verify live tickets before marking Done."],
    neverDoRules: ["Never mix data from any other job into NovaStack Digital."],
    learnedPatterns: ["Keep executive summaries crisp and bulleted."],
    routines: [],
    sampleInput: "",
    agentPersona: "Operations & Engineering Manager assistant.",
  },
  marketing: {
    id: "marketing",
    name: "Marketing & Growth",
    org: "BrightPath Advisory",
    role: "Marketing & Media Lead",
    workMode: "Manage",
    accountIdentity: "growth@brightpath.example",
    accent: "amber",
    monthlyValue: "$900 / mo",
    routineCadence: "Fri 3:00 PM Creative QA",
    mandate: { outcomeX: "Qualified B2B pipeline", measuredByY: "0 typos" },
    people: { reportsTo: "MD / CEO", collaboratesWith: ["Creative Lead"] },
    connectedTools: ["Buffer", "Master CRM Sheet", "Brand Webmail"],
    gates: [],
    sopRules: ["Never sum metrics across different platforms."],
    neverDoRules: ["Never publish other-job figures in BrightPath reports."],
    learnedPatterns: ["Flag missing UTM links before publishing."],
    routines: [],
    sampleInput: "",
    agentPersona: "Marketing & Growth Lead assistant.",
  },
  instructor: {
    id: "instructor",
    name: "Data & ML Instructor",
    org: "DeltaTech Academy",
    role: "Lead Data Faculty",
    workMode: "Hybrid",
    accountIdentity: "faculty@deltatech.example",
    accent: "emerald",
    monthlyValue: "$850 / mo",
    routineCadence: "Daily Class & Evening Grading",
    mandate: { outcomeX: "Practical mastery", measuredByY: "100% fair rubric grading" },
    people: { reportsTo: "Programme Coordinator", collaboratesWith: ["Trainee Cohort"] },
    connectedTools: ["Google Classroom", "Jupyter / Colab"],
    gates: [],
    sopRules: ["Grade on mental models and reasoning, not just syntax."],
    neverDoRules: ["Never attach model solutions to student assignments."],
    learnedPatterns: ["Keep feedback encouraging and human-sounding."],
    routines: [],
    sampleInput: "",
    agentPersona: "Data & ML Instructor assistant.",
  },
  freelance: {
    id: "freelance",
    name: "Freelance Dev & Design",
    org: "Independent Client Gigs",
    role: "Full-Stack & UX Builder",
    workMode: "Execute",
    accountIdentity: "studio@talent.example",
    accent: "violet",
    monthlyValue: "$750 / mo",
    routineCadence: "Client Scoping & Delivery",
    mandate: { outcomeX: "Ship on time without unpaid scope creep", measuredByY: "0 unbilled add-ons" },
    people: { reportsTo: "Direct Client", collaboratesWith: ["Client Founders"] },
    connectedTools: ["Figma", "GitHub", "WhatsApp"],
    gates: [],
    sopRules: ["Compare new client requests against signed scope."],
    neverDoRules: ["Never expose another client's name or rates."],
    learnedPatterns: ["Offer clear Phase 1 vs Phase 2 options."],
    routines: [],
    sampleInput: "",
    agentPersona: "Freelance Product Builder assistant.",
  },
};

const workspaceSelect = document.getElementById("workspaceSelect");
const tabTitleEl = document.getElementById("tabTitle");
const tabUrlEl = document.getElementById("tabUrl");
const refreshTabBtn = document.getElementById("refreshTabBtn");
const taskInput = document.getElementById("taskInput");
const runBtn = document.getElementById("runBtn");
const errorBox = document.getElementById("errorBox");
const resultCard = document.getElementById("resultCard");
const resultTitle = document.getElementById("resultTitle");
const resultDraft = document.getElementById("resultDraft");
const approveBtn = document.getElementById("approveBtn");
const receiptBox = document.getElementById("receiptBox");
const apiBaseInput = document.getElementById("apiBaseInput");

let currentTab = { title: "", url: "" };
let lastResult = null;

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
}

function clearError() {
  errorBox.textContent = "";
  errorBox.classList.add("hidden");
}

async function detectActiveTab() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    currentTab = {
      title: tab?.title || "Active Browser Tab",
      url: tab?.url || "",
    };
    tabTitleEl.textContent = currentTab.title;
    tabUrlEl.textContent = currentTab.url;
  } catch {
    tabTitleEl.textContent = "Unable to read tab";
  }
}

refreshTabBtn.addEventListener("click", detectActiveTab);

runBtn.addEventListener("click", async () => {
  clearError();
  receiptBox.classList.add("hidden");

  const ws = WORKSPACES[workspaceSelect.value] || WORKSPACES.ops;
  const siblings = Object.values(WORKSPACES)
    .filter((w) => w.id !== ws.id)
    .map((w) => ({ id: w.id, name: w.name, org: w.org }));

  const userTask =
    taskInput.value.trim() ||
    `Assist me with my work on "${currentTab.title}" (${currentTab.url})`;

  const base = apiBaseInput.value.trim().replace(/\/+$/, "");
  runBtn.disabled = true;
  runBtn.textContent = "Working…";

  try {
    const res = await fetch(`${base}/api/agent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace: ws,
        siblingWorkspaces: siblings,
        input: `[Chrome Companion · Active Tab: ${currentTab.title} (${currentTab.url})]\n${userTask}`,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.result) {
      showError(data.error || "Could not reach PolyWork backend.");
      return;
    }
    lastResult = data.result;
    resultTitle.textContent = data.result.title;
    resultDraft.textContent = data.result.draftContent;
    resultCard.classList.remove("hidden");
  } catch {
    showError(`Could not connect to ${base}. Make sure PolyWork is running.`);
  } finally {
    runBtn.disabled = false;
    runBtn.textContent = "Run Assistant on This Tab";
  }
});

approveBtn.addEventListener("click", async () => {
  if (!lastResult) return;
  clearError();
  const ws = WORKSPACES[workspaceSelect.value] || WORKSPACES.ops;
  const siblings = Object.values(WORKSPACES)
    .filter((w) => w.id !== ws.id)
    .map((w) => ({ id: w.id, name: w.name, org: w.org }));
  const base = apiBaseInput.value.trim().replace(/\/+$/, "");

  approveBtn.disabled = true;
  approveBtn.textContent = "Logging…";

  try {
    const res = await fetch(`${base}/api/actions/dispatch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspace: ws,
        siblingWorkspaces: siblings,
        reviewItemId: `ext_${Date.now()}`,
        title: lastResult.title,
        finalContent: lastResult.draftContent,
        targetApp: currentTab.title.slice(0, 28) || "Chrome Tab",
        actionKind: "execute",
      }),
    });
    const data = await res.json();
    if (res.status === 409) {
      showError(data.error || "Cross-job mix-up prevented.");
      return;
    }
    if (!res.ok || !data.receipt) {
      showError(data.error || "Failed to log receipt.");
      return;
    }
    receiptBox.textContent = `✓ ${data.receipt.summary}`;
    receiptBox.classList.remove("hidden");
  } catch {
    showError(`Could not connect to ${base}.`);
  } finally {
    approveBtn.disabled = false;
    approveBtn.textContent = "Approve & Log Receipt";
  }
});

detectActiveTab();
