import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue, ReactRuleContext } from '../../types';

/**
 * Detect React hooks misuse including missing dependencies and out-of-order calls.
 * Severity: critical
 */
export class ReactHooksMisuseRule implements Rule {
  id = 'reactHooksMisuse';
  name = 'React Hooks Misuse';
  category = 'react' as const;
  defaultSeverity = 'critical' as const;
  description = 'Detect React hooks called in wrong order or with missing dependencies';
  supportsAutofix = false;

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile } = context;

    // Only analyze React files
    const hasReactImport = sourceFile.getImportDeclarations().some(imp => {
      const mod = imp.getModuleSpecifierValue();
      return mod === 'react' || mod === 'React';
    });

    if (!hasReactImport) {
      return issues;
    }

    const visitNode = (node: ts_morph.Node) => {
      // Detect hook calls
      if (ts_morph.Node.isCallExpression(node)) {
        const expr = node.getExpression();
        if (ts_morph.Node.isIdentifier(expr)) {
          const hookName = expr.getText();

          if (this.isHook(hookName)) {
            // Check if hook is conditional
            let isConditional = false;
            let current = node.getParent();

            while (current && !ts_morph.Node.isFunctionDeclaration(current)) {
              if (ts_morph.Node.isIfStatement(current) || ts_morph.Node.isConditionalExpression(current)) {
                isConditional = true;
                break;
              }
              current = current.getParent();
            }

            if (isConditional) {
              const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
              issues.push({
                ruleId: this.id,
                message: `React hook '${hookName}' called conditionally - hooks must always be called in the same order`,
                severity: 'critical',
                line,
                column,
                endLine: line,
                endColumn: column + hookName.length,
                suggestion: `Move hook call outside of conditional block`
              });
            }

            // Check for missing dependencies in useEffect/useCallback/useMemo
            if (['useEffect', 'useCallback', 'useMemo'].includes(hookName)) {
              const args = node.getArguments();
              if (args.length < 2) {
                const { line, column } = sourceFile.getLineAndColumnAtPos(node.getStart());
                issues.push({
                  ruleId: this.id,
                  message: `${hookName}() missing dependency array - will run on every render`,
                  severity: 'high',
                  line,
                  column,
                  endLine: line,
                  endColumn: column + hookName.length,
                  suggestion: `Add dependency array as second argument: ${hookName}(fn, [deps])`
                });
              }
            }
          }
        }
      }

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }

  private isHook(name: string): boolean {
    return name.startsWith('use') && name.length > 3 && name[3] === name[3].toUpperCase();
  }
}
