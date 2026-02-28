import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect unhandled promise rejections and missing .catch() clauses.
 * Severity: critical
 */
export class PromiseHandlingRule implements Rule {
  id = 'promiseHandling';
  name = 'Promise Handling';
  category = 'reliability' as const;
  defaultSeverity = 'critical' as const;
  description = 'Detect unhandled promise rejections and missing error handlers';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    const visitNode = (node: ts_morph.Node) => {
      // Check for .then() without .catch()
      if (ts_morph.Node.isCallExpression(node)) {
        const expr = node.getExpression();
        if (ts_morph.Node.isPropertyAccessExpression(expr)) {
          const prop = expr.getName();
          if (prop === 'then') {
            // Check if followed by .catch()
            const parent = node.getParent();
            let hasCatch = false;

            if (ts_morph.Node.isPropertyAccessExpression(parent)) {
              const parentProp = parent.getName();
              if (parentProp === 'catch' || parentProp === 'finally') {
                hasCatch = true;
              }
            }

            if (!hasCatch) {
              const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
              issues.push({
                ruleId: this.id,
                message: 'Promise .then() without .catch() handler - unhandled rejection possible',
                severity: 'critical',
                line,
                column,
                endLine: line,
                endColumn: column + 4,
                suggestion: 'Add .catch() or .finally() handler'
              });
            }
          }
        }
      }

      // Check for await without try/catch
      if (ts_morph.Node.isAwaitExpression(node)) {
        let inTryCatch = false;
        let current: ts_morph.Node | undefined = node.getParent();

        while (current !== undefined) {
          if (ts_morph.Node.isTryStatement(current)) {
            inTryCatch = true;
            break;
          }
          current = current.getParent();
        }

        if (!inTryCatch) {
          const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
          issues.push({
            ruleId: this.id,
            message: 'await without try/catch - promise rejection not handled',
            severity: 'high',
            line,
            column,
            endLine: line,
            endColumn: column + 5,
            suggestion: 'Wrap await in try/catch block'
          });
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }
}
