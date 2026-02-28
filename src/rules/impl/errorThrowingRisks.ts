import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect throwing non-Error objects, which can cause runtime issues.
 * Severity: high
 */
export class ErrorThrowingRisksRule implements Rule {
  id = 'errorThrowingRisks';
  name = 'Error Throwing Risks';
  category = 'reliability' as const;
  defaultSeverity = 'high' as const;
  description = 'Detect throwing non-Error objects or strings';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isThrowStatement(node)) {
        const expr = (node as any).getExpression();
        if (expr) {
          const text = expr.getText();
          const isError = text.includes('Error') || text.includes('new ');

          if (!isError && (text.startsWith('"') || text.startsWith("'") || text.startsWith('`'))) {
            const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
            issues.push({
              ruleId: this.id,
              message: `Throwing string instead of Error object: ${text}`,
              severity: 'high',
              line,
              column,
              endLine: line,
              endColumn: column + 5,
              suggestion: `Use 'throw new Error(${text})'`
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
