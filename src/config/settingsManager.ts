import * as vscode from 'vscode';
import { Logger } from '../utils/logger';

/**
 * Manages reading and accessing VS Code settings for CodeGuard.
 */
export class SettingsManager {
  static getEnabled(): boolean {
    const config = vscode.workspace.getConfiguration('codeguard');
    return config.get<boolean>('enabled', true);
  }

  static getIgnorePaths(): string[] {
    const config = vscode.workspace.getConfiguration('codeguard');
    return config.get<string[]>('ignorePaths', [
      'node_modules',
      'dist',
      'build',
      '.next',
      'out'
    ]);
  }

  static getRuleConfig(): Record<string, any> {
    const config = vscode.workspace.getConfiguration('codeguard');
    return config.get<Record<string, any>>('rules', {});
  }

  /**
   * Get severity override for a specific rule, if configured.
   * Returns undefined if no override; otherwise returns the override severity.
   */
  static getRuleSeverityOverride(ruleId: string): 'critical' | 'high' | 'medium' | 'low' | undefined {
    const ruleConfig = this.getRuleConfig();
    const ruleCfg = ruleConfig[ruleId];
    
    if (!ruleCfg) {
      return undefined;
    }

    if (typeof ruleCfg === 'object' && ruleCfg.severity) {
      const severity = ruleCfg.severity as string;
      if (['critical', 'high', 'medium', 'low'].includes(severity)) {
        return severity as 'critical' | 'high' | 'medium' | 'low';
      }
    }

    return undefined;
  }

  /**
   * Check if a specific rule is enabled.
   * Defaults to true if not configured.
   */
  static isRuleEnabled(ruleId: string): boolean {
    const ruleConfig = this.getRuleConfig();
    const ruleCfg = ruleConfig[ruleId];

    if (!ruleCfg || typeof ruleCfg !== 'object') {
      return true;  // Default: enabled
    }

    if (ruleCfg.enabled === false) {
      return false;
    }

    return true;
  }

  /**
   * Open VS Code settings filtered to codeguard.* settings.
   */
  static async openSettings(): Promise<void> {
    try {
      await vscode.commands.executeCommand('workbench.action.openSettings', 'codeguard');
    } catch (err) {
      Logger.error('Failed to open settings', err as Error);
    }
  }
}
