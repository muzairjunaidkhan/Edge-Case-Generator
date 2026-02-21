import * as vscode from 'vscode';
import * as crypto from 'crypto';
import { parseFunction } from './parser';
import { analyzeFunction } from './analyzer';
import { getWebviewContent } from './webview';

let currentPanel: vscode.WebviewPanel | undefined;

export function activate(context: vscode.ExtensionContext) {
  const analyzeCmd = vscode.commands.registerCommand(
    'edgeCaseGenerator.analyzeFunction',
    () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('No active editor found.');
        return;
      }

      const code = getFunctionAtCursor(editor);
      if (!code) {
        vscode.window.showWarningMessage(
          'Could not detect a function at the cursor. Try selecting the function code and using "Analyze Selection".'
        );
        return;
      }

      runAnalysis(code);
    }
  );

  const analyzeSelectionCmd = vscode.commands.registerCommand(
    'edgeCaseGenerator.analyzeSelection',
    () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('No active editor found.');
        return;
      }

      const selection = editor.selection;
      const code = editor.document.getText(selection);

      if (!code.trim()) {
        vscode.window.showWarningMessage('No code selected. Please select a function to analyze.');
        return;
      }

      runAnalysis(code);
    }
  );

  context.subscriptions.push(analyzeCmd, analyzeSelectionCmd);
}

function runAnalysis(code: string) {
  try {
    const funcInfo = parseFunction(code);
    const result = analyzeFunction(funcInfo);
    const nonce = crypto.randomBytes(16).toString('hex');

    if (currentPanel) {
      currentPanel.reveal(vscode.ViewColumn.Beside);
      currentPanel.webview.html = getWebviewContent(result, nonce);
      currentPanel.title = `Edge Cases: ${result.functionName}`;
    } else {
      currentPanel = vscode.window.createWebviewPanel(
        'edgeCaseGenerator',
        `Edge Cases: ${result.functionName}`,
        vscode.ViewColumn.Beside,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
        }
      );

      currentPanel.webview.html = getWebviewContent(result, nonce);

      currentPanel.onDidDispose(() => {
        currentPanel = undefined;
      });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    vscode.window.showErrorMessage(`Edge Case Generator error: ${message}`);
  }
}

function getFunctionAtCursor(editor: vscode.TextEditor): string | null {
  const document = editor.document;
  const position = editor.selection.active;
  const text = document.getText();
  const offset = document.offsetAt(position);

  const functionPatterns = [
    /(?:export\s+)?(?:async\s+)?function\s+\w+\s*\([^)]*\)[^{]*\{/g,
    /(?:export\s+)?(?:const|let|var)\s+\w+\s*=\s*(?:async\s+)?\([^)]*\)\s*(?::\s*[^=>{]+)?\s*=>\s*\{/g,
    /(?:export\s+)?(?:const|let|var)\s+\w+\s*=\s*(?:async\s+)?function\s*\([^)]*\)[^{]*\{/g,
    /\w+\s*\([^)]*\)\s*(?::\s*[^{]+)?\s*\{/g,
  ];

  interface FunctionMatch {
    start: number;
    end: number;
    code: string;
  }

  const allMatches: FunctionMatch[] = [];

  for (const pattern of functionPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const start = match.index;
      const braceStart = text.indexOf('{', start + match[0].length - 1);

      if (braceStart === -1) { continue; }

      const end = findMatchingBrace(text, braceStart);
      if (end === -1) { continue; }

      allMatches.push({
        start,
        end: end + 1,
        code: text.substring(start, end + 1),
      });
    }
  }

  const containing = allMatches
    .filter((m) => offset >= m.start && offset <= m.end)
    .sort((a, b) => (a.end - a.start) - (b.end - b.start));

  return containing.length > 0 ? containing[0].code : null;
}

function findMatchingBrace(text: string, start: number): number {
  let depth = 0;
  let inString: string | null = null;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const char = text[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (char === '\\') {
      escaped = true;
      continue;
    }

    if (inString) {
      if (char === inString) {
        inString = null;
      }
      continue;
    }

    if (char === '"' || char === "'" || char === '`') {
      inString = char;
      continue;
    }

    if (char === '{') { depth++; }
    if (char === '}') {
      depth--;
      if (depth === 0) { return i; }
    }
  }

  return -1;
}

export function deactivate() {}
