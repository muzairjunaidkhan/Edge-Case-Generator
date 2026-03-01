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

// V2 Imports
import { DependencyGraphManager } from './engine/dependencyGraph';
import { GitAnalyzer } from './engine/gitAnalyzer';
import { SuppressionParser } from './engine/suppressionParser';
import { ComplexityAnalyzer } from './engine/complexityAnalyzer';
import { DeadCodeDetector } from './engine/deadCodeDetector';
import { AutofixEngine } from './engine/autofixEngine';
import { CodeActionProvider } from './ui/codeActionProvider';
import { FileHasher } from './cache/fileHasher';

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

// V2 Global instances
let dependencyGraph: DependencyGraphManager;
let gitAnalyzer: GitAnalyzer;
let suppressionParser: SuppressionParser;
let complexityAnalyzer: ComplexityAnalyzer;
let deadCodeDetector: DeadCodeDetector;
let autofixEngine: AutofixEngine;
let codeActionProvider: CodeActionProvider;

/**
 * Extension activation entry point.
 */
export async function activate(context: vscode.ExtensionContext): Promise<void> {
  try {
    Logger.initialize();
    Logger.info('Activating CodeGuard v2 extension...');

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

    // Initialize V2 components
    const fileHasher = new FileHasher();
    dependencyGraph = new DependencyGraphManager(fileHasher);
    gitAnalyzer = new GitAnalyzer(vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || process.cwd());
    suppressionParser = new SuppressionParser();
    complexityAnalyzer = new ComplexityAnalyzer();
    deadCodeDetector = new DeadCodeDetector(semanticManager.getProject());
    autofixEngine = new AutofixEngine();
    codeActionProvider = new CodeActionProvider(autofixEngine, semanticManager);

    // Register CodeAction provider
    const codeActionDisposable = vscode.languages.registerCodeActionsProvider(
      { scheme: 'file', language: 'javascript' },
      codeActionProvider
    );
    disposables.push(codeActionDisposable);

    const tsCodeActionDisposable = vscode.languages.registerCodeActionsProvider(
      { scheme: 'file', language: 'typescript' },
      codeActionProvider
    );
    disposables.push(tsCodeActionDisposable);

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

    // Initialize dependency graph from workspace
    const sourceFiles = semanticManager.getProject().getSourceFiles();
    await dependencyGraph.buildGraph(sourceFiles);

    // Check for git
    const hasGit = gitAnalyzer.isGitAvailable();
    Logger.info(`Git integration: ${hasGit ? 'enabled' : 'disabled'}`);

    // Register event listeners
    registerEventListeners(context);

    // Register commands
    registerCommands(context);

    Logger.info(
      `CodeGuard v2 activated successfully (${ruleRegistry.getRuleCount()} rules, dependency graph, git-aware analysis, complexity metrics)`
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

    // Refresh source file in ts-morph project with latest content
    // so re-analysis reflects current state and stale diagnostics are cleared
    semanticManager.getSourceFile(filePath, doc.getText());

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

  // V2 Commands

  // Detect dead code
  // Clear all analysis (hide all diagnostics)
  const clearAnalysis = vscode.commands.registerCommand(
    'codeguard.clearAnalysis',
    () => {
      diagnosticsManager.clearAll();
      vscode.window.showInformationMessage('All CodeGuard diagnostics cleared');
      Logger.info('All diagnostics cleared');
    }
  );

  disposables.push(clearAnalysis);

  // Clear current file analysis
  const clearFileAnalysis = vscode.commands.registerCommand(
    'codeguard.clearFileAnalysis',
    () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage('No file open');
        return;
      }
      diagnosticsManager.clearDiagnostics(editor.document.uri);
      vscode.window.showInformationMessage('File diagnostics cleared');
      Logger.info(`Diagnostics cleared for ${editor.document.uri.fsPath}`);
    }
  );

  disposables.push(clearFileAnalysis);

  const detectDeadCode = vscode.commands.registerCommand(
    'codeguard.detectDeadCode',
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage('No file open');
        return;
      }

      // Ensure the source file is up-to-date with editor content
      const sourceFile = semanticManager.getSourceFile(
        editor.document.uri.fsPath,
        editor.document.getText()
      );
      if (!sourceFile) {
        vscode.window.showErrorMessage('Failed to parse the current file');
        return;
      }

      const deadCodeIssues = deadCodeDetector.detectDeadCode(sourceFile);

      // Push dead code issues as inline diagnostics
      diagnosticsManager.setDiagnostics(
        editor.document.uri,
        deadCodeIssues
      );

      if (deadCodeIssues.length === 0) {
        vscode.window.showInformationMessage('No dead code detected');
      } else {
        vscode.window.showWarningMessage(`Found ${deadCodeIssues.length} dead code issues`);
      }
      Logger.info(`Dead code analysis: ${deadCodeIssues.length} issues`);
    }
  );

  disposables.push(detectDeadCode);

  // Analyze complexity
  const analyzeComplexity = vscode.commands.registerCommand(
    'codeguard.analyzeComplexity',
    async () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage('No file open');
        return;
      }

      const sourceFile = semanticManager.getProject().getSourceFileOrThrow(editor.document.uri.fsPath);
      const result = complexityAnalyzer.analyzeFile(sourceFile);

      const message = `Cyclomatic: ${result.metrics.cyclomaticComplexity}, Cognitive: ${result.metrics.cognitiveComplexity}, LOC: ${result.metrics.linesOfCode}`;
      vscode.window.showInformationMessage(message);
      Logger.info(`Complexity analysis: ${message}`);
    }
  );

  disposables.push(analyzeComplexity);

  // Show circular dependencies
  const showCircularDeps = vscode.commands.registerCommand(
    'codeguard.showCircularDependencies',
    async () => {
      const cycles = dependencyGraph.getCircularDependencies();

      if (cycles.length === 0) {
        vscode.window.showInformationMessage('No circular dependencies detected');
      } else {
        const cycleInfo = cycles.map(c => c.cycle.join(' -> ')).join('\n');
        vscode.window.showWarningMessage(`Found ${cycles.length} circular dependencies:\n${cycleInfo}`);
      }

      Logger.info(`Circular dependencies: ${cycles.length} found`);
    }
  );

  disposables.push(showCircularDeps);

  // Git-aware analysis (changed files only)
  const gitAwareAnalysis = vscode.commands.registerCommand(
    'codeguard.gitAwareAnalysis',
    async () => {
      const changed = await gitAnalyzer.getChangedFiles();

      if (changed.length === 0) {
        vscode.window.showInformationMessage('No git-tracked changes found');
        return;
      }

      for (const change of changed) {
        analysisScheduler.enqueue(change.filePath, 'HIGH');
      }

      vscode.window.showInformationMessage(`Queued ${changed.length} changed files for analysis`);
      Logger.info(`Git-aware analysis: ${changed.length} files queued`);
    }
  );

  disposables.push(gitAwareAnalysis);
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
