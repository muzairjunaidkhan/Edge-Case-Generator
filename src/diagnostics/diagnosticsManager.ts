import * as vscode from 'vscode';
import { SeverityMapper } from '../rules/severityMapper';
import { Issue } from '../types';
import { Logger } from '../utils/logger';

/**
 * Manages a single persistent DiagnosticCollection for all CodeGuard diagnostics.
 */
export class DiagnosticsManager {
  private collection: vscode.DiagnosticCollection | null = null;

  /**
   * Initialize the diagnostics collection (should be called once on activation).
   */
  initialize(): void {
    if (this.collection) {
      return;  // Already initialized
    }
    this.collection = vscode.languages.createDiagnosticCollection('codeguard');
    Logger.info('DiagnosticsManager initialized');
  }

  /**
   * Update diagnostics for a specific file.
   * Replaces previous diagnostics for that file.
   */
  setDiagnostics(fileUri: vscode.Uri, issues: Issue[]): void {
    if (!this.collection) {
      Logger.error('DiagnosticsManager not initialized');
      return;
    }

    const diagnostics = SeverityMapper.issuesToDiagnostics(issues);
    this.collection.set(fileUri, diagnostics);
    Logger.info(`Updated diagnostics for ${fileUri.fsPath} (${diagnostics.length} issues)`);
  }

  /**
   * Clear diagnostics for a specific file.
   */
  clearDiagnostics(fileUri: vscode.Uri): void {
    if (!this.collection) {
      return;
    }
    this.collection.delete(fileUri);
  }

  /**
   * Clear all diagnostics.
   */
  clearAll(): void {
    if (!this.collection) {
      return;
    }
    this.collection.clear();
  }

  /**
   * Dispose the collection (should be called on deactivation).
   */
  dispose(): void {
    if (this.collection) {
      this.collection.dispose();
      this.collection = null;
    }
  }
}
