import * as vscode from 'vscode';
import * as fs from 'fs';
import { AnalysisJob, Issue, RuleContext } from '../types';
import { Logger } from '../utils/logger';
import { isSupportedFile, isIgnoredPath } from '../utils/fileUtils';
import { hashFileContent } from '../cache/fileHasher';
import { CacheManager } from '../cache/cacheManager';
import { SemanticManager } from './semanticManager';
import { RuleRegistry } from '../rules/ruleRegistry';
import { RuleExecutor } from '../rules/ruleExecutor';
import { DiagnosticsManager } from '../diagnostics/diagnosticsManager';
import { ProjectStatsStore } from '../state/projectStatsStore';
import { SettingsManager } from '../config/settingsManager';

/**
 * Orchestrates per-file analysis pipeline.
 * Implements analysis flow with cache checking and rule execution.
 */
export class FileAnalyzer {
  constructor(
    private semanticManager: SemanticManager,
    private ruleRegistry: RuleRegistry,
    private cacheManager: CacheManager,
    private diagnosticsManager: DiagnosticsManager,
    private projectStats: ProjectStatsStore
  ) {}

  /**
   * Analyze a file and return issues.
   * Implements full pipeline with cache checks, AST parsing, and rule execution.
   */
  async analyzeFile(job: AnalysisJob): Promise<void> {
    const startTime = Date.now();
    const filePath = job.filePath;

    try {
      // Step 1: Check support and ignore paths
      if (!isSupportedFile(filePath)) {
        Logger.info(`Skipped unsupported file: ${filePath}`);
        return;
      }

      const ignorePaths = SettingsManager.getIgnorePaths();
      if (isIgnoredPath(filePath, ignorePaths)) {
        Logger.info(`Skipped ignored path: ${filePath}`);
        return;
      }

      // Step 2: Read file content
      let content: string;
      try {
        content = fs.readFileSync(filePath, 'utf8');
      } catch (err) {
        Logger.error(`Failed to read file: ${filePath}`, err as Error);
        return;
      }

      // Step 3: Compute content hash
      const contentHash = hashFileContent(content);

      // Step 4: Check Layer 2 cache (hash → Issue[])
      const cachedIssues = this.cacheManager.getIssuesByHash(contentHash);
      if (cachedIssues) {
        Logger.info(`Cache hit (issues) for: ${filePath}`);
        this.diagnosticsManager.setDiagnostics(
          vscode.Uri.file(filePath),
          cachedIssues
        );
        this.projectStats.updateFileIssues(filePath, cachedIssues);
        return;
      }

      // Step 5: Check Layer 1 cache (hash → SourceFile) or parse
      let sourceFile = this.cacheManager.getAstByHash(contentHash);
      if (!sourceFile) {
        sourceFile = this.semanticManager.getSourceFile(filePath, content);
        if (!sourceFile) {
          Logger.error(`Failed to parse file: ${filePath}`);
          return;
        }
        this.cacheManager.cacheAst(contentHash, sourceFile);
      }

      // Step 6: Build RuleContext
      const typeChecker = this.semanticManager.getTypeChecker();
      if (!typeChecker) {
        Logger.error(`No TypeChecker available for: ${filePath}`);
        return;
      }

      const context: RuleContext = {
        sourceFile,
        typeChecker,
        filePath,
        fileContent: content,
        isBrowserContext: this.semanticManager.getIsBrowserContext()
      };

      // Step 7: Execute all enabled rules
      const issues = RuleExecutor.executeAll(this.ruleRegistry.getAllRules(), context);

      // Step 8: Cache issues in Layer 2
      this.cacheManager.cacheIssues(contentHash, issues);

      // Step 9: Push diagnostics
      this.diagnosticsManager.setDiagnostics(
        vscode.Uri.file(filePath),
        issues
      );

      // Step 10: Update project stats
      this.projectStats.updateFileIssues(filePath, issues);

      const duration = Date.now() - startTime;
      Logger.info(`Analyzed: ${filePath} (${issues.length} issues, ${duration}ms)`);

    } catch (err) {
      Logger.error(`Analysis failed for: ${filePath}`, err as Error);
    }
  }

  /**
   * Clear cache and reanalyze a file.
   */
  async reanalyzeFile(filePath: string): Promise<void> {
    this.cacheManager.clear();
    await this.analyzeFile({
      filePath,
      priority: 'HIGH',
      timestamp: Date.now()
    });
  }
}
