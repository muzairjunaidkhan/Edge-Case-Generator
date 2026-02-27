import * as vscode from 'vscode';
import * as path from 'path';
import { Logger } from '../utils/logger';
import { isSupportedFile, isIgnoredPath } from '../utils/fileUtils';
import { SettingsManager } from '../config/settingsManager';

/**
 * Indexes files in the workspace without performing analysis.
 * Used to track which files exist and can be analyzed on demand.
 */
export class WorkspaceIndexer {
  private indexedFiles: Set<string> = new Set();

  /**
   * Build initial file index from workspace.
   * This only identifies files, does not analyze them.
   */
  async buildIndex(): Promise<void> {
    try {
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      if (!workspaceFolder) {
        Logger.warn('No workspace folder found');
        return;
      }

      const ignorePaths = SettingsManager.getIgnorePaths();
      const startTime = Date.now();

      // Find all files matching supported extensions
      const files = await vscode.workspace.findFiles(
        '**/*.{js,ts,jsx,tsx}',
        `**/{${ignorePaths.join(',')}}/**`
      );

      for (const fileUri of files) {
        const filePath = fileUri.fsPath;

        if (isSupportedFile(filePath) && !isIgnoredPath(filePath, ignorePaths)) {
          this.indexedFiles.add(filePath);
        }
      }

      const duration = Date.now() - startTime;
      Logger.info(`Workspace indexed: ${this.indexedFiles.size} files in ${duration}ms`);
    } catch (err) {
      Logger.error('Failed to build workspace index', err as Error);
    }
  }

  /**
   * Get all indexed files.
   */
  getIndexedFiles(): string[] {
    return Array.from(this.indexedFiles);
  }

  /**
   * Add a file to the index.
   */
  addFile(filePath: string): void {
    this.indexedFiles.add(filePath);
  }

  /**
   * Remove a file from the index.
   */
  removeFile(filePath: string): void {
    this.indexedFiles.delete(filePath);
  }

  /**
   * Check if a file is indexed.
   */
  isIndexed(filePath: string): boolean {
    return this.indexedFiles.has(filePath);
  }

  /**
   * Get count of indexed files.
   */
  getFileCount(): number {
    return this.indexedFiles.size;
  }

  /**
   * Clear the index.
   */
  clear(): void {
    this.indexedFiles.clear();
  }
}
