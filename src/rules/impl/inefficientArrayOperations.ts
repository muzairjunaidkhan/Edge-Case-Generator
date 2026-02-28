import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect inefficient array operations and method chains.
 * Severity: medium
 */
export class InefficientArrayOperationsRule implements Rule {
  id = 'inefficientArrayOperations';
  name = 'Inefficient Array Operations';
  category = 'performance' as const;
  defaultSeverity = 'medium' as const;
  description = 'Detect inefficient array methods and patterns';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isCallExpression(node)) {
        const expr = node.getExpression();
        if (ts_morph.Node.isPropertyAccessExpression(expr)) {
          const method = expr.getName();

          // Detect .map().filter() chain (should use filter first)
          if (method === 'filter') {
            const obj = expr.getExpression();
            if (ts_morph.Node.isCallExpression(obj)) {
              const objExpr = obj.getExpression();
              if (ts_morph.Node.isPropertyAccessExpression(objExpr) && objExpr.getName() === 'map') {
                const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
                issues.push({
                  ruleId: this.id,
                  message: '.map().filter() chain - reorder to .filter().map() for efficiency',
                  severity: 'medium',
                  line,
                  column,
                  endLine: line,
                  endColumn: column + 6,
                  suggestion: 'Use .filter().map() instead for better performance'
                });
              }
            }
          }

          // Detect .find(...) in loop (use index-based access instead)
          if (method === 'find') {
            let inLoop = false;
            let current = node.getParent();
            while (current) {
              if (ts_morph.Node.isForStatement(current) || ts_morph.Node.isWhileStatement(current)) {
                inLoop = true;
                break;
              }
              current = current.getParent();
            }

            if (inLoop) {
              const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
              issues.push({
                ruleId: this.id,
                message: '.find() in loop - consider Map/Set for O(1) lookup',
                severity: 'high',
                line,
                column,
                endLine: line,
                endColumn: column + 4,
                suggestion: 'Use Map or Set for efficient lookups inside loops'
              });
            }
          }
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }
}
