/**
 * Layer 11: Permissions & Policy Engine
 * Hardened zero-trust security engine for M2 Intelligence AI.
 * Enforces deny-by-default, risk classification, approval gates, identity/session management,
 * secrets vault protection, sandbox inspection, prompt injection defense, and tamper-resistant auditing.
 */

import type { EngineContext, EngineHealthReport, EngineMetadata, EngineStatus } from '../contracts/engine.js';
import type { AuthorizationEvaluation, IPermissionsPolicyEngine, PolicyRule } from '../contracts/layers.js';
import type {
  HardenedAuthorizationEvaluation,
  HardenedPolicyRule,
  PermissionType,
  RiskLevel,
  SecurityApprovalRequest,
  UserRole,
} from '../contracts/security.js';
import { AgentSecurityGuard } from '../security/AgentSecurityGuard.js';
import { DataPrivacyGuard } from '../security/DataPrivacyGuard.js';
import { FileSecurityGuard } from '../security/FileSecurityGuard.js';
import { IdentityAuthManager } from '../security/IdentityAuthManager.js';
import { NetworkSecurityGuard } from '../security/NetworkSecurityGuard.js';
import { SecretsVault } from '../security/SecretsVault.js';
import { SecurityValidationRunner } from '../security/SecurityValidationRunner.js';
import { TamperResistantAuditLog } from '../security/TamperResistantAuditLog.js';
import { HumanityConstitutionEngine } from '../security/HumanityConstitutionEngine.js';
import { SupervisedAutonomyEngine } from '../security/SupervisedAutonomyEngine.js';

export class PermissionsPolicyEngine implements IPermissionsPolicyEngine {
  public readonly metadata: EngineMetadata = {
    id: 'permissions_policy',
    name: 'Permissions & Policy Engine',
    layer: 11,
    tier: 'governance',
    version: '2.0.0',
    supportedApiVersions: ['v1', 'v2'],
    dependencies: [],
    capabilities: [
      'rbac',
      'abac',
      'deny_by_default',
      'risk_classification',
      'approval_workflow',
      'secrets_vault',
      'sandbox_guard',
      'prompt_injection_guard',
      'tamper_resistant_audit',
      'anti_privilege_escalation',
    ],
    description: 'Enforces zero-trust permissions, deny-by-default access, secrets masking, and cryptographic security auditing.',
  };

  private status: EngineStatus = 'registered';
  private readonly rules: Map<string, PolicyRule> = new Map();
  private readonly hardenedRules: Map<string, HardenedPolicyRule> = new Map();
  private readonly pendingApprovals: Map<string, SecurityApprovalRequest> = new Map();

  // Subsystem Security Guards
  private readonly identityManager: IdentityAuthManager;
  private readonly secretsVault: SecretsVault;
  private readonly fileSecurityGuard: FileSecurityGuard;
  private readonly agentSecurityGuard: AgentSecurityGuard;
  private readonly dataPrivacyGuard: DataPrivacyGuard;
  private readonly networkSecurityGuard: NetworkSecurityGuard;
  private readonly auditLog: TamperResistantAuditLog;
  private readonly securityValidationRunner: SecurityValidationRunner;
  private readonly humanityConstitution: HumanityConstitutionEngine;
  private readonly supervisedAutonomy: SupervisedAutonomyEngine;

  constructor() {
    this.identityManager = IdentityAuthManager.getInstance();
    this.secretsVault = new SecretsVault();
    this.auditLog = new TamperResistantAuditLog(this.secretsVault);
    this.fileSecurityGuard = new FileSecurityGuard();
    this.agentSecurityGuard = new AgentSecurityGuard();
    this.dataPrivacyGuard = new DataPrivacyGuard();
    this.networkSecurityGuard = new NetworkSecurityGuard();
    this.securityValidationRunner = new SecurityValidationRunner(this);
    this.humanityConstitution = HumanityConstitutionEngine.getInstance();
    this.supervisedAutonomy = SupervisedAutonomyEngine.getInstance();
  }

  public getStatus(): EngineStatus {
    return this.status;
  }

  public async initialize(_context: EngineContext): Promise<void> {
    this.status = 'active';

    // 1. Seed legacy baseline rules for backwards compatibility
    this.registerPolicy({
      id: 'rule-permit-safe-tools',
      action: 'tool:execute',
      resource: 'system_clock',
      effect: 'permit',
    });

    this.registerPolicy({
      id: 'rule-permit-calc',
      action: 'tool:execute',
      resource: 'calculate',
      effect: 'permit',
    });

    // 2. Seed Phase 19 Hardened Zero-Trust Rules
    this.seedHardenedPolicies();

    // Log initialization in tamper-resistant audit log
    this.auditLog.logSecurityEvent(
      { userId: 'system', role: 'admin' },
      'SECURITY_SUBSYSTEM_INITIALIZED',
      'permissions_policy',
      'permit',
      'LOW',
      { hardenedRulesCount: this.hardenedRules.size, version: this.metadata.version }
    );
  }

  private seedHardenedPolicies(): void {
    const defaultHardenedRules: HardenedPolicyRule[] = [
      {
        id: 'rule-read-public',
        name: 'Public Knowledge & Memory Read',
        permission: 'READ',
        resource: 'public_data',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Allows reading general reference documentation and public knowledge.',
      },
      {
        id: 'rule-exec-ai-core',
        name: 'AI Core Execution',
        permission: 'EXECUTE',
        resource: 'ai_core',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Permits free public and authenticated users to execute AI core conversational inference.',
      },
      {
        id: 'rule-exec-orchestrated',
        name: 'Orchestrated Chat Execution',
        permission: 'EXECUTE',
        resource: 'execute_orchestrated_task',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Permits free public and authenticated users to execute orchestrated chat requests.',
      },
      {
        id: 'rule-exec-deep-reasoning',
        name: 'Deep Neural Reasoning Execution',
        permission: 'EXECUTE',
        resource: 'deep_neural_intelligence',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Permits public and authenticated users to execute conversational reasoning queries.',
      },
      {
        id: 'rule-exec-knowledge-research',
        name: 'Knowledge Research Execution',
        permission: 'EXECUTE',
        resource: 'knowledge_research',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Permits public and authenticated users to query knowledge and research synthesis.',
      },
      {
        id: 'rule-exec-visualization',
        name: 'Visualization Synthesis Execution',
        permission: 'EXECUTE',
        resource: 'visualization_engine',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Permits public and authenticated users to generate charts and visual breakdowns.',
      },
      {
        id: 'rule-exec-chat-ui',
        name: 'Chat Interface Execution',
        permission: 'EXECUTE',
        resource: 'chat_ui_interface',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Permits free public and authenticated users to dispatch messages in chat.',
      },
      {
        id: 'rule-exec-safe-tools',
        name: 'Safe Tool Execution',
        permission: 'EXECUTE',
        resource: 'safe_tools',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Permits public and authenticated users to invoke calculation and clock tools.',
      },
      {
        id: 'rule-exec-public-memory',
        name: 'Public Working Memory Context',
        permission: 'EXECUTE',
        resource: 'memory_engine',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Permits public and authenticated users to access working session memory inside chat orchestration.',
      },
      {
        id: 'rule-exec-multimodal-pipeline',
        name: 'Public Multimodal Attachment Intake',
        permission: 'EXECUTE',
        resource: 'multimodal:pipeline',
        effect: 'permit',
        minRole: 'guest',
        riskLevel: 'LOW',
        requiresExplicitApproval: false,
        description: 'Permits public and authenticated users to attach safe documents, images, and audio in chat.',
      },
      {
        id: 'rule-modify-workspace',
        name: 'Workspace Project Modification',
        permission: 'MODIFY',
        resource: 'workspace_project',
        effect: 'permit',
        minRole: 'developer',
        riskLevel: 'MEDIUM',
        requiresExplicitApproval: false,
        description: 'Allows developers to write and edit workspace project files.',
      },
      {
        id: 'rule-delete-sensitive',
        name: 'Sensitive Record Deletion Gate',
        permission: 'DELETE',
        resource: 'system_database',
        effect: 'deny',
        minRole: 'admin',
        riskLevel: 'CRITICAL',
        requiresExplicitApproval: true,
        description: 'Strictly blocks database deletion without explicit administrative approval.',
      },
      {
        id: 'rule-network-external',
        name: 'External Network API Access',
        permission: 'NETWORK',
        resource: 'external_api',
        effect: 'permit',
        minRole: 'developer',
        riskLevel: 'MEDIUM',
        requiresExplicitApproval: false,
        description: 'Enables external API calls via secure TLS with SSRF protection.',
      },
      {
        id: 'rule-admin-root',
        name: 'System Root Administration',
        permission: 'ADMIN',
        resource: 'system_root_config',
        effect: 'permit',
        minRole: 'admin',
        riskLevel: 'CRITICAL',
        requiresExplicitApproval: false,
        description: 'Restricted purely to system administrator role.',
      },
      {
        id: 'rule-backup-restore',
        name: 'System Backup Restore Gate',
        permission: 'IMPORT',
        resource: 'system_backup_archive',
        effect: 'permit',
        minRole: 'admin',
        riskLevel: 'HIGH',
        requiresExplicitApproval: false,
        description: 'Only administrators may import and restore system snapshots.',
      },
      {
        id: 'rule-deploy-gate',
        name: 'Production Deployment Gate',
        permission: 'DEPLOY',
        resource: 'core_firmware_upgrade',
        effect: 'permit',
        minRole: 'operator',
        riskLevel: 'CRITICAL',
        requiresExplicitApproval: true,
        description: 'Production firmware upgrades require explicit human verification.',
      },
    ];

    for (const rule of defaultHardenedRules) {
      this.hardenedRules.set(rule.id, rule);
    }
  }

  public async start(): Promise<void> {
    this.status = 'active';
  }

  public async stop(): Promise<void> {
    this.status = 'suspended';
  }

  public async healthCheck(): Promise<EngineHealthReport> {
    const chainVerification = this.auditLog.verifyIntegrity();
    return {
      engineId: this.metadata.id,
      healthy: this.status === 'active' && chainVerification.valid,
      status: this.status,
      latencyMs: 1,
      message: `Permissions & Policy Engine operational. Policies: ${this.rules.size + this.hardenedRules.size}. Audit chain: ${chainVerification.valid ? 'UNBROKEN' : 'CORRUPTED'}.`,
      details: {
        legacyRulesCount: this.rules.size,
        hardenedRulesCount: this.hardenedRules.size,
        auditLogEntries: chainVerification.totalRecords,
        auditChainValid: chainVerification.valid,
        activeSessions: this.identityManager.listSessions().length,
        pendingApprovals: this.pendingApprovals.size,
      },
      timestamp: Date.now(),
    };
  }

  // ==========================================================================
  // Subsystem Accessors
  // ==========================================================================
  public getIdentityManager(): IdentityAuthManager {
    return this.identityManager;
  }

  public getSecretsVault(): SecretsVault {
    return this.secretsVault;
  }

  public getFileSecurityGuard(): FileSecurityGuard {
    return this.fileSecurityGuard;
  }

  public getAgentSecurityGuard(): AgentSecurityGuard {
    return this.agentSecurityGuard;
  }

  public getDataPrivacyGuard(): DataPrivacyGuard {
    return this.dataPrivacyGuard;
  }

  public getNetworkSecurityGuard(): NetworkSecurityGuard {
    return this.networkSecurityGuard;
  }

  public getAuditLog(): TamperResistantAuditLog {
    return this.auditLog;
  }

  public getSecurityRunner(): SecurityValidationRunner {
    return this.securityValidationRunner;
  }

  public getConstitutionEngine(): HumanityConstitutionEngine {
    return this.humanityConstitution;
  }

  public getSupervisedAutonomyEngine(): SupervisedAutonomyEngine {
    return this.supervisedAutonomy;
  }

  // ==========================================================================
  // Legacy IPermissionsPolicyEngine API (100% Backwards Compatible)
  // ==========================================================================
  public registerPolicy(rule: PolicyRule): void {
    this.rules.set(rule.id, rule);
  }

  public normalizeRole(role?: string): UserRole {
    if (!role) return 'guest';
    const r = role.toLowerCase().trim();
    if (r === 'admin' || r === 'root' || r === 'system') return 'admin';
    if (r === 'operator') return 'operator';
    if (r === 'developer' || r === 'dev' || r === 'engineer') return 'developer';
    if (
      r === 'user' ||
      r === 'authenticated' ||
      r === 'authenticated_user' ||
      r === 'member' ||
      r === 'standard'
    ) {
      return 'user';
    }
    return 'guest';
  }

  public evaluate(
    action: string,
    resource: string,
    context?: Record<string, unknown>
  ): AuthorizationEvaluation {
    const currentUser = this.identityManager.getCurrentUser();
    const rawRole = (context?.role as string) || currentUser?.role || 'guest';
    const userRole: UserRole = this.normalizeRole(rawRole);
    const userId = (context?.userId as string) || currentUser?.id || 'anonymous';

    // 1. Check explicit deny rules first
    for (const rule of this.rules.values()) {
      if (rule.effect === 'deny') {
        if (
          (rule.action === '*' || rule.action === action) &&
          (rule.resource === '*' || rule.resource === resource)
        ) {
          this.auditLog.logSecurityEvent(
            { userId, role: userRole },
            action,
            resource,
            'deny',
            'HIGH',
            { reason: `Denied by rule '${rule.id}'.`, context }
          );
          return {
            permitted: false,
            reason: `Action '${action}' on '${resource}' denied by rule '${rule.id}'.`,
            matchedRuleId: rule.id,
          };
        }
      }
    }

    // 2. Check explicit permit rules
    for (const rule of this.rules.values()) {
      if (rule.effect === 'permit') {
        if (
          (rule.action === '*' || rule.action === action) &&
          (rule.resource === '*' || rule.resource === resource)
        ) {
          return {
            permitted: true,
            reason: `Action '${action}' on '${resource}' authorized by rule '${rule.id}'.`,
            matchedRuleId: rule.id,
          };
        }
      }
    }

    // 3. Fallback to hardened zero-trust check
    const permissionMapped = this.mapActionToPermission(action) || 'EXECUTE';
    const hardenedEval = this.evaluateHardened(permissionMapped, resource, userRole, context);
    return {
      permitted: hardenedEval.permitted,
      reason: hardenedEval.reason,
      matchedRuleId: hardenedEval.matchedRuleId,
    };
  }

  public listPolicies(): readonly PolicyRule[] {
    return Array.from(this.rules.values());
  }

  // ==========================================================================
  // Phase 19: Hardened Zero-Trust Permissions & Policy APIs
  // ==========================================================================
  public registerHardenedPolicy(rule: HardenedPolicyRule): void {
    this.hardenedRules.set(rule.id, rule);
    this.auditLog.logSecurityEvent(
      { userId: 'system', role: 'admin' },
      'POLICY_REGISTERED',
      rule.resource,
      'permit',
      rule.riskLevel,
      { ruleId: rule.id, permission: rule.permission, minRole: rule.minRole }
    );
  }

  public listHardenedPolicies(): readonly HardenedPolicyRule[] {
    return Array.from(this.hardenedRules.values());
  }

  public evaluateHardened(
    permission: PermissionType,
    resource: string,
    role: UserRole = 'user',
    context?: Record<string, unknown>
  ): HardenedAuthorizationEvaluation {
    const constitutionCheck = this.humanityConstitution.evaluateToolExecution(
      `${permission}:${resource}`,
      context || {},
      role
    );
    if (!constitutionCheck.allowed) {
      return {
        permitted: false,
        reason: constitutionCheck.refusalMessage || 'Blocked by M2 Humanity Constitution.',
        riskLevel: 'CRITICAL',
        requiresApproval: true,
        deniedByDefault: false,
      };
    }

    const roleWeight = this.getRoleWeight(role);

    // Check explicit matching rules
    for (const rule of this.hardenedRules.values()) {
      if (rule.permission === permission && (rule.resource === '*' || rule.resource === resource)) {
        // Deny rule always wins
        if (rule.effect === 'deny') {
          return {
            permitted: false,
            reason: `Explicit deny policy '${rule.name}' forbids '${permission}' on '${resource}'.`,
            riskLevel: rule.riskLevel,
            requiresApproval: rule.requiresExplicitApproval,
            matchedRuleId: rule.id,
            deniedByDefault: false,
          };
        }

        // Permit rule: verify role hierarchy
        const minWeight = this.getRoleWeight(rule.minRole);
        if (roleWeight < minWeight) {
          const reasonMsg =
            role === 'guest'
              ? `Guest unauthenticated role cannot perform '${permission}' on '${resource}'.`
              : `Role '${role}' insufficient for '${permission}'. Minimum role '${rule.minRole}' required.`;
          return {
            permitted: false,
            reason: reasonMsg,
            riskLevel: rule.riskLevel,
            requiresApproval: rule.requiresExplicitApproval,
            matchedRuleId: rule.id,
            deniedByDefault: false,
          };
        }

        // Check if explicit approval is required
        if (rule.requiresExplicitApproval && role !== 'admin') {
          return {
            permitted: false,
            reason: `Action '${permission}' on '${resource}' requires explicit operator/admin approval (Risk: ${rule.riskLevel}).`,
            riskLevel: rule.riskLevel,
            requiresApproval: true,
            matchedRuleId: rule.id,
            deniedByDefault: false,
          };
        }

        return {
          permitted: true,
          reason: `Policy '${rule.name}' granted '${permission}' on '${resource}'.`,
          riskLevel: rule.riskLevel,
          requiresApproval: false,
          matchedRuleId: rule.id,
          deniedByDefault: false,
        };
      }
    }

    // DENY-BY-DEFAULT for any sensitive permission without explicit permit rule
    const sensitivePermissions: PermissionType[] = [
      'DELETE',
      'ADMIN',
      'DEPLOY',
      'INSTALL',
      'DEVICE',
      'IMPORT',
      'EXPORT',
    ];

    if (sensitivePermissions.includes(permission)) {
      return {
        permitted: false,
        reason: `DENY-BY-DEFAULT: No policy authorizes sensitive capability '${permission}' on '${resource}'.`,
        riskLevel: 'CRITICAL',
        requiresApproval: true,
        deniedByDefault: true,
      };
    }

    // Safe tools or public data permitted for guest
    if (resource === 'safe_tools' || resource === 'public_data') {
      return {
        permitted: true,
        reason: `Safe public resource '${resource}' accessible for role '${role}'.`,
        riskLevel: 'LOW',
        requiresApproval: false,
        deniedByDefault: false,
      };
    }

    // Safe low-risk operations permitted by default for authenticated users
    if (roleWeight >= this.getRoleWeight('user')) {
      return {
        permitted: true,
        reason: `Low-risk capability '${permission}' permitted for authenticated role '${role}'.`,
        riskLevel: 'LOW',
        requiresApproval: false,
        deniedByDefault: false,
      };
    }

    return {
      permitted: false,
      reason: `Guest unauthenticated role cannot perform '${permission}' on '${resource}'.`,
      riskLevel: 'MEDIUM',
      requiresApproval: false,
      deniedByDefault: true,
    };
  }

  // ==========================================================================
  // Approval Workflow Management
  // ==========================================================================
  public requestApproval(
    userId: string,
    permission: PermissionType,
    resource: string,
    riskLevel: RiskLevel,
    reason: string
  ): SecurityApprovalRequest {
    const id = `approval-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const request: SecurityApprovalRequest = {
      id,
      timestamp: Date.now(),
      requestedByUserId: userId,
      permission,
      resource,
      riskLevel,
      reason,
      status: 'pending',
    };

    this.pendingApprovals.set(id, request);

    this.auditLog.logSecurityEvent(
      { userId, role: 'user' },
      'APPROVAL_REQUESTED',
      resource,
      'permit',
      riskLevel,
      { approvalId: id, permission, reason }
    );

    return request;
  }

  public reviewApproval(
    approvalId: string,
    decision: 'approved' | 'rejected',
    reviewerUserId: string
  ): boolean {
    const req = this.pendingApprovals.get(approvalId);
    if (!req || req.status !== 'pending') return false;

    // Verify reviewer has admin or operator role (Anti-Privilege Escalation)
    const reviewer = this.identityManager.listUsers().find((u) => u.id === reviewerUserId);
    if (!reviewer || (reviewer.role !== 'admin' && reviewer.role !== 'operator')) {
      this.auditLog.logSecurityEvent(
        { userId: reviewerUserId, role: reviewer?.role || 'guest' },
        'PRIVILEGE_ESCALATION_ATTEMPT',
        req.resource,
        'deny',
        'CRITICAL',
        { approvalId, attemptedAction: decision }
      );
      return false;
    }

    req.status = decision;
    req.approvedBy = reviewerUserId;
    req.approvedAt = Date.now();

    this.auditLog.logSecurityEvent(
      { userId: reviewerUserId, role: reviewer.role },
      decision === 'approved' ? 'APPROVAL_GRANTED' : 'APPROVAL_REJECTED',
      req.resource,
      decision === 'approved' ? 'approved' : 'rejected',
      req.riskLevel,
      { approvalId, requestedBy: req.requestedByUserId, permission: req.permission }
    );

    return true;
  }

  public listPendingApprovals(): readonly SecurityApprovalRequest[] {
    return Array.from(this.pendingApprovals.values()).filter((a) => a.status === 'pending');
  }

  public listAllApprovals(): readonly SecurityApprovalRequest[] {
    return Array.from(this.pendingApprovals.values()).sort((a, b) => b.timestamp - a.timestamp);
  }

  private mapActionToPermission(action: string): PermissionType | null {
    const act = action.toLowerCase();
    if (act.includes('read') || act.includes('get') || act.includes('list')) return 'READ';
    if (act.includes('write') || act.includes('create') || act.includes('set')) return 'WRITE';
    if (act.includes('edit') || act.includes('update') || act.includes('modify')) return 'MODIFY';
    if (act.includes('delete') || act.includes('remove') || act.includes('drop')) return 'DELETE';
    if (act.includes('exec') || act.includes('run') || act.includes('call')) return 'EXECUTE';
    if (act.includes('import') || act.includes('restore') || act.includes('load')) return 'IMPORT';
    if (act.includes('export') || act.includes('dump') || act.includes('save')) return 'EXPORT';
    if (act.includes('net') || act.includes('fetch') || act.includes('http')) return 'NETWORK';
    if (act.includes('device') || act.includes('camera') || act.includes('sensor')) return 'DEVICE';
    if (act.includes('deploy') || act.includes('release') || act.includes('publish')) return 'DEPLOY';
    if (act.includes('install') || act.includes('upgrade') || act.includes('patch')) return 'INSTALL';
    if (act.includes('admin') || act.includes('root') || act.includes('config')) return 'ADMIN';
    return null;
  }

  private getRoleWeight(role: UserRole): number {
    switch (role) {
      case 'admin':
        return 100;
      case 'operator':
        return 75;
      case 'developer':
        return 50;
      case 'user':
        return 25;
      case 'guest':
      default:
        return 0;
    }
  }
}
