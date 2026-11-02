/**
 * Layer 07: Code Generation, Modification & Diff Tracking Subsystem
 *
 * Formulates structured changesets with unified diffs, calculates patches,
 * tracks proposals, applies modifications atomically to sandboxes, and
 * enforces permission/approval gates.
 */

import type {
  FilePatch,
  ProjectPackageInput,
  ProjectSandbox,
  ProjectSourceFile,
  ProposedChangeSet,
  RefactoringPlan,
} from '../contracts/developer.js';

export class CodeModificationEngine {
  private readonly changeSets: Map<string, ProposedChangeSet> = new Map();

  public createUnifiedDiff(path: string, oldContent: string | undefined, newContent: string | undefined): string {
    const oldLines = oldContent ? oldContent.split('\n') : [];
    const newLines = newContent ? newContent.split('\n') : [];

    const diffLines: string[] = [
      `--- a/${path}`,
      `+++ b/${path}`,
      `@@ -1,${oldLines.length || 1} +1,${newLines.length || 1} @@`,
    ];

    if (!oldContent && newContent) {
      // Create file
      for (const line of newLines) {
        diffLines.push(`+${line}`);
      }
    } else if (oldContent && !newContent) {
      // Delete file
      for (const line of oldLines) {
        diffLines.push(`-${line}`);
      }
    } else {
      // Line diff comparison
      const maxLines = Math.max(oldLines.length, newLines.length);
      for (let i = 0; i < maxLines; i++) {
        const o = oldLines[i];
        const n = newLines[i];
        if (o !== undefined && n !== undefined) {
          if (o === n) {
            diffLines.push(` ${o}`);
          } else {
            diffLines.push(`-${o}`);
            diffLines.push(`+${n}`);
          }
        } else if (o !== undefined) {
          diffLines.push(`-${o}`);
        } else if (n !== undefined) {
          diffLines.push(`+${n}`);
        }
      }
    }

    return diffLines.join('\n');
  }

  public proposeChangeSet(
    sandbox: ProjectSandbox,
    patches: readonly FilePatch[],
    summary: string
  ): ProposedChangeSet {
    const changeSetId = `cs-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    // Assess risk level based on files touched and operations
    let riskLevel: ProposedChangeSet['riskLevel'] = 'low';
    const touchesManifest = patches.some(
      (p) => p.path.includes('package.json') || p.path.includes('AndroidManifest.xml') || p.path.includes('Info.plist')
    );
    const hasDeletions = patches.some((p) => p.operation === 'delete');
    const touchesCore = patches.some((p) => p.path.includes('/core/') || p.path.includes('/contracts/'));

    if (hasDeletions || (touchesManifest && touchesCore)) {
      riskLevel = 'critical';
    } else if (touchesManifest || touchesCore) {
      riskLevel = 'high';
    } else if (patches.length > 3) {
      riskLevel = 'moderate';
    }

    const requiresApproval = riskLevel === 'high' || riskLevel === 'critical';

    const changeSet: ProposedChangeSet = {
      changeSetId,
      projectId: sandbox.originalProjectId,
      summary,
      patches,
      riskLevel,
      requiresApproval,
      approved: !requiresApproval,
    };

    this.changeSets.set(changeSetId, changeSet);
    return changeSet;
  }

  public getChangeSet(changeSetId: string): ProposedChangeSet | undefined {
    return this.changeSets.get(changeSetId);
  }

  public applyChangeSet(
    sandbox: ProjectSandbox,
    changeSetId: string,
    operatorApproval?: string
  ): { applied: boolean; message: string } {
    const changeSet = this.changeSets.get(changeSetId);
    if (!changeSet) {
      return { applied: false, message: `ChangeSet '${changeSetId}' not found.` };
    }

    if (changeSet.requiresApproval && !changeSet.approved && !operatorApproval) {
      return {
        applied: false,
        message: `ChangeSet '${changeSetId}' requires operator approval (Risk: ${changeSet.riskLevel.toUpperCase()}).`,
      };
    }

    // Atomic application
    const backupCopy = new Map<string, ProjectSourceFile>(sandbox.workingCopyFiles);

    try {
      for (const patch of changeSet.patches) {
        if (patch.operation === 'create' || patch.operation === 'modify') {
          const content = patch.newContent || '';
          sandbox.workingCopyFiles.set(patch.path, {
            path: patch.path,
            content,
            sizeBytes: content.length,
            hash: 'hash-' + content.length,
          });
          sandbox.modifiedFiles.add(patch.path);
        } else if (patch.operation === 'delete') {
          sandbox.workingCopyFiles.delete(patch.path);
          sandbox.modifiedFiles.add(patch.path);
        }
      }

      // Update changeSet status
      const updatedChangeSet: ProposedChangeSet = {
        ...changeSet,
        approved: true,
        approvedBy: operatorApproval || changeSet.approvedBy || 'automated_policy',
        appliedTimestamp: Date.now(),
      };
      this.changeSets.set(changeSetId, updatedChangeSet);

      return {
        applied: true,
        message: `Successfully applied ${changeSet.patches.length} patch(es) to sandbox '${sandbox.sandboxId}'.`,
      };
    } catch (err) {
      // Rollback working copy on exception
      sandbox.workingCopyFiles.clear();
      for (const [k, v] of backupCopy.entries()) {
        sandbox.workingCopyFiles.set(k, v);
      }
      return {
        applied: false,
        message: `Failed to apply patches: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  public generateRefactoringPlan(input: ProjectPackageInput, targetGoal: string): RefactoringPlan {
    const id = `refactor-${Date.now()}`;
    const proposedPatches: FilePatch[] = [];
    const expectedImprovements: string[] = [];

    // Find candidate files for refactoring (e.g. legacy var or high complexity)
    for (const file of input.files) {
      if (file.content.includes('var ') && !file.path.includes('test')) {
        const modernized = file.content.replace(/\bvar\s+/g, 'const ');
        proposedPatches.push({
          path: file.path,
          operation: 'modify',
          oldContent: file.content,
          newContent: modernized,
          unifiedDiff: this.createUnifiedDiff(file.path, file.content, modernized),
          rationale: 'Modernize legacy var declarations to block-scoped const/let.',
        });
        expectedImprovements.push(`Improved lexical scoping in ${file.path}`);
      }
    }

    return {
      id,
      title: `Refactoring Plan: ${targetGoal}`,
      goal: targetGoal,
      proposedPatches,
      estimatedRisk: proposedPatches.length > 5 ? 'moderate' : 'low',
      expectedImprovements: expectedImprovements.length > 0 ? expectedImprovements : ['Codebase cleanliness and readability.'],
    };
  }
}
