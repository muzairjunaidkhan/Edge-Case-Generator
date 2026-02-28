import * as ts_morph from 'ts-morph';
import { Logger } from '../utils/logger';
import { ComplexityMetrics, ComplexityAnalysisResult } from '../types';

/**
 * Analyzes code complexity using multiple metrics:
 * - Cyclomatic complexity (decision points)
 * - Cognitive complexity (mental effort needed)
 * - Nesting depth (max nesting level)
 * - Lines of code (excluding comments)
 */
export class ComplexityAnalyzer {
  /**
   * Analyze entire source file for complexity.
   */
  analyzeFile(sourceFile: ts_morph.SourceFile): ComplexityAnalysisResult {
    const filePath = sourceFile.getFilePath();
    const metrics = this.computeFileMetrics(sourceFile);
    const functions = this.analyzeFunctions(sourceFile);

    return {
      filePath,
      metrics,
      functions
    };
  }

  /**
   * Compute metrics for entire file.
   */
  private computeFileMetrics(sourceFile: ts_morph.SourceFile): ComplexityMetrics {
    let maxCyclomatic = 0;
    let totalCognitive = 0;
    let maxNesting = 0;
    let functionsCount = 0;
    let classesCount = 0;

    // Count functions and classes
    const functions = sourceFile.getDescendantsOfKind(ts_morph.SyntaxKind.FunctionDeclaration);
    const arrowFunctions = sourceFile.getDescendantsOfKind(ts_morph.SyntaxKind.ArrowFunction);
    const classes = sourceFile.getDescendantsOfKind(ts_morph.SyntaxKind.ClassDeclaration);

    functionsCount = functions.length + arrowFunctions.length;
    classesCount = classes.length;

    // Analyze all functions
    for (const func of functions) {
      const complexity = this.analyzeFunctionComplexity(func);
      maxCyclomatic = Math.max(maxCyclomatic, complexity.cyclomatic);
      totalCognitive += complexity.cognitive;
      maxNesting = Math.max(maxNesting, complexity.nestingDepth);
    }

    // Analyze LOC
    const linesOfCode = this.countLinesOfCode(sourceFile);

    return {
      cyclomaticComplexity: maxCyclomatic,
      cognitiveComplexity: totalCognitive,
      nestingDepth: maxNesting,
      linesOfCode,
      functionsCount,
      classesCount
    };
  }

  /**
   * Analyze individual functions for complexity.
   */
  private analyzeFunctions(sourceFile: ts_morph.SourceFile): ComplexityAnalysisResult['functions'] {
    const results: ComplexityAnalysisResult['functions'] = [];

    const allFunctions = [
      ...sourceFile.getDescendantsOfKind(ts_morph.SyntaxKind.FunctionDeclaration),
      ...sourceFile.getDescendantsOfKind(ts_morph.SyntaxKind.ArrowFunction)
    ];

    for (const func of allFunctions) {
      try {
        const name = this.getFunctionName(func);
        const complexity = this.analyzeFunctionComplexity(func);
        const startLine = sourceFile.getLineAndColumnAtPos(func.getStart()).line;
        const endLine = sourceFile.getLineAndColumnAtPos(func.getEnd()).line;

        results.push({
          name,
          cyclomaticComplexity: complexity.cyclomatic,
          cognitiveComplexity: complexity.cognitive,
          startLine,
          endLine
        });
      } catch (err) {
        Logger.warn(`Failed to analyze function complexity: ${err}`);
      }
    }

    return results;
  }

  /**
   * Analyze a single function for complexity.
   */
  private analyzeFunctionComplexity(func: ts_morph.FunctionDeclaration | ts_morph.ArrowFunction): {
    cyclomatic: number;
    cognitive: number;
    nestingDepth: number;
  } {
    let cyclomatic = 1; // Base complexity
    let cognitive = 0;
    let maxNesting = 0;
    let currentNesting = 0;

    const visitNode = (node: ts_morph.Node, nesting: number) => {
      currentNesting = Math.max(currentNesting, nesting);
      maxNesting = Math.max(maxNesting, nesting);

      // Cyclomatic complexity: +1 for each decision point
      if (ts_morph.Node.isIfStatement(node) ||
          ts_morph.Node.isConditionalExpression(node) ||
          ts_morph.Node.isCaseClause(node)) {
        cyclomatic++;
        cognitive += nesting + 1; // Cognitive cost increases with nesting
      }

      if (ts_morph.Node.isWhileStatement(node) ||
          ts_morph.Node.isDoStatement(node) ||
          ts_morph.Node.isForStatement(node) ||
          ts_morph.Node.isForInStatement(node) ||
          ts_morph.Node.isForOfStatement(node)) {
        cyclomatic++;
        cognitive += (nesting + 1) * 2; // Loops are harder to reason about
      }

      if (ts_morph.Node.isCatchClause(node)) {
        cyclomatic++;
        cognitive += nesting + 1;
      }

      if (ts_morph.Node.isSwitchStatement(node)) {
        cognitive += nesting;
      }

      // Recursion: +1.5 complexity
      const isRecursive = this.isRecursiveCall(node, func);
      if (isRecursive) {
        cyclomatic += 1.5;
        cognitive += 2;
      }

      // Nested ternary operators add complexity
      if (ts_morph.Node.isConditionalExpression(node)) {
        cognitive += nesting * 2;
      }

      // Increase nesting for compound statements
      let nextNesting = nesting;
      if (ts_morph.Node.isBlock(node) ||
          ts_morph.Node.isIfStatement(node) ||
          ts_morph.Node.isWhileStatement(node) ||
          ts_morph.Node.isDoStatement(node) ||
          ts_morph.Node.isForStatement(node) ||
          ts_morph.Node.isTryStatement(node)) {
        nextNesting = nesting + 1;
      }

      node.forEachChild(child => visitNode(child, nextNesting));
    };

    // Start analysis from function body
    const body = (func as any).getBody?.();
    if (body) {
      visitNode(body, 1);
    }

    return {
      cyclomatic: Math.round(cyclomatic * 10) / 10,
      cognitive: cognitive,
      nestingDepth: maxNesting
    };
  }

  /**
   * Check if a node is a recursive call.
   */
  private isRecursiveCall(node: ts_morph.Node, parentFunc: ts_morph.FunctionDeclaration | ts_morph.ArrowFunction): boolean {
    if (!ts_morph.Node.isCallExpression(node)) {
      return false;
    }

    const funcName = this.getFunctionName(parentFunc);
    const callName = (node as any).getExpression()?.getText?.();

    return funcName === callName;
  }

  /**
   * Get function name.
   */
  private getFunctionName(func: ts_morph.FunctionDeclaration | ts_morph.ArrowFunction): string {
    if (ts_morph.Node.isFunctionDeclaration(func)) {
      return func.getName() || 'anonymous';
    }
    // Arrow functions in variable declarations
    const parent = func.getParent();
    if (ts_morph.Node.isVariableDeclaration(parent)) {
      return parent.getName();
    }
    return 'anonymous';
  }

  /**
   * Count lines of code (excluding comments and empty lines).
   */
  private countLinesOfCode(sourceFile: ts_morph.SourceFile): number {
    const fullText = sourceFile.getFullText();
    const lines = fullText.split('\n');
    let count = 0;

    for (let line of lines) {
      line = line.trim();
      // Skip empty lines and comments
      if (line.length > 0 && !line.startsWith('//') && !line.startsWith('/*') && !line.startsWith('*')) {
        count++;
      }
    }

    return count;
  }

  /**
   * Get complexity severity for metrics.
   */
  static getComplexitySeverity(metrics: ComplexityMetrics): 'low' | 'medium' | 'high' | 'critical' {
    const cc = metrics.cyclomaticComplexity;
    const cognitive = metrics.cognitiveComplexity;

    if (cc > 15 || cognitive > 50) return 'critical';
    if (cc > 10 || cognitive > 30) return 'high';
    if (cc > 5 || cognitive > 15) return 'medium';
    return 'low';
  }
}
