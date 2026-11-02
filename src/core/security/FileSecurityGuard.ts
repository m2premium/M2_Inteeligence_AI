/**
 * M2 Intelligence AI - Phase 19: File & Application Security Guard
 * Strict sandbox validation for untrusted uploads, ZIP archives, and app packages.
 * Enforces Zip Slip prevention, path traversal defense, decompression bomb mitigation,
 * and executable quarantine.
 */

import type {
  FileSecurityInspection,
  PackageSecurityReport,
} from '../contracts/security.js';
import { ExecutionProvenanceTracker } from '../orchestration/ExecutionProvenanceTracker.js';

export class FileSecurityGuard {
  private static readonly MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB
  private static readonly MAX_UNCOMPRESSED_ARCHIVE_BYTES = 250 * 1024 * 1024; // 250MB
  private static readonly MAX_DECOMPRESSION_RATIO = 100; // 100:1 max ratio
  private static readonly MAX_FILES_IN_ARCHIVE = 5000;

  private static readonly DANGEROUS_EXTENSIONS = new Set([
    '.exe',
    '.dll',
    '.so',
    '.dylib',
    '.sh',
    '.bash',
    '.bat',
    '.cmd',
    '.vbs',
    '.ps1',
    '.scr',
    '.msi',
    '.com',
    '.pif',
    '.reg',
  ]);

  private static readonly RESERVED_WINDOWS_NAMES = new Set([
    'CON',
    'PRN',
    'AUX',
    'NUL',
    'COM1',
    'COM2',
    'COM3',
    'COM4',
    'LPT1',
    'LPT2',
    'LPT3',
  ]);

  /**
   * Inspects an individual file for path traversal, extension hazard, and MIME integrity.
   */
  public inspectFile(
    fileName: string,
    sizeBytes: number,
    declaredMime: string,
    contentPreview?: string
  ): FileSecurityInspection {
    const reasons: string[] = [];
    let isZipSlipRisk = false;
    let isDecompressionBombRisk = false;
    let isExecutableRisk = false;
    let isQuarantined = false;

    // 1. Path Traversal & Zip Slip check
    if (this.hasPathTraversal(fileName)) {
      isZipSlipRisk = true;
      isQuarantined = true;
      reasons.push(`Path traversal signature detected in filename: '${fileName}' (Zip Slip attempt).`);
    }

    // 2. Reserved Device Name check
    const baseName = fileName.split(/[/\\]/).pop()?.split('.')[0]?.toUpperCase() || '';
    if (FileSecurityGuard.RESERVED_WINDOWS_NAMES.has(baseName)) {
      isQuarantined = true;
      reasons.push(`Reserved system device name blocked: '${baseName}'.`);
    }

    // 3. Null Byte Injection
    if (fileName.includes('\0') || fileName.includes('%00')) {
      isQuarantined = true;
      reasons.push('Null byte poison character detected in filename.');
    }

    // 4. Executable / dangerous script check
    const ext = this.getFileExtension(fileName).toLowerCase();
    if (FileSecurityGuard.DANGEROUS_EXTENSIONS.has(ext)) {
      isExecutableRisk = true;
      isQuarantined = true;
      reasons.push(`Dangerous binary/script extension '${ext}' quarantined by policy.`);
    }

    // 5. Size limits
    if (sizeBytes > FileSecurityGuard.MAX_FILE_SIZE_BYTES) {
      isQuarantined = true;
      reasons.push(`File size ${sizeBytes} exceeds maximum permitted upload limit of ${FileSecurityGuard.MAX_FILE_SIZE_BYTES} bytes.`);
    }

    // 6. Sniff MIME type from preview
    const detectedMime = this.sniffMimeType(fileName, contentPreview);
    const isMimeConsistent = this.checkMimeConsistency(declaredMime, detectedMime);
    if (!isMimeConsistent && declaredMime !== 'application/octet-stream') {
      reasons.push(`MIME inconsistency: declared '${declaredMime}' but content exhibits '${detectedMime}'.`);
    }

    const sha256 = ExecutionProvenanceTracker.computeHash(`${fileName}:${sizeBytes}:${detectedMime}:${contentPreview?.slice(0, 256) || ''}`);

    const safeToProcess = !isQuarantined && !isZipSlipRisk && !isExecutableRisk;

    return {
      fileName,
      sizeBytes,
      detectedMime,
      declaredMime,
      isMimeConsistent,
      isQuarantined,
      isZipSlipRisk,
      isDecompressionBombRisk,
      isExecutableRisk,
      safeToProcess,
      reasons,
      sha256,
    };
  }

  /**
   * Evaluates an entire application archive or package (e.g. ZIP) before extraction.
   */
  public inspectPackageArchive(
    packageName: string,
    fileEntries: Array<{ path: string; compressedBytes: number; uncompressedBytes: number }>
  ): PackageSecurityReport {
    let totalUncompressedBytes = 0;
    let totalCompressedBytes = 0;
    let safeCount = 0;
    let quarantinedCount = 0;
    const maliciousPaths: string[] = [];
    const issues: string[] = [];

    if (fileEntries.length > FileSecurityGuard.MAX_FILES_IN_ARCHIVE) {
      issues.push(`Archive contains ${fileEntries.length} entries, exceeding limit of ${FileSecurityGuard.MAX_FILES_IN_ARCHIVE}.`);
    }

    for (const entry of fileEntries) {
      totalCompressedBytes += entry.compressedBytes;
      totalUncompressedBytes += entry.uncompressedBytes;

      // Zip Slip / Path Traversal Check
      if (this.hasPathTraversal(entry.path)) {
        maliciousPaths.push(entry.path);
        quarantinedCount++;
        issues.push(`Zip Slip attempt detected: '${entry.path}' tries to escape extraction root.`);
        continue;
      }

      // Check dangerous extension
      const ext = this.getFileExtension(entry.path).toLowerCase();
      if (FileSecurityGuard.DANGEROUS_EXTENSIONS.has(ext)) {
        maliciousPaths.push(entry.path);
        quarantinedCount++;
        issues.push(`Dangerous binary '${entry.path}' quarantined inside archive.`);
        continue;
      }

      safeCount++;
    }

    // Decompression Bomb Check
    if (totalCompressedBytes > 0) {
      const ratio = totalUncompressedBytes / totalCompressedBytes;
      if (ratio > FileSecurityGuard.MAX_DECOMPRESSION_RATIO && totalUncompressedBytes > 10 * 1024 * 1024) {
        issues.push(`Decompression bomb risk: compression ratio of ${ratio.toFixed(1)}:1 exceeds safety limit.`);
      }
    }

    if (totalUncompressedBytes > FileSecurityGuard.MAX_UNCOMPRESSED_ARCHIVE_BYTES) {
      issues.push(`Total uncompressed size of ${totalUncompressedBytes} bytes exceeds maximum allocation of ${FileSecurityGuard.MAX_UNCOMPRESSED_ARCHIVE_BYTES} bytes.`);
    }

    let status: PackageSecurityReport['status'] = 'verified_safe';
    if (maliciousPaths.length > 0 || issues.length > 0) {
      status = maliciousPaths.some((p) => p.includes('..') || p.startsWith('/'))
        ? 'rejected_critical'
        : 'warning_quarantine';
    }

    return {
      packageName,
      totalFiles: fileEntries.length,
      totalSizeBytes: totalUncompressedBytes,
      safeFilesCount: safeCount,
      quarantinedFilesCount: quarantinedCount,
      maliciousPathsDetected: maliciousPaths,
      status,
      issues,
    };
  }

  public hasPathTraversal(path: string): boolean {
    if (!path) return false;
    const normalized = path.replace(/\\/g, '/');
    return (
      normalized.includes('../') ||
      normalized.includes('/..') ||
      normalized.startsWith('..') ||
      normalized.startsWith('/') ||
      /^[a-zA-Z]:[/\\]/.test(path) ||
      normalized.includes('\0')
    );
  }

  private getFileExtension(name: string): string {
    const idx = name.lastIndexOf('.');
    return idx >= 0 ? name.slice(idx) : '';
  }

  private sniffMimeType(fileName: string, content?: string): string {
    const ext = this.getFileExtension(fileName).toLowerCase();
    if (content) {
      const trimmed = content.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'application/json';
      if (trimmed.startsWith('<!DOCTYPE html') || trimmed.startsWith('<html')) return 'text/html';
      if (trimmed.startsWith('<?xml') || trimmed.startsWith('<svg')) return 'image/svg+xml';
      if (trimmed.startsWith('%PDF-')) return 'application/pdf';
    }

    const map: Record<string, string> = {
      '.json': 'application/json',
      '.txt': 'text/plain',
      '.md': 'text/markdown',
      '.html': 'text/html',
      '.js': 'application/javascript',
      '.ts': 'application/typescript',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.svg': 'image/svg+xml',
      '.pdf': 'application/pdf',
      '.zip': 'application/zip',
      '.m2pkg': 'application/x-m2-package',
    };

    return map[ext] || 'application/octet-stream';
  }

  private checkMimeConsistency(declared: string, detected: string): boolean {
    if (!declared || declared === 'application/octet-stream') return true;
    if (declared === detected) return true;
    if (declared.startsWith('text/') && detected.startsWith('text/')) return true;
    return false;
  }
}
