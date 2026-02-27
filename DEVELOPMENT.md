# CodeGuard Development Guide

## Architecture Overview

CodeGuard is organized into modular components that work together to analyze TypeScript/JavaScript files locally and offline.

```
Extension Lifecycle
├─ Activation
│  ├─ Initialize Logger, SemanticManager, RuleRegistry
│  ├─ Build file index (WorkspaceIndexer)
│  ├─ Register event listeners & commands
│  └─ Setup UI (StatusBar, ReportPanel)
│
├─ File Save Event
│  ├─ Validate extension, file support, ignore paths
│  └─ Enqueue HIGH priority analysis job
│
├─ Analysis Job Processing (max 2 concurrent)
│  ├─ Read file content & compute hash
│  ├─ Check Layer 2 cache (hash → Issue[])
│  ├─ Check Layer 1 cache (hash → SourceFile)
│  ├─ Parse via ts-morph or reuse cached AST
│  ├─ Execute all enabled rules (isolated try/catch)
│  ├─ Cache issues in Layer 2
│  ├─ Push diagnostics to VS Code
│  ├─ Update ProjectStatsStore
│  └─ Refresh UI (status bar, report panel)
│
└─ Deactivation
   ├─ Dispose all disposables and listeners
   └─ Cleanup components & resources
```

## Module Structure

### Core Engine (`src/engine/`)
- **semanticManager.ts** — ts-morph Project + TypeChecker management
- **fileAnalyzer.ts** — Per-file analysis pipeline orchestrator
- **analysisScheduler.ts** — FIFO queue with 2 concurrent workers
- **workspaceIndexer.ts** — File discovery (no analysis)

### Rules (`src/rules/`)
- **ruleRegistry.ts** — Rule loader and registry
- **ruleExecutor.ts** — Rule execution with isolation (try/catch per rule)
- **severityMapper.ts** — Centralized severity resolution & VS Code conversion
- **impl/** — 10 rule implementations

### Caching (`src/cache/`)
- **cacheManager.ts** — Two-layer cache (AST + Issues)
- **fileHasher.ts** — SHA1 content hashing

### State (`src/state/`)
- **projectStatsStore.ts** — Central metrics store (files, errors, quality score)

### Configuration (`src/config/`)
- **settingsManager.ts** — Read VS Code settings with overrides

### Diagnostics (`src/diagnostics/`)
- **diagnosticsManager.ts** — Single persistent DiagnosticCollection management

### UI (`src/ui/`)
- **statusBar.ts** — Status bar item with live stats
- **reportPanel.ts** — Webview panel with detailed HTML report

### Utils (`src/utils/`)
- **logger.ts** — Dedicated OutputChannel logging
- **fileUtils.ts** — Extension filtering, ignore path matching

## Adding a New Rule

1. Create a new file in `src/rules/impl/myNewRule.ts`:

```typescript
import * as ts_morph from 'ts-morph';
import { Rule, RuleContext, Issue } from '../../types';

/**
 * Brief description and severity.
 */
export class MyNewRule implements Rule {
  id = 'myNewRule';
  name = 'My New Rule';
  category = 'reliability' as const;
  defaultSeverity = 'medium' as const;
  description = 'Detailed description of what this rule detects';

  analyze(context: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const { sourceFile, typeChecker } = context;

    const visitNode = (node: ts_morph.Node) => {
      // TODO: Implement detection logic
      // Use sourceFile, typeChecker, node traversal

      node.forEachChild(child => visitNode(child));
    };

    visitNode(sourceFile);
    return issues;
  }
}
```

2. Register in `src/rules/ruleRegistry.ts`:

```typescript
import { MyNewRule } from './impl/myNewRule';

// In loadAllRules():
const allRules: Rule[] = [
  // ... existing rules
  new MyNewRule()
];
```

3. Rule automatically available once registered; will be executed by RuleExecutor.

## Key Concepts

### RuleContext
Every rule receives a **RuleContext** with everything needed:
- `sourceFile` — ts-morph SourceFile (AST)
- `typeChecker` — Type inference engine
- `filePath`, `fileContent` — File metadata
- `isBrowserContext` — Browser lib detected in tsconfig

### Two-Layer Cache
- **Layer 1**: Content Hash → SourceFile (AST cache)
- **Layer 2**: Content Hash → Issue[] (analysis result cache)

Both layers cleared when settings change.

### Priority Scheduling
- **HIGH** — File save (analyze immediately)
- **LOW** — File open (deduplicates duplicates, background analysis)

Same file queued twice: latest wins, prevents duplicate work.

### Severity Levels
1. **critical** → VS Code Error (red squiggle)
2. **high** → VS Code Warning (yellow squiggle)
3. **medium** → VS Code Warning (yellow squiggle)
4. **low** → VS Code Information (blue squiggle)

User can override per-rule via settings.

### Browser Context Detection
Automatically detected from `tsconfig.lib` array:
- If "dom" or "DOM" present → `isBrowserContext = true`
- `domAccessRisks` rule skips if not browser context

## Debugging

### Enable Verbose Logging
Output channel: **CodeGuard Logs**
```
Cmd+Shift+P → "CodeGuard Logs"
```

### Performance Profiling
Each analysis logged with duration:
```
Analyzed: /path/to/file.ts (15 issues, 123ms)
```

### Cache Stats
Logged after each analysis; use when debugging cache behavior.

## TypeScript Tips

### ts-morph Node Types
```typescript
// Checking node type:
if (ts_morph.Node.isPropertyAccessExpression(node)) { ... }

// Traversing:
node.forEachChild(child => { ... })

// Getting text:
node.getText()
node.getFullText()

// Type checking:
const type = typeChecker.getTypeAtLocation(node);
type.getText()  // e.g., "string | null"
```

## Performance Targets

- Single file (cached): <50ms
- Single file (cold): <200ms
- Workspace index (1k files): <5s
- Activation: no analysis (minimal impact)

Use cache strategically to hit targets.

## Common Patterns

### Checking if a Type is Nullable
```typescript
const type = typeChecker.getTypeAtLocation(node);
const typeText = type.getText().toLowerCase();
if (typeText.includes('null') || typeText.includes('undefined')) {
  // Flag as risky
}
```

### Finding Parent Statements
```typescript
let current = node;
while (current) {
  if (ts_morph.Node.isStatement(current)) {
    return current;
  }
  current = current.getParent();
}
```

### Recursive Node Search
```typescript
const findNodes = (n: ts_morph.Node, predicate: (n: ts_morph.Node) => boolean): ts_morph.Node[] => {
  const results: ts_morph.Node[] = [];
  const visit = (node: ts_morph.Node) => {
    if (predicate(node)) results.push(node);
    node.forEachChild(child => visit(child));
  };
  visit(n);
  return results;
};
```

## Testing a Rule Locally

1. Open `EXAMPLE.ts` in VS Code
2. Save the file
3. Check **Problems** panel for detected issues
4. View **CodeGuard Report** for full breakdown

## Next Steps / Future Enhancements

- [ ] Incremental analysis (cache invalidation strategies)
- [ ] Rule configuration (custom thresholds, patterns)
- [ ] Quick fixes / autofix support
- [ ] Integration with GitHub Actions
- [ ] Custom rule plugin API
- [ ] Performance optimizations for large codebases
