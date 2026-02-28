import * as ts_morph from 'ts-morph';
import { SuppressionInfo } from '../types';

/**
 * Parses rule suppression comments to allow disabling rules at specific locations.
 * 
 * Supported formats:
 * - // CODEGUARD: disable=rule-id
 * - // CODEGUARD: suppress=rule-id,another-rule
 * - Block comment: CODEGUARD: disable-line=rule-id
 * - Block comment: CODEGUARD: disable-next-line=rule-id
 * - Block comment: CODEGUARD: disable-region=rule-id ... CODEGUARD: enable=rule-id
 */
export class SuppressionParser {
  private disabledRules = new Map<string, boolean>();           // Global disables
  private suppressedAtLine = new Map<number, Set<string>>();   // Line-specific suppressions
  private regionSuppression = new Map<string, { start: number; end: number }>();  // Range suppressions

  /**
   * Parse suppressions from source file content.
   */
  parse(sourceFile: ts_morph.SourceFile): SuppressionInfo[] {
    const suppressions: SuppressionInfo[] = [];
    const content = sourceFile.getFullText();
    const lines = content.split('\n');

    let inDisabledRegion = new Set<string>();
    const regionStack: { rule: string; startLine: number }[] = [];

    for (let lineNum = 1; lineNum <= lines.length; lineNum++) {
      const line = lines[lineNum - 1];

      // Check for inline suppressions
      const disableMatch = line.match(/CODEGUARD:\s*disable(?:-line|-next-line)?\s*=\s*([a-zA-Z0-9,\-_\s]+)/);
      if (disableMatch) {
        const ruleIds = disableMatch[1].split(',').map(r => r.trim());
        for (const ruleId of ruleIds) {
          this.suppressedAtLine.set(lineNum, new Set([...(this.suppressedAtLine.get(lineNum) || []), ruleId]));
          suppressions.push({
            ruleId,
            line: lineNum,
            reason: 'inline suppress comment',
            suppressedAt: new Date()
          });
        }
      }

      // Check for region disables
      const regionDisableMatch = line.match(/CODEGUARD:\s*disable-region\s*=\s*([a-zA-Z0-9,\-_\s]+)/);
      if (regionDisableMatch) {
        const ruleIds = regionDisableMatch[1].split(',').map(r => r.trim());
        for (const ruleId of ruleIds) {
          inDisabledRegion.add(ruleId);
          regionStack.push({ rule: ruleId, startLine: lineNum });
        }
      }

      // Check for region enables
      const regionEnableMatch = line.match(/CODEGUARD:\s*enable(?:\s*=\s*([a-zA-Z0-9,\-_\s]+))?/);
      if (regionEnableMatch) {
        if (regionEnableMatch[1]) {
          const ruleIds = regionEnableMatch[1].split(',').map(r => r.trim());
          for (const ruleId of ruleIds) {
            inDisabledRegion.delete(ruleId);
            const idx = regionStack.findIndex(r => r.rule === ruleId);
            if (idx >= 0) {
              const entry = regionStack[idx];
              this.regionSuppression.set(`${entry.rule}_${entry.startLine}_${lineNum}`, {
                start: entry.startLine,
                end: lineNum
              });
              regionStack.splice(idx, 1);
            }
          }
        }
      }

      // Track suppressions for this line from active regions
      for (const ruleId of inDisabledRegion) {
        if (!this.suppressedAtLine.has(lineNum)) {
          this.suppressedAtLine.set(lineNum, new Set());
        }
        this.suppressedAtLine.get(lineNum)!.add(ruleId);
        suppressions.push({
          ruleId,
          line: lineNum,
          reason: `within disabled region`,
          suppressedAt: new Date()
        });
      }
    }

    return suppressions;
  }

  /**
   * Check if a rule is suppressed at a specific line.
   */
  isSuppressed(ruleId: string, lineNumber: number): boolean {
    // Check line-specific suppressions
    const lineSuppressed = this.suppressedAtLine.get(lineNumber);
    if (lineSuppressed && lineSuppressed.has(ruleId)) {
      return true;
    }

    // Check global disables
    if (this.disabledRules.get(ruleId)) {
      return true;
    }

    // Check region suppressions
    for (const [key, region] of this.regionSuppression) {
      if (key.startsWith(ruleId + '_') && lineNumber >= region.start && lineNumber <= region.end) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get all suppressed rules at a line.
   */
  getSuppressedRules(lineNumber: number): string[] {
    const suppressed = new Set<string>();

    // Add line-specific suppressions
    const lineSuppressed = this.suppressedAtLine.get(lineNumber);
    if (lineSuppressed) {
      lineSuppressed.forEach(r => suppressed.add(r));
    }

    // Add global suppressions
    for (const [ruleId, disabled] of this.disabledRules) {
      if (disabled) suppressed.add(ruleId);
    }

    return Array.from(suppressed);
  }

  /**
   * Disable a rule globally.
   */
  disableRule(ruleId: string): void {
    this.disabledRules.set(ruleId, true);
  }

  /**
   * Enable a rule globally.
   */
  enableRule(ruleId: string): void {
    this.disabledRules.set(ruleId, false);
  }

  /**
   * Clear all suppressions.
   */
  clear(): void {
    this.disabledRules.clear();
    this.suppressedAtLine.clear();
    this.regionSuppression.clear();
  }
}
