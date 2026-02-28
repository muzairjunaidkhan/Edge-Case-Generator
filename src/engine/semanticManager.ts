import * as ts_morph from 'ts-morph';
import * as path from 'path';
import * as vscode from 'vscode';
import { Logger } from '../utils/logger';

/**
 * Manages ts-morph Project, TypeChecker, and file access.
 * Auto-detects and uses tsconfig.json.
 */
export class SemanticManager {
  private project: ts_morph.Project | null = null;
  private isBrowserContext: boolean = false;
  private sourceFileCache: Map<string, ts_morph.SourceFile> = new Map();

  /**
   * Initialize the project with tsconfig auto-detection.
   * Must be called once before analysis begins.
   */
  async initialize(): Promise<void> {
    try {
      const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
      if (!workspaceFolder) {
        Logger.warn('No workspace folder found, using default ts-morph Project');
        this.project = new ts_morph.Project({
          compilerOptions: {
            lib: []
          }
        });
        return;
      }

      const tsconfigPath = path.join(workspaceFolder.uri.fsPath, 'tsconfig.json');
      
      // Try to load tsconfig if it exists
      this.project = new ts_morph.Project({
        tsConfigFilePath: tsconfigPath,
        skipAddingFilesFromTsConfig: true  // We'll add files manually
      });

      this.detectBrowserContext();
      Logger.info('SemanticManager initialized with workspace tsconfig');
    } catch (err) {
      Logger.error('SemanticManager initialization failed', err as Error);
      // Fallback to default project
      this.project = new ts_morph.Project({
        compilerOptions: {
          lib: []
        }
      });
    }
  }

  /**
   * Detect if DOM libraries are in the tsconfig.lib array.
   */
  private detectBrowserContext(): void {
    if (!this.project) {
      this.isBrowserContext = false;
      return;
    }

    const compilerOptions = this.project.getCompilerOptions();
    const libs = compilerOptions.lib || [];
    
    this.isBrowserContext = libs.some(lib => 
      lib.toLowerCase().includes('dom')
    );

    Logger.info(`Browser context detected: ${this.isBrowserContext}`);
  }

  /**
   * Get or create a SourceFile for the given file path.
   * Reads from disk if not already loaded.
   */
  getSourceFile(filePath: string, content?: string): ts_morph.SourceFile | undefined {
    if (!this.project) {
      Logger.error('SemanticManager not initialized');
      return undefined;
    }

    try {
      // Check if already in project
      let sourceFile = this.project.getSourceFile(filePath);
      
      if (!sourceFile && content !== undefined) {
        // Add new source file with provided content
        sourceFile = this.project.createSourceFile(filePath, content, {
          overwrite: true
        });
      }

      if (!sourceFile && content === undefined) {
        // Try to load from disk
        sourceFile = this.project.addSourceFileAtPath(filePath);
      }

      return sourceFile || undefined;
    } catch (err) {
      Logger.error(`Failed to load source file: ${filePath}`, err as Error);
      return undefined;
    }
  }

  /**
   * Get the TypeChecker for type inference.
   */
  getTypeChecker(): ts_morph.TypeChecker | null {
    if (!this.project) {
      return null;
    }
    return this.project.getTypeChecker();
  }

  /**
   * Get the ts-morph Project for API access.
   */
  getProject(): ts_morph.Project {
    if (!this.project) {
      throw new Error('SemanticManager not initialized');
    }
    return this.project;
  }

  /**
   * Check if browser context is detected.
   */
  getIsBrowserContext(): boolean {
    return this.isBrowserContext;
  }

  /**
   * Remove a source file from the project.
   */
  removeSourceFile(filePath: string): void {
    if (!this.project) {
      return;
    }

    try {
      const sourceFile = this.project.getSourceFile(filePath);
      if (sourceFile) {
        this.project.removeSourceFile(sourceFile);
      }
    } catch (err) {
      Logger.error(`Failed to remove source file: ${filePath}`, err as Error);
    }
  }

  /**
   * Dispose the project (should be called on deactivation).
   */
  dispose(): void {
    this.sourceFileCache.clear();
  }
}
