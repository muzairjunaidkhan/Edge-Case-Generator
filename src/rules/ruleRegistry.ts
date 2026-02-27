import { Rule } from '../types';
import { NullUndefinedAccessRule } from './impl/nullUndefinedAccess';
import { UnsafeMethodCallsRule } from './impl/unsafeMethodCalls';
import { DivisionRisksRule } from './impl/divisionRisks';
import { ArrayIndexRisksRule } from './impl/arrayIndexRisks';
import { ObjectPropertyRisksRule } from './impl/objectPropertyRisks';
import { AsyncMisuseRule } from './impl/asyncMisuse';
import { DangerousFunctionsRule } from './impl/dangerousFunctions';
import { DomAccessRisksRule } from './impl/domAccessRisks';
import { MutationRisksRule } from './impl/mutationRisks';
import { InfiniteLoopRiskRule } from './impl/infiniteLoopRisk';
import { Logger } from '../utils/logger';

/**
 * Registry that loads and manages all rules.
 */
export class RuleRegistry {
  private rules: Map<string, Rule> = new Map();

  constructor() {
    this.loadAllRules();
  }

  /**
   * Load all rules into the registry.
   */
  private loadAllRules(): void {
    const allRules: Rule[] = [
      new NullUndefinedAccessRule(),
      new UnsafeMethodCallsRule(),
      new DivisionRisksRule(),
      new ArrayIndexRisksRule(),
      new ObjectPropertyRisksRule(),
      new AsyncMisuseRule(),
      new DangerousFunctionsRule(),
      new DomAccessRisksRule(),
      new MutationRisksRule(),
      new InfiniteLoopRiskRule()
    ];

    for (const rule of allRules) {
      this.rules.set(rule.id, rule);
      Logger.info(`Registered rule: ${rule.id} (${rule.name})`);
    }
  }

  /**
   * Get all registered rules.
   */
  getAllRules(): Rule[] {
    return Array.from(this.rules.values());
  }

  /**
   * Get a specific rule by ID.
   */
  getRule(ruleId: string): Rule | undefined {
    return this.rules.get(ruleId);
  }

  /**
   * Get rules by category.
   */
  getRulesByCategory(category: 'reliability' | 'security' | 'performance' | 'maintainability'): Rule[] {
    return Array.from(this.rules.values()).filter(r => r.category === category);
  }

  /**
   * Get count of all rules.
   */
  getRuleCount(): number {
    return this.rules.size;
  }
}
