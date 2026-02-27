import * as vscode from 'vscode';
import { ProjectStatsStore } from '../state/projectStatsStore';
import { Logger } from '../utils/logger';

/**
 * Status bar item showing issue count and quick stats.
 */
export class StatusBar {
  private statusBarItem: vscode.StatusBarItem | null = null;

  constructor(private projectStats: ProjectStatsStore) {}

  /**
   * Initialize the status bar.
   */
  initialize(): void {
    this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    this.statusBarItem.command = 'codeguard.showReport';
    this.update();
    this.statusBarItem.show();
    Logger.info('Status bar initialized');
  }

  /**
   * Update status bar display with current stats.
   */
  update(): void {
    if (!this.statusBarItem) {
      return;
    }

    const errors = this.projectStats.getTotalErrors();
    const warnings = this.projectStats.getTotalWarnings();
    const score = Math.round(this.projectStats.getQualityScore());

    let icon = '✓';
    if (errors > 0) {
      icon = '✕';
    } else if (warnings > 0) {
      icon = '⚠';
    }

    const text = `${icon} CodeGuard: ${errors} errors, ${warnings} warnings (${score}%)`;
    this.statusBarItem.text = text;
    this.statusBarItem.tooltip = `Quality Score: ${score}%\nErrors: ${errors}\nWarnings: ${warnings}`;
  }

  /**
   * Dispose the status bar.
   */
  dispose(): void {
    if (this.statusBarItem) {
      this.statusBarItem.dispose();
      this.statusBarItem = null;
    }
  }
}
