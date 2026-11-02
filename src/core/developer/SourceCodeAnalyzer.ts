/**
 * Layer 07: Source Code & Static Analysis Subsystem
 *
 * Performs static code analysis, cyclomatic complexity calculations,
 * security vulnerability scanning, language metric aggregation, and
 * maintainability indexing.
 */

import type {
  ProjectSourceFile,
  SourceCodeAnalysisResult,
  StaticAnalysisIssue,
} from '../contracts/developer.js';

export class SourceCodeAnalyzer {
  public analyze(files: readonly ProjectSourceFile[]): SourceCodeAnalysisResult {
    let totalLinesOfCode = 0;
    const languageBreakdown: Record<string, number> = {};
    const staticIssues: StaticAnalysisIssue[] = [];
    const securityVulnerabilities: string[] = [];
    const highComplexityFiles: { path: string; score: number }[] = [];
    let cumulativeComplexity = 0;
    let codeFilesCount = 0;

    for (const file of files) {
      const ext = this.getFileExtension(file.path);
      const lang = this.extensionToLanguage(ext);
      const lines = file.content.split('\n');
      const loc = lines.length;

      totalLinesOfCode += loc;
      languageBreakdown[lang] = (languageBreakdown[lang] || 0) + loc;

      if (this.isCodeFile(ext)) {
        codeFilesCount++;
        const complexity = this.calculateCyclomaticComplexity(file.content);
        cumulativeComplexity += complexity;

        if (complexity >= 15) {
          highComplexityFiles.push({ path: file.path, score: complexity });
        }

        // Static Analysis & Vulnerability Checks
        const issues = this.scanStaticIssues(file);
        staticIssues.push(...issues);

        // Security scanning
        for (const issue of issues) {
          if (issue.severity === 'security' && !securityVulnerabilities.includes(issue.message)) {
            securityVulnerabilities.push(`[${issue.filePath}:${issue.line}] ${issue.message}`);
          }
        }
      }
    }

    const avgCyclomaticComplexity =
      codeFilesCount > 0 ? Number((cumulativeComplexity / codeFilesCount).toFixed(2)) : 1;

    // Maintainability Index approximation formula:
    // MI = max(0, (171 - 5.2 * ln(avgHalsteadVolume) - 0.23 * avgComplexity - 16.2 * ln(avgLOC)) * 100 / 171)
    const avgLoc = codeFilesCount > 0 ? totalLinesOfCode / codeFilesCount : 10;
    const rawMi = 171 - 0.23 * avgCyclomaticComplexity - 16.2 * Math.log(Math.max(1, avgLoc));
    const maintainabilityIndex = Math.min(100, Math.max(10, Math.round((rawMi / 171) * 100)));

    return {
      totalFiles: files.length,
      totalLinesOfCode,
      languageBreakdown,
      avgCyclomaticComplexity,
      highComplexityFiles,
      staticIssues,
      securityVulnerabilities,
      maintainabilityIndex,
    };
  }

  public calculateCyclomaticComplexity(code: string): number {
    // Branching keywords counting heuristic
    let score = 1;
    const branchPatterns = [
      /\bif\s*\(/g,
      /\belse\s+if\s*\(/g,
      /\bwhile\s*\(/g,
      /\bfor\s*\(/g,
      /\bcase\s+[^:]+:/g,
      /\bcatch\s*\(/g,
      /\?\s*[^:]+:/g, // ternary
      /&&/g,
      /\|\|/g,
      /\?\?/g,
    ];

    for (const pattern of branchPatterns) {
      const matches = code.match(pattern);
      if (matches) {
        score += matches.length;
      }
    }

    return score;
  }

  private scanStaticIssues(file: ProjectSourceFile): StaticAnalysisIssue[] {
    const issues: StaticAnalysisIssue[] = [];
    const lines = file.content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const lineText = lines[i];
      const lineNum = i + 1;

      // 1. eval() usage
      if (/\beval\s*\(/.test(lineText)) {
        issues.push({
          filePath: file.path,
          line: lineNum,
          severity: 'security',
          ruleId: 'SEC001_NO_EVAL',
          message: 'Arbitrary code execution risk: eval() is strictly disallowed.',
          suggestedFix: 'Replace eval() with structured JSON.parse() or typed evaluation.',
        });
      }

      // 2. innerHTML usage
      if (/\.innerHTML\s*=/.test(lineText)) {
        issues.push({
          filePath: file.path,
          line: lineNum,
          severity: 'security',
          ruleId: 'SEC002_XSS_INNER_HTML',
          message: 'Cross-Site Scripting (XSS) hazard: Unsanitized innerHTML assignment.',
          suggestedFix: 'Use textContent or safe DOM component rendering.',
        });
      }

      // 3. Hardcoded secret / credentials heuristic
      if (/(?:api[_-]?key|secret|password|bearer\s+[a-zA-Z0-9_\-]{20,})\s*[:=]\s*['"][^'"]{8,}['"]/i.test(lineText)) {
        if (!file.path.includes('.env.example') && !file.path.includes('test')) {
          issues.push({
            filePath: file.path,
            line: lineNum,
            severity: 'security',
            ruleId: 'SEC003_HARDCODED_SECRET',
            message: 'Potential hardcoded credential or secret detected.',
            suggestedFix: 'Externalize credentials to environment variables or secret vaults.',
          });
        }
      }

      // 4. Legacy var declaration
      if (/\bvar\s+[a-zA-Z0-9_$]+/.test(lineText) && !lineText.includes('//')) {
        issues.push({
          filePath: file.path,
          line: lineNum,
          severity: 'warning',
          ruleId: 'CODE001_NO_VAR',
          message: 'Legacy "var" declaration detected.',
          suggestedFix: 'Use block-scoped "const" or "let".',
        });
      }

      // 5. Empty catch block
      if (/catch\s*\([^)]*\)\s*\{\s*\}/.test(lineText)) {
        issues.push({
          filePath: file.path,
          line: lineNum,
          severity: 'warning',
          ruleId: 'ERR001_EMPTY_CATCH',
          message: 'Empty catch block suppresses exceptions silently.',
          suggestedFix: 'Log the error or forward to telemetry handler.',
        });
      }
    }

    return issues;
  }

  private getFileExtension(path: string): string {
    const parts = path.split('.');
    return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
  }

  private isCodeFile(ext: string): boolean {
    return ['ts', 'tsx', 'js', 'jsx', 'kt', 'java', 'swift', 'cs', 'py', 'go', 'rs'].includes(ext);
  }

  private extensionToLanguage(ext: string): string {
    switch (ext) {
      case 'ts':
      case 'tsx':
        return 'TypeScript';
      case 'js':
      case 'jsx':
        return 'JavaScript';
      case 'kt':
        return 'Kotlin';
      case 'java':
        return 'Java';
      case 'swift':
        return 'Swift';
      case 'cs':
        return 'C#';
      case 'json':
        return 'JSON';
      case 'html':
        return 'HTML';
      case 'css':
        return 'CSS';
      case 'xml':
        return 'XML';
      case 'md':
        return 'Markdown';
      default:
        return 'Other';
    }
  }
}
