import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect dangerous function calls:
 *  - eval()
 *  - new Function()
 *  - setTimeout/setInterval with string argument
 *  - innerHTML direct assignment
 *  - document.write()
 * Severity: critical (eval/Function), high (innerHTML)
 */
export class DangerousFunctionsRule implements Rule {
  id = 'dangerousFunctions';
  name = 'Dangerous Functions';
  category = 'security' as const;
  defaultSeverity = 'critical' as const;
  description = 'Detect use of dangerous functions and patterns';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    const visitNode = (node: ts_morph.Node) => {
      // Detect eval() calls
      if (ts_morph.Node.isCallExpression(node)) {
        const expr = node.getExpression();
        
        if (ts_morph.Node.isIdentifier(expr)) {
          const name = expr.getText();

          if (name === 'eval') {
            const startPos = node.getStart();
            const endPos = node.getEnd();
            const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

            issues.push({
              ruleId: this.id,
              message: 'Use of eval() is a critical security risk',
              severity: 'critical',
              line,
              column,
              endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
              endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
              suggestion: 'Avoid eval(). Use JSON.parse() or alternative APIs.'
            });
          }

          // Detect setTimeout/setInterval with string argument
          if (name === 'setTimeout' || name === 'setInterval') {
            const args = (node as ts_morph.CallExpression).getArguments();
            if (args.length > 0) {
              const firstArg = args[0];
              if (ts_morph.Node.isStringLiteral(firstArg)) {
                const startPos = node.getStart();
                const endPos = node.getEnd();
                const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

                issues.push({
                  ruleId: this.id,
                  message: `${name}() with string argument is a security risk`,
                  severity: 'high',
                  line,
                  column,
                  endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                  endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                  suggestion: `Pass a function reference instead: ${name}(() => { ... })`
                });
              }
            }
          }

          // Detect document.write()
          if (name === 'document') {
            const parent = node.getParent();
            if (ts_morph.Node.isPropertyAccessExpression(parent)) {
              const prop = (parent as ts_morph.PropertyAccessExpression).getName();
              if (prop === 'write') {
                const grandparent = parent.getParent();
                if (ts_morph.Node.isCallExpression(grandparent)) {
                  const startPos = grandparent.getStart();
                  const endPos = grandparent.getEnd();
                  const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

                  issues.push({
                    ruleId: this.id,
                    message: 'document.write() can cause DOM issues',
                    severity: 'high',
                    line,
                    column,
                    endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                    endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                    suggestion: 'Use DOM methods like appendChild() or textContent instead'
                  });
                }
              }
            }
          }
        }

        // Detect new Function()
        if (ts_morph.Node.isNewExpression(node)) {
          const expr2 = (node as ts_morph.NewExpression).getExpression();
          if (ts_morph.Node.isIdentifier(expr2) && expr2.getText() === 'Function') {
            const startPos = node.getStart();
            const endPos = node.getEnd();
            const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

            issues.push({
              ruleId: this.id,
              message: 'Use of new Function() is a critical security risk',
              severity: 'critical',
              line,
              column,
              endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
              endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
              suggestion: 'Avoid new Function(). Consider alternative approaches.'
            });
          }
        }
      }

      // Detect innerHTML assignment
      if (ts_morph.Node.isBinaryExpression(node)) {
        const binExpr = node as ts_morph.BinaryExpression;
        if (binExpr.getOperatorToken().getKind() === ts_morph.SyntaxKind.EqualsToken) {
          const left = binExpr.getLeft();
          
          if (ts_morph.Node.isPropertyAccessExpression(left)) {
            const propName = (left as ts_morph.PropertyAccessExpression).getName();
            if (propName === 'innerHTML') {
              const startPos = node.getStart();
              const endPos = node.getEnd();
              const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

              issues.push({
                ruleId: this.id,
                message: 'Direct innerHTML assignment can introduce XSS vulnerabilities',
                severity: 'high',
                line,
                column,
                endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                suggestion: 'Use textContent or sanitize content before using innerHTML'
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

