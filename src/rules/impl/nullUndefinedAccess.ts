import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect member access (a.b, a.b.c) where the left side may be null | undefined.
 * Severity: critical
 */
export class NullUndefinedAccessRule implements Rule {
  id = 'nullUndefinedAccess';
  name = 'Null/Undefined Access';
  category = 'reliability' as const;
  defaultSeverity = 'critical' as const;
  description = 'Detect member access on potentially null or undefined values';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile, typeChecker } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isPropertyAccessExpression(node)) {
        const expression = node.getExpression();
        
        // Check the type of the left side (expression)
        try {
          const type = typeChecker.getTypeAtLocation(expression);
          
          // Check if type includes null or undefined
          if (this.typeIsNullableOrUndefinable(type)) {
            const startPos = expression.getStart();
            const endPos = expression.getEnd();
            const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

            issues.push({
              ruleId: this.id,
              message: `Potential null or undefined access on member '${node.getName()}'`,
              severity: this.defaultSeverity,
              line,
              column,
              endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
              endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
              suggestion: `Use optional chaining: ?.${node.getName()}`
            });
          }
        } catch (err) {
          // Skip if type check fails
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }

  private typeIsNullableOrUndefinable(type: ts_morph.Type): boolean {
    const typeText = type.getText().toLowerCase();
    return typeText.includes('null') || typeText.includes('undefined') || typeText.includes('void');
  }
}

