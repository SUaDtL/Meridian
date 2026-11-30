import { encodeMermaidLabel, type FlowchartInput } from './flowchart-source';
import type { ProcessStep } from './process-steps';

export type ProcessConnection = {
  id: string;
  from: number;
  to: number;
  label: string;
  review: 'accepted' | 'needs-review';
};

export type ProcessConnections = {
  decisions: number[];
  terminal: number[];
  edges: ProcessConnection[];
};

export type ProcessReviewTarget = { kind: 'edge'; id: string } | { kind: 'step'; line: number };

export class ProcessReviewError extends Error {
  constructor(message: string, readonly target: ProcessReviewTarget) {
    super(message);
  }
}

export function createProcessConnection(from: number, to: number): ProcessConnection {
  return { id: `connection-${crypto.randomUUID()}`, from, to, label: '', review: 'needs-review' };
}

export const maxProcessConnections = 400;

export function adjacentConnections(steps: readonly ProcessStep[]): ProcessConnection[] {
  return steps.slice(1).map((step, index) => ({
    id: `connection-${index + 1}`, from: steps[index].line, to: step.line, label: '', review: 'accepted',
  }));
}

/** Freeze row order's implications and require a human decision on every affected continuation. */
export function markProcessDecision(
  steps: readonly ProcessStep[], connections: ProcessConnections | undefined, line: number,
): ProcessConnections {
  const position = steps.findIndex(step => step.line === line);
  if (position < 0 || connections?.decisions.includes(line)) throw new Error('Choose a process step to turn into a decision.');
  // Only this step's outgoing branch changes meaning. Keep downstream continuations.
  return {
    decisions: [...(connections?.decisions ?? []), line],
    terminal: (connections?.terminal ?? []).filter(end => end !== line),
    edges: (connections?.edges ?? adjacentConnections(steps)).map(edge => (
      edge.from === line ? { ...edge, review: 'needs-review' } : edge
    )),
  };
}

export function reviewedProcessGraph(steps: readonly ProcessStep[], connections?: ProcessConnections): FlowchartInput {
  const labels = new Map(steps.map(step => [step.line, step.label]));
  const decisions = new Set(connections?.decisions);
  const terminal = new Set(connections?.terminal);
  const edges = connections?.edges ?? adjacentConnections(steps);
  if (edges.length > maxProcessConnections) throw new Error('Use at most 400 process connections.');
  const outgoing = new Map<number, ProcessConnection[]>();
  for (const edge of edges) {
    const target: ProcessReviewTarget = { kind: 'edge', id: edge.id };
    if (!labels.has(edge.from) || !labels.has(edge.to)) throw new ProcessReviewError('Choose a source and destination for every connection.', target);
    const from = labels.get(edge.from);
    const to = labels.get(edge.to);
    if (edge.review === 'needs-review') throw new ProcessReviewError(`Keep or remove the connection from ${from} to ${to}.`, target);
    if (terminal.has(edge.from)) throw new ProcessReviewError(`${from} is marked as an end and cannot connect to ${to}.`, target);
    if (edge.label) {
      try { encodeMermaidLabel(edge.label); }
      catch (reason) {
        if (!(reason instanceof Error)) throw reason;
        throw new ProcessReviewError(`Connection from ${from} to ${to}: ${reason.message}`, target);
      }
    }
    const sourceEdges = outgoing.get(edge.from) ?? [];
    sourceEdges.push(edge);
    outgoing.set(edge.from, sourceEdges);
  }
  if (connections) {
    for (const { line, label } of steps) {
      const next = outgoing.get(line) ?? [];
      if (decisions.has(line)) {
        const destinations = new Set(next.map(edge => edge.to));
        const branches = new Set(next.map(edge => edge.label.trim()));
        if (next.length < 2 || destinations.size !== next.length || branches.size !== next.length || branches.has('')) {
          throw new ProcessReviewError(`Give ${label} at least two distinctly labeled branches to different destinations.`, { kind: 'step', line });
        }
      } else if (!next.length && !terminal.has(line)) {
        throw new ProcessReviewError(`Give ${label} a continuation or mark it as an end.`, { kind: 'step', line });
      }
    }
  }
  return {
    direction: 'LR',
    nodes: steps.map(step => ({ key: String(step.line), label: step.label, shape: decisions.has(step.line) ? 'diamond' : 'rect' })),
    edges: edges.map(edge => ({ from: String(edge.from), to: String(edge.to), label: edge.label })),
  };
}
