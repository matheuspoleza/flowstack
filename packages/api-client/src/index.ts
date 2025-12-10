import type { Workflow, RunResult } from '@flowstack/domain';

export interface WorkflowSummary {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowRecord {
  id: string;
  name: string;
  definition: Workflow;
  createdAt: string;
  updatedAt: string;
}

export interface RunRecord {
  id: string;
  workflowId: string;
  result: RunResult;
  createdAt: string;
}

const getBaseURL = (): string => {
  if (typeof window !== 'undefined') {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const anyWindow = window as any;
    if (anyWindow.__FLOWSTACK_API_URL__) return anyWindow.__FLOWSTACK_API_URL__ as string;
  }

  return import.meta.env?.VITE_FLOWSTACK_API_URL ?? 'http://localhost:3000';
};

// ─────────────────────────────────────────────────────────────
// Workflows
// ─────────────────────────────────────────────────────────────

export const listWorkflows = async (): Promise<WorkflowSummary[]> => {
  const res = await fetch(`${getBaseURL()}/workflows`);
  if (!res.ok) throw new Error('Failed to list workflows');
  return res.json();
};

export const getWorkflow = async (id: string): Promise<WorkflowRecord> => {
  const res = await fetch(`${getBaseURL()}/workflows/${id}`);
  if (!res.ok) throw new Error('Failed to get workflow');
  return res.json();
};

export const createWorkflow = async (input: {
  name: string;
  definition: Workflow;
}): Promise<WorkflowRecord> => {
  const res = await fetch(`${getBaseURL()}/workflows`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error('Failed to create workflow');
  return res.json();
};

export const updateWorkflow = async (
  id: string,
  input: Partial<{ name: string; definition: Workflow }>
): Promise<WorkflowRecord> => {
  const res = await fetch(`${getBaseURL()}/workflows/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error('Failed to update workflow');
  return res.json();
};

// ─────────────────────────────────────────────────────────────
// Runs
// ─────────────────────────────────────────────────────────────

export const runWorkflow = async (workflowId: string): Promise<RunResult> => {
  const res = await fetch(`${getBaseURL()}/runs/workflow/${workflowId}`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to run workflow');
  return res.json();
};

export const executeWorkflowInline = async (workflow: Workflow): Promise<RunResult> => {
  const res = await fetch(`${getBaseURL()}/runs/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workflow }),
  });
  if (!res.ok) throw new Error('Failed to execute workflow');
  return res.json();
};

export const getRun = async (runId: string): Promise<RunRecord> => {
  const res = await fetch(`${getBaseURL()}/runs/${runId}`);
  if (!res.ok) throw new Error('Failed to get run');
  return res.json();
};

export const getRunsForWorkflow = async (workflowId: string): Promise<RunRecord[]> => {
  const res = await fetch(`${getBaseURL()}/runs/workflow/${workflowId}`);
  if (!res.ok) throw new Error('Failed to get runs');
  return res.json();
};


