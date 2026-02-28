import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Detect SQL injection vulnerabilities from unsanitized queries.
 * Severity: critical
 */
export class SQLInjectionRiskRule implements Rule {
  id = 'sqlInjectionRisk';
  name = 'SQL Injection Risk';
  category = 'security' as const;
  defaultSeverity = 'critical' as const;
  description = 'Detect potential SQL injection from unparameterized queries';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile, fileContent } = context;

    const sqlPatterns = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'DROP', 'CREATE'];
    const unsafePatterns = [
      /query\s*\(\s*[`"'].*\$\{.*\}.*[`"']/,
      /sql\s*\(\s*[`"'].*\+.*[`"']/,
      /db\..*\(\s*[`"'].*\$\{.*\}.*[`"']/
    ];

    const lines = fileContent.split('\n');
    for (let lineNum = 0; lineNum < lines.length; lineNum++) {
      const line = lines[lineNum];

      for (const pattern of unsafePatterns) {
        if (pattern.test(line)) {
          for (const sql of sqlPatterns) {
            if (line.includes(sql)) {
              const column = line.indexOf(sql);
              issues.push({
                ruleId: this.id,
                message: `Potential SQL injection: Unsanitized query string with interpolation`,
                severity: 'critical',
                line: lineNum + 1,
                column,
                endLine: lineNum + 1,
                endColumn: column + sql.length,
                suggestion: `Use parameterized queries: query(sqlString, [params])`
              });
              break;
            }
          }
        }
      }
    }

    return issues;
  }
}
