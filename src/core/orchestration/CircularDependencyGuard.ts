/**
 * M2 Intelligence AI - Circular Dependency Guard
 * Analyzes engine dependency graphs, detects cyclical dependencies (Tarjan/DFS),
 * and bounds execution call-stack depth to prevent infinite loops.
 */

export interface DependencyGraphNode {
  readonly id: string;
  readonly dependencies: readonly string[];
}

export class CircularDependencyGuard {
  private readonly maxStackDepth = 8;
  private readonly activeExecutionStack: string[] = [];

  /**
   * Detects circular dependencies in a static dependency graph.
   * Returns list of detected cycles (e.g. [['A', 'B', 'A']]).
   */
  public detectCycles(nodes: readonly DependencyGraphNode[]): string[][] {
    const adjList = new Map<string, string[]>();
    for (const node of nodes) {
      adjList.set(node.id, [...node.dependencies]);
    }

    const visited = new Set<string>();
    const recStack = new Set<string>();
    const currentPath: string[] = [];
    const detectedCycles: string[][] = [];

    const dfs = (curr: string) => {
      visited.add(curr);
      recStack.add(curr);
      currentPath.push(curr);

      const neighbors = adjList.get(curr) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          dfs(neighbor);
        } else if (recStack.has(neighbor)) {
          // Cycle found
          const cycleStartIndex = currentPath.indexOf(neighbor);
          if (cycleStartIndex !== -1) {
            const cycle = currentPath.slice(cycleStartIndex).concat(neighbor);
            detectedCycles.push(cycle);
          }
        }
      }

      recStack.delete(curr);
      currentPath.pop();
    };

    for (const node of nodes) {
      if (!visited.has(node.id)) {
        dfs(node.id);
      }
    }

    return detectedCycles;
  }

  /**
   * Guards runtime execution depth against infinite loop recursion.
   */
  public pushExecution(engineId: string, actionName: string, contextId?: string): { release: () => void } {
    const signature = contextId ? `${engineId}:${actionName}:${contextId}` : `${engineId}:${actionName}`;
    const occurrences = this.activeExecutionStack.filter((s) => s === signature).length;

    if (occurrences >= 2) {
      throw new Error(
        `[CircularDependencyGuard] Detected recursion loop for action '${signature}'. Aborting to prevent stack overflow.`
      );
    }

    if (this.activeExecutionStack.length >= this.maxStackDepth) {
      throw new Error(
        `[CircularDependencyGuard] Call stack exceeded maximum depth (${this.maxStackDepth}) at '${signature}'.`
      );
    }

    this.activeExecutionStack.push(signature);

    return {
      release: () => {
        const idx = this.activeExecutionStack.lastIndexOf(signature);
        if (idx !== -1) {
          this.activeExecutionStack.splice(idx, 1);
        }
      },
    };
  }

  public getActiveStack(): readonly string[] {
    return [...this.activeExecutionStack];
  }
}
