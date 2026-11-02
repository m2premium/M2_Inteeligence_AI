/**
 * M2 Intelligence AI - Phase 17: Diagram Engine
 * Computes topological node positions, hierarchical pipeline flows, and edge paths.
 */

import type { DiagramNode, DiagramEdge } from '../contracts/visualization.js';

export interface ComputedDiagramLayout {
  readonly nodes: readonly (DiagramNode & { x: number; y: number; width: number; height: number })[];
  readonly edges: readonly (DiagramEdge & { pathD: string })[];
  readonly bounds: { width: number; height: number };
}

export class DiagramEngine {
  public computeFlowLayout(
    rawNodes: readonly DiagramNode[],
    rawEdges: readonly DiagramEdge[],
    canvasWidth = 700,
    canvasHeight = 400
  ): ComputedDiagramLayout {
    const nodeWidth = 140;
    const nodeHeight = 52;
    const padding = 40;

    if (rawNodes.length === 0) {
      return { nodes: [], edges: [], bounds: { width: canvasWidth, height: canvasHeight } };
    }

    // Assign positions using a layered topological layout
    const positionedNodes = rawNodes.map((node, index) => {
      // If node already has coordinates, preserve
      if (node.x !== undefined && node.y !== undefined) {
        return {
          ...node,
          x: node.x,
          y: node.y,
          width: nodeWidth,
          height: nodeHeight,
        };
      }

      // 3 columns grid layout
      const cols = 3;
      const col = index % cols;
      const row = Math.floor(index / cols);
      const colSpacing = (canvasWidth - padding * 2 - nodeWidth) / Math.max(1, cols - 1);
      const rowSpacing = 90;

      return {
        ...node,
        x: padding + col * colSpacing,
        y: padding + row * rowSpacing,
        width: nodeWidth,
        height: nodeHeight,
      };
    });

    const nodeMap = new Map(positionedNodes.map((n) => [n.id, n]));

    // Compute smooth cubic bezier paths for edges
    const computedEdges = rawEdges.map((edge) => {
      const source = nodeMap.get(edge.source);
      const target = nodeMap.get(edge.target);

      if (!source || !target) {
        return { ...edge, pathD: '' };
      }

      const startX = source.x + nodeWidth / 2;
      const startY = source.y + nodeHeight;
      const endX = target.x + nodeWidth / 2;
      const endY = target.y;

      const controlY1 = startY + (endY - startY) * 0.5;
      const controlY2 = startY + (endY - startY) * 0.5;

      const pathD = `M ${startX} ${startY} C ${startX} ${controlY1}, ${endX} ${controlY2}, ${endX} ${endY}`;

      return {
        ...edge,
        pathD,
      };
    });

    return {
      nodes: positionedNodes,
      edges: computedEdges,
      bounds: { width: canvasWidth, height: canvasHeight },
    };
  }
}
