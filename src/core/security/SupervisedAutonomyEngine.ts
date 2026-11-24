/**
 * M2 Intelligence AI — Supervised Autonomy & Execution Governance Engine
 * Enforces AUTONOMY: SUPERVISED across:
 *   - Level 1: Read-only, Research, Academy Study, Normal Chat (auto-allowed)
 *   - Level 2: File / Tool / Workspace Edits (Action Preview + User Approval Required)
 *   - Level 3: Sensitive DB / External / Financial / Deployment Actions (Explicit Authorization + Preview)
 * Includes execution log, cancel support, and rollback state tracking.
 */

export type AutonomyLevel = 1 | 2 | 3;

export type SupervisedActionStatus =
  | 'AUTO_EXECUTED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'EXECUTED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'ROLLED_BACK';

export interface SupervisedActionRecord {
  readonly id: string;
  readonly timestamp: number;
  readonly level: AutonomyLevel;
  readonly actionType: string;
  readonly targetResource: string;
  readonly requestedBy: string;
  readonly callerRole: string;
  readonly previewSummary: string;
  readonly reversible: boolean;
  readonly rollbackSnapshotId?: string;
  status: SupervisedActionStatus;
  reviewedBy?: string;
  reviewedAt?: number;
  decisionNote?: string;
}

export interface AutonomyClassification {
  readonly level: AutonomyLevel;
  readonly levelLabel: string;
  readonly requiresUserApproval: boolean;
  readonly requiresExplicitAdminAuth: boolean;
  readonly policySummary: string;
}

export class SupervisedAutonomyEngine {
  private static instance: SupervisedAutonomyEngine;
  private readonly actions: SupervisedActionRecord[] = [];

  public static getInstance(): SupervisedAutonomyEngine {
    if (!SupervisedAutonomyEngine.instance) {
      SupervisedAutonomyEngine.instance = new SupervisedAutonomyEngine();
    }
    return SupervisedAutonomyEngine.instance;
  }

  public classifyAction(actionType: string, targetResource: string = ''): AutonomyClassification {
    const combined = `${actionType} ${targetResource}`.toLowerCase();

    // Level 3: Sensitive DB mutations, external webhooks/deployments, financial or admin/security config
    if (
      /(?:^|[\s:_-])(delete|drop|db_migrate|deploy|production|firmware|financial|wallet|payment|admin|master_config|secret|external_webhook|system_database|knowledge_overwrite)(?:$|[\s:_-])/.test(
        combined
      )
    ) {
      return {
        level: 3,
        levelLabel: 'Level 3 — Sensitive / External / Critical (Explicit Authorization Required)',
        requiresUserApproval: true,
        requiresExplicitAdminAuth: true,
        policySummary:
          'Sensitive database, deployment, external integration, or security config changes require explicit M2 Master authorization + preview.',
      };
    }

    // Level 2: File writes, tool execution, workspace patches, knowledge pack edits
    if (
      /(?:^|[\s:_-])(write|modify|edit|patch|file_write|write_file|tool_execute|create_file|update_knowledge|install_plugin|batch)(?:$|[\s:_-])/.test(
        combined
      )
    ) {
      return {
        level: 2,
        levelLabel: 'Level 2 — Tool / File Edit (User Approval + Preview Required)',
        requiresUserApproval: true,
        requiresExplicitAdminAuth: false,
        policySummary:
          'File edits, workspace patches, and state-changing tools require preview inspection and user approval before execution.',
      };
    }

    // Level 1: Read-only research, academy learning, normal chat
    return {
      level: 1,
      levelLabel: 'Level 1 — Read-Only / Research / Normal Chat',
      requiresUserApproval: false,
      requiresExplicitAdminAuth: false,
      policySummary: 'Read-only queries, educational study, and conversational analysis run automatically under Humanity Shield.',
    };
  }

  public proposeAction(params: {
    actionType: string;
    targetResource: string;
    requestedBy: string;
    callerRole: string;
    previewSummary: string;
    reversible?: boolean;
    rollbackSnapshotId?: string;
    autoExecuteLevel1?: boolean;
  }): { record: SupervisedActionRecord; classification: AutonomyClassification } {
    const classification = this.classifyAction(params.actionType, params.targetResource);
    const id = `sup-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const initialStatus: SupervisedActionStatus =
      classification.level === 1 && params.autoExecuteLevel1 !== false
        ? 'AUTO_EXECUTED'
        : 'PENDING_APPROVAL';

    const record: SupervisedActionRecord = {
      id,
      timestamp: Date.now(),
      level: classification.level,
      actionType: params.actionType,
      targetResource: params.targetResource,
      requestedBy: params.requestedBy,
      callerRole: params.callerRole,
      previewSummary: params.previewSummary.slice(0, 500),
      reversible: params.reversible ?? classification.level !== 1,
      rollbackSnapshotId: params.rollbackSnapshotId,
      status: initialStatus,
    };

    this.actions.unshift(record);
    if (this.actions.length > 200) {
      this.actions.pop();
    }

    return { record, classification };
  }

  public decideAction(
    actionId: string,
    decision: 'approve' | 'reject' | 'cancel' | 'rollback',
    reviewerId: string,
    reviewerRole: string,
    note?: string
  ): { success: boolean; reason: string; record?: SupervisedActionRecord } {
    const record = this.actions.find((a) => a.id === actionId);
    if (!record) {
      return { success: false, reason: `Supervised action '${actionId}' not found.` };
    }

    if (decision === 'approve') {
      if (record.status !== 'PENDING_APPROVAL') {
        return { success: false, reason: `Action '${actionId}' is in status '${record.status}', cannot approve.` };
      }
      if (record.level === 3 && reviewerRole !== 'admin' && reviewerRole !== 'operator') {
        return {
          success: false,
          reason: 'Level 3 sensitive actions strictly require M2 Master / Admin explicit authorization.',
        };
      }
      record.status = 'APPROVED';
      record.reviewedBy = reviewerId;
      record.reviewedAt = Date.now();
      record.decisionNote = note || 'Approved after preview inspection.';
      return { success: true, reason: 'Action approved.', record };
    }

    if (decision === 'reject' || decision === 'cancel') {
      if (record.status === 'ROLLED_BACK') {
        return { success: false, reason: 'Action was already rolled back.' };
      }
      record.status = decision === 'cancel' ? 'CANCELLED' : 'REJECTED';
      record.reviewedBy = reviewerId;
      record.reviewedAt = Date.now();
      record.decisionNote = note || `Action ${decision}ed by operator.`;
      return { success: true, reason: `Action ${decision}ed.`, record };
    }

    if (decision === 'rollback') {
      if (!record.reversible) {
        return { success: false, reason: `Action '${actionId}' is marked non-reversible.` };
      }
      record.status = 'ROLLED_BACK';
      record.reviewedBy = reviewerId;
      record.reviewedAt = Date.now();
      record.decisionNote = note || 'Reverted via supervised rollback checkpoint.';
      return { success: true, reason: 'Action rolled back safely.', record };
    }

    return { success: false, reason: 'Unsupported decision.' };
  }

  public markExecuted(actionId: string): boolean {
    const record = this.actions.find((a) => a.id === actionId);
    if (!record || (record.status !== 'APPROVED' && record.status !== 'AUTO_EXECUTED')) {
      return false;
    }
    record.status = 'EXECUTED';
    return true;
  }

  public listActions(statusFilter?: SupervisedActionStatus): readonly SupervisedActionRecord[] {
    if (!statusFilter) return [...this.actions];
    return this.actions.filter((a) => a.status === statusFilter);
  }
}
