"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createEmptyWorkflow = void 0;
const createEmptyWorkflow = (overrides = {}) => ({
    id: overrides.id ?? 'local',
    name: overrides.name ?? 'Novo workflow',
    nodes: overrides.nodes ?? [],
    connections: overrides.connections ?? [],
});
exports.createEmptyWorkflow = createEmptyWorkflow;
