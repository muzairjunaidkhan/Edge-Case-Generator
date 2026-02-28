import { Rule } from '../types';

// V1 Rules (Original 10)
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

// V2 Rules (New)
// Reliability Rules
import { TypeCoercionRisksRule } from './impl/typeCoercionRisks';
import { PromiseHandlingRule } from './impl/promiseHandling';
import { ErrorThrowingRisksRule } from './impl/errorThrowingRisks';
import { StringOperationRisksRule } from './impl/stringOperationRisks';

// Security Rules
import { SQLInjectionRiskRule } from './impl/sqlInjectionRisk';
import { XSSVulnerabilityRule } from './impl/xssVulnerability';

// Performance Rules
import { UnnecessaryRecalculationRule } from './impl/unnecessaryRecalculation';
import { InefficientArrayOperationsRule } from './impl/inefficientArrayOperations';

// React Rules
import { ReactHooksMisuseRule } from './impl/reactHooksMisuse';

import { Logger } from '../utils/logger';

/**
 * Registry that loads and manages all rules (V1 and V2).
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
      // V1 Rules (Original 10)
      new NullUndefinedAccessRule(),
      new UnsafeMethodCallsRule(),
      new DivisionRisksRule(),
      new ArrayIndexRisksRule(),
      new ObjectPropertyRisksRule(),
      new AsyncMisuseRule(),
      new DangerousFunctionsRule(),
      new DomAccessRisksRule(),
      new MutationRisksRule(),
      new InfiniteLoopRiskRule(),

      // V2 Rules (New)
      // Reliability (4)
      new TypeCoercionRisksRule(),
      new PromiseHandlingRule(),
      new ErrorThrowingRisksRule(),
      new StringOperationRisksRule(),

      // Security (2)
      new SQLInjectionRiskRule(),
      new XSSVulnerabilityRule(),

      // Performance (2)
      new UnnecessaryRecalculationRule(),
      new InefficientArrayOperationsRule(),

      // React (1)
      new ReactHooksMisuseRule()
    ];

    for (const rule of allRules) {
      this.rules.set(rule.id, rule);
      Logger.info(`Registered rule: ${rule.id} (${rule.name})`);
    }

    Logger.info(`Total rules registered: ${this.rules.size}`);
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
  getRulesByCategory(category: 'reliability' | 'security' | 'performance' | 'maintainability' | 'react'): Rule[] {
    return Array.from(this.rules.values()).filter(r => r.category === category);
  }

  /**
   * Get count of all rules.
   */
  getRuleCount(): number {
    return this.rules.size;
  }
}
