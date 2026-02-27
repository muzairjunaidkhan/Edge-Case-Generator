# Building & Testing CodeGuard

## Prerequisites

- Node.js 18+ and npm
- VS Code 1.85.0 or later
- TypeScript knowledge (optional but helpful)

## Build Process

### 1. Install Dependencies

```bash
npm install
```

This installs:
- `ts-morph` — TypeScript parser & semantic analyzer
- `@types/vscode` — VS Code API types
- `typescript` — TypeScript compiler

### 2. Compile TypeScript

```bash
npm run compile
```

Outputs JavaScript to `./dist/` with source maps.

### 3. Watch Mode (Development)

```bash
npm run watch
```

Watches for changes and auto-recompiles TypeScript.

## Running the Extension in VS Code

### Method 1: Run Extension Target (F5)

1. Open the project root in VS Code
2. Ensure `.vscode/launch.json` exists (or create it):

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Run Extension",
      "type": "extensionHost",
      "request": "launch",
      "args": ["--extensionDevelopmentPath=${workspaceFolder}"],
      "outFiles": ["${workspaceFolder}/dist/**/*.js"],
      "preLaunchTask": "npm: compile"
    }
  ]
}
```

3. Press **F5** to start debugging
4. A new VS Code window opens with CodeGuard loaded
5. Set breakpoints in source files to debug

### Method 2: Manual Load in VS Code

1. Run `npm run compile`
2. Install **VS Code Extension Manager** or use CLI
3. Use the Extension Development Host

### Method 3: Package as .vsix

```bash
npm install -g vsce
vsce package
```

Creates `codeguard-0.1.0.vsix` which can be installed in any VS Code instance.

## Testing the Extension

### Test File: EXAMPLE.ts

A comprehensive example file with issues demonstrating all 10 rules:

```bash
# Create a test workspace
mkdir test-workspace
cd test-workspace
git init
```

Copy `EXAMPLE.ts` into the test workspace and open in VS Code with CodeGuard loaded.

### Expected Issues

When CodeGuard analyzes `EXAMPLE.ts`, expect:

| Rule | Count | Severity |
|------|-------|----------|
| nullUndefinedAccess | 1 | Critical |
| unsafeMethodCalls | 2 | High |
| divisionRisks | 1 | High |
| arrayIndexRisks | 1 | Medium |
| objectPropertyRisks | 1 | High |
| asyncMisuse | 2 | Medium |
| dangerousFunctions | 5 | Critical/High |
| mutationRisks | 1 | High |
| infiniteLoopRisk | 1 | Medium |
| domAccessRisks | 2 | High |

**Total: ~17 issues**

### Manual Testing

1. **Save a file** in the test workspace → Triggers HIGH priority analysis
2. **Check Problems panel** → Diagnostics appear grouped by file
3. **Run command** `CodeGuard: Show Report` → Opens webview report
4. **Status bar** shows real-time counts (errors, warnings, quality %)
5. **Modify file** and save → Cache is invalidated and file reanalyzed

### Configuration Testing

Test settings via `.vscode/settings.json`:

```json
{
  "codeguard.enabled": true,
  "codeguard.ignorePaths": ["node_modules", "dist"],
  "codeguard.rules": {
    "dangerousFunctions": {
      "enabled": true,
      "severity": "critical"
    },
    "infiniteLoopRisk": {
      "enabled": false
    }
  }
}
```

Save and verify:
- Ignored paths are excluded from analysis
- Disabled rules don't appear in Problems
- Severity overrides apply to diagnostics

### Commands Testing

Test all commands via **Command Palette** (Cmd+Shift+P):

- `CodeGuard: Analyze Current File` — Force analysis of active file
- `CodeGuard: Analyze Workspace` — Queue all files
- `CodeGuard: Clear Cache and Reanalyze` — Reset cache and analyze
- `CodeGuard: Show Report` — Open report panel
- `CodeGuard: Open Settings` — Jump to settings

## Debugging

### Output Channel

View logs in VS Code Output panel:
- Tab: **CodeGuard Logs**
- Shows timestamps and level: [INFO], [ERROR], [WARN]

### Breakpoints

1. Set breakpoint in source (e.g., `src/rules/impl/nullUndefinedAccess.ts`)
2. F5 to run extension
3. Edit & save a file in the extension workspace
4. Breakpoint triggers; inspect variables with debugger

### Example Breakpoint Session

```typescript
// src/engine/fileAnalyzer.ts
async analyzeFile(job: AnalysisJob): Promise<void> {
  // 👇 Breakpoint here
  const startTime = Date.now();
  // ...
}
```

Save a file → Breakpoint triggers → Inspect `job` object.

## Performance Testing

### Measure Single File Analysis

1. Create a large TypeScript file (~1000 lines)
2. Open DevTools in VS Code (Help → Toggle Developer Tools)
3. Console tab → Monitor logs

Expected times:
- Cached: <50ms
- Cold (first parse): <200ms

### Measure Workspace Indexing

```typescript
// src/engine/workspaceIndexer.ts — logs duration
"Workspace indexed: 1000 files in 2345ms"
```

Target: <5s for typical projects.

## Troubleshooting

### Extension won't activate

- Check: `package.json` → `activationEvents` includes language IDs
- Check: File is `.js`, `.ts`, `.jsx`, or `.tsx`
- Check: No TypeScript errors in compile

### Rules not firing

- Verify rule is enabled in settings
- Check Output (`CodeGuard Logs`) for errors
- Ensure file is not in `ignorePaths`

### Diagnostics not appearing

- Save file (save triggers analysis)
- Check VS Code Problems panel is visible
- Open Output → `CodeGuard Logs` for error details

### Cache issues

- Run `CodeGuard: Clear Cache and Reanalyze`
- Or manually delete `.cache` or restart VS Code

## CI/CD Integration

### GitHub Actions Example

```yaml
name: CodeGuard

on: [push, pull_request]

jobs:
  analyze:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm install
      - run: npm run compile
      # Run CodeGuard analysis programmatically (future enhancement)
```

## Release / Publishing

### Prepare for Publication

1. Update version in `package.json`
2. Update `CHANGELOG.md`
3. Run tests locally
4. Compile: `npm run compile`
5. Package: `vsce package`

### Publish to Marketplace

```bash
# Login (requires Personal Access Token)
vsce login <publisher>

# Publish
vsce publish
```

See Azure DevOps documentation for details.

## Performance Profiling

### Use Chrome DevTools

1. Run `code --extensionDevelopmentPath=.`
2. Help → Toggle Developer Tools (extension process)
3. Performance tab → Record
4. Save a file to trigger analysis
5. Stop recording → Analyze flame chart

## Additional Resources

- [ts-morph Documentation](https://ts-morph.com/)
- [VS Code Extension API](https://code.visualstudio.com/api)
- [TypeScript Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API)
