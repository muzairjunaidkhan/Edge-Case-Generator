import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect risky type coercion patterns that may lead to unexpected behavior.
 * Examples: truthy/falsy checks, implicit conversions
 * Severity: medium
 */
export class TypeCoercionRisksRule implements Rule {
  id = 'typeCoercionRisks';
  name = 'Type Coercion Risks';
  category = 'reliability' as const;
  defaultSeverity = 'medium' as const;
  description = 'Detect implicit type coercion that may cause unexpected behavior';
  supportsAutofix = true;

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    const visitNode = (node: ts_morph.Node) => {
      // Check truthy/falsy checks on non-booleans
      if (ts_morph.Node.isIfStatement(node)) {
        const condition = (node as any).getCondition?.();
        if (condition) {
          this.checkTruthyCheck(condition, issues, sourceFile);
        }
      }

      // Check explicit type coercions
      if (ts_morph.Node.isCallExpression(node)) {
        const expr = node.getExpression();
        const text = expr.getText();

        if (['String', 'Number', 'Boolean'].includes(text)) {
          const args = node.getArguments();
          if (args.length > 0) {
            const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
            issues.push({
              ruleId: this.id,
              message: `Implicit type coercion via ${text}() - consider using template string or explicit conversion`,
              severity: 'medium',
              line,
              column,
              endLine: line,
              endColumn: column + text.length,
              suggestion: `Use 'String(...)' explicitly or '${args[0].getText()}.toString()'`
            });
          }
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }

  private checkTruthyCheck(node: ts_morph.Node, issues: Issue[], sourceFile: ts_morph.SourceFile): void {
    const text = node.getText();
    // Detect bare variable checks without explicit boolean comparison
    if (ts_morph.Node.isIdentifier(node)) {
      const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
      issues.push({
        ruleId: this.id,
        message: `Truthy/falsy check on '${text}' - consider explicit comparison`,
        severity: 'low',
        line,
        column,
        endLine: line,
        endColumn: column + text.length,
        suggestion: `Use '${text} !== null && ${text} !== undefined'`
      });
    }
  }
}
