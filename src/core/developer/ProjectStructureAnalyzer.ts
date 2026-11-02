/**
 * Layer 07: Application Structure & Dependency Analyzer Subsystem
 *
 * Inspects directory trees, parses import/export graphs to detect
 * circular dependencies, computes architectural modularity scores, and
 * evaluates platform dependency compatibility.
 */

import type {
  ArchitectureAnalysisResult,
  DependencyAnalysisResult,
  DirectoryNode,
  ProjectPackageInput,
} from '../contracts/developer.js';

export class ProjectStructureAnalyzer {
  public buildDirectoryTree(files: readonly { path: string; sizeBytes?: number }[]): DirectoryNode {
    const root: DirectoryNode = {
      name: 'root',
      path: '',
      type: 'directory',
      children: [],
    };

    const dirMap = new Map<string, DirectoryNode>();
    dirMap.set('', root);

    // Sort paths so parents are processed first
    const sortedFiles = [...files].sort((a, b) => a.path.localeCompare(b.path));

    for (const file of sortedFiles) {
      const parts = file.path.split('/').filter((p) => p.length > 0);
      let currentPath = '';

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const isFile = i === parts.length - 1;
        const parentPath = currentPath;
        currentPath = currentPath ? `${currentPath}/${part}` : part;

        let node = dirMap.get(currentPath);
        if (!node) {
          node = {
            name: part,
            path: currentPath,
            type: isFile ? 'file' : 'directory',
            sizeBytes: isFile ? file.sizeBytes : undefined,
            children: isFile ? undefined : [],
          };
          dirMap.set(currentPath, node);

          const parent = dirMap.get(parentPath);
          if (parent && parent.children) {
            (parent.children as DirectoryNode[]).push(node);
          }
        }
      }
    }

    return root;
  }

  public analyzeArchitecture(input: ProjectPackageInput): ArchitectureAnalysisResult {
    const files = input.files;
    const paths = files.map((f) => f.path);

    const hasEngines = paths.some((p) => p.includes('/engines/') || p.includes('/contracts/'));
    const hasLayers = paths.some((p) => p.includes('/layers/') || p.includes('/layer'));
    const hasComponents = paths.some((p) => p.includes('/components/'));
    const hasRoutes = paths.some((p) => p.includes('/routes/') || p.includes('/api/'));

    let pattern: ArchitectureAnalysisResult['pattern'] = 'monolithic';
    let modularityScore = 50;
    let decouplingScore = 50;
    const architecturalSmells: string[] = [];
    const recommendations: string[] = [];

    if (hasEngines) {
      pattern = 'modular_engine';
      modularityScore = 92;
      decouplingScore = 90;
      recommendations.push('Maintain strict engine contracts with zero circular dependencies.');
    } else if (hasLayers) {
      pattern = 'layered_architecture';
      modularityScore = 85;
      decouplingScore = 80;
    } else if (hasComponents) {
      pattern = 'component_tree';
      modularityScore = 75;
      decouplingScore = 70;
      recommendations.push('Separate state management and data access from presentation components.');
    } else if (paths.some((p) => p.startsWith('src/') || p.includes('/src/'))) {
      pattern = 'layered_architecture';
      modularityScore = 70;
      decouplingScore = 70;
      recommendations.push('Source code organized in dedicated source directories.');
    }

    // Check for large monolithic files (>600 lines)
    for (const f of files) {
      const lineCount = f.content.split('\n').length;
      if (lineCount > 600) {
        architecturalSmells.push(
          `High file density: '${f.path}' contains ${lineCount} lines. Consider decomposing into smaller domain modules.`
        );
        modularityScore = Math.max(20, modularityScore - 5);
      }
    }

    // Check for root clutter
    const rootFiles = paths.filter((p) => !p.includes('/'));
    if (rootFiles.length > 15) {
      architecturalSmells.push(`Excessive root clutter: ${rootFiles.length} files located in root directory.`);
      decouplingScore = Math.max(20, decouplingScore - 10);
    }

    return {
      pattern,
      modularityScore,
      decouplingScore,
      architecturalSmells,
      recommendations,
    };
  }

  public analyzeDependencies(input: ProjectPackageInput): DependencyAnalysisResult {
    const directDependencies: Array<DependencyAnalysisResult['directDependencies'][number]> = [];
    const circularDependencies: string[][] = [];
    const missingDependencies: string[] = [];
    const platformCompatibilityNotes: string[] = [];

    // Parse package.json dependencies
    const packageJsonFile = input.files.find(
      (f) => f.path === 'package.json' || f.path.endsWith('/package.json')
    );

    if (packageJsonFile) {
      try {
        const parsed = JSON.parse(packageJsonFile.content);
        const deps = parsed.dependencies || {};

        for (const [dep, ver] of Object.entries(deps)) {
          const versionStr = String(ver);
          // Check for security-sensitive dependencies or wildcards
          const hasSecurityRisk = dep === 'event-stream' || dep === 'flatmap-stream';
          const isOutdated = versionStr.startsWith('^0.') || versionStr.startsWith('~0.');

          directDependencies.push({
            name: dep,
            currentVersion: versionStr,
            latestVersion: versionStr.replace(/[\^~]/, ''),
            isOutdated,
            hasSecurityAdvisory: hasSecurityRisk,
            advisorySeverity: hasSecurityRisk ? 'critical' : undefined,
          });

          // Platform constraint check
          if (input.targetPlatform === 'node' && (dep.includes('react-dom') || dep === 'electron')) {
            platformCompatibilityNotes.push(`Package '${dep}' is UI/DOM oriented, which may not be suitable for pure Node backend targets.`);
          }
        }
      } catch {
        missingDependencies.push('Failed to parse package.json dependencies.');
      }
    }

    // Detect Circular Dependencies in Source Files
    const importGraph = new Map<string, Set<string>>();
    for (const file of input.files) {
      if (!file.path.endsWith('.ts') && !file.path.endsWith('.js') && !file.path.endsWith('.tsx') && !file.path.endsWith('.jsx')) {
        continue;
      }

      const imports = new Set<string>();
      const importMatches = file.content.matchAll(/(?:from|import)\s+['"](\.[^'"]+)['"]/g);
      for (const m of importMatches) {
        const importPath = m[1];
        imports.add(importPath);
      }
      importGraph.set(file.path, imports);
    }

    // Heuristic circular dependency detection
    for (const [fileA, importsA] of importGraph.entries()) {
      for (const importRef of importsA) {
        // Resolve simple relative sibling
        const normalizedTarget = fileA.split('/').slice(0, -1).join('/') + '/' + importRef.replace(/^\.\//, '');
        const targetEntry = Array.from(importGraph.keys()).find(
          (k) => k.startsWith(normalizedTarget) || k.replace(/\.[^.]+$/, '') === normalizedTarget
        );

        if (targetEntry && targetEntry !== fileA) {
          const importsB = importGraph.get(targetEntry);
          if (importsB) {
            const fileAName = fileA.split('/').pop()?.replace(/\.[^.]+$/, '') || '';
            const pointsBack = Array.from(importsB).some((ref) => ref.includes(fileAName));
            if (pointsBack) {
              const pair = [fileA, targetEntry].sort();
              const alreadyFound = circularDependencies.some(
                (c) => c[0] === pair[0] && c[1] === pair[1]
              );
              if (!alreadyFound) {
                circularDependencies.push(pair);
              }
            }
          }
        }
      }
    }

    return {
      directDependencies,
      circularDependencies,
      missingDependencies,
      platformCompatibilityNotes,
    };
  }
}
