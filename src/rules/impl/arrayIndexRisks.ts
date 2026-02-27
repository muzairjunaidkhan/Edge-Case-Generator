import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect ElementAccessExpression (arr[i]) where array type is confirmed
 * but no prior .length check exists in the same scope block.
 * Severity: medium
 */
export class ArrayIndexRisksRule implements Rule {
  id = 'arrayIndexRisks';
  name = 'Array Index Risks';
  category = 'reliability' as const;
  defaultSeverity = 'medium' as const;
  description = 'Detect array access without prior bounds checking';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile, typeChecker } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isElementAccessExpression(node)) {
        const expression = node.getExpression();

        try {
          const type = typeChecker.getTypeAtLocation(expression);
          const typeText = type.getText().toLowerCase();

          // Check if it's definitely an array type
          if (typeText.includes('array') || typeText.includes('[]')) {
            // Check if there's a .length access in the scope
            const parentStatement = this.findParentStatement(node);
            const hasLengthCheck = this.hasLengthCheckInScope(parentStatement, expression.getFullText());

            if (!hasLengthCheck) {
              const startPos = node.getStart();
              const endPos = node.getEnd();
              const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

              issues.push({
                ruleId: this.id,
                message: `Array access without prior length check`,
                severity: this.defaultSeverity,
                line,
                column,
                endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                suggestion: `Add a length check before accessing this array index`
              });
            }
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

  private findParentStatement(node: ts_morph.Node): ts_morph.Node {
    let current = node;
    while (current) {
      const parent = current.getParent();
      if (!parent || ts_morph.Node.isSourceFile(parent)) {
        break;
      }
      if (ts_morph.Node.isStatement(parent)) {
        return parent;
      }
      current = parent;
    }
    return node;
  }

  private hasLengthCheckInScope(scopeNode: ts_morph.Node, arrayVarName: string): boolean {
    const fullText = scopeNode.getFullText();
    return fullText.includes('.length') && fullText.includes(arrayVarName);
  }
}

