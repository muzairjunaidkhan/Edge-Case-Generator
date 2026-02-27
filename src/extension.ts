import * as vscode from 'vscode';
import { Logger } from './utils/logger';
import { SettingsManager } from './config/settingsManager';
import { SemanticManager } from './engine/semanticManager';
import { WorkspaceIndexer } from './engine/workspaceIndexer';
import { AnalysisScheduler } from './engine/analysisScheduler';
import { FileAnalyzer } from './engine/fileAnalyzer';
import { RuleRegistry } from './rules/ruleRegistry';
import { CacheManager } from './cache/cacheManager';
import { DiagnosticsManager } from './diagnostics/diagnosticsManager';
import { ProjectStatsStore } from './state/projectStatsStore';
import { StatusBar } from './ui/statusBar';
import { ReportPanel } from './ui/reportPanel';
import { isSupportedFile, isIgnoredPath } from './utils/fileUtils';

// Global instances
let semanticManager: SemanticManager;
let workspaceIndexer: WorkspaceIndexer;
let analysisScheduler: AnalysisScheduler;
let fileAnalyzer: FileAnalyzer;
let ruleRegistry: RuleRegistry;
let cacheManager: CacheManager;
let diagnosticsManager: DiagnosticsManager;
let projectStats: ProjectStatsStore;
let statusBar: StatusBar;
let reportPanel: ReportPanel;
let disposables: vscode.Disposable[] = [];

/**
 * Extension activation entry point.
 */
export async function activate(context: vscode.ExtensionContext): Promise<void> {
  try {
    Logger.initialize();
    Logger.info('Activating CodeGuard extension...');

    // Initialize core components
    semanticManager = new SemanticManager();
    await semanticManager.initialize();

    ruleRegistry = new RuleRegistry();
    cacheManager = new CacheManager();
    diagnosticsManager = new DiagnosticsManager();
    diagnosticsManager.initialize();

    projectStats = new ProjectStatsStore();
    workspaceIndexer = new WorkspaceIndexer();
    analysisScheduler = new AnalysisScheduler();
    fileAnalyzer = new FileAnalyzer(
      semanticManager,
      ruleRegistry,
      cacheManager,
      diagnosticsManager,
      projectStats
    );

    // Set up scheduler callback
    analysisScheduler.setProcessingCallback(async (job) => {
      await fileAnalyzer.analyzeFile(job);
      statusBar.update();
      reportPanel.refresh();
    });

    // Initialize UI
    statusBar = new StatusBar(projectStats);
    statusBar.initialize();

    reportPanel = new ReportPanel(context, projectStats);

    // Build initial file index (no analysis)
    await workspaceIndexer.buildIndex();
    Logger.info(`Workspace initialized: ${workspaceIndexer.getFileCount()} files indexed`);

    // Register event listeners
    registerEventListeners(context);

    // Register commands
    registerCommands(context);

    Logger.info(
      `CodeGuard activated successfully (${ruleRegistry.getRuleCount()} rules loaded)`
    );
  } catch (err) {
    Logger.initialize();
    Logger.error('Failed to activate CodeGuard', err as Error);
    vscode.window.showErrorMessage('CodeGuard activation failed. Check logs for details.');
  }
}

/**
 * Register event listeners for file changes and saves.
 */
function registerEventListeners(context: vscode.ExtensionContext): void {
  // On file save
  const onSave = vscode.workspace.onDidSaveTextDocument((doc) => {
    if (!SettingsManager.getEnabled()) {
      return;
    }

    const filePath = doc.fileName;

    if (!isSupportedFile(filePath)) {
      return;
    }

    const ignorePaths = SettingsManager.getIgnorePaths();
    if (isIgnoredPath(filePath, ignorePaths)) {
      return;
    }

    Logger.info(`File saved: ${filePath}`);
    analysisScheduler.enqueue(filePath, 'HIGH');
  });

  disposables.push(onSave);

  // On file open
  const onOpen = vscode.workspace.onDidOpenTextDocument((doc) => {
    if (!SettingsManager.getEnabled()) {
      return;
    }

    const filePath = doc.fileName;

    if (!isSupportedFile(filePath)) {
      return;
    }

    const ignorePaths = SettingsManager.getIgnorePaths();
    if (isIgnoredPath(filePath, ignorePaths)) {
      return;
    }

    Logger.info(`File opened: ${filePath}`);
    // Queue with LOW priority - only analyze if cache miss
    analysisScheduler.enqueue(filePath, 'LOW');
  });

  disposables.push(onOpen);

  // On file delete
  const onDelete = vscode.workspace.onDidDeleteFiles((event) => {
    for (const fileUri of event.files) {
      const filePath = fileUri.fsPath;
      Logger.info(`File deleted: ${filePath}`);
      diagnosticsManager.clearDiagnostics(fileUri);
      projectStats.removeFile(filePath);
      workspaceIndexer.removeFile(filePath);
      statusBar.update();
      reportPanel.refresh();
    }
  });

  disposables.push(onDelete);

  // On file rename
  const onRename = vscode.workspace.onDidRenameFiles((event) => {
    for (const file of event.files) {
      Logger.info(`File renamed: ${file.oldUri.fsPath} -> ${file.newUri.fsPath}`);
      diagnosticsManager.clearDiagnostics(file.oldUri);
      projectStats.removeFile(file.oldUri.fsPath);
      workspaceIndexer.removeFile(file.oldUri.fsPath);
      workspaceIndexer.addFile(file.newUri.fsPath);
    }
    statusBar.update();
    reportPanel.refresh();
  });

  disposables.push(onRename);

  // On settings change
  const onSettings = vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration('codeguard')) {
      Logger.info('Settings changed, clearing cache');
      cacheManager.clear();
    }
  });

  disposables.push(onSettings);
}

/**
 * Register extension commands.
 */
function registerCommands(context: vscode.ExtensionContext): void {
  // Analyze current file
  const analyzeFile = vscode.commands.registerCommand(
    'codeguard.analyzeFile',
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage('No file open');
        return;
      }

      const filePath = editor.document.fileName;
      Logger.info(`Manual analysis requested for: ${filePath}`);
      analysisScheduler.enqueue(filePath, 'HIGH');
    }
  );

  disposables.push(analyzeFile);

  // Analyze workspace
  const analyzeWorkspace = vscode.commands.registerCommand(
    'codeguard.analyzeWorkspace',
    async () => {
      Logger.info('Workspace analysis requested');
      const files = workspaceIndexer.getIndexedFiles();

      for (const filePath of files) {
        analysisScheduler.enqueue(filePath, 'LOW');
      }

      vscode.window.showInformationMessage(`Queued ${files.length} files for analysis`);
    }
  );

  disposables.push(analyzeWorkspace);

  // Clear cache
  const clearCache = vscode.commands.registerCommand(
    'codeguard.clearCache',
    async () => {
      Logger.info('Cache cleared');
      cacheManager.clear();
      
      const editor = vscode.window.activeTextEditor;
      if (editor) {
        const filePath = editor.document.fileName;
        analysisScheduler.enqueue(filePath, 'HIGH');
      }

      vscode.window.showInformationMessage('Cache cleared');
    }
  );

  disposables.push(clearCache);

  // Show report
  const showReport = vscode.commands.registerCommand(
    'codeguard.showReport',
    () => {
      Logger.info('Report requested');
      reportPanel.show();
    }
  );

  disposables.push(showReport);

  // Open settings
  const openSettings = vscode.commands.registerCommand(
    'codeguard.openSettings',
    async () => {
      await SettingsManager.openSettings();
    }
  );

  disposables.push(openSettings);
}

/**
 * Extension deactivation entry point.
 */
export function deactivate(): void {
  Logger.info('Deactivating CodeGuard...');

  // Dispose all subscriptions
  disposables.forEach(d => d.dispose());
  disposables = [];

  // Dispose core components
  diagnosticsManager.dispose();
  semanticManager.dispose();
  statusBar.dispose();
  reportPanel.dispose();

  Logger.info('CodeGuard deactivated');
}
