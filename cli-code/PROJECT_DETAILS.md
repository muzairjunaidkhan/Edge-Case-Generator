# Edge Case Generator — Project Details

## Overview

Edge Case Generator is a Visual Studio Code extension that analyzes functions in TypeScript/JavaScript code and generates comprehensive test cases, edge cases, risk analysis, and defensive suggestions — all inside the editor.

The extension performs static code analysis to infer parameter types and detect common patterns (string operations, array operations, JSON parsing, async usage, etc.), then produces targeted test inputs across several categories: normal cases, boundary values, null/empty, invalid types, large inputs, duplicates, unexpected structures, security edge cases, and real-world failure scenarios.

## Features

- Function summary: 3–5 line explanation of what a function does.
- Assumption detection: lists assumptions the function makes about inputs and environment.
- Nine test-case categories covering common and security-related edge cases.
- Breaking-case identification: detects inputs likely to crash the function.
- Defensive improvements: suggests production-safe hardening with code snippets.
- Search & filter of generated test cases in the webview.
- Copy-to-clipboard for any generated test input.

## Project Structure

- `package.json` — Extension manifest, commands, contributions, scripts, and dev dependencies.
- `tsconfig.json` — TypeScript compiler configuration.
- `README.md` — Short project README (included in repository).
- `src/` — TypeScript source files for the extension:
  - `extension.ts` — Activation and VS Code command registration. Connects editor selection/cursor to the analyzer and webview.
  - `analyzer.ts` — Core static-analysis logic that inspects a function AST, infers types/patterns, and produces test-case suggestions and hardening tips.
  - `parser.ts` — Lightweight parsing helpers and AST traversals for identifying function signatures, parameters, and usages.
  - `types.ts` — Shared TypeScript types and interfaces used across the extension.
  - `webview.ts` — Webview reporter UI and messaging glue to display results, search/filter, and copy actions.

## How It Works (high level)

1. The user invokes a command (keyboard shortcut, command palette, or context menu).
2. `extension.ts` obtains the current selection or the containing function at the cursor.
3. `parser.ts` produces a parse/AST for the selected function and extracts parameter names, default values, and inline type hints.
4. `analyzer.ts` inspects the AST to detect patterns (array maps, string splits, JSON.parse, regexes, file or network ops, async/await) and infers probable types and failure modes.
5. The analyzer synthesizes categorized test cases, identifies breaking inputs, and creates defensive code suggestions.
6. `webview.ts` renders the results, offers search and filtering across categories, and supports copying examples to the clipboard.

## Important Files (what to edit when extending)

- To improve parsing or AST logic, modify `src/parser.ts` and update `src/types.ts` as needed.
- To add new analysis rules (e.g., detect SQL injection risks or additional security checks), extend `src/analyzer.ts`.
- To change the UI or add new webview interactions, edit `src/webview.ts`.
- Command wiring and activation lifecycle live in `src/extension.ts`.

## Usage

1. Install dependencies:

```bash
npm install
```

2. Compile the extension:

```bash
npm run compile
```

3. Run in the Extension Development Host from VS Code (press `F5`).

4. Commands available (see `package.json` contributions):

- `Edge Case Generator: Analyze Function` — runs analysis for the function under cursor.
- `Edge Case Generator: Analyze Selection` — analyzes the selected code.

Keyboard shortcut (default): `Ctrl+Shift+Alt+E` (Windows) / `Cmd+Shift+Alt+E` (Mac).

## Development

- TypeScript compiler target is ES2020 and output goes to `out/`.
- Useful scripts in `package.json`:

```bash
npm run compile    # compile once
npm run watch      # watch and recompile
npm run lint       # lint the src/ folder (requires ESLint configured)
```

When iterating on analysis rules, run `npm run compile` or `npm run watch` and then use `F5` in VS Code to reload the extension host.

## Testing

This project currently uses manual extension-host testing via `F5`. For unit testing the analyzer and parser logic, add a test runner (Jest or Mocha + ts-node) and place tests under a `test/` folder. Recommended steps to add tests:

1. Install Jest and types: `npm i -D jest ts-jest @types/jest`
2. Add a `jest.config.js` for TypeScript support.
3. Add unit tests for `analyzer.ts` and `parser.ts` to validate generated cases and AST detection.

## Extension Points & Future Improvements

- Add language-specific heuristics (TypeScript type annotations vs. plain JS naming-based inference).
- Persist generated test cases to a workspace file or snippet library.
- Integrate with testing frameworks (generate Jest test templates from test cases).
- Add CI checks that run the analyzer on committed code and comment test-case suggestions on PRs.

## Contributing

1. Fork the repo and create a feature branch.
2. Follow code style in `src/` and add tests for new analyzer rules.
3. Open a PR describing the motivation and changes.

## License

MIT — see `package.json` for version and publisher metadata.

---

If you'd like, I can also add a `test/` harness and example unit tests for `analyzer.ts` and `parser.ts`, or generate a short demo function and show the extension output in the webview. Which would you prefer next?
