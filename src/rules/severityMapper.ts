import * as vscode from 'vscode';
import { Issue } from '../types';
import { SettingsManager } from '../config/settingsManager';

/**
 * Centralized severity mapping and resolution.
 * Applies user overrides and converts to VS Code DiagnosticSeverity.
 */
export class SeverityMapper {
  /**
   * Resolve the final severity for an issue (after applying user overrides).
   */
  static resolveSeverity(issue: Issue): Issue {
    const override = SettingsManager.getRuleSeverityOverride(issue.ruleId);
    
    if (override) {
      return {
        ...issue,
        severity: override
      };
    }

    return issue;
  }

  /**
   * Map issue severity to VS Code DiagnosticSeverity.
   */
  static toVsCodeSeverity(issueSeverity: 'critical' | 'high' | 'medium' | 'low'): vscode.DiagnosticSeverity {
    switch (issueSeverity) {
      case 'critical':
        return vscode.DiagnosticSeverity.Error;
      case 'high':
        return vscode.DiagnosticSeverity.Warning;
      case 'medium':
        return vscode.DiagnosticSeverity.Warning;
      case 'low':
        return vscode.DiagnosticSeverity.Information;
      default:
        return vscode.DiagnosticSeverity.Information;
    }
  }

  /**
   * Convert Issue[] to VS Code Diagnostic[].
   */
  static issuesToDiagnostics(issues: Issue[]): vscode.Diagnostic[] {
    return issues.map(issue => {
      const range = new vscode.Range(
        new vscode.Position(issue.line - 1, issue.column - 1),
        new vscode.Position(issue.endLine - 1, issue.endColumn - 1)
      );

      const diagnostic = new vscode.Diagnostic(
        range,
        issue.message,
        this.toVsCodeSeverity(issue.severity)
      );

      diagnostic.code = issue.ruleId;
      diagnostic.source = 'CodeGuard';

      if (issue.suggestion) {
        diagnostic.relatedInformation = [
          new vscode.DiagnosticRelatedInformation(
            new vscode.Location(vscode.Uri.parse(''), range),
            `Suggestion: ${issue.suggestion}`
          )
        ];
      }

      return diagnostic;
    });
  }
}
