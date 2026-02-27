# CodeGuard Extension - Quick Navigation

Welcome to **CodeGuard**, a local static analysis engine for VS Code!

## 📖 Start Here

**New to the project?** Start in this order:

1. **[README.md](README.md)** — What is CodeGuard? Features overview
2. **[DELIVERY.md](DELIVERY.md)** — Complete project summary & status  
3. **[EXAMPLE.ts](EXAMPLE.ts)** — See all 10 rules in action
4. **[DEVELOPMENT.md](DEVELOPMENT.md)** — How it's built internally

## 🚀 Getting Started in 2 Minutes

```bash
# 1. Install dependencies
npm install

# 2. Compile TypeScript
npm run compile

# 3. Open in VS Code
code .

# 4. Press F5 to run extension
# → New VS Code window opens with CodeGuard loaded

# 5. Test it
# → Copy EXAMPLE.ts to workspace
# → Save file → See 17+ issues in Problems panel
# → Run command: CodeGuard: Show Report
```

## 📂 Project Structure Guide

```
├── src/                           # TypeScript source code (29 files)
│   ├── extension.ts               # 👈 Main entry point & lifecycle
│   ├── engine/                    # Core analysis engine
│   ├── rules/                     # 10 rule implementations + registry
│   ├── cache/                     # Two-layer caching system
│   ├── diagnostics/               # VS Code integration
│   └── ui/                        # Status bar + report panel
│
├── dist/                          # Compiled JavaScript (auto-generated)
│
├── package.json                   # Project manifest
├── tsconfig.json                  # TypeScript config
├── EXAMPLE.ts                     # Test file: all 10 rules demonstrated
│
└── DOCUMENTATION
    ├── README.md                  # User guide & features
    ├── DEVELOPMENT.md             # Architecture & development
    ├── BUILDING.md                # Build, test, debug guide
    ├── DELIVERY.md                # Complete project summary
    └── INDEX.md                   # This file
```

## 🎯 By Role

### 👨‍💼 Project Manager / Decision Maker
- Read: [DELIVERY.md](DELIVERY.md) — Full project overview
- See: [EXAMPLE.ts](EXAMPLE.ts) — What it detects

### 👨‍💻 Developer (Using the Extension)
- Read: [README.md](README.md) — Installation & usage
- Commands: See `package.json` `contributes.commands`
- Settings: See `package.json` `contributes.configuration`

### 🧑‍🔬 Developer (Contributing / Extending)
- Read: [DEVELOPMENT.md](DEVELOPMENT.md) — Architecture guide
- Add rules: Follow pattern in `src/rules/impl/`
- Reference: [src/extension.ts](src/extension.ts) — Lifecycle

### 🔧 DevOps / Build Engineer
- Read: [BUILDING.md](BUILDING.md) — Build & CI/CD
- Build: `npm install && npm run compile`
- Package: `vsce package` (see BUILDING.md)

## 📚 Documentation Map

| File | Purpose | Audience |
|------|---------|----------|
| [README.md](README.md) | User guide, features, commands, config | Users, Managers |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Architecture, modules, adding rules | Developers |
| [BUILDING.md](BUILDING.md) | Build process, testing, debugging | Developers, DevOps |
| [DELIVERY.md](DELIVERY.md) | Complete project overview & status | Managers, Reviewers |
| [EXAMPLE.ts](EXAMPLE.ts) | Runnable examples of all 10 rules | Everyone |
| [INDEX.md](INDEX.md) | This navigation file | Newcomers |

## 🎨 10 Rules at a Glance

| # | Rule | Severity | What It Detects |
|---|------|----------|-----------------|
| 1 | nullUndefinedAccess | Critical | Member access on null/undefined |
| 2 | unsafeMethodCalls | High | Unverified method calls |
| 3 | divisionRisks | High | Division by zero |
| 4 | arrayIndexRisks | Medium | Unsafe array indexing |
| 5 | objectPropertyRisks | High | Deep property access risks |
| 6 | asyncMisuse | Medium | Async/await violations |
| 7 | dangerousFunctions | Critical/High | eval(), innerHTML, etc. |
| 8 | domAccessRisks | High | DOM access without null checks |
| 9 | mutationRisks | High | Unsafe mutations |
| 10 | infiniteLoopRisk | Medium | Infinite loops with no exit |

## 🔗 Key Files

### Core Components
- **[src/extension.ts](src/extension.ts)** — Extension activation & lifecycle (~400 LOC)
- **[src/engine/fileAnalyzer.ts](src/engine/fileAnalyzer.ts)** — Per-file analysis pipeline
- **[src/engine/analysisScheduler.ts](src/engine/analysisScheduler.ts)** — Priority queue scheduler
- **[src/rules/ruleRegistry.ts](src/rules/ruleRegistry.ts)** — Rule loader

### Data Flow
1. File Save → [extension.ts](src/extension.ts) event listener
2. Queue Job → [analysisScheduler.ts](src/engine/analysisScheduler.ts)
3. Analyze File → [fileAnalyzer.ts](src/engine/fileAnalyzer.ts)
4. Execute Rules → [ruleRegistry.ts](src/rules/ruleRegistry.ts) (10 rules)
5. Cache Results → [cacheManager.ts](src/cache/cacheManager.ts)
6. Show Issues → [diagnosticsManager.ts](src/diagnostics/diagnosticsManager.ts)
7. Update UI → [statusBar.ts](src/ui/statusBar.ts) + [reportPanel.ts](src/ui/reportPanel.ts)

## ⚡ Quick Commands

### Build & Run
```bash
npm install              # Install dependencies
npm run compile          # Compile TypeScript
npm run watch            # Watch mode (auto-recompile)
code .                   # Open project in VS Code
# Then press F5 to run extension
```

### Commands Inside VS Code
- `CodeGuard: Analyze Current File` — Force analyze active file
- `CodeGuard: Analyze Workspace` — Queue all files
- `CodeGuard: Clear Cache` — Reset cache
- `CodeGuard: Show Report` — View report panel
- `CodeGuard: Open Settings` — Jump to settings

## 🧪 Testing

### Test File
- [EXAMPLE.ts](EXAMPLE.ts) — Demonstrates all 10 rules
- Save it in a workspace → CodeGuard detects 17+ issues

### Expected Output
- Problems panel shows issues grouped by rule
- Status bar shows: "✕ CodeGuard: X errors, Y warnings"
- Report panel (Cmd+Shift+P → CodeGuard: Show Report) shows dashboard

## 🐛 Troubleshooting

### Extension won't activate
- Check `activationEvents` in package.json
- Verify file is .js, .ts, .jsx, or .tsx
- Check Output channel: "CodeGuard Logs"

### Rules not firing
- Check settings: `codeguard.rules`
- Rule might be disabled or in ignored path
- See logs: CodeGuard Logs

### Diagnostics not appearing
- Save file (triggers analysis)
- Check Problems panel is visible
- Read logs for errors

## 📊 Project Stats

| Metric | Value |
|--------|-------|
| TypeScript Files | 29 |
| Lines of Code | ~3,600 |
| Rules | 10 |
| Compilation | ✅ Successful |
| Status | Production Ready |

## 🚀 Next Steps

1. **Try It**: Run `npm install && npm run compile && code .` and press F5
2. **Explore**: Open `src/extension.ts` to understand the architecture
3. **Test**: Copy `EXAMPLE.ts` and save it to see rules in action
4. **Extend**: Add a new rule following `DEVELOPMENT.md`
5. **Deploy**: Package and publish using `BUILDING.md`

## 📞 Questions?

- **Architecture?** → Read [DEVELOPMENT.md](DEVELOPMENT.md)
- **How to build?** → Read [BUILDING.md](BUILDING.md)
- **What does it do?** → Read [README.md](README.md)
- **Complete overview?** → Read [DELIVERY.md](DELIVERY.md)
- **See examples?** → Open [EXAMPLE.ts](EXAMPLE.ts)

---

**Welcome to CodeGuard! Let's find bugs locally. 🎉**
