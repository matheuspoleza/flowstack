export type NodeKind = 'start' | 'step' | 'end' | 'http' | 'transform' | 'delay' | 'webhook' | 'log' | 'email';
export interface WorkflowNode {
    id: string;
    kind: NodeKind;
    label: string;
    x: number;
    y: number;
    config?: unknown;
}
export interface WorkflowConnection {
    id: string;
    fromNodeId: string;
    toNodeId: string;
}
export interface Workflow {
    id: string;
    name: string;
    nodes: WorkflowNode[];
    connections: WorkflowConnection[];
}
export declare const createEmptyWorkflow: (overrides?: Partial<Workflow>) => Workflow;
