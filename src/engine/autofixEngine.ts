import * as ts_morph from 'ts-morph';
import { Logger } from '../utils/logger';
import { Issue, AutofixInfo } from '../types';

/**
 * Engine for applying automatic fixes to detected issues.
 * Categorizes fixes as safe, risky, or manual based on side effects.
 */
export class AutofixEngine {
  /**
   * Generate autofix for an issue based on rule type.
   */
  generateAutofix(issue: Issue, sourceFile: ts_morph.SourceFile, context?: any): AutofixInfo | null {
    try {
      switch (issue.ruleId) {
        // Safe fixes - no observable side effects
        case 'nullUndefinedAccess':
          return this.fixNullUndefinedAccess(issue, sourceFile);
        case 'unsafeMethodCalls':
          return this.fixUnsafeMethodCalls(issue, sourceFile);
        case 'objectPropertyRisks':
          return this.fixObjectPropertyRisks(issue, sourceFile);
        case 'divisionRisks':
          return this.fixDivisionRisks(issue, sourceFile);

        // Risky fixes - may have side effects, needs review
        case 'mutationRisks':
          return this.fixMutationRisks(issue, sourceFile);
        case 'asyncMisuse':
          return this.fixAsyncMisuse(issue, sourceFile);

        // Manual fixes - requires user input
        case 'dangerousFunctions':
          return this.fixDangerousFunctions(issue, sourceFile);
        case 'domAccessRisks':
          return this.fixDomAccessRisks(issue, sourceFile);
        case 'infiniteLoopRisk':
          return this.fixInfiniteLoopRisk(issue, sourceFile);

        default:
          return null;
      }
    } catch (err) {
      Logger.warn(`Failed to generate autofix for ${issue.ruleId}: ${err}`);
      return null;
    }
  }

  /**
   * Fix null/undefined access by suggesting optional chaining.
   */
  private fixNullUndefinedAccess(issue: Issue, sourceFile: ts_morph.SourceFile): AutofixInfo | null {
    try {
      const node = this.getNodeAtPosition(sourceFile, issue.line - 1, issue.column);
      if (!node) return null;

      // Find the property access expression
      const propAccess = this.findParent(node, (n) => ts_morph.Node.isPropertyAccessExpression(n));
      
      if (!propAccess || !ts_morph.Node.isPropertyAccessExpression(propAccess)) {
        return null;
      }

      const expr = propAccess.getExpression();
      const prop = propAccess.getName();
      const newText = `?.${prop}`;

      return {
        title: 'Use optional chaining (?.)',
        description: `Change ${expr.getText()}.${prop} to ${expr.getText()}?.${prop}`,
        newText,
        startPos: expr.getEnd(),
        endPos: expr.getEnd() + 1,
        kind: 'safe'
      };
    } catch {
      return null;
    }
  }

  /**
   * Fix unsafe method calls with guard checks.
   */
  private fixUnsafeMethodCalls(issue: Issue, sourceFile: ts_morph.SourceFile): AutofixInfo | null {
    // This is risky - suggest checking typeof or existence
    return {
      title: 'Add existence check',
      description: 'Add check to verify method exists before calling',
      newText: 'if (obj && typeof obj.method === "function")',
      startPos: issue.column - 1,
      endPos: issue.column,
      kind: 'risky'
    };
  }

  /**
   * Fix object property access with optional chaining.
   */
  private fixObjectPropertyRisks(issue: Issue, sourceFile: ts_morph.SourceFile): AutofixInfo | null {
    // Similar to null/undefined access
    return {
      title: 'Use optional chaining for property access',
      description: 'Add ?. operator to safely access property',
      newText: '?.',
      startPos: issue.column - 1,
      endPos: issue.column,
      kind: 'safe'
    };
  }

  /**
   * Fix division by zero with guard check.
   */
  private fixDivisionRisks(issue: Issue, sourceFile: ts_morph.SourceFile): AutofixInfo | null {
    return {
      title: 'Add division guard',
      description: 'Check divisor is not zero before division',
      newText: 'if (divisor !== 0)',
      startPos: issue.column - 1,
      endPos: issue.column,
      kind: 'safe'
    };
  }

  /**
   * Fix mutation risks by creating defensive copies.
   */
  private fixMutationRisks(issue: Issue, sourceFile: ts_morph.SourceFile): AutofixInfo | null {
    return {
      title: 'Create defensive copy',
      description: 'Clone the data before mutation to prevent side effects',
      newText: '{...obj}',
      startPos: issue.column - 1,
      endPos: issue.column,
      kind: 'risky'  // Risky because it may not preserve all behavior
    };
  }

  /**
   * Fix async/await violations.
   */
  private fixAsyncMisuse(issue: Issue, sourceFile: ts_morph.SourceFile): AutofixInfo | null {
    return {
      title: 'Fix async/await usage',
      description: 'Correct async/await pattern to avoid common pitfalls',
      newText: 'await',
      startPos: issue.column - 1,
      endPos: issue.column,
      kind: 'risky'  // Can change behavior
    };
  }

  /**
   * Fix dangerous functions - requires manual review.
   */
  private fixDangerousFunctions(issue: Issue, sourceFile: ts_morph.SourceFile): AutofixInfo | null {
    return {
      title: 'Remove dangerous function usage',
      description: 'This dangerous function must be removed or replaced manually',
      newText: '// NOTE: Dangerous function removed - implement safe alternative',
      startPos: issue.column - 1,
      endPos: issue.column + 10,
      kind: 'manual'  // Requires human decision
    };
  }

  /**
   * Fix DOM access risks.
   */
  private fixDomAccessRisks(issue: Issue, sourceFile: ts_morph.SourceFile): AutofixInfo | null {
    return {
      title: 'Add null check for DOM access',
      description: 'Check element exists before accessing',
      newText: 'if (element)',
      startPos: issue.column - 1,
      endPos: issue.column,
      kind: 'manual'  // Needs context-specific fix
    };
  }

  /**
   * Fix infinite loop risks - requires manual intervention.
   */
  private fixInfiniteLoopRisk(issue: Issue, sourceFile: ts_morph.SourceFile): AutofixInfo | null {
    return {
      title: 'Review loop condition',
      description: 'This loop may be infinite - manually review condition',
      newText: '// TODO: Review loop condition',
      startPos: issue.column - 1,
      endPos: issue.column,
      kind: 'manual'
    };
  }

  /**
   * Apply an autofix to a source file.
   */
  applyFix(sourceFile: ts_morph.SourceFile, autofix: AutofixInfo): boolean {
    try {
      const fullText = sourceFile.getFullText();
      const newText = fullText.substring(0, autofix.startPos) +
                      autofix.newText +
                      fullText.substring(autofix.endPos);

      sourceFile.replaceWithText(newText);
      Logger.info(`Applied autofix: ${autofix.title}`);
      return true;
    } catch (err) {
      Logger.warn(`Failed to apply autofix: ${err}`);
      return false;
    }
  }

  /**
   * Get the AST node at a specific position.
   */
  private getNodeAtPosition(sourceFile: ts_morph.SourceFile, line: number, column: number): ts_morph.Node | null {
    try {
      // Convert line/column to position in string
      const lines = sourceFile.getFullText().split('\n');
      let pos = 0;
      for (let i = 0; i < line && i < lines.length; i++) {
        pos += lines[i].length + 1; // +1 for newline
      }
      pos += column;

      const node = sourceFile.getDescendantAtPos(pos);
      return node || null;
    } catch {
      return null;
    }
  }

  /**
   * Safe recursive traversal that handles undefined parent.
   */
  private findParent(node: ts_morph.Node | undefined, predicate: (n: ts_morph.Node) => boolean): ts_morph.Node | null {
    let current = node;
    while (current) {
      if (predicate(current)) {
        return current;
      }
      current = current.getParent();
    }
    return null;
  }
}
