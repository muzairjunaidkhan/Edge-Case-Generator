import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect unsafe method calls (.split, .map, .trim, etc) on variables
 * where TypeChecker doesn't confirm the correct base type.
 * Severity: high
 */
export class UnsafeMethodCallsRule implements Rule {
  id = 'unsafeMethodCalls';
  name = 'Unsafe Method Calls';
  category = 'reliability' as const;
  defaultSeverity = 'high' as const;
  description = 'Detect method calls on variables without type confirmation';

  private unsafeMethods = {
    split: { expectedType: 'string', methodType: 'array' },
    map: { expectedType: 'array', methodType: 'array' },
    trim: { expectedType: 'string', methodType: 'string' },
    toLowerCase: { expectedType: 'string', methodType: 'string' },
    toUpperCase: { expectedType: 'string', methodType: 'string' },
    filter: { expectedType: 'array', methodType: 'array' },
    reduce: { expectedType: 'array', methodType: 'unknown' },
    slice: { expectedType: 'string|array', methodType: 'unknown' },
    push: { expectedType: 'array', methodType: 'number' },
    pop: { expectedType: 'array', methodType: 'unknown' }
  };

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile, typeChecker } = context;

    const visitNode = (node: ts_morph.Node) => {
      if (ts_morph.Node.isCallExpression(node)) {
        const expression = node.getExpression();

        if (ts_morph.Node.isPropertyAccessExpression(expression)) {
          const methodName = expression.getName();
          const receiver = expression.getExpression();

          if (methodName in this.unsafeMethods) {
            try {
              const type = typeChecker.getTypeAtLocation(receiver);
              const typeText = type.getText().toLowerCase();

              const isStringMethod = ['split', 'trim', 'tolowercase', 'touppercase'].includes(
                methodName.toLowerCase()
              );
              const isArrayMethod = ['map', 'filter', 'reduce', 'push', 'pop'].includes(
                methodName.toLowerCase()
              );

              let shouldFlag = false;

              if (isStringMethod && !typeText.includes('string')) {
                shouldFlag = true;
              } else if (isArrayMethod && !typeText.includes('array')) {
                shouldFlag = true;
              }

              if (shouldFlag) {
                const startPos = receiver.getStart();
                const endPos = node.getEnd();
                const { line, column } = sourceFile.getLineAndColumnAtPos(startPos);

                issues.push({
                  ruleId: this.id,
                  message: `Unsafe method call: .${methodName}() called on value with non-matching type`,
                  severity: this.defaultSeverity,
                  line,
                  column,
                  endLine: sourceFile.getLineAndColumnAtPos(endPos).line,
                  endColumn: sourceFile.getLineAndColumnAtPos(endPos).column,
                  suggestion: `Verify the type before calling .${methodName}()`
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

