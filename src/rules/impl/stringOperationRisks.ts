import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect unsafe string operations that may fail.
 * Severity: medium
 */
export class StringOperationRisksRule implements Rule {
  id = 'stringOperationRisks';
  name = 'String Operation Risks';
  category = 'reliability' as const;
  defaultSeverity = 'medium' as const;
  description = 'Detect unsafe string operations (substring, charAt without length check)';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isCallExpression(node)) {
        const expr = node.getExpression();
        if (ts_morph.Node.isPropertyAccessExpression(expr)) {
          const propName = expr.getName();

          if (['charAt', 'charCodeAt', 'substring', 'substr', 'slice'].includes(propName)) {
            const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
            issues.push({
              ruleId: this.id,
              message: `Unsafe string operation '${propName}' - no length check`,
              severity: 'medium',
              line,
              column,
              endLine: line,
              endColumn: column + propName.length,
              suggestion: `Check string length before calling ${propName}()`
            });
          }
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }
}
