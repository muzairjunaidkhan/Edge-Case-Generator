import * as vscode from 'vscode';
import { ProjectStatsStore } from '../state/projectStatsStore';
import { Logger } from '../utils/logger';

/**
 * Webview panel showing detailed analysis report.
 */
export class ReportPanel {
  private panel: vscode.WebviewPanel | null = null;

  constructor(
    private context: vscode.ExtensionContext,
    private projectStats: ProjectStatsStore
  ) {}

  /**
   * Show or focus the report panel.
   */
  show(): void {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.Two);
      this.refresh();
      return;
    }

    this.panel = vscode.window.createWebviewPanel(
      'codeguardReport',
      'CodeGuard Report',
      vscode.ViewColumn.Two,
      { enableScripts: true }
    );

    this.panel.onDidDispose(() => {
      this.panel = null;
    });

    this.refresh();
  }

  /**
   * Refresh the report with current stats.
   */
  refresh(): void {
    if (!this.panel) {
      return;
    }

    this.panel.webview.html = this.getHtml();
  }

  /**
   * Generate HTML content for the report.
   */
  private getHtml(): string {
    const filesAnalyzed = this.projectStats.getFilesAnalyzedCount();
    const errors = this.projectStats.getTotalErrors();
    const warnings = this.projectStats.getTotalWarnings();
    const info = this.projectStats.getTotalInfo();
    const score = Math.round(this.projectStats.getQualityScore());

    const allFiles = this.projectStats.getAllFiles();
    const filesWithIssues = Array.from(allFiles.entries())
      .filter(([_, issues]) => issues.length > 0)
      .sort((a, b) => b[1].length - a[1].length);

    const fileRows = filesWithIssues.map(([filePath, issues]) => {
      const criticalCount = issues.filter(i => i.severity === 'critical').length;
      const highCount = issues.filter(i => i.severity === 'high').length;
      const mediumCount = issues.filter(i => i.severity === 'medium').length;
      const lowCount = issues.filter(i => i.severity === 'low').length;

      const issueDetails = issues.map(issue =>
        `<tr class="issue-detail">
          <td>${issue.ruleId}</td>
          <td class="severity-${issue.severity}">${issue.severity.toUpperCase()}</td>
          <td>Line ${issue.line}</td>
          <td>${issue.message}</td>
        </tr>`
      ).join('');

      return `<tr class="file-row">
        <td colspan="4">
          <div class="file-header">
            <strong>${filePath}</strong>
            <span class="issue-counts">
              ${criticalCount > 0 ? `<span class="count critical">${criticalCount}C</span>` : ''}
              ${highCount > 0 ? `<span class="count high">${highCount}H</span>` : ''}
              ${mediumCount > 0 ? `<span class="count medium">${mediumCount}M</span>` : ''}
              ${lowCount > 0 ? `<span class="count low">${lowCount}L</span>` : ''}
            </span>
          </div>
          <table class="issues-table">${issueDetails}</table>
        </td>
      </tr>`;
    }).join('');

    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>CodeGuard Report</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          padding: 20px;
          color: var(--vscode-foreground);
          background-color: var(--vscode-editor-background);
        }

        .header {
          margin-bottom: 30px;
        }

        .title {
          font-size: 28px;
          font-weight: 600;
          margin-bottom: 20px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 15px;
          margin-bottom: 30px;
        }

        .stat-card {
          padding: 15px;
          border-radius: 8px;
          background-color: var(--vscode-sideBar-background);
          border-left: 4px solid;
        }

        .stat-card.files {
          border-left-color: #0078d4;
        }

        .stat-card.errors {
          border-left-color: #f48771;
        }

        .stat-card.warnings {
          border-left-color: #dcdcaa;
        }

        .stat-card.info {
          border-left-color: #569cd6;
        }

        .stat-card.score {
          border-left-color: #ce9178;
        }

        .stat-label {
          font-size: 12px;
          text-transform: uppercase;
          opacity: 0.7;
          margin-bottom: 8px;
        }

        .stat-value {
          font-size: 24px;
          font-weight: 600;
        }

        .quality-bar {
          width: 100%;
          height: 6px;
          background-color: #444;
          border-radius: 3px;
          overflow: hidden;
          margin-top: 10px;
        }

        .quality-fill {
          height: 100%;
          background-color: #4ec9b0;
          border-radius: 3px;
          transition: width 0.3s ease;
        }

        .files-section {
          margin-top: 30px;
        }

        .section-title {
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 15px;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--vscode-panel-border);
        }

        .files-table {
          width: 100%;
          border-collapse: collapse;
        }

        .file-header {
          padding: 10px;
          background-color: var(--vscode-sideBar-background);
          display: flex;
          justify-content: space-between;
          align-items: center;
          cursor: pointer;
          user-select: none;
        }

        .issue-counts {
          display: flex;
          gap: 8px;
        }

        .count {
          padding: 2px 8px;
          border-radius: 3px;
          font-size: 11px;
          font-weight: 600;
        }

        .count.critical {
          background-color: #f48771;
          color: white;
        }

        .count.high {
          background-color: #dcdcaa;
          color: #333;
        }

        .count.medium {
          background-color: #569cd6;
          color: white;
        }

        .count.low {
          background-color: #4ec9b0;
          color: white;
        }

        .issues-table {
          width: 100%;
          font-size: 12px;
          margin-top: 10px;
        }

        .issue-detail {
          background-color: var(--vscode-editor-background);
          border-bottom: 1px solid var(--vscode-panel-border);
        }

        .issue-detail td {
          padding: 8px 10px;
        }

        .issue-detail td:first-child {
          color: var(--vscode-textLink-foreground);
          font-weight: 500;
        }

        .severity-critical {
          color: #f48771;
          font-weight: 600;
        }

        .severity-high {
          color: #dcdcaa;
          font-weight: 600;
        }

        .severity-medium {
          color: #569cd6;
          font-weight: 600;
        }

        .severity-low {
          color: #4ec9b0;
          font-weight: 600;
        }

        .empty-state {
          text-align: center;
          padding: 40px 20px;
          color: var(--vscode-descriptionForeground);
        }

        .empty-state-icon {
          font-size: 48px;
          margin-bottom: 15px;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="title">📊 CodeGuard Analysis Report</div>

        <div class="stats-grid">
          <div class="stat-card files">
            <div class="stat-label">Files Analyzed</div>
            <div class="stat-value">${filesAnalyzed}</div>
          </div>

          <div class="stat-card errors">
            <div class="stat-label">Errors</div>
            <div class="stat-value">${errors}</div>
          </div>

          <div class="stat-card warnings">
            <div class="stat-label">Warnings</div>
            <div class="stat-value">${warnings}</div>
          </div>

          <div class="stat-card info">
            <div class="stat-label">Info</div>
            <div class="stat-value">${info}</div>
          </div>

          <div class="stat-card score">
            <div class="stat-label">Quality Score</div>
            <div class="stat-value">${score}%</div>
            <div class="quality-bar">
              <div class="quality-fill" style="width: ${score}%"></div>
            </div>
          </div>
        </div>
      </div>

      ${filesWithIssues.length > 0 ? `
        <div class="files-section">
          <div class="section-title">Issues by File</div>
          <table class="files-table">
            ${fileRows}
          </table>
        </div>
      ` : `
        <div class="empty-state">
          <div class="empty-state-icon">✨</div>
          <p>No issues found! Your code is clean.</p>
        </div>
      `}
    </body>
    </html>
    `;
  }

  /**
   * Dispose the panel.
   */
  dispose(): void {
    if (this.panel) {
      this.panel.dispose();
      this.panel = null;
    }
  }
}
