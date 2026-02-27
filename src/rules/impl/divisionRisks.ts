import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect BinaryExpression with "/" operator where right operand might be 0, null, or undefined.
 * Severity: high
 */
export class DivisionRisksRule implements Rule {
  id = 'divisionRisks';
  name = 'Division Risks';
  category = 'reliability' as const;
  defaultSeverity = 'high' as const;
  description = 'Detect division operations where divisor may be zero';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile, typeChecker } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isBinaryExpression(node)) {
        if (node.getOperatorToken().getKind() === ts_morph.SyntaxKind.SlashToken) {
          const right = node.getRight();

          try {
            const type = typeChecker.getTypeAtLocation(right);
            const typeText = type.getText().toLowerCase();

            // Check for literals that are definitely 0, or types that include null/undefined
            const isLiteral = ts_morph.Node.isNumericLiteral(right);
            const literalValue = isLiteral ? (right as ts_morph.NumericLiteral).getLiteralValue() : null;

            if (literalValue === 0 ||
                typeText.includes('0') ||
                typeText.includes('null') ||
                typeText.includes('undefined')) {

              const startPos = node.getStart();
              const endPos = node.getEnd();
              const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

              issues.push({
                ruleId: this.id,
                message: 'Potential division by zero or undefined divisor',
                severity: this.defaultSeverity,
                line,
                column,
                endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                suggestion: 'Add a check to ensure divisor is not zero before division'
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

