import { ExecutionReceipt } from "@/types/polywork";

const globalForReceipts = globalThis as unknown as {
  __polyworkReceipts?: ExecutionReceipt[];
};

function getStore(): ExecutionReceipt[] {
  if (!globalForReceipts.__polyworkReceipts) {
    globalForReceipts.__polyworkReceipts = [];
  }
  return globalForReceipts.__polyworkReceipts;
}

export function recordExecutionReceipt(receipt: ExecutionReceipt): void {
  const store = getStore();
  store.unshift(receipt);
  if (store.length > 50) {
    store.length = 50;
  }
}

export function listExecutionReceipts(workspaceId?: string): ExecutionReceipt[] {
  const store = getStore();
  if (!workspaceId || workspaceId === "all") return store;
  return store.filter((r) => r.workspaceId === workspaceId);
}
