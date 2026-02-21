"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const crypto = __importStar(require("crypto"));
const parser_1 = require("./parser");
const analyzer_1 = require("./analyzer");
const webview_1 = require("./webview");
let currentPanel;
function activate(context) {
    const analyzeCmd = vscode.commands.registerCommand('edgeCaseGenerator.analyzeFunction', () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('No active editor found.');
            return;
        }
        const code = getFunctionAtCursor(editor);
        if (!code) {
            vscode.window.showWarningMessage('Could not detect a function at the cursor. Try selecting the function code and using "Analyze Selection".');
            return;
        }
        runAnalysis(code);
    });
    const analyzeSelectionCmd = vscode.commands.registerCommand('edgeCaseGenerator.analyzeSelection', () => {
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
    });
    context.subscriptions.push(analyzeCmd, analyzeSelectionCmd);
}
function runAnalysis(code) {
    try {
        const funcInfo = (0, parser_1.parseFunction)(code);
        const result = (0, analyzer_1.analyzeFunction)(funcInfo);
        const nonce = crypto.randomBytes(16).toString('hex');
        if (currentPanel) {
            currentPanel.reveal(vscode.ViewColumn.Beside);
            currentPanel.webview.html = (0, webview_1.getWebviewContent)(result, nonce);
            currentPanel.title = `Edge Cases: ${result.functionName}`;
        }
        else {
            currentPanel = vscode.window.createWebviewPanel('edgeCaseGenerator', `Edge Cases: ${result.functionName}`, vscode.ViewColumn.Beside, {
                enableScripts: true,
                retainContextWhenHidden: true,
            });
            currentPanel.webview.html = (0, webview_1.getWebviewContent)(result, nonce);
            currentPanel.onDidDispose(() => {
                currentPanel = undefined;
            });
        }
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        vscode.window.showErrorMessage(`Edge Case Generator error: ${message}`);
    }
}
function getFunctionAtCursor(editor) {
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
    const allMatches = [];
    for (const pattern of functionPatterns) {
        let match;
        while ((match = pattern.exec(text)) !== null) {
            const start = match.index;
            const braceStart = text.indexOf('{', start + match[0].length - 1);
            if (braceStart === -1) {
                continue;
            }
            const end = findMatchingBrace(text, braceStart);
            if (end === -1) {
                continue;
            }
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
function findMatchingBrace(text, start) {
    let depth = 0;
    let inString = null;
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
        if (char === '{') {
            depth++;
        }
        if (char === '}') {
            depth--;
            if (depth === 0) {
                return i;
            }
        }
    }
    return -1;
}
function deactivate() { }
//# sourceMappingURL=extension.js.map