import * as ts_morph from 'ts-morph';

/**
 * Central context passed to every rule. Contains everything needed for detection.
 * V2: Extended with dependency, complexity, suppression, and git information.
 */
export interface RuleContext {
  sourceFile: ts_morph.SourceFile;     // AST + full file model
  typeChecker: ts_morph.TypeChecker;   // Type inference
  filePath: string;
  fileContent: string;
  isBrowserContext: boolean;           // True if DOM lib detected in tsconfig
  
  // V2 Features
  dependencies?: string[];             // Files this file depends on
  dependents?: string[];               // Files that depend on this file
  isGitChanged?: boolean;              // True if file was changed in working directory
  gitChangedLines?: Set<number>;       // Lines changed relative to HEAD
  suppressions?: SuppressionInfo[];    // Active rule suppressions in this file
  complexity?: ComplexityMetrics;      // Pre-computed complexity metrics
}

/**
 * Represents a single issue found during analysis.
 * V2: Extended with code actions, autofix, and suppression support.
 */
export interface Issue {
  ruleId: string;
  message: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  suggestion?: string;
  
  // V2 Features
  codeActions?: CodeActionInfo[];      // Quick fixes / code actions
  autofix?: AutofixInfo;               // Automatic fix information
  suppressed?: boolean;                // True if rule is suppressed at this location
  suppressionReason?: string;          // Why this issue was suppressed
}

/**
 * Base interface for all rules.
 * V2: Extended with code action, autofix, and complexity analysis support.
 */
export interface Rule {
  id: string;
  name: string;
  category: 'reliability' | 'security' | 'performance' | 'maintainability' | 'react';
  defaultSeverity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  analyze(context: RuleContext): Issue[];
  
  // V2 Features
  supportsAutofix?: boolean;           // True if rule can provide automatic fixes
  supportsCodeActions?: boolean;       // True if rule provides code actions
  requiresComplexityCheck?: boolean;   // True if rule needs complexity metrics
}

/**
 * Analysis job for the scheduler.
 */
export interface AnalysisJob {
  filePath: string;
  priority: 'HIGH' | 'LOW';
  timestamp: number;
}

// ========== V2 Types ==========

/**
 * Rule suppression information for a specific location.
 */
export interface SuppressionInfo {
  ruleId: string;
  line: number;
  reason?: string;
  suppressedAt: Date;
}

/**
 * Complexity metrics for a file or function.
 */
export interface ComplexityMetrics {
  cyclomaticComplexity: number;        // Max cyclomatic complexity of any function
  cognitiveComplexity: number;         // Total cognitive complexity
  nestingDepth: number;                // Max nesting level
  linesOfCode: number;
  functionsCount: number;
  classesCount: number;
}

/**
 * Information about an automatic fix.
 */
export interface AutofixInfo {
  title: string;                       // Display title
  description: string;                 // What it fixes
  newText: string;                     // The fixed text
  startPos: number;                    // Position in source file
  endPos: number;
  kind: 'safe' | 'risky' | 'manual';   // safe = no side effects, risky = needs review, manual = requires user action
}

/**
 * Information about a code action.
 */
export interface CodeActionInfo {
  title: string;
  description?: string;
  kind: 'quickfix' | 'refactor' | 'source' | 'info';
  edit?: {
    startPos: number;
    endPos: number;
    newText: string;
  };
  command?: {
    title: string;
    command: string;
    arguments?: any[];
  };
}

/**
 * Represents a file dependency edge.
 */
export interface DependencyEdge {
  from: string;                        // Importing file
  to: string;                          // Imported file
  isCircular?: boolean;                // True if part of circular dependency
}

/**
 * Dead code issue with removal suggestion.
 */
export interface DeadCodeIssue extends Issue {
  deadCodeType: 'unused-variable' | 'unused-function' | 'unused-class' | 'unreachable-code' | 'unused-import';
  references: number;                  // How many times referenced (should be 0)
}

/**
 * Circular dependency chain.
 */
export interface CircularDependency {
  cycle: string[];                     // Files in cycle, e.g., [A, B, C, A]
  length: number;                      // Length of cycle
  severity: 'high' | 'critical';       // Based on cycle length
}

/**
 * Git change information for incremental analysis.
 */
export interface GitChangeInfo {
  filePath: string;
  status: 'added' | 'modified' | 'deleted' | 'renamed';
  changedLines: Set<number>;           // Lines changed relative to HEAD
  previousPath?: string;               // For renamed files
}

/**
 * Dependency graph for incremental re-analysis.
 */
export interface DependencyGraph {
  nodes: Map<string, DependencyNode>;
  edges: DependencyEdge[];
}

/**
 * Node in dependency graph.
 */
export interface DependencyNode {
  filePath: string;
  imports: string[];                   // Files this imports
  importers: string[];                 // Files that import this
  lastAnalyzed: number;
  hash: string;                        // Content hash
}

/**
 * Results from complexity analysis.
 */
export interface ComplexityAnalysisResult {
  filePath: string;
  metrics: ComplexityMetrics;
  functions: {
    name: string;
    cyclomaticComplexity: number;
    cognitiveComplexity: number;
    startLine: number;
    endLine: number;
  }[];
}

/**
 * React-specific rule context.
 */
export interface ReactRuleContext extends RuleContext {
  isReactFile: boolean;                // True if file imports React or uses JSX
  hasJSX: boolean;                     // True if file contains JSX
}

