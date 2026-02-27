import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect assignment to property of object (a.b = value) where TypeChecker
 * shows the object may be undefined or null.
 * Severity: high
 */
export class MutationRisksRule implements Rule {
  id = 'mutationRisks';
  name = 'Mutation Risks';
  category = 'reliability' as const;
  defaultSeverity = 'high' as const;
  description = 'Detect mutation of potentially null or undefined objects';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile, typeChecker } = context;

    const visitNode = (node: ts_morph.Node) => {
      // Find all assignments
      if (ts_morph.Node.isBinaryExpression(node)) {
        const binExpr = node as ts_morph.BinaryExpression;
        if (binExpr.getOperatorToken().getKind() === ts_morph.SyntaxKind.EqualsToken) {
          const left = binExpr.getLeft();

          // Check if left side is a property access (e.g., a.b = value)
          if (ts_morph.Node.isPropertyAccessExpression(left)) {
            const propAccess = left as ts_morph.PropertyAccessExpression;
            const obj = propAccess.getExpression();

            try {
              const objType = typeChecker.getTypeAtLocation(obj);
              const typeText = objType.getText().toLowerCase();

              // Check if type includes null or undefined
              if (typeText.includes('null') || typeText.includes('undefined')) {
                const startPos = node.getStart();
                const endPos = node.getEnd();
                const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

                const propName = propAccess.getName();

                issues.push({
                  ruleId: this.id,
                  message: `Assignment to property of potentially null/undefined object: .${propName}`,
                  severity: this.defaultSeverity,
                  line,
                  column,
                  endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                  endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                  suggestion: `Add a null check before mutation: if (obj) { obj.${propName} = value }`
                });
              }
            } catch (err) {
              // Skip if type check fails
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

