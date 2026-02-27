import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect PropertyAccessExpression chains 3+ levels deep without optional chaining (?.)
 * or null guards. Uses TypeChecker to confirm intermediate nodes may be undefined.
 * Severity: high
 */
export class ObjectPropertyRisksRule implements Rule {
  id = 'objectPropertyRisks';
  name = 'Object Property Risks';
  category = 'reliability' as const;
  defaultSeverity = 'high' as const;
  description = 'Detect unsafe deep object property access without optional chaining';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile, typeChecker } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isPropertyAccessExpression(node)) {
        // Count the depth of property chain
        let depth = 1;
        let current: ts_morph.Node = node;

        while (current && ts_morph.Node.isPropertyAccessExpression(current)) {
          depth++;
          const nextExpr = (current as ts_morph.PropertyAccessExpression).getExpression();
          
          if (!ts_morph.Node.isPropertyAccessExpression(nextExpr)) {
            break;
          }

          current = nextExpr;

          // Check if there's optional chaining
          if ((current as any).getQuestionDotToken && (current as any).getQuestionDotToken()) {
            return;  // Has optional chaining, skip
          }
        }

        // If depth >= 3 and no optional chaining, flag it
        if (depth >= 3) {
          try {
            const expr = (node as ts_morph.PropertyAccessExpression).getExpression();
            const type = typeChecker.getTypeAtLocation(expr);
            const typeText = type.getText().toLowerCase();

            if (typeText.includes('undefined') || typeText.includes('null')) {
              const startPos = node.getStart();
              const endPos = node.getEnd();
              const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

              issues.push({
                ruleId: this.id,
                message: `Deep property access (${depth} levels) without optional chaining`,
                severity: this.defaultSeverity,
                line,
                column,
                endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                suggestion: `Use optional chaining (?.) to safely navigate: a?.b?.c?.d`
              });
            }
          } catch (err) {
            // Skip if type check fails
          }
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }
}

