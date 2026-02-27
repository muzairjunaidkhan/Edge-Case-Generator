# CodeGuard

A local, offline static analysis engine for JavaScript and TypeScript. Analysis triggers on file save only. No network calls. Everything runs 100% locally.

## Features

- ✅ **Local & Offline**: All analysis runs locally in VS Code—no external services or network calls
- ✅ **Fast**: Two-layer AST and issue caching for sub-50ms analysis on cached files
- ✅ **10 Built-in Rules** covering reliability, security, and performance issues
- ✅ **Save-Triggered Analysis**: Automatic quality checks only on file save (v1)
- ✅ **Priority Scheduling**: HIGH priority (save) and LOW priority (background) analysis queues
- ✅ **Browser Context Detection**: Automatic DOM rule activation based on tsconfig.lib
- ✅ **Configurable**: Per-rule enable/disable and severity overrides via settings
- ✅ **Quality Dashboard**: Visual report panel with per-file breakdowns and quality score

## Supported Rules

### Reliability
1. **nullUndefinedAccess** (critical) — Detect member access on potentially null/undefined values
2. **unsafeMethodCalls** (high) — Detect method calls on variables without type confirmation
3. **divisionRisks** (high) — Detect division operations where divisor may be zero
4. **arrayIndexRisks** (medium) — Detect array access without prior bounds checking
5. **objectPropertyRisks** (high) — Detect unsafe deep object property access without optional chaining
6. **mutationRisks** (high) — Detect mutations of potentially null/undefined objects
7. **infiniteLoopRisk** (medium) — Detect potential infinite loops with no exit conditions

### Security
8. **dangerousFunctions** (critical/high) — Detect eval(), new Function(), innerHTML assignment, etc.

### Performance
9. **asyncMisuse** (medium) — Detect improper async/await patterns and unhandled promises

### DOM-specific
10. **domAccessRisks** (high) — Detect unsafe DOM access without null checks (browser context only)

## Installation & Usage

1. **Install the extension** from VS Code Extensions Marketplace (or load from workspace)
2. **Open a TypeScript/JavaScript project**
3. **Save a file** — CodeGuard automatically analyzes it
4. **View results** in the Problems panel or run `CodeGuard: Show Report` command
5. **Configure rules** via settings: `codeguard.rules`, `codeguard.ignorePaths`, `codeguard.enabled`

## Commands

- `codeguard.analyzeFile` — Manually analyze the current file
- `codeguard.analyzeWorkspace` — Queue all indexed files for analysis (low priority)
- `codeguard.clearCache` — Clear all cache layers and reanalyze current file
- `codeguard.showReport` — Open the detailed analysis report panel
- `codeguard.openSettings` — Open CodeGuard settings

## Configuration

### codeguard.enabled
Enable/disable CodeGuard analysis globally.
```json
"codeguard.enabled": true
```

### codeguard.ignorePaths
Paths to ignore during analysis (prefix matching).
```json
"codeguard.ignorePaths": ["node_modules", "dist", "build", ".next", "out"]
```

### codeguard.rules
Per-rule configuration with enable/disable and severity overrides.
```json
"codeguard.rules": {
  "dangerousFunctions": {
    "enabled": true,
    "severity": "critical"
  },
  "infiniteLoopRisk": {
    "enabled": true,
    "severity": "high"
  }
}
```

## Architecture

- **SemanticManager**: ts-morph Project + TypeChecker for AST and type inference
- **AnalysisScheduler**: FIFO queue with 2 concurrent workers, HIGH/LOW priority
- **FileAnalyzer**: Per-file pipeline with two-layer cache (AST + Issues)
- **RuleRegistry**: 10 isolated rules with per-rule error handling
- **DiagnosticsManager**: Single persistent VS Code DiagnosticCollection
- **ProjectStatsStore**: Central metrics tracking (files, errors, quality score)

## Performance

- Single file (cached AST): <50ms
- Single file (cold parse): <200ms
- Workspace indexing: <5s for 1000 files
- Minimal activation impact: no analysis on startup

## Tech Stack

- **Language**: TypeScript
- **AST Engine**: ts-morph (wraps TypeScript Compiler API)
- **Type Checking**: ts-morph TypeChecker
- **VS Code API**: Diagnostics, Workspace, Window, Webview
- **Caching**: Two-layer SHA1-based cache (AST + Issues)

## License

MIT
