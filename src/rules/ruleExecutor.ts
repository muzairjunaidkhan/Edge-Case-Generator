import { Rule, RuleContext, Issue } from '../types';
import { Logger } from '../utils/logger';
import { SettingsManager } from '../config/settingsManager';

/**
 * Executes rules with isolation (try/catch per rule).
 * Ensures one rule's failure doesn't stop other rules.
 */
export class RuleExecutor {
  /**
   * Execute all enabled rules and collect issues.
   * Returns issues from all rules that didn't crash.
   */
  static executeAll(rules: Rule[], context: RuleContext): Issue[] {
    const allIssues: Issue[] = [];

    for (const rule of rules) {
      // Check if rule is enabled
      if (!SettingsManager.isRuleEnabled(rule.id)) {
        Logger.info(`Skipping disabled rule: ${rule.id}`);
        continue;
      }

      try {
        const issues = rule.analyze(context);
        
        if (Array.isArray(issues)) {
          for (const issue of issues) {
            // Apply severity override
            const override = SettingsManager.getRuleSeverityOverride(issue.ruleId);
            if (override) {
              issue.severity = override;
            }
            allIssues.push(issue);
          }
        }
      } catch (err) {
        Logger.error(
          `Rule execution failed: ${rule.id}`,
          err as Error
        );
        // Continue with next rule; don't re-throw
      }
    }

    return allIssues;
  }
}
