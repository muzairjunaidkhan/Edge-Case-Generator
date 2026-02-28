import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect unnecessary recalculation in loops and repeated code.
 * Severity: medium
 */
export class UnnecessaryRecalculationRule implements Rule {
  id = 'unnecessaryRecalculation';
  name = 'Unnecessary Recalculation';
  category = 'performance' as const;
  defaultSeverity = 'medium' as const;
  description = 'Detect expensive calculations repeated in loops';
  supportsAutofix = false;

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isForStatement(node) || ts_morph.Node.isWhileStatement(node) || ts_morph.Node.isForOfStatement(node)) {
        const loopBody = (node as any).getBody?.();
        if (!loopBody) {
          node.forEachChild(child => visitNode(child));
          return;
        }

        // Collect method calls in loop
        const callsInLoop = new Map<string, number>();

        const countCalls = (n: ts_morph.Node) => {
          if (ts_morph.Node.isCallExpression(n)) {
            const text = n.getExpression().getText();
            callsInLoop.set(text, (callsInLoop.get(text) || 0) + 1);
          }
          n.forEachChild(child => countCalls(child));
        };

        countCalls(loopBody);

        // Flag expensive-looking calls done multiple times
        for (const [callText, count] of callsInLoop) {
          if (count > 1 && this.looksExpensive(callText)) {
            const { line, column } = sourceFile.getLineAndColumnAtPos(loopBody.getStart());
            issues.push({
              ruleId: this.id,
              message: `Expensive call '${callText}' repeated ${count} times in loop`,
              severity: 'medium',
              line,
              column,
              endLine: line,
              endColumn: column + 10,
              suggestion: `Cache result before loop: const cached = ${callText}; then reuse cached value`
            });
          }
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }

  private looksExpensive(callText: string): boolean {
    const expensivePatterns = ['getData', 'fetch', 'query', 'search', 'compute', 'calculate', 'api', 'db'];
    return expensivePatterns.some(p => callText.toLowerCase().includes(p));
  }
}
