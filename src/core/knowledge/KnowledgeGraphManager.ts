/**
 * Knowledge Relationship & Entity Graph Engine
 * Constructs and queries interconnected graphs of concepts, entities, documents, and facts.
 * Tracks relational semantics: corroborates, contradicts, references, part_of, authored_by.
 */

import type {
  IKnowledgeGraph,
  KnowledgeGraphEdge,
  KnowledgeGraphNode,
} from '../contracts/knowledge.js';

export class KnowledgeGraphManager implements IKnowledgeGraph {
  private readonly nodes: Map<string, KnowledgeGraphNode> = new Map();
  private readonly edges: Map<string, KnowledgeGraphEdge> = new Map();
  private readonly adjacencyList: Map<string, string[]> = new Map(); // node -> edgeIds

  public addNode(node: KnowledgeGraphNode): void {
    this.nodes.set(node.id, node);
    if (!this.adjacencyList.has(node.id)) {
      this.adjacencyList.set(node.id, []);
    }
  }

  public addEdge(edge: KnowledgeGraphEdge): void {
    this.edges.set(edge.id, edge);

    if (!this.adjacencyList.has(edge.sourceNodeId)) {
      this.adjacencyList.set(edge.sourceNodeId, []);
    }
    this.adjacencyList.get(edge.sourceNodeId)!.push(edge.id);

    // If undirected or reverse lookup is needed
    if (!this.adjacencyList.has(edge.targetNodeId)) {
      this.adjacencyList.set(edge.targetNodeId, []);
    }
    this.adjacencyList.get(edge.targetNodeId)!.push(edge.id);
  }

  public getNode(id: string): KnowledgeGraphNode | undefined {
    return this.nodes.get(id);
  }

  public getNeighbors(
    nodeId: string
  ): readonly { readonly node: KnowledgeGraphNode; readonly edge: KnowledgeGraphEdge }[] {
    const edgeIds = this.adjacencyList.get(nodeId) || [];
    const results: { node: KnowledgeGraphNode; edge: KnowledgeGraphEdge }[] = [];

    for (const eid of edgeIds) {
      const edge = this.edges.get(eid);
      if (!edge) continue;

      const neighborId = edge.sourceNodeId === nodeId ? edge.targetNodeId : edge.sourceNodeId;
      const neighborNode = this.nodes.get(neighborId);
      if (neighborNode) {
        results.push({ node: neighborNode, edge });
      }
    }

    return results;
  }

  public findPaths(
    fromNodeId: string,
    toNodeId: string,
    maxDepth: number = 3
  ): readonly (readonly KnowledgeGraphEdge[])[] {
    const paths: KnowledgeGraphEdge[][] = [];
    const visited = new Set<string>();

    const dfs = (currentId: string, currentPath: KnowledgeGraphEdge[], depth: number) => {
      if (currentId === toNodeId && currentPath.length > 0) {
        paths.push([...currentPath]);
        return;
      }
      if (depth >= maxDepth) return;

      visited.add(currentId);
      const edgeIds = this.adjacencyList.get(currentId) || [];

      for (const eid of edgeIds) {
        const edge = this.edges.get(eid);
        if (!edge) continue;

        const nextId = edge.sourceNodeId === currentId ? edge.targetNodeId : edge.sourceNodeId;
        if (!visited.has(nextId)) {
          dfs(nextId, [...currentPath, edge], depth + 1);
        }
      }

      visited.delete(currentId);
    };

    dfs(fromNodeId, [], 0);
    return paths;
  }

  public getGraphSnapshot(): {
    readonly nodes: readonly KnowledgeGraphNode[];
    readonly edges: readonly KnowledgeGraphEdge[];
  } {
    return {
      nodes: Array.from(this.nodes.values()),
      edges: Array.from(this.edges.values()),
    };
  }
}
