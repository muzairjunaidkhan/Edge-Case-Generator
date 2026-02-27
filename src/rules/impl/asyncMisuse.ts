import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect async function patterns:
 *  (a) async functions with awaited calls not in try/catch
 *  (b) floating promises (.then() without .catch())
 *  (c) await without try/catch
 * Severity: medium
 */
export class AsyncMisuseRule implements Rule {
  id = 'asyncMisuse';
  name = 'Async Misuse';
  category = 'reliability' as const;
  defaultSeverity = 'medium' as const;
  description = 'Detect improper async/await patterns and unhandled promises';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    const visitNode = (node: ts_morph.Node) => {
      // Detect async functions with unguarded await
      if (ts_morph.Node.isFunctionDeclaration(node) ||
          ts_morph.Node.isArrowFunction(node) ||
          ts_morph.Node.isFunctionExpression(node)) {
        
        const func = node as any;
        if (func.isAsync && func.isAsync()) {
          this.checkAsyncFunction(func, sourceFile, issues);
        }
      }

      // Detect floating promises (.then() without .catch())
      if (ts_morph.Node.isCallExpression(node)) {
        const expr = node.getExpression();
        if (ts_morph.Node.isPropertyAccessExpression(expr)) {
          const methodName = expr.getName();

          if (methodName === 'then') {
            // Check if there's a .catch() after it
            const parent = node.getParent();
            let isChainedWithCatch = false;

            if (parent && ts_morph.Node.isPropertyAccessExpression(parent)) {
              const p = parent as ts_morph.PropertyAccessExpression;
              const receiver = p.getExpression();
              
              if (receiver === node) {
                const method = p.getName();
                if (method === 'catch') {
                  isChainedWithCatch = true;
                }
              }
            }

            if (!isChainedWithCatch) {
              const startPos = node.getStart();
              const endPos = node.getEnd();
              const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

              issues.push({
                ruleId: this.id,
                message: 'Floating promise: .then() without .catch() handler',
                severity: this.defaultSeverity,
                line,
                column,
                endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                suggestion: 'Add .catch() handler or use try/catch with await'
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

  private checkAsyncFunction(funcNode: any, sourceFile: ts_morph.SourceFile, issues: Issue[]): void {
    const funcBody = funcNode.getBody ? funcNode.getBody() : null;
    if (!funcBody) {
      return;
    }

    // Find all await expressions in the function
    const findAwaits = (node: ts_morph.Node): ts_morph.AwaitExpression[] => {
      const awaits: ts_morph.AwaitExpression[] = [];

      const visit = (n: ts_morph.Node) => {
        if (ts_morph.Node.isAwaitExpression(n)) {
          awaits.push(n as ts_morph.AwaitExpression);
        }
        n.forEachChild(child => visit(child));
      };

      visit(node);
      return awaits;
    };

    const awaits = findAwaits(funcBody);

    for (const awaitExpr of awaits) {
      // Check if this await is inside a try/catch
      if (!this.isInTryCatch(awaitExpr)) {
        const startPos = awaitExpr.getStart();
        const endPos = awaitExpr.getEnd();
        const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

        issues.push({
          ruleId: this.id,
          message: 'Unguarded await: no try/catch around this awaited promise',
          severity: this.defaultSeverity,
          line,
          column,
          endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
          endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
          suggestion: 'Wrap this await in a try/catch block'
        });
      }
    }
  }

  private isInTryCatch(node: ts_morph.Node): boolean {
    let current = node;

    while (current) {
      const parent = current.getParent();
      if (!parent) {
        break;
      }

      if (ts_morph.Node.isTryStatement(parent)) {
        const tryStmt = parent as ts_morph.TryStatement;
        const tryBlock = tryStmt.getTryBlock();
        
        // Check if node is inside the try block
        let n: ts_morph.Node | undefined = node;
        while (n) {
          if (n === tryBlock) {
            return true;
          }
          n = n.getParent();
        }
      }

      current = parent;
    }

    return false;
  }
}

