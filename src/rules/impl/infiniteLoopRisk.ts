import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect WhileStatement with literal "true" condition.
 * Scans loop body for any BreakStatement or ReturnStatement.
 * If NONE found → flag as infinite loop.
 * If break/return exists → do NOT flag (avoids false positive).
 * Severity: medium
 */
export class InfiniteLoopRiskRule implements Rule {
  id = 'infiniteLoopRisk';
  name = 'Infinite Loop Risk';
  category = 'reliability' as const;
  defaultSeverity = 'medium' as const;
  description = 'Detect potential infinite loops with no exit conditions';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isWhileStatement(node)) {
        const whileStmt = node as ts_morph.WhileStatement;
        const condition = whileStmt.getExpression();

        // Check if condition is literal "true"
        const conditionText = condition.getText().toLowerCase().trim();

        if (conditionText === 'true') {
          // Check if there's a break or return in the loop body
          const statement = whileStmt.getStatement();
          const hasExit = this.hasExitStatement(statement);

          if (!hasExit) {
            const startPos = node.getStart();
            const endPos = node.getEnd();
            const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

            issues.push({
              ruleId: this.id,
              message: 'Potential infinite loop: while(true) with no break or return statement',
              severity: this.defaultSeverity,
              line,
              column,
              endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
              endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
              suggestion: 'Add a break or return statement inside the loop, or use a proper loop condition'
            });
          }
        }
      }

      // Also check for loops with conditions that don't change
      if (ts_morph.Node.isForStatement(node)) {
        // Similar checks could be added for for loops
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }

  private hasExitStatement(node: ts_morph.Node): boolean {
    let found = false;

    const visit = (n: ts_morph.Node) => {
      if (found) {
        return;
      }

      if (ts_morph.Node.isBreakStatement(n) || ts_morph.Node.isReturnStatement(n)) {
        found = true;
        return;
      }

      // Don't descend into nested functions/loops other than the while body
      if (ts_morph.Node.isFunctionDeclaration(n) ||
          ts_morph.Node.isArrowFunction(n) ||
          ts_morph.Node.isFunctionExpression(n)) {
        return;  // Don't look inside nested functions
      }

      n.forEachChild(child => visit(child));
    };

    visit(node);
    return found;
  }
}

