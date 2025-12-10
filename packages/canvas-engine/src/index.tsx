import React, { useCallback, useMemo, useState } from 'react';

import type { Workflow, WorkflowNode, NodeKind } from '@flowstack/domain';

export interface FlowstackCanvasProps {
  workflow: Workflow;
  onChange: (workflow: Workflow) => void;
  selectedNodeId?: string;
  onSelectNode?: (nodeId: string) => void;
  onDropNewNode?: (kind: NodeKind, position: { x: number; y: number }) => void;
}

interface DragState {
  nodeId: string;
  offsetX: number;
  offsetY: number;
}

const GRID_SIZE = 24;
const GRID_COLOR = 'rgba(148, 163, 184, 0.25)'; // próximo do GRID_COLOR da Voiceflow
const CANVAS_BACKGROUND = '#f4f6f6'; // CANVAS_COLOR da Voiceflow

export const FlowstackCanvas: React.FC<FlowstackCanvasProps> = ({
  workflow,
  onChange,
  selectedNodeId,
  onSelectNode,
  onDropNewNode,
}) => {
  const [drag, setDrag] = useState<DragState | null>(null);

  const handleMouseDown = useCallback(
    (event: React.MouseEvent<HTMLDivElement>, node: WorkflowNode) => {
      onSelectNode?.(node.id);

      const rect = (event.currentTarget.parentElement as HTMLDivElement).getBoundingClientRect();

      setDrag({
        nodeId: node.id,
        offsetX: event.clientX - rect.left - node.x,
        offsetY: event.clientY - rect.top - node.y,
      });
    },
    [onSelectNode]
  );

  const handleMouseMove = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!drag) return;

      const rect = (event.currentTarget as HTMLDivElement).getBoundingClientRect();
      const x = event.clientX - rect.left - drag.offsetX;
      const y = event.clientY - rect.top - drag.offsetY;

      onChange({
        ...workflow,
        nodes: workflow.nodes.map((node) =>
          node.id === drag.nodeId
            ? {
                ...node,
                x,
                y,
              }
            : node
        ),
      });
    },
    [drag, onChange, workflow]
  );

  const handleMouseUp = useCallback(() => {
    setDrag(null);
  }, []);

  const connections = useMemo(() => workflow.connections, [workflow.connections]);

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: CANVAS_BACKGROUND,
        backgroundImage: `
          linear-gradient(to right, ${GRID_COLOR} 1px, transparent 1px),
          linear-gradient(to bottom, ${GRID_COLOR} 1px, transparent 1px)
        `,
        backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
        overflow: 'hidden',
        borderRadius: 16,
        border: '1px solid #e5e7eb',
      }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDragOver={(event) => {
        if (event.dataTransfer?.types.includes('application/flowstack-node-kind')) {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDrop={(event) => {
        if (!onDropNewNode) return;

        const kind = event.dataTransfer?.getData('application/flowstack-node-kind') as NodeKind | '';
        if (!kind) return;

        event.preventDefault();

        const rect = (event.currentTarget as HTMLDivElement).getBoundingClientRect();
        const x = event.clientX - rect.left - 110; // centraliza card
        const y = event.clientY - rect.top - 40;

        onDropNewNode(kind, { x, y });
      }}
    >
      <svg
        width="100%"
        height="100%"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <defs>
          <marker
            id="flowstack-arrowhead"
            markerWidth="10"
            markerHeight="10"
            refX="8"
            refY="3"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path d="M0,0 L0,6 L8,3 z" fill="#b0c4de" />
          </marker>
        </defs>

        {connections.map((conn) => {
          const from = workflow.nodes.find((n) => n.id === conn.fromNodeId);
          const to = workflow.nodes.find((n) => n.id === conn.toNodeId);
          if (!from || !to) return null;

          const x1 = from.x + 180; // largura do card + padding
          const y1 = from.y + 40;
          const x2 = to.x;
          const y2 = to.y + 40;
          const mx = (x1 + x2) / 2;

          const d = `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;

          return (
            <path
              key={conn.id}
              d={d}
              stroke="#cbd5e1"
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
              markerEnd="url(#flowstack-arrowhead)"
            />
          );
        })}
      </svg>

      {workflow.nodes.map((node) => {
        const isSelected = node.id === selectedNodeId;

        const headerColor =
          node.kind === 'start'
            ? '#16a34a'
            : node.kind === 'end'
            ? '#0f766e'
            : node.kind === 'http'
            ? '#0ea5e9'
            : node.kind === 'transform'
            ? '#7c3aed'
            : node.kind === 'delay'
            ? '#ea580c'
            : node.kind === 'log'
            ? '#0891b2'
            : node.kind === 'webhook'
            ? '#059669'
            : node.kind === 'email'
            ? '#db2777'
            : '#475569';

        return (
          <div
            key={node.id}
            style={{
              position: 'absolute',
              left: node.x,
              top: node.y,
              width: 220,
              borderRadius: 16,
              background: '#ffffff',
              boxShadow: isSelected
                ? '0 0 0 2px rgba(59,130,246,0.9), 0 18px 50px rgba(15,23,42,0.25)'
                : '0 18px 50px rgba(15,23,42,0.16)',
              cursor: 'grab',
              userSelect: 'none',
              overflow: 'hidden',
              transition: 'box-shadow 120ms ease-out, transform 120ms ease-out',
              transform: isSelected ? 'translateY(-2px)' : 'translateY(0)',
            }}
            onMouseDown={(event) => handleMouseDown(event, node)}
          >
            <div
              style={{
                padding: '6px 12px',
                background: headerColor,
                color: '#f9fafb',
                fontSize: 11,
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: 0.04,
              }}
            >
              {node.kind}
            </div>
            <div
              style={{
                padding: '10px 12px 12px',
                fontSize: 13,
                color: '#0f172a',
                background: '#f9fafb',
              }}
            >
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{node.label}</div>
              {/* espaço para futuras linhas de descrição / tags, como na Voiceflow */}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default FlowstackCanvas;


