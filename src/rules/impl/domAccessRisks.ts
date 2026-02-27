import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect DOM access patterns that may fail without null checks.
 * ONLY runs when isBrowserContext === true.
 * Detects: document.querySelector(...).X or getElementById(...).X without null checks.
 * Severity: high
 */
export class DomAccessRisksRule implements Rule {
  id = 'domAccessRisks';
  name = 'DOM Access Risks';
  category = 'reliability' as const;
  defaultSeverity = 'high' as const;
  description = 'Detect unsafe DOM access without null checks';

  analyze(context: RuleContext): Issue[] {
    if (!context.isBrowserContext) {
      return [];  // Skip this rule if not in browser context
    }

    const issues: Issue[] = [];
    const { sourceFile, typeChecker } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isPropertyAccessExpression(node)) {
        const expr = (node as ts_morph.PropertyAccessExpression).getExpression();

        // Check if this is a call to querySelector or getElementById
        if (ts_morph.Node.isCallExpression(expr)) {
          const callExpr = expr as ts_morph.CallExpression;
          const callMethod = callExpr.getExpression();

          if (ts_morph.Node.isPropertyAccessExpression(callMethod)) {
            const methodName = (callMethod as ts_morph.PropertyAccessExpression).getName();

            if (methodName === 'querySelector' || methodName === 'getElementById' ||
                methodName === 'querySelectorAll') {
              
              // querySelector/getElementById returns Element | null
              // Check if this property access has a null guard
              if (!this.hasNullGuard(node)) {
                const startPos = node.getStart();
                const endPos = node.getEnd();
                const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

                issues.push({
                  ruleId: this.id,
                  message: `Unsafe DOM access: ${methodName}() can return null`,
                  severity: this.defaultSeverity,
                  line,
                  column,
                  endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                  endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                  suggestion: `Check for null before accessing: if (element) { element.property }`
                });
              }
            }
          }
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }

  private hasNullGuard(node: ts_morph.Node): boolean {
    // Check if there's an if statement or optional chaining guard
    let current = node;

    // Walk up to find if this is in an if condition or has optional chaining
    while (current) {
      const parent = current.getParent();
      if (!parent) {
        break;
      }

      // Check for optional chaining
      if (ts_morph.Node.isPropertyAccessExpression(parent)) {
        const p = parent as ts_morph.PropertyAccessExpression;
        if ((p as any).getQuestionDotToken && (p as any).getQuestionDotToken()) {
          return true;
        }
      }

      // Check if inside an if condition that checks null/undefined
      if (ts_morph.Node.isIfStatement(parent)) {
        const ifStmt = parent as any;
        try {
          const condition = ifStmt.getCondition ? ifStmt.getCondition() : null;
          if (condition) {
            const nodeText = current.getFullText().trim();

            // Simple heuristic: if the condition contains the variable name, assume guarded
            if (condition.getFullText().includes(nodeText) ||
                condition.getFullText().includes('null')) {
              return true;
            }
          }
        } catch (err) {
          // Skip if condition access fails
        }
      }

      current = parent;
    }

    return false;
  }
}

