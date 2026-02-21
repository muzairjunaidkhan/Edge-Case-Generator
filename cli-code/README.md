# 🔬 Edge Case Generator

A VS Code extension that analyzes your functions and generates comprehensive test cases, edge cases, and risk analysis — all without leaving your editor.

## Features

- **Function Summary** — Explains what the function does in 3–5 lines
- **Assumption Detection** — Lists all assumptions the function is making
- **9 Test Case Categories:**
  - ✅ Normal cases
  - 🔲 Boundary values
  - 🕳️ Empty / nullish inputs
  - 🚫 Invalid data types
  - 💪 Large input stress tests
  - 🔁 Duplicate / repeated values
  - 🏗️ Unexpected object structure
  - 🔒 Security edge cases
  - 🌍 Real-world failure scenarios
- **Breaking Case Identification** — Pinpoints which inputs may crash the function
- **Defensive Improvements** — Suggests production-safe hardening with code snippets
- **Search & Filter** — Search across all generated test cases
- **Copy to Clipboard** — One-click copy for any test input

## Usage

### Option 1: Keyboard Shortcut
1. Place your cursor inside a function
2. Press `Ctrl+Shift+E` (or `Cmd+Shift+E` on Mac)

### Option 2: Command Palette
1. Place your cursor inside a function
2. Open Command Palette (`Ctrl+Shift+P`)
3. Type **"Edge Case Generator: Analyze Function"**

### Option 3: Right-Click Context Menu
1. Select the function code
2. Right-click → **"Edge Case Generator: Analyze Selection"**

## How It Works

The extension performs **static analysis** on your function code:

1. **Parses** the function signature, parameters, types, and body
2. **Detects patterns** (string ops, array ops, JSON parsing, async, etc.)
3. **Infers types** from annotations, defaults, naming conventions, and usage
4. **Generates** targeted edge cases for each detected pattern
5. **Identifies** inputs that will likely crash the function
6. **Suggests** defensive code to harden the function

## Development

```bash
# Install dependencies
npm install

# Compile
npm run compile

# Watch mode
npm run watch
```

## Testing the Extension

1. Press `F5` in VS Code to open a new Extension Development Host window
2. Open any JavaScript/TypeScript file
3. Place cursor in a function and run the command

## License

MIT
