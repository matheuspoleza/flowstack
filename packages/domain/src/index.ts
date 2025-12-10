import { z } from 'zod';

// ─────────────────────────────────────────────────────────────
// Node Kinds
// ─────────────────────────────────────────────────────────────

export const NodeKindSchema = z.enum([
  'start',
  'step',
  'end',
  'http',
  'transform',
  'delay',
  'webhook',
  'log',
  'email',
]);

export type NodeKind = z.infer<typeof NodeKindSchema>;

// ─────────────────────────────────────────────────────────────
// Node Configs (por tipo de bloco)
// ─────────────────────────────────────────────────────────────

export const HttpMethodSchema = z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
export type HttpMethod = z.infer<typeof HttpMethodSchema>;

export const HttpNodeConfigSchema = z.object({
  url: z.string().default(''),
  method: HttpMethodSchema.default('GET'),
  headers: z.record(z.string()).default({}),
  body: z.string().optional(),
  timeout: z.number().default(30000),
});
export type HttpNodeConfig = z.infer<typeof HttpNodeConfigSchema>;

export const TransformNodeConfigSchema = z.object({
  expression: z.string().default(''),
});
export type TransformNodeConfig = z.infer<typeof TransformNodeConfigSchema>;

export const DelayNodeConfigSchema = z.object({
  delayMs: z.number().default(1000),
});
export type DelayNodeConfig = z.infer<typeof DelayNodeConfigSchema>;

export const WebhookNodeConfigSchema = z.object({
  path: z.string().default('/webhook'),
});
export type WebhookNodeConfig = z.infer<typeof WebhookNodeConfigSchema>;

export const LogNodeConfigSchema = z.object({
  message: z.string().default(''),
});
export type LogNodeConfig = z.infer<typeof LogNodeConfigSchema>;

export const EmailNodeConfigSchema = z.object({
  to: z.string().default(''),
  subject: z.string().default(''),
  body: z.string().default(''),
});
export type EmailNodeConfig = z.infer<typeof EmailNodeConfigSchema>;

// Configs genéricos (start, step, end não têm config especial)
export const EmptyConfigSchema = z.object({});
export type EmptyConfig = z.infer<typeof EmptyConfigSchema>;

// União de todos os configs
export const NodeConfigSchema = z.union([
  HttpNodeConfigSchema,
  TransformNodeConfigSchema,
  DelayNodeConfigSchema,
  WebhookNodeConfigSchema,
  LogNodeConfigSchema,
  EmailNodeConfigSchema,
  EmptyConfigSchema,
]);
export type NodeConfig = z.infer<typeof NodeConfigSchema>;

// ─────────────────────────────────────────────────────────────
// Workflow Node
// ─────────────────────────────────────────────────────────────

export const WorkflowNodeSchema = z.object({
  id: z.string(),
  kind: NodeKindSchema,
  label: z.string(),
  x: z.number(),
  y: z.number(),
  config: NodeConfigSchema.optional(),
});
export type WorkflowNode = z.infer<typeof WorkflowNodeSchema>;

// ─────────────────────────────────────────────────────────────
// Connection
// ─────────────────────────────────────────────────────────────

export const WorkflowConnectionSchema = z.object({
  id: z.string(),
  fromNodeId: z.string(),
  toNodeId: z.string(),
});
export type WorkflowConnection = z.infer<typeof WorkflowConnectionSchema>;

// ─────────────────────────────────────────────────────────────
// Workflow
// ─────────────────────────────────────────────────────────────

export const WorkflowSchema = z.object({
  id: z.string(),
  name: z.string(),
  nodes: z.array(WorkflowNodeSchema),
  connections: z.array(WorkflowConnectionSchema),
});
export type Workflow = z.infer<typeof WorkflowSchema>;

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

export const createEmptyWorkflow = (overrides: Partial<Workflow> = {}): Workflow => {
  const base: Workflow = {
    id: overrides.id ?? 'local',
    name: overrides.name ?? 'Novo workflow',
    nodes: [],
    connections: [],
  };

  if (overrides.nodes && overrides.nodes.length > 0) {
    return {
      ...base,
      nodes: overrides.nodes,
      connections: overrides.connections ?? [],
    };
  }

  const startNode = createNode('start', { x: 160, y: 220, label: 'Start' });

  return {
    ...base,
    nodes: [startNode],
    connections: overrides.connections ?? [],
  };
};

export const createNode = (
  kind: NodeKind,
  overrides: Partial<WorkflowNode> = {}
): WorkflowNode => ({
  id: overrides.id ?? (typeof crypto !== 'undefined' ? crypto.randomUUID() : `${kind}-${Date.now()}`),
  kind,
  label: overrides.label ?? kind.charAt(0).toUpperCase() + kind.slice(1),
  x: overrides.x ?? 100,
  y: overrides.y ?? 100,
  config: overrides.config,
});

export const getDefaultConfigForKind = (kind: NodeKind): NodeConfig | undefined => {
  switch (kind) {
    case 'http':
      return HttpNodeConfigSchema.parse({});
    case 'transform':
      return TransformNodeConfigSchema.parse({});
    case 'delay':
      return DelayNodeConfigSchema.parse({});
    case 'webhook':
      return WebhookNodeConfigSchema.parse({});
    case 'log':
      return LogNodeConfigSchema.parse({});
    case 'email':
      return EmailNodeConfigSchema.parse({});
    default:
      return undefined;
  }
};

// ─────────────────────────────────────────────────────────────
// Execution types
// ─────────────────────────────────────────────────────────────

export const RunStatusSchema = z.enum(['pending', 'running', 'success', 'error']);
export type RunStatus = z.infer<typeof RunStatusSchema>;

export const ExecutionContextSchema = z.object({
  // Variáveis globais definidas pelo usuário
  vars: z.record(z.unknown()).default({}),
  // Última resposta (output do nó anterior)
  lastResponse: z.unknown().optional(),
  // Input inicial do workflow
  input: z.unknown().optional(),
});
export type ExecutionContext = z.infer<typeof ExecutionContextSchema>;

export const StepResultSchema = z.object({
  nodeId: z.string(),
  kind: NodeKindSchema,
  label: z.string(),
  status: RunStatusSchema,
  startedAt: z.string(),
  finishedAt: z.string().optional(),
  input: z.unknown().optional(),
  output: z.unknown().optional(),
  error: z.string().optional(),
  // Estado das variáveis após execução deste step
  contextSnapshot: ExecutionContextSchema.optional(),
});
export type StepResult = z.infer<typeof StepResultSchema>;

export const RunResultSchema = z.object({
  runId: z.string(),
  workflowId: z.string(),
  status: RunStatusSchema,
  steps: z.array(StepResultSchema),
  startedAt: z.string(),
  finishedAt: z.string().optional(),
  // Contexto final após execução
  finalContext: ExecutionContextSchema.optional(),
});
export type RunResult = z.infer<typeof RunResultSchema>;
