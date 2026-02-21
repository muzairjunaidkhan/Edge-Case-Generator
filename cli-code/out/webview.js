"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getWebviewContent = getWebviewContent;
function getWebviewContent(result, nonce) {
    const totalTests = result.testCategories.reduce((sum, cat) => sum + cat.cases.length, 0);
    const highSeverity = result.breakingCases.filter((c) => c.severity === 'high').length;
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
  <title>Edge Case Analysis: ${escapeHtml(result.functionName)}</title>
  <style nonce="${nonce}">
    :root {
      --bg: var(--vscode-editor-background);
      --fg: var(--vscode-editor-foreground);
      --border: var(--vscode-panel-border, #333);
      --card-bg: var(--vscode-editorWidget-background, #1e1e1e);
      --accent: var(--vscode-textLink-foreground, #4fc1ff);
      --success: #4ec9b0;
      --warning: #dcdcaa;
      --danger: #f44747;
      --muted: var(--vscode-descriptionForeground, #888);
      --badge-bg: var(--vscode-badge-background, #4d4d4d);
      --badge-fg: var(--vscode-badge-foreground, #fff);
      --input-bg: var(--vscode-input-background, #3c3c3c);
      --hover: var(--vscode-list-hoverBackground, #2a2d2e);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      font-family: var(--vscode-font-family, 'Segoe UI', sans-serif);
      font-size: var(--vscode-font-size, 13px);
      color: var(--fg);
      background: var(--bg);
      line-height: 1.6;
      padding: 20px;
    }

    .header {
      display: flex;
      align-items: center;
      gap: 16px;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 24px;
    }

    .header-icon {
      font-size: 32px;
      width: 48px;
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--card-bg);
      border-radius: 10px;
      border: 1px solid var(--border);
    }

    .header-text h1 {
      font-size: 20px;
      font-weight: 600;
      color: var(--fg);
    }

    .header-text .subtitle {
      color: var(--muted);
      font-size: 12px;
    }

    .stats {
      display: flex;
      gap: 12px;
      margin-bottom: 24px;
      flex-wrap: wrap;
    }

    .stat-card {
      flex: 1;
      min-width: 140px;
      padding: 14px 18px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      transition: transform 0.15s, border-color 0.15s;
    }

    .stat-card:hover {
      transform: translateY(-2px);
      border-color: var(--accent);
    }

    .stat-card .stat-value {
      font-size: 24px;
      font-weight: 700;
      color: var(--accent);
    }

    .stat-card .stat-label {
      font-size: 11px;
      color: var(--muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .stat-card.danger .stat-value { color: var(--danger); }
    .stat-card.warning .stat-value { color: var(--warning); }
    .stat-card.success .stat-value { color: var(--success); }

    .section {
      margin-bottom: 28px;
    }

    .section-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
      cursor: pointer;
      user-select: none;
      padding: 8px 12px;
      border-radius: 6px;
      transition: background 0.15s;
    }

    .section-header:hover {
      background: var(--hover);
    }

    .section-header h2 {
      font-size: 15px;
      font-weight: 600;
    }

    .section-header .badge {
      background: var(--badge-bg);
      color: var(--badge-fg);
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 10px;
      font-weight: 600;
    }

    .section-header .chevron {
      margin-left: auto;
      transition: transform 0.2s;
      color: var(--muted);
    }

    .section-header.collapsed .chevron {
      transform: rotate(-90deg);
    }

    .section-content {
      overflow: hidden;
      transition: max-height 0.3s ease;
    }

    .section-content.collapsed {
      max-height: 0 !important;
    }

    .summary-box {
      padding: 16px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      border-left: 3px solid var(--accent);
    }

    .assumptions-list {
      list-style: none;
      padding: 0;
    }

    .assumptions-list li {
      padding: 8px 14px;
      border-left: 2px solid var(--warning);
      margin-bottom: 6px;
      background: var(--card-bg);
      border-radius: 0 6px 6px 0;
      font-size: 12.5px;
      transition: border-color 0.15s;
    }

    .assumptions-list li:hover {
      border-left-color: var(--accent);
    }

    .assumptions-list li::before {
      content: "⚠️ ";
    }

    .test-category {
      margin-bottom: 20px;
    }

    .category-header {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 14px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px 8px 0 0;
      cursor: pointer;
      user-select: none;
      transition: background 0.15s;
    }

    .category-header:hover {
      background: var(--hover);
    }

    .category-header .cat-icon { font-size: 16px; }
    .category-header .cat-name { font-weight: 600; font-size: 13px; }
    .category-header .cat-count {
      margin-left: auto;
      background: var(--badge-bg);
      color: var(--badge-fg);
      padding: 1px 7px;
      border-radius: 10px;
      font-size: 11px;
    }

    .test-cases {
      border: 1px solid var(--border);
      border-top: none;
      border-radius: 0 0 8px 8px;
      overflow: hidden;
    }

    .test-case {
      padding: 12px 16px;
      border-bottom: 1px solid var(--border);
      transition: background 0.1s;
    }

    .test-case:last-child { border-bottom: none; }
    .test-case:hover { background: var(--hover); }

    .test-case .tc-input {
      font-family: var(--vscode-editor-font-family, 'Consolas', monospace);
      font-size: 12px;
      color: var(--success);
      background: var(--input-bg);
      padding: 6px 10px;
      border-radius: 4px;
      margin-bottom: 6px;
      display: inline-block;
      max-width: 100%;
      overflow-x: auto;
      white-space: pre;
    }

    .test-case .tc-expected {
      font-size: 12px;
      color: var(--accent);
      margin-bottom: 4px;
    }

    .test-case .tc-reason {
      font-size: 11.5px;
      color: var(--muted);
      font-style: italic;
    }

    .breaking-case {
      padding: 14px 16px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      margin-bottom: 10px;
      border-left: 3px solid var(--danger);
      transition: transform 0.15s;
    }

    .breaking-case:hover { transform: translateX(4px); }
    .breaking-case.medium { border-left-color: var(--warning); }
    .breaking-case.low { border-left-color: var(--muted); }

    .breaking-case .bc-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }

    .breaking-case .bc-severity {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 2px 6px;
      border-radius: 3px;
      letter-spacing: 0.5px;
    }

    .breaking-case .bc-severity.high { background: var(--danger); color: #fff; }
    .breaking-case .bc-severity.medium { background: var(--warning); color: #000; }
    .breaking-case .bc-severity.low { background: var(--muted); color: #fff; }

    .breaking-case .bc-scenario { font-weight: 600; font-size: 13px; }
    .breaking-case .bc-input { font-family: monospace; font-size: 12px; color: var(--success); margin: 4px 0; }
    .breaking-case .bc-reason { font-size: 12px; color: var(--muted); }

    .improvement {
      padding: 14px 16px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      border-radius: 8px;
      margin-bottom: 10px;
      border-left: 3px solid var(--success);
    }

    .improvement .imp-issue {
      font-weight: 600;
      font-size: 13px;
      color: var(--warning);
      margin-bottom: 4px;
    }

    .improvement .imp-suggestion {
      font-size: 12.5px;
      margin-bottom: 8px;
    }

    .improvement pre {
      font-family: var(--vscode-editor-font-family, 'Consolas', monospace);
      font-size: 12px;
      background: var(--input-bg);
      padding: 10px 12px;
      border-radius: 6px;
      overflow-x: auto;
      white-space: pre;
      color: var(--success);
    }

    .copy-btn {
      background: var(--badge-bg);
      color: var(--badge-fg);
      border: none;
      padding: 3px 8px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 11px;
      margin-left: 8px;
      transition: opacity 0.15s;
    }

    .copy-btn:hover { opacity: 0.8; }

    .search-bar {
      width: 100%;
      padding: 8px 14px;
      background: var(--input-bg);
      color: var(--fg);
      border: 1px solid var(--border);
      border-radius: 6px;
      font-size: 13px;
      margin-bottom: 20px;
      outline: none;
      transition: border-color 0.15s;
    }

    .search-bar:focus {
      border-color: var(--accent);
    }

    .search-bar::placeholder { color: var(--muted); }

    .hidden { display: none !important; }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .section { animation: fadeIn 0.3s ease forwards; }
    .section:nth-child(2) { animation-delay: 0.05s; }
    .section:nth-child(3) { animation-delay: 0.1s; }
    .section:nth-child(4) { animation-delay: 0.15s; }
    .section:nth-child(5) { animation-delay: 0.2s; }
    .section:nth-child(6) { animation-delay: 0.25s; }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-icon">🔬</div>
    <div class="header-text">
      <h1>Edge Case Analysis</h1>
      <div class="subtitle">Function: <strong>${escapeHtml(result.functionName)}</strong></div>
    </div>
  </div>

  <div class="stats">
    <div class="stat-card">
      <div class="stat-value">${totalTests}</div>
      <div class="stat-label">Test Cases</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${result.testCategories.length}</div>
      <div class="stat-label">Categories</div>
    </div>
    <div class="stat-card danger">
      <div class="stat-value">${highSeverity}</div>
      <div class="stat-label">High-Risk Issues</div>
    </div>
    <div class="stat-card warning">
      <div class="stat-value">${result.breakingCases.length}</div>
      <div class="stat-label">Breaking Cases</div>
    </div>
    <div class="stat-card success">
      <div class="stat-value">${result.defensiveImprovements.length}</div>
      <div class="stat-label">Improvements</div>
    </div>
  </div>

  <input type="text" class="search-bar" placeholder="🔍 Search test cases, inputs, reasons..." id="searchInput">

  <!-- Summary -->
  <div class="section" data-section="summary">
    <div class="section-header" onclick="toggleSection(this)">
      <span>📋</span>
      <h2>Function Summary</h2>
      <span class="chevron">▼</span>
    </div>
    <div class="section-content">
      <div class="summary-box">${escapeHtml(result.summary)}</div>
    </div>
  </div>

  <!-- Assumptions -->
  <div class="section" data-section="assumptions">
    <div class="section-header" onclick="toggleSection(this)">
      <span>⚠️</span>
      <h2>Assumptions</h2>
      <span class="badge">${result.assumptions.length}</span>
      <span class="chevron">▼</span>
    </div>
    <div class="section-content">
      <ul class="assumptions-list">
        ${result.assumptions.map((a) => `<li>${escapeHtml(a)}</li>`).join('\n        ')}
      </ul>
    </div>
  </div>

  <!-- Test Categories -->
  <div class="section" data-section="tests">
    <div class="section-header" onclick="toggleSection(this)">
      <span>🧪</span>
      <h2>Generated Test Cases</h2>
      <span class="badge">${totalTests} tests</span>
      <span class="chevron">▼</span>
    </div>
    <div class="section-content">
      ${result.testCategories.map((cat) => `
      <div class="test-category" data-category="${escapeHtml(cat.category)}">
        <div class="category-header" onclick="toggleCategory(this)">
          <span class="cat-icon">${cat.icon}</span>
          <span class="cat-name">${escapeHtml(cat.category)}</span>
          <span class="cat-count">${cat.cases.length}</span>
        </div>
        <div class="test-cases">
          ${cat.cases.map((tc) => `
          <div class="test-case" data-searchable="${escapeHtml(tc.input + ' ' + tc.expectedOutput + ' ' + tc.reason)}">
            <div class="tc-input">${escapeHtml(tc.input)}<button class="copy-btn" onclick="copyText(this, '${escapeAttr(tc.input)}')">📋 Copy</button></div>
            <div class="tc-expected">→ ${escapeHtml(tc.expectedOutput)}</div>
            <div class="tc-reason">${escapeHtml(tc.reason)}</div>
          </div>`).join('')}
        </div>
      </div>`).join('')}
    </div>
  </div>

  <!-- Breaking Cases -->
  <div class="section" data-section="breaking">
    <div class="section-header" onclick="toggleSection(this)">
      <span>💥</span>
      <h2>Cases That May Break the Function</h2>
      <span class="badge">${result.breakingCases.length}</span>
      <span class="chevron">▼</span>
    </div>
    <div class="section-content">
      ${result.breakingCases.map((bc) => `
      <div class="breaking-case ${bc.severity}" data-searchable="${escapeHtml(bc.scenario + ' ' + bc.input + ' ' + bc.reason)}">
        <div class="bc-header">
          <span class="bc-severity ${bc.severity}">${bc.severity}</span>
          <span class="bc-scenario">${escapeHtml(bc.scenario)}</span>
        </div>
        <div class="bc-input">Input: ${escapeHtml(bc.input)}</div>
        <div class="bc-reason">${escapeHtml(bc.reason)}</div>
      </div>`).join('')}
    </div>
  </div>

  <!-- Defensive Improvements -->
  <div class="section" data-section="improvements">
    <div class="section-header" onclick="toggleSection(this)">
      <span>🛡️</span>
      <h2>Defensive Improvements</h2>
      <span class="badge">${result.defensiveImprovements.length}</span>
      <span class="chevron">▼</span>
    </div>
    <div class="section-content">
      ${result.defensiveImprovements.map((imp) => `
      <div class="improvement">
        <div class="imp-issue">⚡ ${escapeHtml(imp.issue)}</div>
        <div class="imp-suggestion">${escapeHtml(imp.suggestion)}</div>
        <pre>${escapeHtml(imp.code)}</pre>
      </div>`).join('')}
    </div>
  </div>

  <script nonce="${nonce}">
    function toggleSection(header) {
      header.classList.toggle('collapsed');
      const content = header.nextElementSibling;
      content.classList.toggle('collapsed');
    }

    function toggleCategory(header) {
      const cases = header.nextElementSibling;
      if (cases.style.display === 'none') {
        cases.style.display = '';
      } else {
        cases.style.display = 'none';
      }
    }

    function copyText(btn, text) {
      const decoded = text.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#x27;/g,"'");
      navigator.clipboard.writeText(decoded).then(() => {
        const original = btn.textContent;
        btn.textContent = '✅ Copied!';
        setTimeout(() => { btn.textContent = original; }, 1500);
      });
    }

    document.getElementById('searchInput').addEventListener('input', function(e) {
      const query = e.target.value.toLowerCase();
      document.querySelectorAll('[data-searchable]').forEach(el => {
        const text = el.getAttribute('data-searchable').toLowerCase();
        el.classList.toggle('hidden', query.length > 0 && !text.includes(query));
      });
    });
  </script>
</body>
</html>`;
}
function escapeHtml(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
}
function escapeAttr(str) {
    return escapeHtml(str).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}
//# sourceMappingURL=webview.js.map