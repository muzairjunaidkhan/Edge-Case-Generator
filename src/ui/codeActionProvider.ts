import * as vscode from 'vscode';
import { AutofixEngine } from '../engine/autofixEngine';
import { SemanticManager } from '../engine/semanticManager';
import { Issue } from '../types';

/**
 * Provides code actions (quick fixes) for detected issues.
 * Integrates with VS Code's CodeAction API for user-initiated fixes.
 */
export class CodeActionProvider implements vscode.CodeActionProvider {
  private autofixEngine: AutofixEngine;
  private semanticManager: SemanticManager;

  constructor(autofixEngine: AutofixEngine, semanticManager: SemanticManager) {
    this.autofixEngine = autofixEngine;
    this.semanticManager = semanticManager;
  }

  /**
   * Provide code actions for a given diagnostic.
   */
  provideCodeActions(
    document: vscode.TextDocument,
    range: vscode.Range | vscode.Selection,
    context: vscode.CodeActionContext,
    token: vscode.CancellationToken
  ): vscode.CodeAction[] {
    const codeActions: vscode.CodeAction[] = [];

    // Get issues at the cursor position
    for (const diagnostic of context.diagnostics) {
      if (diagnostic.range.contains(range)) {
        const issue = this.diagnosticToIssue(diagnostic, document);
        if (!issue) continue;

        // Generate code actions based on issue type
        const sourceFile = this.getSourceFile(document);
        if (!sourceFile) continue;

        const autofix = this.autofixEngine.generateAutofix(issue, sourceFile);
        if (!autofix) continue;

        // Create code action based on autofix kind
        const action = new vscode.CodeAction(
          autofix.title,
          this.getCodeActionKind(autofix.kind)
        );

        action.edit = new vscode.WorkspaceEdit();
        action.edit.replace(
          document.uri,
          new vscode.Range(
            document.positionAt(autofix.startPos),
            document.positionAt(autofix.endPos)
          ),
          autofix.newText
        );

        // Add diagnostics this action fixes
        action.diagnostics = [diagnostic];

        // Set kind based on fix safety
        if (autofix.kind === 'safe') {
          action.isPreferred = true;
        }

        codeActions.push(action);

        // Add "Disable rule" code action
        const disableAction = this.createDisableRuleAction(diagnostic, document);
        if (disableAction) {
          codeActions.push(disableAction);
        }
      }
    }

    return codeActions;
  }

  /**
   * Convert diagnostic to Issue object.
   */
  private diagnosticToIssue(diagnostic: vscode.Diagnostic, document: vscode.TextDocument): Issue | null {
    const start = document.offsetAt(diagnostic.range.start);
    const end = document.offsetAt(diagnostic.range.end);

    return {
      ruleId: diagnostic.code as string || 'unknown',
      message: diagnostic.message,
      severity: this.diagnosticSeverityToIssueSeverity(diagnostic.severity),
      line: diagnostic.range.start.line + 1,
      column: diagnostic.range.start.character,
      endLine: diagnostic.range.end.line + 1,
      endColumn: diagnostic.range.end.character
    };
  }

  /**
   * Convert VS Code diagnostic severity to issue severity.
   */
  private diagnosticSeverityToIssueSeverity(severity?: vscode.DiagnosticSeverity): 'critical' | 'high' | 'medium' | 'low' {
    switch (severity) {
      case vscode.DiagnosticSeverity.Error:
        return 'critical';
      case vscode.DiagnosticSeverity.Warning:
        return 'high';
      case vscode.DiagnosticSeverity.Information:
        return 'medium';
      case vscode.DiagnosticSeverity.Hint:
        return 'low';
      default:
        return 'medium';
    }
  }

  /**
   * Get VS Code code action kind.
   */
  private getCodeActionKind(kind: 'safe' | 'risky' | 'manual'): vscode.CodeActionKind {
    if (kind === 'safe') {
      return vscode.CodeActionKind.QuickFix;
    } else if (kind === 'risky') {
      return vscode.CodeActionKind.Refactor;
    } else {
      return vscode.CodeActionKind.Empty;
    }
  }

  /**
   * Create "Disable rule" code action.
   */
  private createDisableRuleAction(diagnostic: vscode.Diagnostic, document: vscode.TextDocument): vscode.CodeAction | null {
    const ruleId = diagnostic.code as string;
    if (!ruleId) return null;

    const action = new vscode.CodeAction(
      `Disable ${ruleId}`,
      vscode.CodeActionKind.Source
    );

    // Add suppression comment at the start of the line
    const line = diagnostic.range.start.line;
    const lineText = document.lineAt(line).text;
    const indent = lineText.match(/^\s*/)?.[0] || '';

    action.edit = new vscode.WorkspaceEdit();
    action.edit.insert(
      document.uri,
      new vscode.Position(line, 0),
      `${indent}// CODEGUARD: disable=${ruleId}\n`
    );

    return action;
  }

  /**
   * Get source file from SemanticManager for the given document.
   */
  private getSourceFile(document: vscode.TextDocument): any {
    return this.semanticManager.getSourceFile(
      document.uri.fsPath,
      document.getText()
    ) || null;
  }
}
