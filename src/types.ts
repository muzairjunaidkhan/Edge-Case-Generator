import * as ts_morph from 'ts-morph';

/**
 * Central context passed to every rule. Contains everything needed for detection.
 */
export interface RuleContext {
  sourceFile: ts_morph.SourceFile;     // AST + full file model
  typeChecker: ts_morph.TypeChecker;   // Type inference
  filePath: string;
  fileContent: string;
  isBrowserContext: boolean;           // True if DOM lib detected in tsconfig
}

/**
 * Represents a single issue found during analysis.
 */
export interface Issue {
  ruleId: string;
  message: string;
  severity: 'critical' | 'high' | 'medium' | 'low';   // resolved severity (post-override)
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  suggestion?: string;
}

/**
 * Base interface for all rules.
 */
export interface Rule {
  id: string;
  name: string;
  category: 'reliability' | 'security' | 'performance' | 'maintainability';
  defaultSeverity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  analyze(context: RuleContext): Issue[];
}

/**
 * Analysis job for the scheduler.
 */
export interface AnalysisJob {
  filePath: string;
  priority: 'HIGH' | 'LOW';
  timestamp: number;
}
