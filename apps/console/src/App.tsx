import React, { useCallback, useEffect, useState } from 'react';

import {
  createEmptyWorkflow,
  Workflow,
  WorkflowNode,
  NodeKind,
  HttpNodeConfig,
  getDefaultConfigForKind,
  RunResult,
  StepResult,
  createNode as createDomainNode,
} from '@flowstack/domain';
import { FlowstackCanvas } from '@flowstack/canvas-engine';
import {
  createWorkflow,
  getWorkflow,
  listWorkflows,
  type WorkflowRecord,
  updateWorkflow,
  executeWorkflowInline,
} from '@flowstack/api-client';
import { Button, Typography } from '@flowstack/ui';

const createNode = (kind: NodeKind, overrides: Partial<WorkflowNode> = {}): WorkflowNode =>
  createDomainNode(kind, {
    ...overrides,
    config: overrides.config ?? getDefaultConfigForKind(kind),
  });

export const App: React.FC = () => {
  const [workflow, setWorkflow] = useState<Workflow>(() =>
    createEmptyWorkflow({ name: 'Workflow local' })
  );
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [workflows, setWorkflows] = useState<WorkflowRecord[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const selectedNode = workflow.nodes.find((n) => n.id === selectedNodeId);

  const handleAddNode = useCallback(
    (kind: NodeKind, position?: { x: number; y: number }) => {
      const node = createNode(kind, position ?? {});

      const previousNonEnd = [...workflow.nodes].filter((n) => n.kind !== 'end').slice(-1)[0];

      const newConnections = [...workflow.connections];
      if (previousNonEnd && previousNonEnd.id !== node.id) {
        const alreadyConnected = newConnections.some(
          (c) => c.fromNodeId === previousNonEnd.id && c.toNodeId === node.id
        );

        if (!alreadyConnected) {
          newConnections.push({
            id: `conn-${previousNonEnd.id}-${node.id}-${Date.now()}`,
            fromNodeId: previousNonEnd.id,
            toNodeId: node.id,
          });
        }
      }

      setWorkflow({
        ...workflow,
        nodes: [...workflow.nodes, node],
        connections: newConnections,
      });
    },
    [workflow]
  );

  const handleUpdateNode = useCallback(
    (nodeId: string, updates: Partial<WorkflowNode>) => {
      setWorkflow({
        ...workflow,
        nodes: workflow.nodes.map((n) =>
          n.id === nodeId ? { ...n, ...updates } : n
        ),
      });
    },
    [workflow]
  );

  useEffect(() => {
    const load = async () => {
      try {
        const items = await listWorkflows();
        if (!Array.isArray(items)) return;

        setWorkflows(
          items.map((item) => ({
            id: item.id,
            name: item.name,
            definition: workflow,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          }))
        );
      } catch {
        // backend pode não estar rodando
      }
    };

    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      if (!currentId) {
        const created = await createWorkflow({ name: workflow.name, definition: workflow });
        setCurrentId(created.id);
        setWorkflows((prev) => [created, ...prev.filter((w) => w.id !== created.id)]);
      } else {
        const updated = await updateWorkflow(currentId, { name: workflow.name, definition: workflow });
        setWorkflows((prev) => [updated, ...prev.filter((w) => w.id !== updated.id)]);
      }
    } catch {
      // TODO: feedback de erro
    } finally {
      setIsSaving(false);
    }
  }, [currentId, workflow]);

  const handleLoad = useCallback(async (id: string) => {
    setIsLoading(true);
    try {
      const record = await getWorkflow(id);
      setCurrentId(record.id);
      setWorkflow(record.definition);
    } catch {
      // TODO: feedback
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleRun = useCallback(async () => {
    setIsRunning(true);
    setRunResult(null);
    try {
      const result = await executeWorkflowInline(workflow);
      setRunResult(result);
    } catch (err) {
      console.error('Run failed:', err);
    } finally {
      setIsRunning(false);
    }
  }, [workflow]);

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        padding: 16,
        boxSizing: 'border-box',
        gap: 16,
        background: '#e5e7eb',
        color: '#0f172a',
      }}
    >
      {/* Left Panel - Workflow & Blocks */}
      <div
        style={{
          width: 260,
          background: '#ffffff',
          borderRadius: 8,
          border: '1px solid #e5e7eb',
          padding: 12,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'auto',
        }}
      >
        <Typography variant="label" style={{ marginBottom: 8 }}>
          Workflow
        </Typography>

        <div style={{ marginBottom: 10 }}>
          <Typography variant="bodySm" muted style={{ marginBottom: 4 }}>
            Nome
          </Typography>
          <input
            style={inputStyle}
            value={workflow.name}
            onChange={(event) =>
              setWorkflow({ ...workflow, name: event.target.value })
            }
          />
        </div>

        <div style={{ marginBottom: 10 }}>
          <Typography variant="bodySm" muted style={{ marginBottom: 4 }}>
            Carregar workflow
          </Typography>
          <select
            style={inputStyle}
            value={currentId ?? ''}
            onChange={(event) => {
              const id = event.target.value || null;
              if (id) void handleLoad(id);
            }}
          >
            <option value="">Selecionar…</option>
            {workflows.map((wf) => (
              <option key={wf.id} value={wf.id}>
                {wf.name}
              </option>
            ))}
          </select>
        </div>

        <Button
          variant="primary"
          size="lg"
          style={{ marginBottom: 10 }}
          onClick={() => void handleSave()}
          disabled={isSaving}
        >
          {isSaving ? 'Salvando…' : currentId ? 'Salvar alterações' : 'Salvar como novo'}
        </Button>

        <Typography variant="label" style={{ margin: '12px 0 8px' }}>
          Blocos
        </Typography>

        <Button variant="secondary" size="md" fullWidth onClick={() => handleAddNode('start')}>
          + Start
        </Button>
        <Button
          variant="secondary"
          size="md"
          fullWidth
          draggable
          onDragStart={(e) => {
            e.dataTransfer?.setData('application/flowstack-node-kind', 'http');
            e.dataTransfer!.effectAllowed = 'copy';
          }}
          onClick={() => handleAddNode('http')}
        >
          + HTTP Request
        </Button>
        <Button
          variant="secondary"
          size="md"
          fullWidth
          draggable
          onDragStart={(e) => {
            e.dataTransfer?.setData('application/flowstack-node-kind', 'transform');
            e.dataTransfer!.effectAllowed = 'copy';
          }}
          onClick={() => handleAddNode('transform')}
        >
          + Transform
        </Button>
        <Button
          variant="secondary"
          size="md"
          fullWidth
          draggable
          onDragStart={(e) => {
            e.dataTransfer?.setData('application/flowstack-node-kind', 'delay');
            e.dataTransfer!.effectAllowed = 'copy';
          }}
          onClick={() => handleAddNode('delay')}
        >
          + Delay
        </Button>
        <Button
          variant="secondary"
          size="md"
          fullWidth
          draggable
          onDragStart={(e) => {
            e.dataTransfer?.setData('application/flowstack-node-kind', 'log');
            e.dataTransfer!.effectAllowed = 'copy';
          }}
          onClick={() => handleAddNode('log')}
        >
          + Log
        </Button>
        <Button
          variant="secondary"
          size="md"
          fullWidth
          draggable
          onDragStart={(e) => {
            e.dataTransfer?.setData('application/flowstack-node-kind', 'webhook');
            e.dataTransfer!.effectAllowed = 'copy';
          }}
          onClick={() => handleAddNode('webhook')}
        >
          + Webhook
        </Button>
        <Button
          variant="secondary"
          size="md"
          fullWidth
          draggable
          onDragStart={(e) => {
            e.dataTransfer?.setData('application/flowstack-node-kind', 'email');
            e.dataTransfer!.effectAllowed = 'copy';
          }}
          onClick={() => handleAddNode('email')}
        >
          + Email (fake)
        </Button>
        <button type="button" style={buttonStyle} onClick={() => handleAddNode('end')}>
          + End
        </button>

        {/* Node Editor */}
        {selectedNode && (
          <div style={{ marginTop: 16 }}>
            <Typography variant="label" style={{ marginBottom: 8 }}>
              Editar: {selectedNode.label}
            </Typography>
            <NodeEditor
              node={selectedNode}
              onUpdate={(updates) => handleUpdateNode(selectedNode.id, updates)}
            />
          </div>
        )}
      </div>

      {/* Canvas */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <FlowstackCanvas
          workflow={workflow}
          onChange={setWorkflow}
          onSelectNode={setSelectedNodeId}
          selectedNodeId={selectedNodeId}
          onDropNewNode={(kind, position) => handleAddNode(kind, position)}
        />
      </div>

      {/* Right Panel - Execution */}
      <div
        style={{
          width: 380,
          background: '#ffffff',
          borderRadius: 8,
          border: '1px solid #e5e7eb',
          padding: 12,
          boxSizing: 'border-box',
          overflow: 'auto',
          fontSize: 11,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>
          Execução
        </div>
        <button
          type="button"
          style={{ ...buttonStyle, marginBottom: 12, background: '#16a34a', borderColor: '#16a34a' }}
          onClick={() => void handleRun()}
          disabled={isRunning}
        >
          {isRunning ? '⏳ Executando…' : '▶ Rodar workflow'}
        </button>

        {runResult && (
          <div style={{ flex: 1, overflow: 'auto' }}>
            <div style={{ marginBottom: 8 }}>
              <span
                style={{
                  padding: '2px 6px',
                  borderRadius: 4,
                  fontSize: 10,
                  fontWeight: 600,
                  background: runResult.status === 'success' ? '#16a34a' : '#dc2626',
                  color: '#fff',
                }}
              >
                {runResult.status.toUpperCase()}
              </span>
              <span style={{ marginLeft: 8, color: '#6b7280' }}>
                {runResult.steps.length} steps
              </span>
            </div>

            {runResult.steps.map((step, idx) => (
              <StepResultCard key={step.nodeId + idx} step={step} index={idx} />
            ))}

            {runResult.finalContext && Object.keys(runResult.finalContext.vars).length > 0 && (
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 6, color: '#9ca3af' }}>
                  Variáveis finais
                </div>
                <pre
                  style={{
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    background: '#1e3a5f',
                    padding: 8,
                    borderRadius: 6,
                    fontSize: 10,
                  }}
                >
                  {JSON.stringify(runResult.finalContext.vars, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}

        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, marginTop: 16 }}>
          JSON do Workflow
        </div>
        <pre
          style={{
            margin: 0,
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            fontSize: 10,
            background: '#111827',
            padding: 8,
            borderRadius: 6,
            maxHeight: 200,
            overflow: 'auto',
          }}
        >
          {JSON.stringify(workflow, null, 2)}
        </pre>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// Node Editor Component
// ─────────────────────────────────────────────────────────────

interface NodeEditorProps {
  node: WorkflowNode;
  onUpdate: (updates: Partial<WorkflowNode>) => void;
}

const NodeEditor: React.FC<NodeEditorProps> = ({ node, onUpdate }) => {
  const updateConfig = (configUpdates: Partial<HttpNodeConfig>) => {
    onUpdate({
      config: { ...(node.config as HttpNodeConfig), ...configUpdates },
    });
  };

  return (
    <div>
      <div style={{ marginBottom: 8 }}>
        <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>Label</label>
        <input
          style={inputStyle}
          value={node.label}
          onChange={(e) => onUpdate({ label: e.target.value })}
        />
      </div>

      {node.kind === 'http' && (
        <HttpNodeEditor
          config={(node.config as HttpNodeConfig) ?? {}}
          onChange={updateConfig}
        />
      )}

      {node.kind === 'delay' && (
        <div style={{ marginBottom: 8 }}>
          <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>Delay (ms)</label>
          <input
            type="number"
            style={inputStyle}
            value={(node.config as { delayMs?: number })?.delayMs ?? 1000}
            onChange={(e) =>
              onUpdate({ config: { delayMs: parseInt(e.target.value, 10) || 1000 } })
            }
          />
        </div>
      )}

      {node.kind === 'log' && (
        <div style={{ marginBottom: 8 }}>
          <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
            Mensagem
            <span style={{ color: '#6b7280', fontWeight: 400 }}> (use {'{{vars.x}}'} para variáveis)</span>
          </label>
          <input
            style={inputStyle}
            value={(node.config as { message?: string })?.message ?? ''}
            onChange={(e) => onUpdate({ config: { message: e.target.value } })}
          />
        </div>
      )}

      {node.kind === 'transform' && (
        <div style={{ marginBottom: 8 }}>
          <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
            Expressão JS
          </label>
          <textarea
            style={{ ...inputStyle, minHeight: 80, resize: 'vertical', fontFamily: 'monospace' }}
            placeholder={`// Exemplos:
input.data.items[0]
{ total: input.data.length }
(vars.count = (vars.count || 0) + 1, input)`}
            value={(node.config as { expression?: string })?.expression ?? ''}
            onChange={(e) => onUpdate({ config: { expression: e.target.value } })}
          />
          <div style={{ fontSize: 10, color: '#6b7280', marginTop: 4 }}>
            Variáveis disponíveis: <code>input</code>, <code>vars</code>, <code>lastResponse</code>, <code>ctx</code>
          </div>
        </div>
      )}

      {node.kind === 'webhook' && (
        <div style={{ marginBottom: 8 }}>
          <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>Path</label>
          <input
            style={inputStyle}
            placeholder="/meu-webhook"
            value={(node.config as { path?: string })?.path ?? '/webhook'}
            onChange={(e) => onUpdate({ config: { path: e.target.value } })}
          />
          <div style={{ fontSize: 10, color: '#6b7280', marginTop: 4 }}>
            URL: <code>POST /webhooks{(node.config as { path?: string })?.path ?? '/webhook'}</code>
          </div>
        </div>
      )}

      {node.kind === 'email' && (
        <>
          <div style={{ marginBottom: 8 }}>
            <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>Para</label>
            <input
              style={inputStyle}
              placeholder="email@exemplo.com"
              value={(node.config as { to?: string })?.to ?? ''}
              onChange={(e) =>
                onUpdate({ config: { ...(node.config as object), to: e.target.value } })
              }
            />
          </div>
          <div style={{ marginBottom: 8 }}>
            <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>Assunto</label>
            <input
              style={inputStyle}
              placeholder="Assunto do email"
              value={(node.config as { subject?: string })?.subject ?? ''}
              onChange={(e) =>
                onUpdate({ config: { ...(node.config as object), subject: e.target.value } })
              }
            />
          </div>
          <div style={{ marginBottom: 8 }}>
            <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
              Corpo
              <span style={{ color: '#6b7280', fontWeight: 400 }}> (use {'{{vars.x}}'} para variáveis)</span>
            </label>
            <textarea
              style={{ ...inputStyle, minHeight: 60, resize: 'vertical' }}
              placeholder="Conteúdo do email..."
              value={(node.config as { body?: string })?.body ?? ''}
              onChange={(e) =>
                onUpdate({ config: { ...(node.config as object), body: e.target.value } })
              }
            />
          </div>
          <div style={{ fontSize: 10, color: '#eab308', marginTop: 4 }}>
            ⚠️ Este é um email fake – apenas loga no backend
          </div>
        </>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// HTTP Node Editor
// ─────────────────────────────────────────────────────────────

interface HttpNodeEditorProps {
  config: Partial<HttpNodeConfig>;
  onChange: (updates: Partial<HttpNodeConfig>) => void;
}

const HttpNodeEditor: React.FC<HttpNodeEditorProps> = ({ config, onChange }) => {
  return (
    <>
      <div style={{ marginBottom: 8 }}>
        <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>Método</label>
        <select
          style={inputStyle}
          value={config.method ?? 'GET'}
          onChange={(e) => onChange({ method: e.target.value as HttpNodeConfig['method'] })}
        >
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="PATCH">PATCH</option>
          <option value="DELETE">DELETE</option>
        </select>
      </div>

      <div style={{ marginBottom: 8 }}>
        <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>URL</label>
        <input
          style={inputStyle}
          placeholder="https://api.exemplo.com/endpoint"
          value={config.url ?? ''}
          onChange={(e) => onChange({ url: e.target.value })}
        />
      </div>

      <div style={{ marginBottom: 8 }}>
        <label style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>Body (JSON)</label>
        <textarea
          style={{ ...inputStyle, minHeight: 60, resize: 'vertical' }}
          placeholder='{"key": "value"}'
          value={config.body ?? ''}
          onChange={(e) => onChange({ body: e.target.value })}
        />
      </div>
    </>
  );
};

// ─────────────────────────────────────────────────────────────
// Step Result Card
// ─────────────────────────────────────────────────────────────

interface StepResultCardProps {
  step: StepResult;
  index: number;
}

const StepResultCard: React.FC<StepResultCardProps> = ({ step, index }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      style={{
        marginBottom: 8,
        padding: 8,
        background: '#111827',
        borderRadius: 6,
        border: `1px solid ${step.status === 'error' ? '#dc2626' : '#1f2937'}`,
      }}
    >
      <div
        style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
        onClick={() => setExpanded(!expanded)}
      >
        <span style={{ color: '#9ca3af', marginRight: 6 }}>#{index + 1}</span>
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            marginRight: 6,
            background: step.status === 'success' ? '#16a34a' : step.status === 'error' ? '#dc2626' : '#eab308',
          }}
        />
        <span style={{ fontWeight: 600 }}>{step.kind}</span>
        <span style={{ marginLeft: 6, color: '#6b7280' }}>– {step.label}</span>
        <span style={{ marginLeft: 'auto', color: '#6b7280' }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {expanded && (
        <div style={{ marginTop: 8, fontSize: 10 }}>
          {step.error && (
            <div style={{ color: '#dc2626', marginBottom: 8 }}>
              <strong>Error:</strong> {step.error}
            </div>
          )}

          {step.output !== undefined && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ color: '#9ca3af', marginBottom: 4, fontWeight: 600 }}>Output:</div>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  background: '#020617',
                  padding: 6,
                  borderRadius: 4,
                  maxHeight: 120,
                  overflow: 'auto',
                }}
              >
                {JSON.stringify(step.output, null, 2)}
              </pre>
            </div>
          )}

          {step.contextSnapshot?.vars && Object.keys(step.contextSnapshot.vars).length > 0 && (
            <div>
              <div style={{ color: '#9ca3af', marginBottom: 4, fontWeight: 600 }}>Variáveis:</div>
              <pre
                style={{
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  background: '#1e3a5f',
                  padding: 6,
                  borderRadius: 4,
                  maxHeight: 80,
                  overflow: 'auto',
                }}
              >
                {JSON.stringify(step.contextSnapshot.vars, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────

const buttonStyle: React.CSSProperties = {
  width: '100%',
  padding: '6px 8px',
  marginBottom: 6,
  fontSize: 12,
  borderRadius: 6,
  border: '1px solid #d1d5db',
  background: '#f9fafb',
  color: '#111827',
  cursor: 'pointer',
  textAlign: 'left',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '6px 8px',
  borderRadius: 6,
  border: '1px solid #d1d5db',
  background: '#ffffff',
  color: '#111827',
  fontSize: 12,
  boxSizing: 'border-box',
};

export default App;
